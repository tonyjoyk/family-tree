#!/usr/bin/env node
/**
 * Photo compression quality test for profile photos (see
 * _bmad-output/planning-artifacts/photos-plan.md).
 *
 * For every JPEG or PNG in the input folder it runs the planned pipeline:
 *   1. apply EXIF rotation and crop to a square (centre, slightly above the
 *      middle for tall photos, where faces usually are);
 *   2. resize to 512 and 128 with pica (the resizer the app will use);
 *   3. encode WebP with @jsquash/webp (Google libwebp as WebAssembly, the same
 *      encoder the browser will run): 512 at q60/70/80, 128 at q60/70;
 *   4. compute the thumbhash blur preview.
 * It writes one contact sheet PNG per photo, the WebP files themselves and a
 * summary.md table to the output folder.
 *
 *   node scripts/photo-quality.js [--in <folder>] [--out <folder>]
 *
 * Defaults: --in scripts/photo-samples, --out <system temp>/photo-quality.
 * The output is not written inside the repo because e2e/artifacts is only
 * partly git-ignored.
 *
 * sharp is used only to read JPEG/PNG (with EXIF rotation) and to draw the
 * sheet. It never encodes the WebP files we measure.
 *
 * Node workaround: @jsquash/webp loads its .wasm with fetch(), which fails in
 * Node for file paths. We read the .wasm from node_modules and pass the
 * compiled module to init(). The browser build does not need this.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { pathToFileURL } = require('url');
const sharp = require('sharp');
const Pica = require('pica');

const APP = path.join(__dirname, '..');
const PROFILE = 512;
const THUMB = 128;
const PROFILE_QUALITIES = [60, 70, 80];
const THUMB_QUALITIES = [60, 70];
const GAP = 16;
const BG = '#f4f1ec';

function parseArgs(argv) {
  const args = { in: path.join(__dirname, 'photo-samples'), out: path.join(os.tmpdir(), 'photo-quality') };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--in') args.in = path.resolve(argv[(i += 1)]);
    else if (argv[i] === '--out') args.out = path.resolve(argv[(i += 1)]);
    else if (argv[i] === '--help' || argv[i] === '-h') {
      console.log('node scripts/photo-quality.js [--in <folder>] [--out <folder>]');
      process.exit(0);
    }
  }
  return args;
}

async function importFromApp(specifier) {
  const resolved = require.resolve(specifier, { paths: [APP] });
  return import(pathToFileURL(resolved).href);
}

async function compileWasm(relative) {
  const file = path.join(APP, 'node_modules', relative);
  return WebAssembly.compile(fs.readFileSync(file));
}

/** Load the jsquash WebP encoder and decoder and thumbhash in Node. */
async function loadCodecs() {
  const encodeMod = await importFromApp('@jsquash/webp/encode.js');
  const decodeMod = await importFromApp('@jsquash/webp/decode.js');
  const { simd } = await import('wasm-feature-detect');
  // encode.js picks the SIMD build when the runtime supports it, so the .wasm
  // we hand over must match that choice.
  const useSimd = await simd();
  await encodeMod.init(
    await compileWasm(`@jsquash/webp/codec/enc/${useSimd ? 'webp_enc_simd.wasm' : 'webp_enc.wasm'}`),
  );
  await decodeMod.init(await compileWasm('@jsquash/webp/codec/dec/webp_dec.wasm'));
  const thumbhash = await importFromApp('thumbhash');
  return { encode: encodeMod.default, decode: decodeMod.default, thumbhash, useSimd };
}

/** Square crop: centred across, and for tall photos a bit above the middle. */
function squareCrop(width, height) {
  const side = Math.min(width, height);
  const left = Math.round((width - side) / 2);
  const top = height > width ? Math.round((height - side) * 0.3) : Math.round((height - side) / 2);
  return { left, top, width: side, height: side };
}

const pica = Pica();

async function resizeRGBA(src, from, to) {
  const out = await pica.resizeBuffer({
    src,
    width: from,
    height: from,
    toWidth: to,
    toHeight: to,
    filter: 'mks2013',
  });
  return new Uint8ClampedArray(out.buffer, out.byteOffset, out.byteLength);
}

function rawPng(rgba, width, height) {
  return sharp(Buffer.from(rgba.buffer, rgba.byteOffset, rgba.byteLength), {
    raw: { width, height, channels: 4 },
  }).png();
}

async function upscaleNearest(rgba, size, factor) {
  return rawPng(rgba, size, size)
    .resize(size * factor, size * factor, { kernel: 'nearest' })
    .toBuffer();
}

/** Flatten an RGBA tile onto the page colour inside a circle, as a list avatar would look. */
async function circle(pngBuffer, size) {
  const mask = Buffer.from(
    `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`,
  );
  const cut = await sharp(pngBuffer).resize(size, size).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: BG } })
    .composite([{ input: cut }])
    .png()
    .toBuffer();
}

/**
 * Pick the 256×256 window with the most skin-tone pixels (a rough YCbCr rule),
 * so the zoomed detail usually shows a face. It only chooses what to display.
 */
function skinWindow(rgba, size, win) {
  const skin = new Uint8Array(size * size);
  for (let i = 0; i < size * size; i += 1) {
    const r = rgba[i * 4];
    const g = rgba[i * 4 + 1];
    const b = rgba[i * 4 + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
    skin[i] = y > 40 && cb >= 77 && cb <= 127 && cr >= 133 && cr <= 173 ? 1 : 0;
  }
  let best = { left: (size - win) / 2, top: (size - win) / 2, score: -1 };
  for (let top = 0; top <= size - win; top += 32) {
    for (let left = 0; left <= size - win; left += 32) {
      let score = 0;
      for (let yy = top; yy < top + win; yy += 4) {
        for (let xx = left; xx < left + win; xx += 4) score += skin[yy * size + xx];
      }
      if (score > best.score) best = { left, top, score };
    }
  }
  return { left: best.left, top: best.top, width: win, height: win };
}

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function label(text, x, y, { size = 18, weight = 600, width = 900 } = {}) {
  const svg = `<svg width="${width}" height="${size + 10}"><text x="0" y="${size}" font-family="DejaVu Sans, Inter, sans-serif" font-size="${size}" font-weight="${weight}" fill="#222">${esc(text)}</text></svg>`;
  return { input: Buffer.from(svg), left: x, top: y };
}

const kb = (bytes) => (bytes / 1024).toFixed(1);

async function processPhoto(file, codecs, outDir) {
  const name = path.basename(file).replace(/\.[^.]+$/, '');
  const photoDir = path.join(outDir, name);
  fs.mkdirSync(photoDir, { recursive: true });

  // Decode with EXIF rotation applied, as browsers do for <img> and createImageBitmap.
  const meta = await sharp(file).metadata();
  const upright = sharp(file).rotate().toColourspace('srgb');
  const { info } = await upright.clone().raw().toBuffer({ resolveWithObject: true });
  const crop = squareCrop(info.width, info.height);
  const { data: cropData } = await upright
    .clone()
    .extract(crop)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cropRGBA = new Uint8ClampedArray(cropData.buffer, cropData.byteOffset, cropData.byteLength);

  const px512 = await resizeRGBA(cropRGBA, crop.width, PROFILE);
  const px128 = await resizeRGBA(cropRGBA, crop.width, THUMB);
  const px100 = await resizeRGBA(cropRGBA, crop.width, 100);

  const results = { name, source: `${meta.width}×${meta.height}`, orientation: meta.orientation || 1, crop, profile: {}, thumb: {} };

  async function encodeAt(pixels, size, quality) {
    const webp = new Uint8Array(await codecs.encode({ data: pixels, width: size, height: size }, { quality }));
    fs.writeFileSync(path.join(photoDir, `${size}-q${quality}.webp`), webp);
    const decoded = await codecs.decode(webp.buffer);
    return { bytes: webp.byteLength, rgba: decoded.data };
  }

  for (const q of PROFILE_QUALITIES) results.profile[q] = await encodeAt(px512, PROFILE, q);
  for (const q of THUMB_QUALITIES) results.thumb[q] = await encodeAt(px128, THUMB, q);

  // thumbhash takes at most 100×100.
  const hash = codecs.thumbhash.rgbaToThumbHash(100, 100, px100);
  const blur = codecs.thumbhash.thumbHashToRGBA(hash);
  results.thumbhash = { bytes: hash.length, base64: Buffer.from(hash).toString('base64') };
  const blurPng = await rawPng(blur.rgba, blur.w, blur.h).toBuffer();
  const blur128 = await sharp(blurPng).resize(THUMB, THUMB, { fit: 'fill', kernel: 'cubic' }).png().toBuffer();

  // ---- Contact sheet ----
  const cols = 4;
  const width = GAP + cols * (PROFILE + GAP);
  const rowA = 70; // title
  const rowB = rowA + 34; // 512 labels
  const imgB = rowB + 30;
  const rowD = imgB + PROFILE + GAP + 10; // face detail
  const imgD = rowD + 30;
  const rowC = imgD + PROFILE + GAP + 10;
  const imgC = rowC + 30;
  const height = imgC + PROFILE + GAP + 20;
  const layers = [];
  const colX = (i) => GAP + i * (PROFILE + GAP);

  layers.push(
    label(`${name}`, GAP, 12, { size: 24, weight: 700, width }),
    label(
      `stored ${results.source}, EXIF orientation ${results.orientation}; square crop ${crop.width}px at (${crop.left}, ${crop.top}) of the upright photo; resize: pica mks2013; encode: @jsquash/webp (libwebp) method 4`,
      GAP,
      44,
      { size: 15, weight: 400, width },
    ),
  );

  // Row B: original crop at 512 and the three 512 WebP versions.
  layers.push(label('Original crop, resized to 512 (no compression)', colX(0), rowB, { size: 16, width: PROFILE }));
  layers.push({ input: await rawPng(px512, PROFILE, PROFILE).toBuffer(), left: colX(0), top: imgB });
  for (const [i, q] of PROFILE_QUALITIES.entries()) {
    const r = results.profile[q];
    layers.push(label(`512 WebP q${q}: ${kb(r.bytes)} KB`, colX(i + 1), rowB, { size: 18, width: PROFILE }));
    layers.push({ input: await rawPng(r.rgba, PROFILE, PROFILE).toBuffer(), left: colX(i + 1), top: imgB });
  }

  // Row D: the face area of each 512 version at 2× (nearest neighbour), because
  // a sheet this wide is usually viewed scaled down, which hides artefacts.
  const detail = skinWindow(px512, PROFILE, 256);
  const zoom = (rgba) =>
    rawPng(rgba, PROFILE, PROFILE).extract(detail).resize(PROFILE, PROFILE, { kernel: 'nearest' }).toBuffer();
  layers.push(label('Detail (most skin-tone area), 2× zoom: no compression', colX(0), rowD, { size: 16, width: PROFILE }));
  layers.push({ input: await zoom(px512), left: colX(0), top: imgD });
  for (const [i, q] of PROFILE_QUALITIES.entries()) {
    layers.push(label(`Detail, 2× zoom: q${q}`, colX(i + 1), rowD, { size: 16, width: PROFILE }));
    layers.push({ input: await zoom(results.profile[q].rgba), left: colX(i + 1), top: imgD });
  }

  // Row C: 128 versions shown at 4× (nearest neighbour, so every pixel is visible).
  layers.push(label('128 no compression, shown 4×', colX(0), rowC, { size: 16, width: PROFILE }));
  layers.push({ input: await upscaleNearest(px128, THUMB, 4), left: colX(0), top: imgC });
  for (const [i, q] of THUMB_QUALITIES.entries()) {
    const r = results.thumb[q];
    layers.push(label(`128 WebP q${q}: ${kb(r.bytes)} KB, shown 4×`, colX(i + 1), rowC, { size: 18, width: PROFILE }));
    layers.push({ input: await upscaleNearest(r.rgba, THUMB, 4), left: colX(i + 1), top: imgC });
  }

  // Last panel: actual-size views, the circle a list would show, and the blur.
  const px = colX(3);
  layers.push(label('Actual size (as on a 2× phone at 64 pt)', px, rowC, { size: 16, width: PROFILE }));
  const cell = THUMB + 34;
  const panel = [
    ['q60', await rawPng(results.thumb[60].rgba, THUMB, THUMB).toBuffer()],
    ['q70', await rawPng(results.thumb[70].rgba, THUMB, THUMB).toBuffer()],
    [`blur ${results.thumbhash.bytes} B`, blur128],
  ];
  for (const [i, [text, png]] of panel.entries()) {
    const x = px + i * (THUMB + 40);
    layers.push(label(`${text} square`, x, imgC, { size: 13, weight: 400, width: THUMB + 40 }));
    layers.push({ input: png, left: x, top: imgC + 20 });
    layers.push(label(`${text} circle`, x, imgC + 20 + cell - 10, { size: 13, weight: 400, width: THUMB + 40 }));
    layers.push({ input: await circle(png, THUMB), left: x, top: imgC + 20 + cell + 10 });
  }
  // A mock list row: circle avatar beside a name, at the size it will be used.
  const rowY = imgC + 20 + 2 * cell + 40;
  layers.push(label('List row mock-up (q70 circle at 64 px, as on a 1× screen)', px, rowY, { size: 13, weight: 400, width: PROFILE }));
  const avatar64 = await circle(await sharp(await rawPng(results.thumb[70].rgba, THUMB, THUMB).toBuffer()).resize(64, 64, { kernel: 'lanczos3' }).png().toBuffer(), 64);
  layers.push({ input: avatar64, left: px, top: rowY + 24 });
  layers.push(label('Grandma Example', px + 78, rowY + 40, { size: 18, weight: 600, width: 300 }));

  const sheetPath = path.join(outDir, `${name}.png`);
  await sharp({ create: { width, height, channels: 4, background: '#ffffff' } })
    .composite(layers)
    .png()
    .toFile(sheetPath);
  results.sheet = sheetPath;
  return results;
}

function summaryMarkdown(rows, codecs, args) {
  const lines = [
    '# Photo quality test: summary',
    '',
    `Generated ${new Date().toISOString()} by \`app/scripts/photo-quality.js\` from \`${path.relative(APP, args.in) || args.in}\`.`,
    `Encoder: @jsquash/webp (libwebp, ${codecs.useSimd ? 'SIMD' : 'non-SIMD'} WebAssembly build), method 4. Resize: pica (mks2013). Blur: thumbhash.`,
    '',
    '| Photo | Source | 512 q60 KB | 512 q70 KB | 512 q80 KB | 128 q60 KB | 128 q70 KB | thumbhash bytes |',
    '|---|---|---:|---:|---:|---:|---:|---:|',
  ];
  for (const r of rows) {
    lines.push(
      `| ${r.name} | ${r.source}${r.orientation !== 1 ? ` (EXIF ${r.orientation})` : ''} | ${PROFILE_QUALITIES.map((q) => kb(r.profile[q].bytes)).join(' | ')} | ${THUMB_QUALITIES.map((q) => kb(r.thumb[q].bytes)).join(' | ')} | ${r.thumbhash.bytes} |`,
    );
  }
  const avg = (pick) => kb(rows.reduce((s, r) => s + pick(r), 0) / rows.length);
  lines.push(
    `| **Average** | | ${PROFILE_QUALITIES.map((q) => avg((r) => r.profile[q].bytes)).join(' | ')} | ${THUMB_QUALITIES.map((q) => avg((r) => r.thumb[q].bytes)).join(' | ')} | |`,
    '',
    'Targets from the plan: 512 profile about 25–50 KB, 128 list thumb about 3–5 KB.',
    '',
  );
  return lines.join('\n');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const files = fs
    .readdirSync(args.in)
    .filter((f) => /\.(jpe?g|png)$/i.test(f))
    .sort()
    .map((f) => path.join(args.in, f));
  if (!files.length) {
    console.error(`No JPEG or PNG files in ${args.in}`);
    process.exit(1);
  }
  fs.mkdirSync(args.out, { recursive: true });
  const codecs = await loadCodecs();
  const rows = [];
  for (const file of files) {
    const r = await processPhoto(file, codecs, args.out);
    rows.push(r);
    console.log(
      `${r.name}: 512 ${PROFILE_QUALITIES.map((q) => `q${q} ${kb(r.profile[q].bytes)} KB`).join(', ')}; 128 ${THUMB_QUALITIES.map((q) => `q${q} ${kb(r.thumb[q].bytes)} KB`).join(', ')}; thumbhash ${r.thumbhash.bytes} B`,
    );
  }
  const summary = summaryMarkdown(rows, codecs, args);
  fs.writeFileSync(path.join(args.out, 'summary.md'), summary);
  console.log(`\nSheets and summary.md written to ${args.out}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

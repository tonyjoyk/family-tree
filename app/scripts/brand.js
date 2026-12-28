#!/usr/bin/env node
/**
 * The Veedu brand kit: makes every logo, icon and link-preview file the app uses from the files in
 * brand/ (see brand/README.md and design/brand/PLAN.md).
 *
 *   npm run brand                                   (from app/)
 *   npm run brand -- --capture http://127.0.0.1:8804  also photographs the real top bar from a LOCAL
 *                                                   server (brand/review/topbar-375.png) for the sheet
 *
 * Reads brand/brand.json and writes:
 *   brand/sharing/veedu-preview-1200x630.png  (only when brand.json says preview.generate: true)
 *   app/public/og-image.png, apple-touch-icon.png, icons/icon-192.png, icon-512.png, maskable-512.png,
 *   favicon.svg, icons/favicon-16.png, favicon-32.png, favicon-48.png
 *   app/assets/images/icon.png, favicon.png, splash-icon.png, android-icon-*.png
 *   app/public/index.html (icon links and link-preview tags between the brand markers)
 *   app/public/manifest.json (name, description), app/app.json (name, description, adaptive icon colour)
 *   app/src/beta/ui/brand.ts (the top-bar artwork)
 *   brand/preview-sheet.png (every placement at real size, for review)
 *
 * Idempotent: a file is only rewritten when its bytes change. Uses the Playwright Chromium that is
 * already installed; it downloads nothing and adds no packages.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  const globalRoot = require('child_process').execSync('npm root -g').toString().trim();
  ({ chromium } = require(path.join(globalRoot, 'playwright')));
}

const app = path.join(__dirname, '..');
const repo = path.join(app, '..');
const brandDir = path.join(repo, 'brand');
const cfg = JSON.parse(fs.readFileSync(path.join(brandDir, 'brand.json'), 'utf8'));
const B = (rel) => path.join(brandDir, rel);
const A = (rel) => path.join(app, rel);
const readText = (p) => fs.readFileSync(p, 'utf8');
const dataUri = (buf, type) => `data:${type};base64,${Buffer.from(buf).toString('base64')}`;
const svgData = (p) => dataUri(fs.readFileSync(p), 'image/svg+xml');
const pngData = (p) => dataUri(fs.readFileSync(p), 'image/png');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const changed = [];
function write(dest, data) {
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data);
  if (fs.existsSync(dest) && fs.readFileSync(dest).equals(buf)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  changed.push(path.relative(repo, dest));
}

/** Width and height from a PNG's IHDR chunk. */
function pngSize(file) {
  const b = fs.readFileSync(file);
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

/** viewBox width and height of an SVG file. */
function svgBox(file) {
  const m = readText(file).match(/viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/);
  if (!m) throw new Error(`${file}: no viewBox`);
  return { width: Number(m[1]), height: Number(m[2]) };
}

// Hanken Grotesk (the UI font) for the preview text and the sheet, from the design folder.
const fontDir = path.join(repo, 'design', 'veedu', 'fonts');
const fontCss = [400, 500, 600, 700]
  .map((w) => `@font-face{font-family:Hanken;font-weight:${w};src:url(${dataUri(fs.readFileSync(path.join(fontDir, `hanken-grotesk-latin-${w}-normal.woff2`)), 'font/woff2')}) format('woff2')}`)
  .join('');

let browser;
async function render(html, width, height, { transparent = false, scale = 1 } = {}) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.setContent(`<!doctype html><html><head><style>${fontCss}html,body{margin:0;padding:0;background:${transparent ? 'transparent' : '#fff'}}*{box-sizing:border-box}</style></head><body>${html}</body></html>`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => (i.complete ? null : new Promise((r) => (i.onload = i.onerror = r)))));
  });
  const buf = await page.screenshot({ omitBackground: transparent, clip: { x: 0, y: 0, width, height } });
  await page.close();
  return buf;
}

/** An SVG file drawn into a square (or w x h box), optionally inset on a background colour. */
function svgBoxHtml(file, w, h, { inner = 1, background = 'transparent' } = {}) {
  return `<div style="width:${w}px;height:${h}px;background:${background};display:flex;align-items:center;justify-content:center">
    <img src="${svgData(file)}" style="width:${w * inner}px;height:${h * inner}px;display:block"></div>`;
}
const renderSvg = (file, w, h = w, o = {}) => render(svgBoxHtml(file, w, h, o), w, h, { transparent: !o.background || o.background === 'transparent' });

// ------------------------------------------------------------------ 1. link preview (1200 x 630)
async function makePreview() {
  const dest = B(cfg.files.preview);
  if (!cfg.preview?.generate && fs.existsSync(dest)) return;
  const lockup = B(cfg.files.lockup);
  const box = svgBox(lockup);
  // Everything sits inside the central 630 x 630 square, so a square crop still shows the whole lockup.
  const lw = 540;
  const lh = Math.round((lw * box.height) / box.width);
  const html = `<div style="width:1200px;height:630px;background:${cfg.colours.previewBackground};display:flex;align-items:center;justify-content:center">
    <div style="width:600px;display:flex;flex-direction:column;align-items:center;gap:30px">
      <img src="${svgData(lockup)}" style="width:${lw}px;height:${lh}px;display:block" alt="">
      <div style="font-family:Hanken;font-weight:500;font-size:36px;line-height:46px;color:${cfg.colours.previewText};text-align:center;text-wrap:balance;letter-spacing:-0.2px">${esc(cfg.tagline)}</div>
    </div></div>`;
  const png = await render(html, 1200, 630);
  if (png.length > 300 * 1024) throw new Error(`preview image is ${Math.round(png.length / 1024)} KB; keep it under 300 KB`);
  write(dest, png);
}

// ------------------------------------------------------------------ 2. icons
async function makeIcons() {
  const tile = B(cfg.files.appIcon);
  const fg = B(cfg.files.adaptiveForeground);
  const mark = B(cfg.files.mark);
  const bg = cfg.colours.iconTile;

  // Full-square app icon: phones round the corners themselves.
  for (const [rel, size] of [
    ['public/apple-touch-icon.png', 180],
    ['public/icons/icon-192.png', 192],
    ['public/icons/icon-512.png', 512],
    ['assets/images/icon.png', 1024],
  ]) write(A(rel), await renderSvg(tile, size));

  // Maskable / adaptive: the white foreground (mark inside the middle 66%) on the plain tile colour.
  write(A('public/icons/maskable-512.png'), await renderSvg(fg, 512, 512, { background: bg }));
  write(A('assets/images/android-icon-foreground.png'), await renderSvg(fg, 512));
  write(A('assets/images/android-icon-monochrome.png'), await renderSvg(fg, 432));
  write(A('assets/images/android-icon-background.png'), await render(`<div style="width:512px;height:512px;background:${bg}"></div>`, 512, 512));

  // Splash: the colour mark on the white splash screen.
  write(A('assets/images/splash-icon.png'), await renderSvg(mark, 512));

  // Favicons: the deep-teal micro-mark. Use the supplied pixel-checked PNGs where there is one.
  const fav = B(cfg.files.favicon);
  write(A('public/favicon.svg'), fs.readFileSync(fav));
  for (const size of [16, 32, 48]) {
    const given = cfg.files.faviconPng?.[size] && B(cfg.files.faviconPng[size]);
    const png = given && fs.existsSync(given) && pngSize(given).width === size ? fs.readFileSync(given) : await renderSvg(fav, size);
    write(A(`public/icons/favicon-${size}.png`), png);
    if (size === 48) write(A('assets/images/favicon.png'), png); // Expo builds /favicon.ico from this one
  }

  // The link preview, served at /og-image.png.
  write(A('public/og-image.png'), fs.readFileSync(B(cfg.files.preview)));
}

// ------------------------------------------------------------------ 3. text files
const MARK_START = '<!-- brand:start (written by npm run brand from brand/brand.json; do not edit by hand) -->';
const MARK_END = '<!-- brand:end -->';

function headBlock() {
  const site = cfg.siteUrl.replace(/\/$/, '');
  const og = pngSize(A('public/og-image.png'));
  const lines = [
    MARK_START,
    `<meta name="description" content="${esc(cfg.description)}" />`,
    `<link rel="icon" type="image/svg+xml" href="/favicon.svg" />`,
    `<link rel="icon" type="image/png" sizes="32x32" href="/icons/favicon-32.png" />`,
    `<link rel="icon" type="image/png" sizes="16x16" href="/icons/favicon-16.png" />`,
    `<link rel="icon" type="image/png" sizes="48x48" href="/icons/favicon-48.png" />`,
    `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`,
    // Link preview: the same card for every link, so no family name, photo or tree key is ever shown.
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(cfg.name)}" />`,
    `<meta property="og:title" content="${esc(cfg.name)}" />`,
    `<meta property="og:description" content="${esc(cfg.description)}" />`,
    `<meta property="og:image" content="${site}/og-image.png" />`,
    `<meta property="og:image:type" content="image/png" />`,
    `<meta property="og:image:width" content="${og.width}" />`,
    `<meta property="og:image:height" content="${og.height}" />`,
    `<meta property="og:image:alt" content="${esc(`${cfg.name}: ${cfg.tagline}`)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(cfg.name)}" />`,
    `<meta name="twitter:description" content="${esc(cfg.description)}" />`,
    `<meta name="twitter:image" content="${site}/og-image.png" />`,
    MARK_END,
  ];
  return lines.map((l) => `    ${l}`).join('\n');
}

function updateIndexHtml() {
  const file = A('public/index.html');
  let html = readText(file);
  const block = headBlock();
  if (html.includes(MARK_START)) {
    const re = new RegExp(`[ \\t]*${MARK_START.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?${MARK_END}`);
    html = html.replace(re, block);
  } else {
    // First run: drop the old icon links and put the block after the manifest link.
    html = html.replace(/[ \t]*<link rel="apple-touch-icon"[^>]*>\n/g, '').replace(/[ \t]*<link rel="icon"[^>]*>\n/g, '');
    html = html.replace(/([ \t]*<link rel="manifest"[^>]*>\n)/, `$1${block}\n`);
    if (!html.includes(MARK_START)) throw new Error('index.html: no <link rel="manifest"> to put the brand block after');
  }
  write(file, html);
}

function updateManifest() {
  const file = A('public/manifest.json');
  const m = JSON.parse(readText(file));
  m.name = cfg.name;
  m.short_name = cfg.shortName || cfg.name;
  m.description = cfg.description;
  // theme_color and background_color stay white: the app is a white room (design/veedu/DESIGN.md).
  const icons = m.icons.map((i) => `    ${JSON.stringify(i).replace(/":/g, '": ').replace(/,"/g, ', "').replace(/^\{/, '{ ').replace(/\}$/, ' }')}`).join(',\n');
  const { icons: _icons, ...rest } = m;
  const head = JSON.stringify(rest, null, 2).replace(/\n\}$/, '');
  write(file, `${head},\n  "icons": [\n${icons}\n  ]\n}\n`);
}

function updateAppJson() {
  const file = A('app.json');
  let s = readText(file);
  s = s.replace(/("name":\s*")[^"]*(")/g, `$1${cfg.name}$2`);
  s = s.replace(/("shortName":\s*")[^"]*(")/, `$1${cfg.shortName || cfg.name}$2`);
  s = s.replace(/("description":\s*")[^"]*(")/, `$1${cfg.description}$2`);
  s = s.replace(/("adaptiveIcon":\s*\{\s*"backgroundColor":\s*")#[0-9A-Fa-f]{6}(")/, `$1${cfg.colours.iconTile}$2`);
  JSON.parse(s);
  write(file, s);
}

function writeBrandModule() {
  const show = cfg.topBar?.show === 'mark' ? 'mark' : 'lockup';
  const file = B(cfg.files[show]);
  const box = svgBox(file);
  const height = cfg.topBar?.height || 28;
  const width = Math.round((height * box.width) / box.height);
  const svg = readText(file).trim();
  const src = `// Written by \`npm run brand\` (app/scripts/brand.js) from brand/brand.json. Do not edit by hand.
// ${cfg.version}: ${cfg.status}.

/** The top-bar artwork: the ${show} file ${cfg.files[show]}, drawn ${width} x ${height}. */
export const BRAND_TOP_BAR = {
  svg: ${JSON.stringify(svg)},
  width: ${width},
  height: ${height},
} as const;

export const BRAND_NAME = ${JSON.stringify(cfg.name)};
`;
  write(A('src/beta/ui/brand.ts'), src);
  return { svg, width, height };
}

// ------------------------------------------------------------------ 4. real top bar (optional)
async function captureTopBar(base) {
  if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/?$/.test(base)) throw new Error('--capture takes a local server only (http://127.0.0.1:PORT)');
  base = base.replace(/\/$/, '');
  const r = await fetch(`${base}/api/trees`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Kokkad', familyName: 'Kokkad' }) });
  if (r.status !== 201) throw new Error(`capture: create tree ${r.status}`);
  const t = await r.json();
  try {
    for (const scale of [1, 2]) {
      const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: scale });
      const page = await ctx.newPage();
      await page.goto(`${base}/t/${t.key}`);
      await page.getByText('Kokkad family tree').first().waitFor({ timeout: 20_000 });
      await page.waitForTimeout(500);
      write(B(`review/topbar-375${scale === 2 ? '@2x' : ''}.png`), await page.screenshot({ clip: { x: 0, y: 0, width: 375, height: 56 } }));
      await ctx.close();
    }
  } finally {
    await fetch(`${base}/api/trees/${t.key}`, { method: 'DELETE', headers: { authorization: `Bearer ${t.adminToken}` } });
  }
}

// ------------------------------------------------------------------ 5. preview sheet
const SHARE_ICON = '<path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>';

function topBarMock(top) {
  return `<div style="position:relative;width:375px;height:56px;background:#fff;font-family:Hanken">
    <div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><img src="data:image/svg+xml;utf8,${encodeURIComponent(top.svg)}" style="width:${top.width}px;height:${top.height}px"></div>
    <div style="position:absolute;right:8px;top:4px;height:48px;display:flex;align-items:center;gap:6px;padding:0 12px;font-weight:600;font-size:17px;color:#111">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${SHARE_ICON}</svg>Share</div></div>`;
}

function waChat(dark, previewUri) {
  const c = dark
    ? { bg: '#0B141A', bubble: '#005C4B', card: '#025144', ink: '#E9EDEF', muted: '#AEBAC1', link: '#53BDEB', bar: '#1F2C34' }
    : { bg: '#EFEAE2', bubble: '#D9FDD3', card: '#CFF2C8', ink: '#111B21', muted: '#667781', link: '#027EB5', bar: '#F0F2F5' };
  const msg = 'Join our family tree on Veedu. Open this link to see the Kokkad family and add the people you know:';
  return `<div style="width:375px;background:${c.bg};font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;padding-bottom:14px">
    <div style="height:52px;background:${c.bar};display:flex;align-items:center;padding:0 14px;gap:10px;color:${c.ink};font-weight:600;font-size:16px">
      <div style="width:34px;height:34px;border-radius:50%;background:#9AA5AB"></div>Family</div>
    <div style="display:flex;justify-content:flex-end;padding:14px 10px 0">
      <div style="width:300px;background:${c.bubble};border-radius:8px;padding:4px;color:${c.ink};font-size:14.5px;line-height:19px">
        <div style="background:${c.card};border-radius:6px;overflow:hidden">
          <img src="${previewUri}" style="display:block;width:292px;height:${Math.round((292 * 630) / 1200)}px;object-fit:cover">
          <div style="padding:7px 9px 9px"><div style="font-weight:600">${esc(cfg.name)}</div>
            <div style="color:${c.muted};font-size:13px;line-height:17px">${esc(cfg.description)}</div>
            <div style="color:${c.muted};font-size:12.5px;margin-top:2px">${new URL(cfg.siteUrl).host}</div></div></div>
        <div style="padding:6px 5px 2px">${esc(msg)} <span style="color:${c.link}">${cfg.siteUrl.replace(/\/$/, '')}/t/xxxxxxxx</span></div>
        <div style="text-align:right;color:${c.muted};font-size:11px;padding:0 5px">9:41</div></div></div>
    <div style="display:flex;justify-content:flex-end;padding:10px 10px 0">
      <div style="width:300px;background:${c.bubble};border-radius:8px;padding:4px;color:${c.ink};font-size:14.5px;line-height:19px">
        <div style="background:${c.card};border-radius:6px;overflow:hidden;display:flex">
          <img src="${previewUri}" style="display:block;width:84px;height:84px;object-fit:cover;flex-shrink:0">
          <div style="padding:7px 9px"><div style="font-weight:600">${esc(cfg.name)}</div>
            <div style="color:${c.muted};font-size:13px;line-height:17px">${esc(cfg.description)}</div>
            <div style="color:${c.muted};font-size:12.5px">${new URL(cfg.siteUrl).host}</div></div></div>
        <div style="padding:6px 5px 2px"><span style="color:${c.link}">${cfg.siteUrl.replace(/\/$/, '')}/t/xxxxxxxx</span></div></div></div>
  </div>`;
}

function homeScreen(kind, dark, iconUri, maskUri) {
  const wall = dark
    ? kind === 'ios' ? 'linear-gradient(160deg,#1c2541,#0b0c10)' : 'linear-gradient(160deg,#202124,#000)'
    : kind === 'ios' ? 'linear-gradient(160deg,#6f9cc9,#d9a98a)' : 'linear-gradient(160deg,#e8eef3,#d8e6dd)';
  const label = dark || kind === 'ios' ? '#fff' : '#202124';
  const shadow = kind === 'ios' ? 'text-shadow:0 1px 2px rgba(0,0,0,.35);' : dark ? '' : '';
  const size = kind === 'ios' ? 60 : 52;
  const shape = kind === 'ios' ? `border-radius:${Math.round(size * 0.2237)}px` : 'border-radius:50%';
  const generic = [
    ['Camera', dark ? '#3A3A3C' : '#8E8E93', '<circle cx="12" cy="13" r="4.5"/><rect x="3" y="6.5" width="18" height="13" rx="3"/>'],
    ['Notes', '#F5B400', '<path d="M7 8h10M7 12h10M7 16h6"/>'],
    ['Clock', dark ? '#1C1C1E' : '#2C2C2E', '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>'],
  ];
  const tile = (name, inner) => `<div style="width:76px;display:flex;flex-direction:column;align-items:center;gap:5px">
      <div style="width:${size}px;height:${size}px;${shape};overflow:hidden">${inner}</div>
      <div style="font-family:-apple-system,Roboto,Helvetica,Arial,sans-serif;font-size:${kind === 'ios' ? 12 : 12.5}px;color:${label};${shadow}">${name}</div></div>`;
  const tiles = generic.map(([n, col, g]) => tile(n, `<div style="width:100%;height:100%;background:${col};display:flex;align-items:center;justify-content:center"><svg width="${size * 0.55}" height="${size * 0.55}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${g}</svg></div>`));
  const veedu = tile(cfg.shortName || cfg.name, `<img src="${kind === 'ios' ? iconUri : maskUri}" style="width:100%;height:100%;display:block">`);
  return `<div style="width:375px;height:150px;background:${wall};display:flex;align-items:center;justify-content:space-evenly;padding:0 8px">${tiles.join('')}${veedu}</div>`;
}

function browserTab(dark, favUri, size) {
  const c = dark ? { strip: '#202124', tab: '#35363A', ink: '#E8EAED', bar: '#35363A' } : { strip: '#DEE1E6', tab: '#FFFFFF', ink: '#202124', bar: '#FFFFFF' };
  return `<div style="width:375px;background:${c.strip};padding-top:8px;font-family:Roboto,Segoe UI,Helvetica,Arial,sans-serif">
    <div style="display:flex;align-items:flex-end;padding-left:8px"><div style="width:240px;height:34px;background:${c.tab};border-radius:8px 8px 0 0;display:flex;align-items:center;gap:8px;padding:0 12px;color:${c.ink};font-size:12.5px">
      <img src="${favUri}" style="width:${size}px;height:${size}px;display:block;image-rendering:auto">${esc(cfg.name)}<span style="margin-left:auto;opacity:.6">×</span></div></div>
    <div style="height:36px;background:${c.bar};display:flex;align-items:center;padding:0 12px;color:${c.ink};opacity:.75;font-size:13px">${new URL(cfg.siteUrl).host}</div></div>`;
}

async function makeSheet(top) {
  const previewUri = pngData(B(cfg.files.preview));
  const iconUri = pngData(A('public/apple-touch-icon.png'));
  const maskUri = pngData(A('public/icons/maskable-512.png'));
  const fav16 = pngData(A('public/icons/favicon-16.png'));
  const fav32 = pngData(A('public/icons/favicon-32.png'));
  const realTop = fs.existsSync(B('review/topbar-375.png')) ? pngData(B('review/topbar-375.png')) : null;
  const newTop = realTop ? `<img src="${realTop}" style="display:block;width:375px;height:56px">` : topBarMock(top);
  const oldTop = fs.existsSync(B('previous/topbar-375.png')) ? `<img src="${pngData(B('previous/topbar-375.png'))}" style="display:block;width:375px;height:56px">` : '<div style="width:375px;height:56px;color:#999">(no previous top bar)</div>';
  const oldIcon = fs.existsSync(B('previous/app-icon.svg')) ? svgData(B('previous/app-icon.svg')) : null;
  const frame = (inner) => `<div style="border:1px solid #D9DCE1;display:inline-block;line-height:0">${inner}</div>`;
  const label = (t) => `<div style="font:600 15px/20px Hanken;color:#222;margin:0 0 8px">${t}</div>`;
  const note = (t) => `<div style="font:400 13px/18px Hanken;color:#565A62;margin:6px 0 0;max-width:375px">${t}</div>`;
  const col = (inner) => `<div style="display:flex;flex-direction:column;gap:22px">${inner}</div>`;
  const cell = (title, inner, n = '') => `<div>${label(title)}${frame(inner)}${n ? note(n) : ''}</div>`;
  const W = 1700;
  const html = `<div style="width:${W}px;padding:36px 40px 44px;font-family:Hanken;color:#222;background:#fff">
    <div style="display:flex;align-items:baseline;gap:16px;margin-bottom:6px"><div style="font:700 26px/32px Hanken">Veedu brand preview</div>
      <div style="font:500 15px/20px Hanken;color:#565A62">${esc(cfg.version)} · ${esc(cfg.status)} · every placement at real size (1 CSS px = 1 px)</div></div>
    <div style="height:1px;background:#E3E5E8;margin:14px 0 26px"></div>
    <div style="display:flex;gap:36px;align-items:flex-start">
      ${col(cell('WhatsApp link preview, light', waChat(false, previewUri), 'Large card, then the small square crop WhatsApp uses for some links. Same card for every tree: no names, photos or tree key.') + cell('WhatsApp, dark', waChat(true, previewUri)))}
      ${col(cell('iPhone home screen, light', homeScreen('ios', false, iconUri, maskUri)) + cell('iPhone home screen, dark', homeScreen('ios', true, iconUri, maskUri)) + cell('Android home screen, light (round mask)', homeScreen('android', false, iconUri, maskUri)) + cell('Android home screen, dark', homeScreen('android', true, iconUri, maskUri)))}
      ${col(
        cell('Browser tab, favicon 16 px', browserTab(false, fav16, 16)) +
          cell('Browser tab, dark, favicon 16 px', browserTab(true, fav16, 16), 'Deep-teal micro-mark is made for light backgrounds; on a dark tab strip it is faint.') +
          cell('Favicon 32 px (high-density screens)', `<div style="padding:12px 16px;background:#fff;display:flex;gap:18px;align-items:center"><img src="${fav32}" style="width:32px;height:32px"><img src="${fav16}" style="width:16px;height:16px"><span style="font:500 13px Hanken;color:#565A62">32 and 16 px files</span></div>`) +
          cell(`App top bar at 375 px${realTop ? ' (captured from the local app)' : ' (mock)'}`, newTop) +
          cell('Link preview image, 1200 × 630 shown at half size', `<div style="position:relative;width:600px;height:315px"><img src="${previewUri}" style="display:block;width:600px;height:315px"><div style="position:absolute;left:142px;top:0;width:315px;height:315px;outline:1px dashed #E0567A"></div></div>`, 'Dashed square: the centre crop. The whole lockup stays inside it.')
      )}
    </div>
    <div style="height:1px;background:#E3E5E8;margin:30px 0 22px"></div>
    ${label('Old and new, side by side')}
    <div style="display:flex;gap:48px;align-items:center">
      <div style="display:flex;flex-direction:column;gap:10px"><div style="font:500 13px Hanken;color:#565A62">Before</div>${frame(oldTop)}
        <div style="display:flex;gap:14px;align-items:center">${oldIcon ? `<img src="${oldIcon}" style="width:60px;height:60px;border-radius:13px"><img src="${oldIcon}" style="width:16px;height:16px">` : ''}</div></div>
      <div style="display:flex;flex-direction:column;gap:10px"><div style="font:500 13px Hanken;color:#565A62">After</div>${frame(newTop)}
        <div style="display:flex;gap:14px;align-items:center"><img src="${iconUri}" style="width:60px;height:60px;border-radius:13px"><img src="${fav16}" style="width:16px;height:16px"></div></div>
    </div></div>`;
  // Measure the height, then render at exactly that size.
  const page = await browser.newPage({ viewport: { width: W, height: 800 } });
  await page.setContent(`<!doctype html><html><head><style>${fontCss}body{margin:0}*{box-sizing:border-box}</style></head><body>${html}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  const h = await page.evaluate(() => Math.ceil(document.body.firstElementChild.getBoundingClientRect().height));
  await page.close();
  write(B('preview-sheet.png'), await render(html, W, h));
}

// ------------------------------------------------------------------ run
(async () => {
  const args = process.argv.slice(2);
  const capture = args.includes('--capture') ? args[args.indexOf('--capture') + 1] : null;
  for (const rel of [cfg.files.mark, cfg.files.lockup, cfg.files.appIcon, cfg.files.adaptiveForeground, cfg.files.favicon]) {
    if (!fs.existsSync(B(rel))) throw new Error(`brand/${rel} is missing (named in brand/brand.json)`);
  }
  browser = await chromium.launch();
  try {
    await makePreview();
    await makeIcons();
    updateIndexHtml();
    updateManifest();
    updateAppJson();
    const top = writeBrandModule();
    if (capture) await captureTopBar(capture);
    await makeSheet(top);
  } finally {
    await browser.close();
  }
  const hash = crypto.createHash('sha256').update(fs.readFileSync(A('public/og-image.png'))).digest('hex').slice(0, 8);
  console.log(changed.length ? `Updated ${changed.length} file(s):\n  ${changed.join('\n  ')}` : 'Brand files already up to date.');
  console.log(`Link preview image ${hash}; review brand/preview-sheet.png before deploying.`);
})().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});

import createPica from 'pica';
import { rgbaToThumbHash } from 'thumbhash';

import { WEBP_VERSION } from './webpVersion';

/**
 * The photo pipeline, in the browser (photos-architecture.md section 5). Loaded only with the
 * cropper. The original photo never leaves the phone: we upload a 512 (or smaller) square and a 128
 * square, both re-encoded as plain WebP, which drops GPS location and device details.
 *
 * 1. Decode with the photo's rotation applied; shrink to 2,048 px on the long side (iPhones fail on
 *    very large canvases).
 * 2. Crop the square the person chose, on white.
 * 3. Resize with pica to the profile side and 128.
 * 4. Encode WebP at quality 70 (Step 3 quality test) with Google's libwebp encoder, served from
 *    /wasm/webp/<version>/ and loaded with the browser's own import(), never bundled.
 * 5. Make the thumbhash blur preview from the small image.
 */

export const QUALITY = 70;
const MAX_DECODE = 2048;
const PROFILE_MAX = 512;
const THUMB = 128;
/** The server's caps (api/_lib/limits.ts): try a lower quality before giving up. */
const PROFILE_MAX_BYTES = 200 * 1024;
const THUMB_MAX_BYTES = 20 * 1024;

export interface PreparedPhoto {
  id: string;
  hash: string;
  w: number;
  photo: Blob;
  thumb: Blob;
}

export interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

type Encoder = { encode(data: Uint8ClampedArray, w: number, h: number, opts: Record<string, number>): Uint8Array | null };

/** The browser's own import(), out of the bundler's sight: the encoder is a file on our site. */
const nativeImport = new Function('u', 'return import(u)') as (u: string) => Promise<Record<string, unknown>>;

/** WebAssembly SIMD (from wasm-feature-detect): the faster build where the phone has it. */
const SIMD_PROBE = new Uint8Array([0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11]);
function simd(): boolean {
  try {
    return WebAssembly.validate(SIMD_PROBE);
  } catch {
    return false;
  }
}

let encoder: Promise<{ module: Encoder; defaults: Record<string, number> }> | null = null;

/** Starts loading the encoder (about 350 KB). Called when the cropper opens, so it is ready by "Use this photo". */
export function loadEncoder() {
  encoder ??= (async () => {
    // A folder per encoder version: the files are cached for a year, so an upgrade gets new addresses.
    const base = `${window.location.origin}/wasm/webp/${WEBP_VERSION}/`;
    const [codec, meta] = await Promise.all([nativeImport(`${base}${simd() ? 'webp_enc_simd.js' : 'webp_enc.js'}`), nativeImport(`${base}meta.js`)]);
    const factory = codec.default as (opts: object) => Promise<Encoder>;
    const module = await factory({ noInitialRun: true });
    return { module, defaults: meta.defaultOptions as Record<string, number> };
  })();
  encoder.catch(() => {
    encoder = null;
  });
  return encoder;
}

async function encodeWebp(img: ImageData, maxBytes: number): Promise<Blob> {
  const { module, defaults } = await loadEncoder();
  for (const quality of [QUALITY, 60, 50]) {
    const out = module.encode(img.data, img.width, img.height, { ...defaults, quality });
    if (!out) throw new Error('encode failed');
    if (out.length <= maxBytes) return new Blob([new Uint8Array(out)], { type: 'image/webp' });
  }
  throw new Error('photo too large');
}

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function ctx2d(c: HTMLCanvasElement): CanvasRenderingContext2D {
  const g = c.getContext('2d');
  if (!g) throw new Error('no canvas');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  return g;
}

/** The picture's size from its header, without decoding all of it (an <img> decodes on paint, not on load). */
function measure(file: Blob): Promise<{ width: number; height: number } | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const done = (v: { width: number; height: number } | null) => {
      URL.revokeObjectURL(url);
      resolve(v);
    };
    img.onload = () => done(img.naturalWidth && img.naturalHeight ? { width: img.naturalWidth, height: img.naturalHeight } : null);
    img.onerror = () => done(null);
    img.src = url;
  });
}

async function decode(file: Blob): Promise<{ source: CanvasImageSource; width: number; height: number; close?: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      // Decode at the size we keep, not the camera's 12 MP: much less memory on older phones. Only the
      // long side is given, so the picture keeps its shape whichever way the phone applies the rotation.
      const size = await measure(file);
      const shrink = size && Math.max(size.width, size.height) > MAX_DECODE;
      const resize: ImageBitmapOptions = !shrink ? {} : size.width >= size.height ? { resizeWidth: MAX_DECODE, resizeQuality: 'high' } : { resizeHeight: MAX_DECODE, resizeQuality: 'high' };
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image', ...resize });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // Fall through to <img> (older Safari).
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return { source: img, width: img.naturalWidth, height: img.naturalHeight };
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
}

/** The chosen photo as a canvas of at most 2,048 px on the long side, rotation applied. Throws if it can't be opened. */
export async function openImage(file: Blob): Promise<HTMLCanvasElement> {
  const d = await decode(file);
  if (!d.width || !d.height) throw new Error('empty image');
  const scale = Math.min(1, MAX_DECODE / Math.max(d.width, d.height));
  const c = canvas(Math.max(1, Math.round(d.width * scale)), Math.max(1, Math.round(d.height * scale)));
  ctx2d(c).drawImage(d.source, 0, 0, c.width, c.height);
  d.close?.();
  return c;
}

/** A photo id: 22 characters from 16 random bytes (base64url). */
export function newPhotoId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

let pica: ReturnType<typeof createPica> | null = null;

/** Crop, resize, encode and hash. `area` is in the canvas's pixels (react-easy-crop's croppedAreaPixels). */
export async function preparePhoto(src: HTMLCanvasElement, area: Area): Promise<PreparedPhoto> {
  pica ??= createPica({ features: ['js', 'wasm'] });
  const side = Math.max(1, Math.round(Math.min(area.width, area.height)));
  // Small crops are not enlarged past what they hold, but never below the list size.
  const w = Math.max(THUMB, Math.min(PROFILE_MAX, side));
  const crop = canvas(side, side);
  const g = ctx2d(crop);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, side, side);
  g.drawImage(src, Math.round(area.x), Math.round(area.y), side, side, 0, 0, side, side);

  const profile = side === w ? crop : await pica.resize(crop, canvas(w, w));
  const small = await pica.resize(crop, canvas(THUMB, THUMB));
  const [photo, thumb] = await Promise.all([
    encodeWebp(ctx2d(profile).getImageData(0, 0, w, w), PROFILE_MAX_BYTES),
    encodeWebp(ctx2d(small).getImageData(0, 0, THUMB, THUMB), THUMB_MAX_BYTES),
  ]);

  // thumbhash takes at most 100 × 100.
  const tiny = canvas(64, 64);
  ctx2d(tiny).drawImage(small, 0, 0, 64, 64);
  const rgba = ctx2d(tiny).getImageData(0, 0, 64, 64).data;
  const hashBytes = rgbaToThumbHash(64, 64, rgba);
  const hash = btoa(String.fromCharCode(...hashBytes));
  return { id: newPhotoId(), hash, w, photo, thumb };
}

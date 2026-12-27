#!/usr/bin/env node
/**
 * Copies the WebP encoder (@jsquash/webp: Google's libwebp as WebAssembly, Apache-2.0) into
 * public/wasm/webp/, so the site serves it itself, with no CDN (photos-architecture.md section 5).
 * The app loads it with the browser's own import() only when someone opens the photo cropper, so
 * the encoder never enters the app bundle. The copies are committed, so every build has them; run
 * this again after upgrading @jsquash/webp:
 *
 *   node scripts/copy-wasm.js
 */
const fs = require('fs');
const path = require('path');

const app = path.join(__dirname, '..');
const from = path.join(app, 'node_modules', '@jsquash', 'webp');
const to = path.join(app, 'public', 'wasm', 'webp');
const files = ['meta.js', 'codec/enc/webp_enc.js', 'codec/enc/webp_enc.wasm', 'codec/enc/webp_enc_simd.js', 'codec/enc/webp_enc_simd.wasm', 'LICENSE'];

fs.rmSync(to, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
for (const f of files) fs.copyFileSync(path.join(from, f), path.join(to, path.basename(f)));
const version = JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8')).version;
fs.writeFileSync(path.join(to, 'VERSION'), `@jsquash/webp ${version}\n`);
console.log(`Copied @jsquash/webp ${version} to ${path.relative(app, to)}`);

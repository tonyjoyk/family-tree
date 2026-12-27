#!/usr/bin/env node
/**
 * Copies the WebP encoder (@jsquash/webp: Google's libwebp as WebAssembly, Apache-2.0) into
 * public/wasm/webp/<version>/, so the site serves it itself, with no CDN (photos-architecture.md
 * section 5). The version is in the path because the files are cached for a year (vercel.json), and
 * src/beta/photo/webpVersion.ts is written with it, so the app asks for the files it was built with.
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
const version = JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8')).version;
const root = path.join(app, 'public', 'wasm', 'webp');
const to = path.join(root, version);
const files = ['meta.js', 'codec/enc/webp_enc.js', 'codec/enc/webp_enc.wasm', 'codec/enc/webp_enc_simd.js', 'codec/enc/webp_enc_simd.wasm', 'LICENSE'];

fs.rmSync(root, { recursive: true, force: true });
fs.mkdirSync(to, { recursive: true });
for (const f of files) fs.copyFileSync(path.join(from, f), path.join(to, path.basename(f)));
fs.writeFileSync(path.join(to, 'VERSION'), `@jsquash/webp ${version}\n`);
fs.writeFileSync(
  path.join(app, 'src', 'beta', 'photo', 'webpVersion.ts'),
  `// Written by scripts/copy-wasm.js: the folder under /wasm/webp/ that holds the encoder. Do not edit by hand.\nexport const WEBP_VERSION = '${version}';\n`,
);
console.log(`Copied @jsquash/webp ${version} to ${path.relative(app, to)}`);

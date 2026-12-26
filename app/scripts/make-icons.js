#!/usr/bin/env node
/**
 * Renders the Veedu app icon (design/veedu/assets/app-icon.svg) to the PNGs
 * the web build needs: favicon, Apple touch icon and the PWA icons.
 *   node scripts/make-icons.js
 * Uses the Playwright that is already installed; it downloads nothing.
 */
const fs = require('fs');
const path = require('path');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  const globalRoot = require('child_process').execSync('npm root -g').toString().trim();
  ({ chromium } = require(path.join(globalRoot, 'playwright')));
}

const root = path.join(__dirname, '..');
const svg = fs.readFileSync(path.join(root, '..', 'design', 'veedu', 'assets', 'app-icon.svg'), 'utf8');
const out = [
  ['public/icons/icon-192.png', 192, false],
  ['public/icons/icon-512.png', 512, false],
  ['public/icons/maskable-512.png', 512, true],
  ['public/apple-touch-icon.png', 180, false],
  ['assets/images/favicon.png', 48, false],
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [file, size, maskable] of out) {
    // Maskable icons need the artwork inside the middle 80%: pad on the icon's own ink.
    const inner = maskable ? Math.round(size * 0.8) : size;
    const html = `<html><body style="margin:0;background:${maskable ? '#111111' : 'transparent'}">
      <div style="width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center">
      <img src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}" width="${inner}" height="${inner}"></div></body></html>`;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(html);
    await page.waitForTimeout(50);
    const dest = path.join(root, file);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    await page.screenshot({ path: dest, omitBackground: !maskable, clip: { x: 0, y: 0, width: size, height: size } });
    console.log('wrote', file);
  }
  await browser.close();
})();

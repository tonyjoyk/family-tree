// The brand kit (npm run brand) left every file where the app and link previews expect it.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

const app = join(__dirname, '..', '..');
const repo = join(app, '..');

function pngSize(rel: string): [number, number] {
  const b = readFileSync(join(app, rel));
  expect(b.subarray(1, 4).toString('latin1')).toBe('PNG');
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

describe('brand files', () => {
  it('has every icon at its size', () => {
    const want: [string, number, number][] = [
      ['public/apple-touch-icon.png', 180, 180],
      ['public/icons/icon-192.png', 192, 192],
      ['public/icons/icon-512.png', 512, 512],
      ['public/icons/maskable-512.png', 512, 512],
      ['public/icons/favicon-16.png', 16, 16],
      ['public/icons/favicon-32.png', 32, 32],
      ['public/icons/favicon-48.png', 48, 48],
      ['public/og-image.png', 1200, 630],
      ['assets/images/icon.png', 1024, 1024],
      ['assets/images/favicon.png', 48, 48],
    ];
    for (const [rel, w, h] of want) expect([rel, ...pngSize(rel)]).toEqual([rel, w, h]);
    expect(existsSync(join(app, 'public/favicon.svg'))).toBe(true);
    expect(readFileSync(join(app, 'public/og-image.png')).length).toBeLessThan(300 * 1024);
  });

  it('puts the link-preview tags in index.html, with no family data', () => {
    const html = readFileSync(join(app, 'public/index.html'), 'utf8');
    const brand = JSON.parse(readFileSync(join(repo, 'brand/brand.json'), 'utf8'));
    const meta = (attr: string, key: string) => html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1];
    expect(meta('property', 'og:title')).toBe(brand.name);
    expect(meta('property', 'og:description')).toBe(brand.description);
    expect(meta('property', 'og:image')).toBe('https://veedu-family.vercel.app/og-image.png');
    expect(meta('property', 'og:image:width')).toBe('1200');
    expect(meta('property', 'og:image:height')).toBe('630');
    expect(meta('name', 'twitter:card')).toBe('summary_large_image');
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />');
    expect(html).not.toMatch(/\/t\/[A-Za-z0-9_-]{6,}/);
  });

  it('keeps the manifest name and description in step with brand.json, colours white', () => {
    const m = JSON.parse(readFileSync(join(app, 'public/manifest.json'), 'utf8'));
    const brand = JSON.parse(readFileSync(join(repo, 'brand/brand.json'), 'utf8'));
    expect(m.name).toBe(brand.name);
    expect(m.description).toBe(brand.description);
    expect([m.theme_color, m.background_color]).toEqual(['#FFFFFF', '#FFFFFF']);
  });
});

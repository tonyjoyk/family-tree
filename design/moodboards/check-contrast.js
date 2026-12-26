#!/usr/bin/env node
// WCAG contrast check for a route's tokens.
// Usage: node design/moodboards/check-contrast.js [route-folder-or-letter ...]   (default: all routes)
//   e.g. node check-contrast.js route-a-thread     or     node check-contrast.js a
// Reads the --custom-properties in <route>/tokens.css and checks the standard pairs against the targets in
// brand-strategy.md: 7:1 text, 4.5:1 accent text, 3:1 borders and icons.
// A route can add pairs in <route>/contrast.json: [{ "label": "...", "fg": "--token or #hex", "bg": "...", "min": 4.5, "claimed": 5.8 }]
// "claimed" is the ratio quoted in the strategy doc; the tool flags it when the computed value differs by more than 0.15.
const fs = require('fs');
const path = require('path');

const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const hex2rgb = (h) => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const lum = (h) => { const [r, g, b] = hex2rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

const BASE = [
  ['Ink on background', '--ink', '--bg', 7],
  ['Ink on surface', '--ink', '--surface', 7],
  ['Muted on background', '--muted', '--bg', 7],
  ['Muted on surface', '--muted', '--surface', 7],
  ['Button text on button', '--btn-fg', '--btn-bg', 7],
  ['Centre block text on block', '--focus-fg', '--focus-bg', 7],
  ['Ink on tint 1', '--ink', '--tint-1', 7],
  ['Ink on tint 2', '--ink', '--tint-2', 7],
  ['Ink on tint 3', '--ink', '--tint-3', 7],
  ['Ink on In memory fill', '--ink', '--mem-fill', 7],
  ['Ink on accent 3 (NEW tag)', '--ink', '--accent-3', 7],
  ['Accent text on background', '--accent-1-text', '--bg', 4.5],
  ['Accent 2 on background (focus ring, text)', '--accent-2', '--bg', 4.5],
  ['Border on background', '--border', '--bg', 3],
  ['Border on surface (inputs)', '--border', '--surface', 3],
  ['In memory icon on its fill', '--mem-icon', '--mem-fill', 3],
];

function tokens(file) {
  const t = {};
  const css = fs.readFileSync(file, 'utf8');
  for (const m of css.matchAll(/(--[\w-]+)\s*:\s*(#[0-9a-fA-F]{3,6})\b/g)) t[m[1]] = m[2];
  return t;
}

const root = __dirname;
let args = process.argv.slice(2);
const all = fs.readdirSync(root).filter((d) => /^route-[a-z]-/.test(d));
if (!args.length) args = all;
let failures = 0;
for (const a of args) {
  const dir = all.find((d) => d === a || d.startsWith(`route-${a}-`) || d === `route-${a}`);
  if (!dir) { console.log(`No route matches "${a}"`); failures++; continue; }
  const tf = path.join(root, dir, 'tokens.css');
  if (!fs.existsSync(tf)) { console.log(`${dir}: no tokens.css yet`); continue; }
  const t = tokens(tf);
  const res = (v) => (v.startsWith('--') ? t[v] : v);
  const pairs = BASE.map(([label, fg, bg, min]) => ({ label, fg, bg, min }));
  const cj = path.join(root, dir, 'contrast.json');
  if (fs.existsSync(cj)) pairs.push(...JSON.parse(fs.readFileSync(cj, 'utf8')));
  console.log(`\n${dir}`);
  let pass = 0, fail = 0, flags = 0;
  for (const p of pairs) {
    const f = res(p.fg), b = res(p.bg);
    if (!f || !b) { console.log(`  SKIP  ${p.label} (token missing: ${!f ? p.fg : p.bg})`); continue; }
    const r = ratio(f, b);
    const ok = r >= p.min;
    ok ? pass++ : fail++;
    let note = '';
    if (p.claimed && Math.abs(r - p.claimed) > 0.15) { note = `  <-- quoted ${p.claimed}:1, computed ${r.toFixed(1)}:1`; flags++; }
    console.log(`  ${ok ? 'PASS' : 'FAIL'}  ${r.toFixed(2).padStart(5)}:1 (need ${p.min})  ${p.label}  ${f} on ${b}${note}`);
  }
  console.log(`  -> ${pass} pass, ${fail} fail, ${flags} quoted ratio(s) differ`);
  failures += fail;
}
process.exit(failures ? 1 : 0);

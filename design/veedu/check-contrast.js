#!/usr/bin/env node
// WCAG contrast check for design/veedu/tokens.json. Usage: node design/veedu/check-contrast.js
const t = require('./tokens.json');
const c = t.color;
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const lum = (h) => { const [r, g, b] = rgb(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const pairs = [
  ['ink on bg', c.ink, c.bg, 7], ['ink on surface', c.ink, c.surface, 7],
  ['inkMuted on bg', c.inkMuted, c.bg, 7], ['inkMuted on surface', c.inkMuted, c.surface, 7],
  ['primaryInk on primary', c.primaryInk, c.primary, 7], ['primaryInk on primaryPressed', c.primaryInk, c.primaryPressed, 7],
  ['accentInk on bg', c.accentInk, c.bg, 7], ['accentInk on accentTint', c.accentInk, c.accentTint, 7],
  ['link on bg', c.link, c.bg, 7], ['link on surface', c.link, c.surface, 7],
  ['success on bg', c.success, c.bg, 7], ['success on successTint', c.success, c.successTint, 7],
  ['danger on bg', c.danger, c.bg, 7], ['danger on dangerTint', c.danger, c.dangerTint, 7],
  ['ink on bannerBg', c.ink, c.bannerBg, 7], ['ink on warnTint', c.ink, c.warnTint, 7],
  ['ink on newTag', c.ink, c.yellow, 7],
  ['ink on memoryTint', c.ink, c.memoryTint, 7], ['memoryInk on memoryTint', c.memoryInk, c.memoryTint, 7],
  ['inkMuted on memoryTint', c.inkMuted, c.memoryTint, 7],
  // Avatar figures (avatar v2, B2): graphics, never text (RULES 7.3). Expected 3.18, 3.17, 3.53, 3.50.
  ['manInk figure on manTint (graphic)', c.manInk, c.manTint, 3], ['womanInk figure on womanTint (graphic)', c.womanInk, c.womanTint, 3],
  ['manInk figure on bg ("Name not added")', c.manInk, c.bg, 3], ['womanInk figure on bg ("Name not added")', c.womanInk, c.bg, 3],
  ['placeholder on bg (non-essential)', c.inkPlaceholder, c.bg, 4.5],
  ['border (controls) on bg', c.border, c.bg, 3], ['border on surface', c.border, c.surface, 3],
  ['focus ring on bg', c.focus, c.bg, 3], ['accent fill vs bg (graphic)', c.accent, c.bg, 1.5],
  ...t.familyTints.flatMap((f) => [[`${f.name} tint: ink`, f.ink, f.bg, 7]]),
];
let bad = 0;
for (const [label, fg, bg, min] of pairs) {
  const r = ratio(fg, bg); const ok = r >= min; if (!ok) bad++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${r.toFixed(2).padStart(5)}:1  (min ${min})  ${label}  ${fg} on ${bg}`);
}
console.log(bad ? `\n${bad} FAILED` : '\nAll pairs pass.');
process.exit(bad ? 1 : 0);

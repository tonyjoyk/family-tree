#!/usr/bin/env node
// Avatar figures, version 2: review wireframes for _bmad-output/planning-artifacts/avatar-v2-spec.md (with the lead's
// correction at its top). Blue figure for a man, pink for a woman; two options for Tony:
//   A, like his sample: the coloured figure alone in the avatar slot, no circle;
//   B: the same figure on the light blue or pink tint circle.
// Reuses the batch 1 set-up without copying it: the kit, page builders, page CSS stack, line drawing and sheet styles are
// read from ../backlog-batch-1/build.js (which reads them from search-first and the earlier sets) and run here with this
// set's avatar. Renders each frame at 375 (or 320), 2x, into png/, two overview sheets, and the figures into svg/.
// Every PNG is kept at or under 7,500 px on its longer side.
// Usage: node design/wireframes/avatar-v2/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, b1dir = path.join(dir, '../backlog-batch-1'), root = path.join(dir, '../../..');
const pngDir = path.join(dir, 'png'), svgDir = path.join(dir, 'svg');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-avatar-v2-'));
fs.mkdirSync(pngDir, { recursive: true }); fs.mkdirSync(svgDir, { recursive: true });
const MAX = 7500;

// ---------- the figures ----------
// Our own drawing on a 24 grid, after the proportions of Tony's sample (a head outline with the hair as a solid fill,
// and an open shoulder arc under it, with a small gap; no neck, no face). Still credited to Health Icons "person" (CC0).
// Class "h" marks a fill; everything else is a stroke. Fills and strokes are one colour.
const SHOULDERS = '<path d="M3.5 21.8C4.6 19.7 7.9 18.6 12 18.6s7.4 1.1 8.5 3.2"/>';
const FIGS = {
  // Man: head outline (r 6) and short hair as a solid fill over the top of the head, down to the temples, with a parting.
  m: SHOULDERS + '<circle cx="12" cy="9" r="6"/><path class="h" d="M6.1 10.1A6 6 0 1 1 17.97 8.6C16.9 7.9 15.2 6.9 13.6 5.3C12.3 7.6 9.6 9.4 6.1 10.1Z"/>',
  // Woman: a solid bob, one shape with the face cut out: a fringe over the forehead, the sides down to the jaw and turned
  // in under it, the jaw line closing the face. Same shoulders.
  f: SHOULDERS + '<path class="h" fill-rule="evenodd" d="M12 .7C16.3.7 19.3 3.5 19.8 7.5C20 9.2 20.6 10.2 21.6 11C22.3 11.6 22 12.6 21.1 12.8C19.9 13.1 18.6 13.2 17.4 13.3C16.4 15 14.4 16 12 16S7.6 15 6.6 13.3C5.4 13.2 4.1 13.1 2.9 12.8C2 12.6 1.7 11.6 2.4 11C3.4 10.2 4 9.2 4.2 7.5C4.7 3.5 7.7.7 12 .7ZM12.1 3.6C11 5.6 9.4 7 7.3 7.6V10.8C7.3 12 9.4 12.9 12 12.9S16.9 12 16.9 10.8V7.6C14.9 7 13.2 5.6 12.1 3.6Z"/>',
};
const COL = { manInk: '#1746B0', manTint: '#DCE7FF', womanInk: '#A8174F', womanTint: '#FFDDE8', bg: '#FFFFFF', border: '#868A93', hairline: '#E4E6EA', memoryTint: '#ECEFF5', ink: '#111111' };
const INK = { m: COL.manInk, f: COL.womanInk }, TINT = { m: COL.manTint, f: COL.womanTint };
// Figure box and stroke per slot. Option A fills the slot; option B and the placeholder keep batch 1's box in the circle.
const BOX = { a48: [40, 1.8], a72: [60, 1.6], b48: [28, 1.7143], b72: [42, 1.4286] };

// ---------- contrast (WCAG 2.x relative luminance) ----------
const lum = (hex) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const grey = (hex) => Math.round(255 * (lum(hex) <= 0.0031308 ? 12.92 * lum(hex) : 1.055 * lum(hex) ** (1 / 2.4) - 0.055));
const CONTRAST = [
  ['A', 'Man on white', COL.manInk, COL.bg],
  ['A', 'Woman on white', COL.womanInk, COL.bg],
  ['B', 'Man on its tint', COL.manInk, COL.manTint],
  ['B', 'Woman on its tint', COL.womanInk, COL.womanTint],
  ['Both', 'Placeholder figure (man) on white', COL.manInk, COL.bg],
  ['Both', 'Placeholder figure (woman) on white', COL.womanInk, COL.bg],
].map(([opt, what, fg, bg]) => ({ opt, what, fg, bg, r: ratio(fg, bg) }));
for (const c of CONTRAST) if (c.r < 3) throw new Error(`${c.what}: ${c.r.toFixed(2)} is under 3:1`);

// ---------- figure files for the builder ----------
const CREDIT = 'Our own drawing; after Health Icons "person" (CC0 1.0 Universal, github.com/resolvetosavelives/healthicons).';
const figInner = (k, color) => FIGS[k].replace(/ class="h"/g, ` fill="${color}" stroke="none"`).replace(/\/>/g, '/>\n');
const svgOpen = (w, extra = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${w}" viewBox="0 0 ${w} ${w}"${extra} aria-hidden="true">\n`;
// The figure placed in a slot of `slot` px: centred box of `box` px, stroke in grid units.
const placed = (k, slot, box, sw, color) => `<g transform="translate(${(slot - box) / 2} ${(slot - box) / 2}) scale(${box / 24})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">\n${figInner(k, color)}</g>\n`;
const who = { m: 'man (gender m)', f: 'woman (gender f)' };
const SVGS = {};
for (const k of ['m', 'f']) {
  const n = k === 'm' ? 'man' : 'woman';
  SVGS[`figure-${n}.svg`] = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7143" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<!-- Veedu avatar figure v2: ${who[k]}, on the 24 grid, in currentColor (strokes and fills). Set the box and stroke-width per slot:
     option A 40 box / 1.8 at 48, 60 / 1.6 at 72; option B and placeholders 28 / 1.7143 at 48, 42 / 1.4286 at 72. ${CREDIT} -->
${figInner(k, 'currentColor')}</svg>\n`;
  for (const s of [48, 72]) {
    const [ba, swa] = BOX['a' + s], [bb, swb] = BOX['b' + s];
    SVGS[`avatar-a-${n}-${s}.svg`] = `${svgOpen(s)}<!-- Option A: ${who[k]} at ${s}, the figure alone in ${INK[k]}, no circle (${ba} box, ${(swa * ba / 24).toFixed(1)} px stroke). ${CREDIT} -->\n${placed(k, s, ba, swa, INK[k])}</svg>\n`;
    SVGS[`avatar-b-${n}-${s}.svg`] = `${svgOpen(s)}<!-- Option B: ${who[k]} at ${s}, the figure in ${INK[k]} on the ${TINT[k]} circle (${bb} box, ${(swb * bb / 24).toFixed(1)} px stroke). ${CREDIT} -->\n<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}" fill="${TINT[k]}"/>\n${placed(k, s, bb, swb, INK[k])}</svg>\n`;
    SVGS[`avatar-placeholder-${n}-${s}.svg`] = `${svgOpen(s)}<!-- "Name not added", ${who[k]} at ${s}, both options: white ground, dashed 1.5 px ring in border ${COL.border}, the figure at full strength in ${INK[k]}, no tint. ${CREDIT} -->\n<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2 - 0.75}" fill="#FFFFFF" stroke="${COL.border}" stroke-width="1.5" stroke-dasharray="4 3"/>\n${placed(k, s, bb, swb, INK[k])}</svg>\n`;
  }
}
for (const [f, s] of Object.entries(SVGS)) fs.writeFileSync(path.join(svgDir, f), s);
for (const f of fs.readdirSync(svgDir)) if (f.endsWith('.svg') && !SVGS[f]) { fs.unlinkSync(path.join(svgDir, f)); console.log('removed stale', f); }

// ---------- the avatar for these frames ----------
// Order: photo, then figure (man or woman), then letter on slate (no gender). Families keep their square, tint and letter.
// OPT 'oa' or 'ob' picks the option; PHOTOS names who has a photo in the frame being built.
const G = { Ouseph: 'm', Mariakutty: 'f', Joy: 'm', Mini: 'f', Tony: 'm', Tina: 'f', Saji: 'm', Jojy: 'm', Jaya: 'f', Kiran: 'm', Rosamma: 'f', Kuttan: 'm' };
let OPT = 'ob', PHOTOS = new Set();
const fig = (g) => `<svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[g]}</svg>`;
// A drawn stand-in for a photo (the same idea as the photo used in the app's screenshots): not a person.
const PHOTO = '<svg class="ph2" viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="phg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3E8E7E"/><stop offset="1" stop-color="#E3B94A"/></linearGradient></defs><rect width="48" height="48" fill="url(#phg)"/><circle cx="24" cy="20" r="9" fill="#D9785A"/><path d="M9 48c0-9 6.5-14 15-14s15 5 15 14z" fill="#38405A"/></svg>';
const AV = (name, tint, cls = '') => {
  if (name === 'Name not added') return (tint === 'm' || tint === 'f') ? `<div class="av nn g${tint} ${cls}">${fig(tint)}</div>` : `<div class="av nn ${cls}">?</div>`;
  if (/ family$/.test(name)) return `<div class="av ${tint} ${cls}">${name[0]}</div>`; // family square: frow() adds "sq"
  if (PHOTOS.has(name)) return `<div class="av photo ${cls}">${PHOTO}</div>`;
  const g = G[name];
  if (!g) return `<div class="av slate ${cls}">${name[0]}</div>`;
  return `<div class="av ${OPT} g${g} ${cls}">${fig(g)}</div>`;
};

// ---------- batch 1 kit, page builders, page CSS and line drawing (read from ../backlog-batch-1/build.js) ----------
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };
const B1_CSS = "'design/wireframes/backlog-batch-1/backlog-batch-1.css']";
const pageSrc = cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files');
if (!pageSrc.includes(B1_CSS)) throw new Error('batch 1 css list changed');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- frames ----------', 'batch 1 kit') +
  pageSrc.replace(B1_CSS, B1_CSS.slice(0, -1) + ", 'design/wireframes/avatar-v2/avatar-v2.css']") +
  '\nreturn { ic, mark, status, group, rows, P, Q, frow, list, famPage, main, notLinked, JOJY_HH, joyPage, sheetCss, css, writePage, pngSize };')(
  fs, path, b1dir, root, tmp, AV);
const { mark, group, rows, P, frow, list, famPage, main, notLinked, JOJY_HH, joyPage, sheetCss, css, writePage, pngSize } = K;

// ---------- page builders for this set ----------
const withOpt = (opt, photos, fn) => { const a = [OPT, PHOTOS]; OPT = opt; PHOTOS = new Set(photos); try { return fn(); } finally { [OPT, PHOTOS] = a; } };
// The family page as live in beta-49 (no "Children: Bibin" row; Ouseph with a photo, as in beta-61).
const SAJI = { p: ['Saji', "Tina's husband", 'yellow'], lv: 2, id: 'saji', sp: 1 };
const NL = [JOJY_HH, [{ p: ['Rosamma', 'from the Chempakamattom family', 'blue'] }], [{ p: ['Kuttan', 'Kokkad family', 'mint'] }]];
const famV2 = (o = {}) => famPage({ count: '11 people', main: main({ extra: [SAJI], flat: o.flat }), nl: notLinked(NL, { labels: true, flat: o.flat }) });

// ---------- frames ----------
const frames = [];
const add = (id, html, o = {}) => frames.push({ id, html, ...o });
const OPTS = [['oa', 'a'], ['ob', 'b']];
for (const [opt, a] of OPTS) {
  add(`${a}-family`, withOpt(opt, ['Ouseph'], () => famV2()), { long: true });
  add(`${a}-person`, withOpt(opt, [], joyPage), { long: true });
  add(`${a}-family-320`, withOpt(opt, ['Ouseph'], () => famV2()), { w320: true, tabbed: true });
  add(`${a}-family-200`, withOpt(opt, ['Ouseph'], () => famV2({ flat: true })), { big: true, tabbed: true, scroll: 'ou' });
  add(`${a}-person-200`, withOpt(opt, [], joyPage), { big: true, tabbed: true });
  add(`${a}-family-grey`, withOpt(opt, ['Ouseph'], () => famV2()), { long: true, grey: true });
}

// Panels (not screens).
const figc = (a, c) => `<figure>${a}<figcaption>${c}</figcaption></figure>`;
const av = (opt, g, cls = '') => withOpt(opt, [], () => `<div class="av ${opt} g${g} ${cls}">${fig(g)}</div>`);
const nn = (g, cls = '') => AV('Name not added', g, cls);
const letter = (cls = '') => `<div class="av slate ${cls}">B</div>`;
const photo = (cls = '') => `<div class="av photo ${cls}">${PHOTO}</div>`;
const sq = (t, l) => `<div class="av ${t} sq">${l}</div>`;
// The 24 grid, 7 px a unit, with the figure over it (stroke as at 48 in option B).
const grid = (g) => { const u = 7, n = 24 * u; let l = ''; for (let i = 0; i <= 24; i++) l += `<path d="M${i} 0V24M0 ${i}H24" stroke="${i % 4 ? '#EEF0F3' : '#D5D8DE'}" stroke-width="${i % 4 ? 0.04 : 0.06}"/>`;
  return `<svg class="grid24" width="${n}" height="${n}" viewBox="0 0 24 24">${l}<g fill="none" stroke="${INK[g]}" stroke-width="1.7143" stroke-linecap="round" stroke-linejoin="round" opacity=".92">${figInner(g, INK[g])}</g></svg>`; };
const chip = (hex) => `<i style="background:${hex}"></i>`;
const cRows = CONTRAST.slice(0, 4).map((c) => `<span>${c.opt}</span><span>${chip(c.fg)}on ${chip(c.bg)}${c.what}: <b>${c.r.toFixed(2)}:1</b> <span class="ok">pass ≥ 3</span></span>`).join('');
add('icons', `<div class="spec">
  <div class="sh">Option A: the figure alone</div><p class="sl">48 slot: 40 box, 3 px. 72 slot: 60 box, 4 px.</p>
  <div class="avs">${figc(av('oa', 'm'), 'man 48')}${figc(av('oa', 'f'), 'woman 48')}${figc(av('oa', 'm', 'lg'), 'man 72')}${figc(av('oa', 'f', 'lg'), 'woman 72')}</div>
  <div class="sh">Option B: on the tint</div><p class="sl">48 circle: 28 box, 2 px. 72 circle: 42 box, 2.5 px.</p>
  <div class="avs">${figc(av('ob', 'm'), 'man 48')}${figc(av('ob', 'f'), 'woman 48')}${figc(av('ob', 'm', 'lg'), 'man 72')}${figc(av('ob', 'f', 'lg'), 'woman 72')}</div>
  <div class="sh">On the 24 grid</div><p class="sl">Head outline with short hair as a solid fill; a solid bob with a fringe, sides to the jaw. The same shoulder arc. One colour each.</p>
  <div class="avs">${figc(grid('m'), 'man')}${figc(grid('f'), 'woman')}</div>
  <div class="sh">Colours and contrast</div>
  <div class="chips">${cRows}</div>
  <p class="sl" style="margin-top:10px">Greyscale: man figure ${grey(COL.manInk)}, woman ${grey(COL.womanInk)}; tints ${grey(COL.manTint)} and ${grey(COL.womanTint)}. Shape tells them apart, not colour.</p>
</div>`, { plain: true });

const stateRows = (opt) => withOpt(opt, ['Ouseph'], () => `<div class="spec">
  <div class="sh">Man, woman, no gender, photo</div>
  ${rows(P('Joy', "Ouseph's son · age 62", 'mint'), P('Mini', "Joy's wife", 'blue'), P('Bibin', 'Puthenpurakkal family', 'mint'), P('Ouseph', 'Kokkad family · about 88', 'mint'))}
  <div class="sh">“Name not added”</div>
  ${rows(P('Name not added', 'Father of Jojy and Joy', 'm').replace('class="prow', 'class="prow nnrow'), P('Name not added', 'Mother of Jojy and Joy', 'f').replace('class="prow', 'class="prow nnrow'), P('Name not added', 'Parent of Kuttan', 'n').replace('class="prow', 'class="prow nnrow'))}
  <div class="sh">In memory</div>
  ${rows(P('Mariakutty', "Ouseph's wife", 'mint', { mem: true }))}
  <div class="sh">Families: unchanged</div>
  ${rows(frow('Kokkad family', 'Born in this family', 'mint'), frow('Chempakamattom family', 'Also in this family', 'blue'))}
</div>`);
add('a-states', stateRows('oa'), { plain: true });
add('b-states', stateRows('ob'), { plain: true });

// True size: the same strip drawn on a 1x screen first (rendered before the frames), then live with a 1.2 px blur,
// then in greyscale. Strip: man, woman, letter, placeholder man and woman, photo.
const strip = (opt, cls = '') => `<div class="avs tight ${cls}">${figc(av(opt, 'm'), 'man')}${figc(av(opt, 'f'), 'woman')}${figc(letter(), 'none')}${figc(nn('m'), 'no name')}${figc(nn('f'), 'no name')}${figc(photo(), 'photo')}</div>`;
const STRIP1X = (a) => path.join(tmp, `strip-${a}-1x.png`);
add('true-size', `<div class="spec">
  <div class="sh">True size, 1x pixels</div><p class="sl">Drawn on a 1x screen and shown pixel for pixel.</p>
  ${OPTS.map(([, a]) => `<div class="oneline"><span class="lbl2">${a.toUpperCase()}</span><img class="px1" style="image-rendering:pixelated" src="file://${STRIP1X(a)}" alt=""></div>`).join('')}
  <div class="sh">Slight blur (1.2 px)</div><p class="sl">Reading without glasses.</p>
  ${OPTS.map(([opt, a]) => `<div class="oneline"><span class="lbl2">${a.toUpperCase()}</span>${strip(opt, 'blur')}</div>`).join('')}
  <div class="sh">Greyscale</div><p class="sl">No colour at all: hair shape alone says man or woman.</p>
  ${OPTS.map(([opt, a]) => `<div class="oneline"><span class="lbl2">${a.toUpperCase()}</span>${strip(opt, 'grey')}</div>`).join('')}
  <div class="sh">Greyscale and blurred</div>
  ${OPTS.map(([opt, a]) => `<div class="oneline"><span class="lbl2">${a.toUpperCase()}</span>${strip(opt, 'blur grey')}</div>`).join('')}
  <div class="sh">2x zoom</div>
  ${OPTS.map(([opt, a]) => `<div class="oneline"><span class="lbl2">${a.toUpperCase()}</span><div class="avs">${figc(av(opt, 'm', 'x2'), 'man')}${figc(av(opt, 'f', 'x2'), 'woman')}${figc(nn('f', 'x2'), 'not added')}</div></div>`).join('')}
</div>`, { plain: true });

// ---------- minimal options (Tony: B takes too much attention from the names) ----------
// Six versions of B, drawn on the same short family list at 375 so the pull of the avatars against the names can be
// compared. The lighter pair from the decision (avatar-v2-spec.md): man #1F5AE0 on #DCE7FF, woman #C2185B on #FFDDE8.
// B0 uses the audit's 32 box at 48 (avatar-v2-wireframe-audit.md, finding 1). Each option is a class on .av, like oa and ob.
// `node build.js --minimal` renders only this sheet (png/minimal-options.png) and leaves every other file alone.
const ONLY_MIN = process.argv.includes('--minimal');
const LP = { man: '#1F5AE0', woman: '#C2185B', manTint: '#DCE7FF', womanTint: '#FFDDE8', manPale: '#EEF3FF', womanPale: '#FFF0F5',
  manSoft: '#5985E8', womanSoft: '#D6628F', inkMuted: '#4A4D55', white: '#FFFFFF' }; // soft = ink 26% / 32% to white
// [class, label, one line, circle, box, stroke px, man [fg, bg], woman [fg, bg], extra css, legibility note]
const MIN = [
  ['m0', 'B0 · as decided', 'Today’s B: 48 tint circle, 32 figure in full blue or pink, 2 px.', 48, 32, 2, [LP.man, LP.manTint], [LP.woman, LP.womanTint], '', 'Audit size: hair reads at 32.'],
  ['m1', 'B1 · smaller', '40 circle, 24 figure, 1.75 px stroke. Row height and name position unchanged.', 40, 24, 1.75, [LP.man, LP.manTint], [LP.woman, LP.womanTint], 'margin:0 4px;', 'Under the audit’s 32: the bob’s face opening and the man’s parting close up first when blurred.'],
  ['m2', 'B2 · paler', 'Tint at half strength, the figure in a softened blue or pink.', 48, 32, 2, [LP.manSoft, LP.manPale], [LP.womanSoft, LP.womanPale], '', 'Keeps the 32 box; less colour, so the hair shape does more of the work.'],
  ['m3', 'B3 · quiet figure', 'Figure in grey (inkMuted); only the circle says blue or pink, with the hair shape.', 48, 32, 2, [LP.inkMuted, LP.manTint], [LP.inkMuted, LP.womanTint], '', 'Keeps the 32 box; the grey figure is crisp, the colour is only in the tint.'],
  ['m4', 'B4 · outline', 'No fill: a 1.5 px coloured ring with the coloured figure inside, 1.5 px strokes.', 48, 32, 1.5, [LP.man, LP.white], [LP.woman, LP.white], 'background:none;box-shadow:inset 0 0 0 1.5px currentColor;', 'Keeps the 32 box; thinner lines blur sooner than B0.'],
  ['m5', 'B5 · small figure, no circle', 'The figure alone at 28, in the softened blue or pink, in a 48 slot.', 48, 28, 1.75, [LP.manSoft, LP.white], [LP.womanSoft, LP.white], 'background:none;', 'Under the audit’s 32, but with no circle the figure has no edge to crowd it.'],
].map(([cls, lbl, line, circ, box, px, m, f, extra, leg]) => ({ cls, lbl, line, circ, box, px, m, f, extra, leg, rm: ratio(...m), rf: ratio(...f) }));
const MIN_CSS = '<style>' + MIN.map((o) => `.av.${o.cls}{width:${o.circ}px;height:${o.circ}px;${o.extra}}
.av.${o.cls} .f2{width:${o.box}px;height:${o.box}px;stroke-width:${(o.px * 24 / o.box).toFixed(4)}}
.av.${o.cls}.gm{color:${o.m[0]};${o.extra.includes('background') ? '' : `background:${o.m[1]}`}}
.av.${o.cls}.gf{color:${o.f[0]};${o.extra.includes('background') ? '' : `background:${o.f[1]}`}}`).join('\n') + '</style>';
const minList = () => '<div style="padding:0 var(--gutter)">' + rows(P('Ouseph', 'Kokkad family · about 88', 'mint'), P('Mariakutty', "Ouseph's wife", 'mint', { mem: true }),
  P('Joy', "Ouseph's son · age 62", 'mint'), P('Mini', "Joy's wife", 'blue'), P('Tony', "Joy's son", 'mint'), P('Tina', "Joy's daughter", 'mint')) + '</div>'; // .rows bleeds into the gutter
for (const o of MIN) add(`min-${o.cls}`, MIN_CSS + withOpt(o.cls, [], minList), { plain: true, min: true, circ: o.circ });

// ---------- render ----------
const writeFrame = (f) => { writePage(f); if (f.grey) { const p = path.join(tmp, f.id + '.html'); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('<main class="frame', '<main style="filter:grayscale(1)" class="frame')); } };
(async () => {
  const b = await pw.chromium.launch();
  let warnings = 0; const sizes = [];
  if (!ONLY_MIN) {
    const c1 = await b.newContext({ viewport: { width: 375, height: 200 }, deviceScaleFactor: 1 });
    const p1 = await c1.newPage();
    for (const [opt, a] of OPTS) {
      fs.writeFileSync(path.join(tmp, 's.html'), `<!doctype html><html><head><meta charset="utf-8">${css}</head><body style="margin:0;background:#fff"><div class="spec" style="padding:0;display:inline-block">${strip(opt)}</div></body></html>`);
      await p1.goto('file://' + path.join(tmp, 's.html')); await p1.evaluate(() => document.fonts.ready);
      await p1.locator('.spec').screenshot({ path: STRIP1X(a) });
    }
    await c1.close();
  }
  const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  for (const f of frames) {
    if (ONLY_MIN && !f.min) continue;
    writeFrame(f);
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const res = await p.evaluate(([scroll, circ]) => {
      drawLines();
      const vs = document.querySelector('.frame:not(.long) .body.vs');
      if (vs && scroll) vs.scrollTop += document.getElementById(scroll).getBoundingClientRect().top - vs.getBoundingClientRect().top - 8;
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), out = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) out.push('wide: ' + (e.className.baseVal ?? e.className)); }
      // Avatars keep their size at every text size and width.
      for (const a of fr.querySelectorAll('.av:not(.x2)')) { const q = a.getBoundingClientRect(), w = a.classList.contains('lg') ? 72 : circ || 48; if (Math.abs(q.width - w) > 0.5 || Math.abs(q.height - w) > 0.5) out.push('avatar ' + q.width + 'x' + q.height); }
      // A figure never spills out of its slot.
      for (const s of fr.querySelectorAll('.av .f2')) { const q = s.getBoundingClientRect(), c = s.parentElement.getBoundingClientRect(); if (q.left < c.left - 0.5 || q.right > c.right + 0.5 || q.top < c.top - 0.5 || q.bottom > c.bottom + 0.5) out.push('figure outside its slot'); }
      return { out, h: r.height };
    }, [f.scroll, f.circ]);
    if (res.out.length) { warnings++; console.log('WARN', f.id, [...new Set(res.out)]); }
    const out = f.min ? path.join(tmp, f.id + '.png') : path.join(pngDir, f.id + '.png'); // option lists live only on the sheet
    await p.locator('.frame').screenshot({ path: out });
    if (!f.min) { const [w, h] = pngSize(out); sizes.push([f.id + '.png', w, h]); }
  }

  // ---------- overview sheets ----------
  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const TAGS = { today: '<div class="before">Today (batch 1, live)</div>', a: '<div class="ask">Option A: figure alone</div>', b: '<div class="prop">Option B: figure on tint</div>', both: '<div class="rec">Both options</div>' };
  const shot = (tag, lbl, cap, src, w = 375) => `<figure style="width:${w}px">${TAGS[tag]}<div class="lbl">${lbl}</div><div class="cap">${cap}</div><div class="shot${w === 320 ? ' w320' : ''}"><img style="width:${w}px" src="file://${src}"></div></figure>`;
  const png = (id) => path.join(pngDir, id + '.png'), app = (f) => path.join(root, 'app/screenshots', f);
  const sheet = async (file, html) => {
    const t = path.join(tmp, '.sheet.html');
    fs.writeFileSync(t, `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
figure .cap{min-height:96px} .ctab{border-collapse:collapse;margin-top:8px;font-size:19px} .ctab td,.ctab th{padding:6px 16px 6px 0;text-align:left} .ctab i{display:inline-block;width:22px;height:22px;border-radius:4px;vertical-align:-5px;border:1px solid #E4E6EA;margin-right:6px}</style></head><body>${html}</body></html>`);
    const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 })).newPage();
    await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
    await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
    const out = path.join(pngDir, file);
    await sp.locator('body').screenshot({ path: out });
    await sp.context().close();
    const [w, h] = pngSize(out);
    if (Math.max(w, h) > MAX) { warnings++; console.log('WARN', file, 'is', w + 'x' + h, 'over', MAX); }
    sizes.push([file, w, h]);
  };
  const ctab = `<table class="ctab"><tr><th>Option</th><th>Figure on ground</th><th>Contrast</th><th>Needs</th></tr>${CONTRAST.slice(0, 4).map((c) => `<tr><td>${c.opt}</td><td><i style="background:${c.fg}"></i>${c.fg} on <i style="background:${c.bg}"></i>${c.bg}</td><td><b>${c.r.toFixed(2)}:1</b></td><td>3:1 (non-text), pass</td></tr>`).join('')}</table>`;

  if (!ONLY_MIN) {
  await sheet('avatar-v2-options.png', `
<header>${logo}<h1>Avatar figures v2: blue for a man, pink for a woman. Option A or option B?</h1></header>
<p class="idea">One meaning per avatar: man or woman. The figure follows Tony’s sample: a head outline with <b>short hair as a solid fill</b> for a man, a <b>solid bob</b> (fringe, sides to the jaw) for a woman, the same shoulder arc. Strokes and fills in one colour: <b>manInk #1746B0</b>, <b>womanInk #A8174F</b>. The birth family’s tint leaves person avatars; family squares keep it.</p>
${ctab}
<h2>Family page and person page<span>today → A → B</span></h2>
<div class="row">
${shot('today', 'beta-49<span>Family page today</span>', 'Two cues in one circle: the tint is the birth family, the figure is man or woman. Mini and Rosamma are women on blue; Saji a man on yellow.', app('beta-49-b1-family-households.png'))}
${shot('a', 'A<span>Family page, figure alone</span>', 'Like the sample: no circle. The figure fills the 48 slot, so it reads larger and its colour carries further. Photo (Ouseph), slate letter and dashed placeholder are still circles.', png('a-family'))}
${shot('b', 'B<span>Family page, on the tint</span>', 'Every avatar stays a 48 circle: figure, photo, letter and placeholder line up, and the teal thread joins circle to circle. Blue and pink show even at a glance.', png('b-family'))}
${shot('today', 'beta-10<span>Person page today</span>', 'Joy on mint, Mariakutty on slate, Mini on blue: colour follows the family, not the person.', app('beta-10-s3-person-joy.png'))}
${shot('a', 'A<span>Person page, figure alone</span>', 'Heading figure at 60 in the 72 slot, 4 px. Family squares K and C keep tint and letter.', png('a-person'))}
${shot('b', 'B<span>Person page, on the tint</span>', 'Heading 72 circle, 42 box, 2.5 px. Squares hold letters, circles hold figures.', png('b-person'))}
</div>
<p class="note"><b>Same in both:</b> sizes 48 and 72 do not grow with text; photo first, then figure, then the letter on slate for no gender; “Name not added” is the dashed ring on white with the figure at full colour; In memory is never greyed; family squares and the couple thread are unchanged. <b>A</b> mixes bare figures with circles (photo, letter, placeholder) in one column. <b>B</b> keeps one shape for every person. The figure files for both are in <b>svg/</b>.</p>`);

  await sheet('avatar-v2-states.png', `
<header>${logo}<h1>Avatar figures v2: states, sizes and checks</h1></header>
<p class="idea">Each check for both options: man, woman, no gender, “Name not added”, In memory, family squares, a photo beside figures; 320 px, 200% text, greyscale, true size at 1x and a slight blur.</p>
<h2>Figures, states, true size<span>contrast on the panel</span></h2>
<div class="row">
${shot('both', 'Figures<span>The two figures and the colours</span>', `A: ${CONTRAST[0].r.toFixed(2)} and ${CONTRAST[1].r.toFixed(2)}:1 on white. B: ${CONTRAST[2].r.toFixed(2)} and ${CONTRAST[3].r.toFixed(2)}:1 on the tint. All pass 3:1.`, png('icons'))}
${shot('a', 'A<span>States</span>', 'Bare figure for a man or woman; the slate letter (Bibin, no gender), the photo and the dashed placeholders stay circles.', png('a-states'))}
${shot('b', 'B<span>States</span>', 'Every person a circle. Placeholder: white and dashed, figure in full colour, so it cannot pass for a named man or woman on a tint.', png('b-states'))}
${shot('both', 'True size<span>1x, blurred, greyscale</span>', 'At 1x and with a 1.2 px blur the bob and the short hair stay apart; in greyscale shape alone does it.', png('true-size'))}
${shot('a', 'A<span>Greyscale family page</span>', 'Sort every avatar into men and women by shape alone.', png('a-family-grey'))}
${shot('b', 'B<span>Greyscale family page</span>', 'The two tints are the same grey; the hair does the work.', png('b-family-grey'))}
</div>
<h2>320 px and 200% text<span>avatars stay 48 and 72</span></h2>
<div class="row">
${shot('a', 'A<span>320 px</span>', 'Steps of 24; the figure keeps its 40 box.', png('a-family-320'), 320)}
${shot('b', 'B<span>320 px</span>', 'Steps of 24; circles keep 48.', png('b-family-320'), 320)}
${shot('a', 'A<span>Family page, 200%</span>', 'The flat list. Text doubles; figures do not.', png('a-family-200'))}
${shot('b', 'B<span>Family page, 200%</span>', 'The flat list. Text doubles; circles do not.', png('b-family-200'))}
${shot('a', 'A<span>Person heading, 200%</span>', 'Avatar above the name, as built.', png('a-person-200'))}
${shot('b', 'B<span>Person heading, 200%</span>', 'Avatar above the name, as built.', png('b-person-200'))}
</div>`);
  }

  // Minimal options: the same list six times, true size, with each figure's contrast and its legibility trade-off.
  const pass = (r) => r >= 3 ? `<b class="ok">pass</b>` : `<b class="low">under 3:1, decorative only</b>`;
  const cLine = (o) => [['Man', o.m, o.rm], ['Woman', o.f, o.rf]].map(([w, [fg, bg], r]) => `<div class="cl">${w} <i style="background:${fg}"></i>${fg} on <i style="background:${bg}"></i>${bg} <b>${r.toFixed(2)}:1</b> ${pass(r)}</div>`).join('');
  const minFig = (o) => `<figure>${o.cls === 'm0' ? TAGS.today.replace('Today (batch 1, live)', 'Reference') : TAGS.b.replace('Option B: figure on tint', 'Quieter')}<div class="lbl">${o.lbl}</div><div class="cap">${o.line}</div>${cLine(o)}<div class="leg">${o.leg}</div><div class="shot"><img style="width:375px" src="file://${path.join(tmp, 'min-' + o.cls + '.png')}"></div></figure>`;
  await sheet('minimal-options.png', `<style>figure .cap{min-height:0;margin-bottom:8px} .cl{font-size:16px;line-height:24px;font-weight:500} .cl i{display:inline-block;width:16px;height:16px;border-radius:4px;vertical-align:-3px;border:1px solid #C9CDD4;margin-right:4px} .cl .ok{color:#085C55} .cl .low{color:#931C17} .leg{font-size:16px;line-height:1.4;color:#2A2D33;margin:6px 0 14px;min-height:46px} body{max-width:1349px}</style>
<header>${logo}<h1>Quieter avatars: which one lets the names lead?</h1></header>
<p class="idea" style="max-width:1240px">The same six people at 375, true size, once per option. Look at each list for a second: do you see names first, or circles? Contrast is the figure against what sits behind it; non-text needs 3:1. The name and the second line carry who it is, and screen readers say man or woman, so the figure is support, not the only cue.</p>
<div class="row">${MIN.slice(0, 3).map(minFig).join('')}</div>
<div class="row" style="margin-top:40px">${MIN.slice(3).map(minFig).join('')}</div>
<p class="note" style="max-width:1237px">All six stay at or above 3:1. The audit asked for a 32 figure at 48 so the hair shape survives a slight blur: B0, B2, B3 and B4 keep it; B1 (24) and B5 (28) trade some of it for less weight.</p>`);

  const keep = new Set(sizes.map(([f]) => f));
  if (!ONLY_MIN) for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png') && !keep.has(f)) { fs.unlinkSync(path.join(pngDir, f)); console.log('removed stale', f); }
  for (const [f, w, h] of sizes) console.log(f, w + 'x' + h);
  console.log('\nMinimal options'); for (const o of MIN) console.log(`${o.lbl}: man ${o.rm.toFixed(2)}:1, woman ${o.rf.toFixed(2)}:1`);
  console.log('\nContrast'); for (const c of CONTRAST) console.log(`${c.opt}  ${c.what}: ${c.r.toFixed(2)}:1`);
  console.log(`Greyscale: manInk ${grey(COL.manInk)}, womanInk ${grey(COL.womanInk)}, manTint ${grey(COL.manTint)}, womanTint ${grey(COL.womanTint)}`);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

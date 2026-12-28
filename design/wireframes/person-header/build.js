#!/usr/bin/env node
// The person page header, three layouts (Tony, 28 Dec 2026: "how can we improve the layout of this section?").
// Today: the "In memory" chip sits alone between the name and the relation; the camera badge and "Add photo" say the
// same thing twice; the details (Ormma, Birthday) float apart; the spacing is uneven.
//   H1 compact left · H2 centred, WhatsApp-like · H3 left with a tidy facts list.
// Each: an in-memory person with no photo, a living person with a photo, and the in-memory person at 200% text.
// Screen readers in every option hear name, then "in memory", then the relation: the heading carries "in memory" in its
// name ("Antony Ittoop, in memory"), so the chip can sit with the dates without changing what is heard first.
// Reuses ../remove-link/build.js (live avatars, batch 1 kit) and the photo stand-in from ../avatar-v2/build.js.
// One sheet at 1x: png/person-header-overview.png.
// Usage: node design/wireframes/person-header/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-person-header-'));
fs.mkdirSync(pngDir, { recursive: true });
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

const H = new Function('fs', 'path', 'wf', 'b1dir', 'root', 'tmp', 'read', 'cut',
  cut(read('remove-link/build.js'), '// ---------- live avatars', '// ---------- pages ----------', 'remove-link helpers') +
  '\nreturn { G, AV, K, I, ic, mark, status, topbarEdit, trail, Q, rows, group, sheetCss, pngSize, css, PAGE_CSS };')(
  fs, path, wf, b1dir, root, tmp, read, cut);
const { G, AV, I, ic, mark, status, topbarEdit, trail, Q, rows, group, sheetCss, pngSize, css, PAGE_CSS } = H;
const PHOTO = new Function('return ' + cut(read('avatar-v2/build.js'), "'<svg class=\"ph2\"", "';\n", 'avatar v2 photo') + "';")();
Object.assign(G, { 'Antony Ittoop': 'm' });
I.cam = '<path d="M4 8.5h3.2L9 6h6l1.8 2.5H20V19H4z"/><circle cx="12" cy="13.2" r="3.4"/>';
const T = (s) => s.replace(/'/g, '’');

const PEOPLE = {
  antony: { name: 'Antony Ittoop', rl: "Memma Antony's husband", fam: 'Kokkad family', mem: true, photo: false,
    facts: [['lamp', 'Born', '12 March 1948'], ['lamp', 'Ormma', '1 October 2001']] },
  thomas: { name: 'Thomas', rl: "Ouseph's son", fam: 'Kokkad family', mem: false, photo: true,
    facts: [['cake', 'Birthday', '1 June 1967 · age 59']] },
};
const memTag = (hidden) => `<span class="tag mem"${hidden ? ' aria-hidden="true"' : ''}>${ic('lamp')}In memory</span>`;
const avatar = (p, cls, badge) => (p.photo ? `<div class="av photo ${cls} tgt" role="button" aria-label="Enlarge ${T(p.name)}’s photo">${PHOTO}</div>`
  : `<div class="avw">${AV(p.name, '', cls)}${badge ? `<span class="badge" aria-hidden="true">${ic('cam')}</span>` : ''}</div>`);
const photoLink = (p, cls = '') => `<a class="plink tgt ${cls}" aria-label="${p.photo ? `Edit ${T(p.name)}’s photo` : `Add a photo of ${T(p.name)}`}">${ic('cam')}${p.photo ? 'Edit photo' : 'Add photo'}</a>`;
const heading = (p) => `<h1 class="display"${p.mem ? ` aria-label="${p.name}, in memory"` : ''}>${p.name}</h1>`;
const factText = (p, lbl = true) => p.facts.filter((f) => p.mem ? f[1] !== 'Born' : true).map(([, l, v]) => `${lbl ? `<span class="fl">${l}</span> ` : ''}${v}`).join(' · ');

// Today, as live: chip on its own line, relation, family; "Add photo" link at the gutter; one line per detail.
const today = (p) => `${trail('Kokkad family', T(p.name))}
  <div class="ident">${avatar(p, 'lg', !p.photo)}<div class="who"><h1 class="display">${p.name}</h1>${p.mem ? `<div style="margin-top:4px">${memTag()}</div>` : ''}
  <p class="rl">${T(p.rl)}</p><p class="meta fm">${p.fam}</p></div></div>
  <div style="margin-top:4px">${photoLink(p, 'big')}</div>
  <div class="dets">${p.facts.filter((f) => !p.mem || f[1] === 'Ormma').map(([icn, l, v]) => `<div class="det">${ic(icn)}<span><span class="fl">${l}</span> ${v}</span></div>`).join('')}</div>`;
// H1: compact left. Name; one quiet line "relation · family"; a small photo link in the text column; then one facts
// line at the gutter: the chip and the date together.
const h1 = (p) => `${trail('Kokkad family', T(p.name))}
  <div class="ident">${avatar(p, 'lg')}<div class="who">${heading(p)}
  <p class="rl1"><span class="r">${T(p.rl)}</span> · ${p.fam}</p>${photoLink(p)}</div></div>
  <div class="facts1">${p.mem ? memTag(true) : ic('cake')}<span>${factText(p)}</span></div>`;
// H2: centred, photo first, like WhatsApp: a larger avatar, the link right under it, then name, relation, facts.
const h2 = (p) => `${trail('Kokkad family', T(p.name))}
  <div class="h2">${avatar(p, 'xl')}${photoLink(p)}${heading(p)}<p class="rl">${T(p.rl)}</p><p class="meta fm">${p.fam}</p>
  <div class="facts2">${p.mem ? memTag(true) : ''}<span>${factText(p)}</span></div></div>`;
// H3: header as H1, then the facts as a two-column list between hairlines (no new ground: RULES 7.1).
const h3 = (p) => `${trail('Kokkad family', T(p.name))}
  <div class="ident">${avatar(p, 'lg')}<div class="who">${heading(p)}
  <p class="rl1"><span class="r">${T(p.rl)}</span> · ${p.fam}</p>${photoLink(p)}</div></div>
  <dl class="facts3">${p.mem ? `<div><dt>Status</dt><dd>${memTag(true)}</dd></div>` : ''}${p.facts.map(([, l, v]) => `<div><dt>${l}</dt><dd>${v.replace(' · ', '<br>')}</dd></div>`).join('')}</dl>`;
const LAYOUTS = { today, h1, h2, h3 };
const pageTop = (kind, p) => `${status}${topbarEdit(p.name.split(' ')[0])}<div class="body" style="padding-bottom:8px">${LAYOUTS[kind](p)}
  <div class="addrel">${rows(Q('Add a relative'))}</div>${group('Parents')}</div>`;

const HCSS = `<style>
.avw{position:relative;flex:none;align-self:flex-start}
.badge{position:absolute;right:-4px;bottom:-4px;width:28px;height:28px;border-radius:14px;background:#fff;border:1px solid var(--hairline);display:flex;align-items:center;justify-content:center}
.badge .ic{width:18px;height:18px;color:var(--ink)}
.av.photo.lg{width:72px;height:72px;flex:none;align-self:flex-start}
.av.xl{width:112px;height:112px}
.av.ob.xl .f2{width:72px;height:72px;stroke-width:1.5}
.ident{margin-top:4px}
.plink{display:inline-flex;align-items:center;gap:6px;min-height:48px;margin:-8px 0;color:var(--link);font-size:calc(16px*var(--k));font-weight:600}
.plink .ic{width:18px;height:18px;flex:none}
.plink.big{font-size:calc(17px*var(--k));margin:0}
.dets{margin-top:16px}
.det{display:flex;align-items:center;gap:12px;font-size:calc(17px*var(--k));line-height:1.4;padding:2px 0}
.det .ic{width:22px;height:22px;flex:none}
.fl{color:var(--muted)}
.rl1{font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted);margin-top:2px;overflow-wrap:anywhere}
.rl1 .r{color:var(--ink);font-weight:500}
.facts1{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:16px;font-size:calc(16px*var(--k));line-height:1.4}
.facts1>.ic{width:20px;height:20px}
.h2{display:flex;flex-direction:column;align-items:center;text-align:center;margin-top:8px}
.h2 .avw,.h2 .av{align-self:center}
.h2 .plink{margin:2px 0 4px}
.h2 .display{margin-top:4px}
.h2 .rl{font-size:calc(17px*var(--k));line-height:1.53;font-weight:500;color:var(--ink);margin-top:2px}
.facts2{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 10px;margin-top:10px;font-size:calc(16px*var(--k));line-height:1.4}
.facts3{margin:16px 0 0;border-top:1px solid var(--hairline);border-bottom:1px solid var(--hairline);padding:4px 0}
.facts3 div{display:grid;grid-template-columns:calc(96px*var(--k)) 1fr;gap:12px;padding:8px 0;font-size:calc(16px*var(--k));line-height:1.4}
.facts3 div+div{border-top:1px solid var(--hairline)}
.facts3 dt{color:var(--muted)}
.facts3 dd{margin:0;font-weight:500}
.addrel{margin-top:12px}
.frame[style*="--k:2"] .ident{flex-direction:column;align-items:flex-start;gap:12px}
.frame[style*="--k:2"] .facts3 div{grid-template-columns:1fr;gap:0}
</style>`;

const COLS = [
  { k: 'today', lbl: 'Today', tag: 'before', tagText: 'Live today', pro: '—', con: 'The chip breaks name → relation; the badge and “Add photo” repeat each other; Ormma floats apart; uneven gaps.' },
  { k: 'h1', lbl: 'H1 · compact left', tag: 'rec', tagText: 'Recommended', pro: 'Shortest; reads name → relation → dates; one photo control in the text column; the chip joins its date.', con: 'Relation and family share a line, so a long relation wraps to two.' },
  { k: 'h2', lbl: 'H2 · centred, like WhatsApp', tag: 'prop', tagText: 'Option', pro: 'Photo first, “Edit photo” right under it; calm and familiar from WhatsApp.', con: 'About 100 px taller, so relatives start lower; centred lines are harder to scan; unlike every other page.' },
  { k: 'h3', lbl: 'H3 · left with a facts list', tag: 'prop', tagText: 'Option', pro: 'Tidy, labelled dates; room to grow (birthday, ormma, age).', con: 'Most height and the most lines; a “Status” label for one chip; form-like for a family page.' },
];
const frames = [];
for (const c of COLS) {
  frames.push({ id: `${c.k}-m`, col: c.k, row: 0, html: pageTop(c.k, PEOPLE.antony) });
  frames.push({ id: `${c.k}-p`, col: c.k, row: 1, html: pageTop(c.k, PEOPLE.thomas) });
  frames.push({ id: `${c.k}-b`, col: c.k, row: 2, html: pageTop(c.k, PEOPLE.antony), k: 2 });
}
const ROWS = ['In memory, no photo', 'With a photo', 'In memory, 200% text'];
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}${HCSS}</head>
<body style="margin:0"><main class="frame" style="height:auto;min-height:0;${f.k ? '--k:' + f.k : ''}">${f.html}</main></body></html>`;

(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0; const heights = {};
  for (const f of frames) {
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const res = await p.evaluate(() => {
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5)) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.tgt,.topbar .slot,.tedit,.qadd')) { const q = e.getBoundingClientRect(); if (q.height && (q.height < 47.5 || q.width < 47.5)) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`); }
      // Where "Add a relative" lands: how much the header takes before the relatives.
      const a = fr.querySelector('.addrel').getBoundingClientRect().top - fr.querySelector('.topbar').getBoundingClientRect().bottom;
      return { o, a: Math.round(a) };
    });
    if (res.o.length) { warnings++; console.log('WARN', f.id, [...new Set(res.o)]); }
    heights[f.id] = res.a;
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
  }
  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const cell = (f) => `<figure><div class="lbl">${ROWS[f.row]}</div><div class="cap">“Add a relative” ${heights[f.id]} px below the top bar</div>
    <div class="shot"><img style="width:375px" src="file://${path.join(tmp, f.id + '.png')}"></div></figure>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.grid{display:grid;grid-template-columns:repeat(4,375px);gap:28px 56px;margin-top:24px;align-items:start}
.colh .lbl{font-size:24px;font-weight:700} .colh p{font-size:17px;font-weight:500;line-height:1.4;margin-top:6px;color:#2A2D33} .colh b{font-weight:700}
figure .cap{min-height:0;margin:2px 0 10px;font-size:15px} .note{max-width:1676px}</style></head><body>
<header>${logo}<h1>Person page header: three layouts</h1></header>
<p class="idea" style="max-width:1676px">Today the “In memory” chip breaks name → relation, the camera badge and “Add photo” say the same thing, Ormma floats apart and the gaps are uneven. Each layout keeps one photo control (tap a photo to enlarge it), puts the dates in one place, and keeps the fixed words. Screen readers hear the name, “in memory”, then the relation, in every option. True size, 375 wide; sample names.</p>
<div class="grid">${COLS.map((c) => `<div class="colh"><div class="${c.tag}">${c.tagText}</div><div class="lbl">${c.lbl}</div>${c.k === 'today' ? `<p><b>−</b> ${c.con}</p>` : `<p><b>+</b> ${c.pro}</p><p><b>−</b> ${c.con}</p>`}</div>`).join('')}
${[0, 1, 2].map((r) => COLS.map((c) => cell(frames.find((f) => f.col === c.k && f.row === r))).join('')).join('')}</div>
<p class="note"><b>Recommendation: H1.</b> It fixes all four problems with the least change: the name is followed straight by who they are (“Memma Antony’s husband · Kokkad family”), the chip sits with its date (“In memory · Ormma 1 October 2001”), the camera badge goes and one small “Add photo” or “Edit photo” stays in the text column, and the spacing follows one rhythm (4 inside the block, 16 between blocks). It is also the shortest, so “Add a relative” and the relatives stay in view on arrival. H2 is the one to pick if the photo should lead; H3 if many more facts are coming.</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'person-header-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('person-header-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

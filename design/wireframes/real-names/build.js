#!/usr/bin/env node
// Show a person's real name, not only the pet name (backlog, Tony 28 Dec 2026). Four options, drawn on the same
// family list at 375 true size, each with long names at 375, 320 and 200% text, the person heading and a Search row.
// Rules for every option: only when the real given name differs from the pet name; given name only (the house name is
// already the family); screen readers hear "Peramachi, Monamma". Rows whose real name matches or is missing don't change.
// Reuses ../remove-link/build.js (its live-avatar and kit block: B2 figures, the batch 1 kit), read and run here.
// One sheet, rendered at 1x: png/real-names-overview.png.
// Usage: node design/wireframes/real-names/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-real-names-'));
fs.mkdirSync(pngDir, { recursive: true });
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

// ---------- the remove-link helpers: live avatars (v2, B2) and the batch 1 kit ----------
const H = new Function('fs', 'path', 'wf', 'b1dir', 'root', 'tmp', 'read', 'cut',
  cut(read('remove-link/build.js'), '// ---------- live avatars', '// ---------- pages ----------', 'remove-link helpers') +
  '\nreturn { G, AV, K, ic, mark, status, topbar, topbarEdit, tabs, group, trail, P, Q, rows, sheetCss, pngSize, css, PAGE_CSS };')(
  fs, path, wf, b1dir, root, tmp, read, cut);
const { G, AV, K, ic, mark, status, topbar, topbarEdit, tabs, group, trail, P, Q, sheetCss, pngSize, css, PAGE_CSS } = H;
Object.assign(G, { Achachen: 'm', Peramachi: 'f', Memachan: 'm', Kunju: 'f', Baby: 'f', Kunjoonjamma: 'f', Thankachan: 'm', Ammachi: 'f', Monu: 'm' });
const T = (s) => s.replace(/'/g, '’');

// ---------- people: [pet, real given name or '', second line, second line with real names (option 4)] ----------
const PEOPLE = {
  Achachen: ['Varkey', 'Kokkad family · age 84', 'Kokkad family · age 84'],
  Peramachi: ['Monamma', "Achachen's wife · age 80", "Varkey's wife · age 80"],
  Memachan: ['James', "Achachen's son · age 58", "Varkey's son · age 58"],
  Kunju: ['Mariamma', "Memachan's wife · age 55", "James's wife · age 55"],
  Tony: ['Tony', "Memachan's son · age 30", "James's son · age 30"], // the same: no change
  Tina: ['', "Memachan's daughter · age 27", "James's daughter · age 27"], // no real name added: no change
  Baby: ['Elizabeth', "Achachen's daughter · age 52", "Varkey's daughter · age 52"],
  Joy: ['', "Achachen's son · age 49", "Varkey's son · age 49"],
  Kunjoonjamma: ['Mariakutty', 'from the Puthenpurakkal family', 'from the Puthenpurakkal family'],
  Thankachan: ['Sebastian', "Baby's husband · age 54", "Elizabeth's husband · age 54"],
  Ammachi: ['Annamma', "Achachen's mother", "Varkey's mother"],
  Monu: ['', "Joy's son · Kokkad family", "Joy's son · Kokkad family"],
};
const differs = (pet) => { const r = PEOPLE[pet][0]; return r && r !== pet; };
// The name part of a row (or heading) for an option. 4 shows the real name in place of the pet name when the switch is on.
const nameHtml = (opt, pet) => {
  if (!differs(pet)) return pet;
  const r = PEOPLE[pet][0];
  if (opt === 1) return `<span>${pet}</span><span class="rn">${r}</span>`;
  if (opt === 2) return `<span>${pet}</span><span class="rn">(${r})</span>`;
  if (opt === 4) return r;
  return pet;
};
const relHtml = (opt, pet) => {
  const [r, line, swapped] = PEOPLE[pet];
  if (opt === 3 && differs(pet)) return `${r} · ${T(line)}`;
  return T(opt === 4 ? swapped : line);
};
const said = (pet) => (differs(pet) ? `${pet}, ${PEOPLE[pet][0]}` : pet); // what a screen reader hears first
// A person row: the kit's row, with the name part and second line for this option.
const row = (opt, pet, o = {}) => P(pet, relHtml(opt, pet), '', { lv: o.lv, id: o.id, spouse: o.sp, mem: o.mem })
  .replace(`<div class="nm">${pet}`, `<div class="nm" aria-label="${T(said(pet))}">${nameHtml(opt, pet)}`);

const OPT_CSS = `<style>
.nm .rn{font-weight:400;color:var(--muted)}
.display .rn{font-weight:400;color:var(--muted);letter-spacing:0}
.sw{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;margin-top:8px;font-size:calc(16px*var(--k));font-weight:500}
.sw .tg{flex:none;width:52px;height:32px;border-radius:16px;background:var(--ink);position:relative}
.sw .tg i{position:absolute;right:3px;top:3px;width:26px;height:26px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center}
.sw .tg .ic{width:16px;height:16px;stroke-width:3;color:var(--ink)}
.panel0{padding-top:4px;padding-bottom:8px}
</style>`;

// ---------- frames ----------
const ITEMS = (opt) => [
  { p: 'Achachen', id: 'a' }, { p: 'Peramachi', id: 'pe', sp: 1 },
  { p: 'Memachan', lv: 1, id: 'me' }, { p: 'Kunju', lv: 1, id: 'ku', sp: 1 },
  { p: 'Tony', lv: 2 }, { p: 'Tina', lv: 2, id: 'ti' },
  { p: 'Baby', lv: 1 }, { p: 'Joy', lv: 1, id: 'jo' },
].map((it) => row(opt, it.p, it));
const famList = (opt) => `${status}${topbar('back').replace('<div class="slot"></div></div>', `<div class="tedit">${ic('edit')}<span>Edit</span></div></div>`)}
<div class="body vs">
  <h1 class="title" style="padding-top:12px">Kokkad family</h1><p class="meta" style="margin-top:4px">10 people</p>
  ${opt === 4 ? `<div class="sw tgt" role="switch" aria-checked="true"><span>Show real names</span><span class="tg"><i>${ic('check')}</i></span></div>` : ''}
  <div class="group first">Eldest first</div>
  <div class="rows thread m4">${ITEMS(opt).join('')}${Q('Add a child of Achachen', { lv: 1 })}<div class="tl" data-from="pe" data-to="jo"></div><div class="tl" data-from="ku" data-to="ti"></div></div>
</div>${tabs()}`;
const longRows = (opt) => `<div class="body panel0"><div class="rows">${row(opt, 'Kunjoonjamma')}${row(opt, 'Thankachan')}${row(opt, 'Ammachi', { mem: true })}</div></div>`;
const heading = (opt) => `<div class="body" style="padding-bottom:16px">${trail('Kokkad family', 'Peramachi')}
  <div class="ident" style="margin-top:4px">${AV('Peramachi', '', 'lg')}<div class="who"><h1 class="display" aria-label="${said('Peramachi')}">${opt === 1 ? 'Peramachi <span class="rn">Monamma</span>' : opt === 2 ? 'Peramachi <span class="rn">(Monamma)</span>' : opt === 4 ? 'Monamma' : 'Peramachi'}</h1>
  <p class="rl">${opt === 3 ? 'Monamma · ' : ''}${T(opt === 4 ? "Varkey's wife" : "Achachen's wife")}</p><p class="meta fm">Kokkad family</p></div></div></div>`;
const search = (opt) => `${status}${topbar()}<div class="body" style="padding-bottom:12px"><h1 class="title" style="padding-top:12px">Search</h1>
  <div class="search" style="margin-top:16px;border:2px solid var(--ink);color:var(--ink)">${ic('search')}<span>Mon</span></div>
  <div class="rows" style="margin-top:8px">${row(opt, 'Peramachi')}${row(opt, 'Monu')}</div></div>`;

const OPTS = [
  { n: 1, h: 'Option 1: the real name after the pet name, in grey', tag: 'rec', tagText: 'Recommended',
    pro: 'Both names at a glance; the pet name still leads; no extra line; regular grey keeps it quiet.', con: 'A long pair wraps the real name to its own line at 320 or 200% (never cut).' },
  { n: 2, h: 'Option 2: the real name in brackets', tag: 'prop', tagText: 'Option',
    pro: 'A familiar way to write “also called”.', con: 'Brackets on many rows add clutter, and some read the bracketed name as the nickname.' },
  { n: 3, h: 'Option 3: the real name leads the second line', tag: 'prop', tagText: 'Option',
    pro: 'Name lines are untouched, so pet names still line up and scan fast.', con: 'The busiest line gets longer and wraps more; “Monamma ·” reads like a relation, not her name.' },
  { n: 4, h: 'Option 4: a “Show real names” switch', tag: 'prop', tagText: 'Option',
    pro: 'The page stays exactly as today until someone asks.', con: 'Hidden: few will find it; when on, the pet name disappears and every relation line changes too.' },
];
const frames = [];
for (const o of OPTS) {
  frames.push({ id: `f${o.n}`, opt: o.n, lbl: 'Family page', html: famList(o.n), lines: true, long: true });
  frames.push({ id: `l${o.n}`, opt: o.n, lbl: 'Long names, 375', html: longRows(o.n), auto: true });
  frames.push({ id: `n${o.n}`, opt: o.n, lbl: '320', html: longRows(o.n), auto: true, w: 320 });
  frames.push({ id: `b${o.n}`, opt: o.n, lbl: '200% text', html: longRows(o.n), auto: true, k: 2 });
  frames.push({ id: `h${o.n}`, opt: o.n, lbl: 'Person heading', html: heading(o.n), auto: true });
  frames.push({ id: `s${o.n}`, opt: o.n, lbl: 'Search “Mon”', html: search(o.n), auto: true });
}
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}${OPT_CSS}</head>
<body style="margin:0"><main class="frame${f.auto ? '' : ' tabbed'}${f.long ? ' long' : ''}${f.w === 320 ? ' w320' : ''}" style="${f.auto ? 'height:auto;min-height:0;' : ''}${f.k ? '--k:' + f.k : ''}">${f.html}</main><script>${K.drawLines.toString()}</script></body></html>`;

// ---------- render ----------
(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0; const wraps = {};
  for (const f of frames) {
    await p.setViewportSize({ width: f.w || 375, height: 812 });
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const res = await p.evaluate((lines) => {
      if (lines) drawLines();
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [], wrapped = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5)) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.tgt,.topbar .slot,.tedit,.qadd,.prow')) { const q = e.getBoundingClientRect(); if (q.height && (q.height < 47.5 || q.width < 47.5)) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`); }
      // Which names take more than one line (allowed: names are never cut; RULES 6.6, 6.7).
      // Only the name text counts, not the "In memory" tag, which has its own place.
      for (const e of fr.querySelectorAll('.prow .nm')) {
        const tops = new Set();
        for (const n of e.childNodes) { if (n.nodeType === 1 && n.classList.contains('tag')) continue; const rg = document.createRange(); rg.selectNodeContents(n); for (const q of rg.getClientRects()) if (q.width > 1) tops.add(Math.round(q.top / 4)); }
        if (tops.size > 1) wrapped.push(e.getAttribute('aria-label'));
      }
      return { o, wrapped };
    }, !!f.lines);
    if (res.o.length) { warnings++; console.log('WARN', f.id, [...new Set(res.o)]); }
    wraps[f.id] = res.wrapped;
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
  }

  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const wrapNote = (f) => (f.id[0] === 'f' || f.id[0] === 's' || f.id[0] === 'h' ? '' : wraps[f.id].length ? `Wraps: ${wraps[f.id].join('; ')}` : 'No name wraps');
  const fig = (f) => `<figure style="width:${f.w || 375}px"><div class="lbl">${f.lbl}</div><div class="cap">${wrapNote(f)}</div>
    <div class="shot"><img style="width:${f.w || 375}px" src="file://${path.join(tmp, f.id + '.png')}"></div></figure>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:52px;font-size:16px} .pc{font-size:19px;font-weight:500;margin-top:8px;line-height:1.45;max-width:2400px} .pc b{font-weight:700}
h2{margin-top:56px}</style></head><body>
<header>${logo}<h1>Show the real name, not only the pet name</h1></header>
<p class="idea" style="max-width:2450px">The same family page four ways, true size. Only when the real given name differs from the pet name (Peramachi, Monamma); Tony (the same) and Tina, Joy and Monu (none added) don’t change. Given name only: the house name is already the family. Screen readers hear “Peramachi, Monamma”. Search already finds real names.</p>
${OPTS.map((o) => `<h2><span class="${o.tag}" style="margin:0 12px 0 0;font-size:14px;vertical-align:4px">${o.tagText}</span>${o.h}</h2>
<p class="pc"><b>+</b> ${o.pro} &nbsp; <b>−</b> ${o.con}</p>
<div class="row">${frames.filter((f) => f.opt === o.n).map(fig).join('')}</div>`).join('\n')}
<p class="note" style="max-width:2450px"><b>Recommendation: option 1.</b> The pet name stays first and bold, so the page reads as today; the real name follows in the regular grey already used for second lines, so it adds no new colour, weight or line. It shows only where it adds something (five of the eight here). A long pair moves the real name to its own line rather than cutting it, as at 320 and 200%. The heading uses the same pattern, so people learn it once; Search shows the name it matched on (“Mon” finds Monamma).</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'real-names-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('real-names-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

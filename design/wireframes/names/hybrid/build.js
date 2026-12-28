#!/usr/bin/env node
// Pet name or full name, the hybrid (Tony, 28 Dec 2026: "a mix of A and C"). Drawing only; no app code.
// One "Name" box with A's tiles "Which name is this?" Called name / Full name. The app pre-selects the tile from what
// is typed: one word, Called name; two or more words (initials count: "C T Mary"), Full name. No hint line. The second
// box is named for the other one. Whatever is entered first is the main name, everywhere.
// Rules drawn: the guess only runs until she taps a tile herself; the tiles stay in view under the box and change with
// no animation; an existing person is never re-guessed; the same name twice is "Same as above. Saved once.".
// Same kit as ../build.js. Sample names only: Mary Paul, called Molly, Parambil family.
// Usage: node design/wireframes/names/hybrid/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '../..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-names-hybrid-'));
fs.mkdirSync(pngDir, { recursive: true });
for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(pngDir, f));
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

// ---------- live avatars: v2 figures, colours B2 ----------
const FIGS = new Function(cut(read('avatar-v2/build.js'), 'const SHOULDERS', 'const COL =', 'avatar v2 figures') + 'return FIGS;')();
const G = { Annie: 'f', Ben: 'm', 'Mary Paul': 'f', Molly: 'f', David: 'm', 'Paul Parambil': 'm', 'Lucy Paul': 'f', 'Rosa Gomez': 'f' };
const fig = (g) => `<svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[g]}</svg>`;
const AV = (name, tint, cls = '') => (G[name] ? `<div class="av ob g${G[name]} ${cls}">${fig(G[name])}</div>` : `<div class="av ${tint} ${cls}">${name[0]}</div>`);

// ---------- batch 1 kit ----------
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- page parts ----------', 'batch 1 kit') +
  cut(b1src, 'const list = ', 'const ph = ', 'batch 1 list') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, status, topbar, topbarEdit, tabs, group, trail, gender, P, Q, rows, list, addsep, sheetCss, css, drawLines, pngSize };')(
  fs, path, b1dir, root, tmp, AV);
const { I, ic, status, topbar, topbarEdit, tabs, group, trail, gender, P, rows, list, sheetCss, drawLines, pngSize } = K;
const T = (s) => s.replace(/'/g, '’');
I.people = I.people || '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>';
I.camera = '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>';
I.info = '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 7.5v.5"/>';
const css = K.css + `<link rel="stylesheet" href="file://${path.join(wf, 'avatar-v2/avatar-v2.css')}">`;
const PAGE_CSS = `<style>
:root{--man-ink:#5985E8;--man-tint:#EEF3FF;--woman-ink:#D6628F;--woman-tint:#FFF0F5}
.frame{width:375px;height:812px}
.topbar{z-index:2;box-shadow:0 10px 0 #fff}
.av.ob .f2{width:32px;height:32px;stroke-width:1.5}
.av.ob.lg .f2{width:48px;height:48px;stroke-width:1.5}
.input .v{font-weight:500}
.input .caret{display:inline-block;width:2px;height:calc(24px*var(--k));background:var(--focus);margin-left:1px;vertical-align:middle}
.input .ic{flex:none;width:22px;height:22px;color:var(--ink)}
.field>.q{font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted);margin-top:12px;font-weight:500}
.field>.choice2{margin-top:8px}
.same{display:flex;gap:8px;align-items:flex-start;margin-top:8px;font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted)}
.same .ic{width:20px;height:20px;flex:none;margin-top:1px}
.guess{display:flex;gap:8px;align-items:center;margin-top:10px;font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted);font-weight:500}
.ident{margin-top:4px}
.avw{position:relative;flex:none}
.camb{position:absolute;z-index:2;right:-6px;bottom:-6px;width:36px;height:36px;border-radius:50%;background:#fff;border:1px solid var(--hairline);display:flex;align-items:center;justify-content:center}
.camb .ic{width:20px;height:20px}
.rl1{font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted);margin-top:4px;overflow-wrap:anywhere}
.rl1 .r{color:var(--ink);font-weight:600}
.dets{margin-top:16px}
.det{display:flex;align-items:flex-start;gap:8px;font-size:calc(17px*var(--k));line-height:1.45;padding:2px 0}
.det .ic{width:20px;height:20px;flex:none;color:var(--muted);margin-top:3px}
.det .fl{color:var(--muted)} .det .fv{font-weight:500}
.hline{height:1px;background:var(--hairline);margin:16px 0 0}
.hi{background:#FFF6D6;border-radius:6px;box-shadow:0 0 0 4px #FFF6D6}
.tl{width:.5px!important;background:var(--border)!important}
.touch{position:absolute;width:46px;height:46px;border-radius:50%;background:rgba(31,90,224,.22);border:2.5px solid var(--focus);z-index:20;pointer-events:none}
.frame[style*="--k:2"] .choice2{grid-template-columns:1fr}
</style>`;
const tapA = 'data-touch';

// ---------- form parts ----------
const caret = '<i class="caret"></i>';
const inp = (v, ph, o = {}) => `<div class="input${v ? '' : ' ph'}${o.focus ? ' focus' : ''}">${v ? `<span class="v">${v}${o.focus ? caret : ''}</span>` : `${o.focus ? caret : ''}${ph}`}</div>`;
const fieldBox = (label, v, ph, o = {}) => `<div class="field"${o.id ? ` id="${o.id}"` : ''}><label>${label}</label>${o.hint ? `<div class="hint">${o.hint}</div>` : ''}${inp(v, ph, o)}${o.after || ''}</div>`;
const tiles = (q, a, b, on, o = {}) => `${q ? `<div class="q">${q}</div>` : ''}<div class="choice2"><div class="choice${on === 0 ? ' on' : ''}"${o.tap === 0 ? ` ${tapA}` : ''}><i></i>${a}</div><div class="choice${on === 1 ? ' on' : ''}"${o.tap === 1 ? ` ${tapA}` : ''}><i></i>${b}</div></div>`;
const same = `<div class="same">${ic('info')}<span>Same as above. Saved once.</span></div>`;
// The add form: overline, title, the name block, then "Man or woman" (as live), then the age field top.
const form = (nameBlock, o = {}) => `${status}${topbar('back')}
<div class="body vs end24">
  ${o.edit ? '<h1 class="title" style="padding-top:12px">Edit Mary’s details</h1>' : `<p class="meta" style="padding-top:12px;font-weight:500">Add to Paul Parambil’s family</p><h1 class="title" style="margin-top:4px">Paul Parambil’s daughter</h1>`}
  <div id="names">${nameBlock}</div>
  <div id="g">${gender('f')}</div>${o.afterG || ''}
  <div class="field"><div class="pair" style="display:grid;grid-template-columns:1fr auto 1fr;gap:0 10px;align-items:end"><div><label style="display:block;font-size:calc(16px*var(--k));font-weight:600">Age</label>${inp('', 'Years')}</div><div style="height:56px;display:flex;align-items:center;color:var(--muted);font-weight:600">or</div><div><label style="display:block;font-size:calc(16px*var(--k));font-weight:600">Date of birth</label><div class="input ph">Day, month${ic('cal')}</div></div></div></div>
  <div class="btn primary" style="margin-top:32px">Save</div><div style="height:200px"></div>
</div>`;

// Today: "Name the family uses" + "Full name (if you know it)".
const today = (a) => fieldBox('Name the family uses', a, '', { hint: 'The name everyone calls them, like Joy or Annu.' });
const todayFull = (b) => fieldBox('Full name (if you know it)', b, 'Full name');
// A: "Name" + Which name is this? + the other field, named for what is missing.
const A = (v, kind, other, o = {}) => `${fieldBox('Name', v, '', { focus: o.focus, after: tiles('Which name is this?', 'Called name', 'Full name', kind, { tap: o.tap }) })}
  ${fieldBox(kind === 1 ? 'Called name (if different)' : 'Full name (if you know it)', other, kind === 1 ? 'What the family calls her' : 'Full name', { after: o.dup ? same : '' })}`;
// B: "Name" + "Other name (if any)".
const B = (v, other, o = {}) => `${fieldBox('Name', v, '', { focus: o.focus, hint: 'The name you know her by.' })}
  ${fieldBox('Other name (if any)', other, 'Pet name or full name', { after: o.dup ? same : '' })}`;
// C: one field; two or more words is taken as a full name and the tiles appear with Full name chosen.
const C = (v, guessFull, other, o = {}) => `${fieldBox('Name', v, '', { focus: o.focus, after: guessFull === null ? '' : `<div class="guess">${ic('info')}<span>${guessFull ? 'Looks like a full name.' : ''}</span></div>${tiles('', 'Called name', 'Full name', o.kind ?? (guessFull ? 1 : 0), { tap: o.tap })}` })}
  ${fieldBox((o.kind ?? (guessFull ? 1 : 0)) === 1 ? 'Called name (if different)' : 'Full name (if you know it)', other, (o.kind ?? (guessFull ? 1 : 0)) === 1 ? 'What the family calls her' : 'Full name')}`;
// D: two fields, either one is enough; once both are filled, "Show on pages as".
const D = (called, full, show, o = {}) => `${fieldBox('Called name', called, 'What the family calls her')}${fieldBox('Full name', full, 'Full name', { after: o.dup ? same : '' })}
  ${show === null ? '' : `<div class="field"><label>Show on pages as</label>${tiles('', called, full, show, { tap: o.tap })}</div>`}`;

// ---------- read back ----------
const cam = `<div class="camb">${ic('camera')}</div>`;
const personPage = (main, factLabel, factVal) => `${status}${topbarEdit('Mary')}
<div class="body vs">
  ${trail('Parambil family', main.split(' ')[0])}
  <div class="ident"><div class="avw">${AV('Mary Paul', '', 'lg')}${cam}</div><div class="who"><h1 class="display"><span class="hi">${main}</span></h1>
  <p class="rl1"><span class="r">Paul Parambil’s daughter</span> · Parambil family</p></div></div>
  <div class="dets"><div class="det">${ic('people')}<span><span class="fl">${factLabel}</span> <span class="fv"><span class="hi">${factVal}</span></span></span></div>
  <div class="det">${ic('cake')}<span><span class="fl">Birthday</span> <span class="fv">14 January · about 65</span></span></div></div>
  <div class="hline"></div>${rows(K.Q('Add a relative'))}
  ${group('Parents')}${rows(P('Paul Parambil', 'Father · about 92', ''), P('Lucy Paul', 'Mother', '', { mem: true }))}
</div>${tabs()}`;
const hiName = (n) => `<span class="hi">${n}</span>`;
const famPage = (o = {}) => `${status}${topbarEdit('Parambil')}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">Parambil family</h1>
  <p class="meta" style="margin-top:4px">7 people</p>
  <div class="group first">Eldest first</div>
  ${list([
    { p: ['Paul Parambil', 'Parambil family · about 92', ''], id: 'pp' },
    { p: ['Lucy Paul', T("Paul's wife"), ''], id: 'lp', sp: 1, mem: 1 },
    { p: ['Annie', 'Daughter · age 70', ''], lv: 1, id: 'an' },
    { p: ['Ben', 'Benny · Son · about 68', ''], lv: 1, id: 'be' },
    { p: [o.main || 'Mary Paul', `${o.other || 'Molly'} · Daughter · about 65`, ''], lv: 1, id: 'ma' },
    { p: ['Rosa Gomez', T("Mary's daughter · age 40"), ''], lv: 2, id: 'ro' },
    { p: ['David', 'Son', ''], lv: 1, id: 'da' },
  ], [['lp', 'da'], ['ma', 'ro']])}
</div>${tabs()}`;
const searchPage = (main, line) => `${status}${topbar()}
<div class="body vs">
  <h1 class="title" style="padding-top:12px">Search</h1>
  <div class="search" style="margin-top:16px;border:2px solid var(--ink);color:var(--ink)">${ic('search')}<span>Mol</span></div>
  <div style="margin-top:8px">${rows(P(main, line, ''))}</div>
</div>${tabs('Search')}`;
const datesPage = (main) => `${status}${topbar()}
<div class="body vs">
  <h1 class="title" style="padding-top:12px">Dates</h1><p class="meta" style="margin-top:4px">Birthdays and ormmas in the next 12 months.</p>
  ${group('January 2027')}${rows(P(main, 'Birthday · 14 January', ''), P('Rosa Gomez', 'Birthday · 22 January · turns 41', ''))}
  ${group('March 2027')}${rows(P('Ben', 'Birthday · 2 March', ''))}
</div>${tabs('Dates')}`;
// Mark the Mary row on the family page and Search.
const markMary = (h, main) => h.replace(`<div class="nm">${main}`, `<div class="nm">${hiName(main)}`);

// ---------- frames ----------
// H: the hybrid. kind: 0 Called name, 1 Full name (pre-selected by the words until she taps a tile).
const H = (v, kind, other, o = {}) => A(v, kind, other, o);
const ROWS = [
  { key: 'G', h: 'Typing: the tile follows the words', sub: 'one word, Called name; two or more words (initials count), Full name; no hint line, no animation', tag: 'rec', tagText: 'Hybrid', frames: [
    { id: 'h1-one-word', lbl: 'One word', html: form(H('Molly', 0, '', { focus: true })), note: 'Called name is chosen; the second box asks for the full name. Exactly A’s default.' },
    { id: 'h2-two-words', lbl: 'Two words', html: form(H('Mary Paul', 1, '', { focus: true })), note: 'At the space and the next letter, the tile moves to Full name and the second box becomes “Called name (if different)”. No message, no movement.' },
    { id: 'h3-initials', lbl: 'Initials count as words', html: form(H('C T Mary', 1, '', { focus: true })), note: '“C T Mary” is three words, so Full name, as Kerala full names with initials should be.' },
  ] },
  { key: 'X', h: 'A two-word pet name: one tap to correct', sub: 'once she taps a tile, it is hers; typing never changes it again', tag: 'rec', tagText: 'Hybrid', frames: [
    { id: 'h4-pet-guess', lbl: '“Baby Mol” guessed wrong', html: form(H('Baby Mol', 1, '', { tap: 0 })), note: 'Two words, so Full name is chosen. The tiles are right under the box, so she sees it and taps Called name.' },
    { id: 'h5-corrected', lbl: 'Corrected', html: form(H('Baby Mol', 0, 'Mary Paul')), note: 'Called name is hers now: editing the name further never flips it back. The second box asks for the full name again.' },
  ] },
  { key: 'F', h: 'Second box, the same name twice, and the edit form', sub: 'as A', tag: 'rec', tagText: 'Hybrid', frames: [
    { id: 'h6-second', lbl: 'Second box filled', html: form(H('Mary Paul', 1, 'Molly')), note: 'Full name first, called name second. Mary Paul will be the main name.' },
    { id: 'h7-same', lbl: 'Same name twice', html: form(H('Mary Paul', 1, 'Mary Paul', { dup: true })), note: '“Same as above. Saved once.” Grey, no warning colour; Save works.' },
    { id: 'h8-edit', lbl: 'Edit an existing person', html: form(H('Mary Paul', 1, 'Molly'), { edit: true }), note: 'The tiles show what was saved and are never re-guessed: retyping “Mary” alone keeps Full name until she taps.' },
  ] },
  { key: 'R', h: 'How it reads: the name entered first is the main name', sub: 'person page and family row; Search and Dates as in ../png/r3, r4', tag: 'rec', tagText: 'Hybrid', frames: [
    { id: 'h9-person', lbl: 'Person page', html: personPage('Mary Paul', 'Called name', 'Molly'), tabbed: true, note: 'Mary Paul as the heading; “Called name Molly” under it.' },
    { id: 'h10-family', lbl: 'Family page', html: markMary(famPage(), 'Mary Paul'), tabbed: true, lines: true, note: 'Mary Paul on the row; Molly leads the second line (the real-names rule).' },
    { id: 'h11-form-200', tagText: 'Hybrid at 200%', lbl: 'Two words, 200%', html: form(H('Mary Paul', 1, 'Molly')), k: 2, scroll: { id: 'names', top: 0 }, note: 'The tiles stack, right under the box; Full name chosen; the second box follows.' },
  ] },
];
const frames = ROWS.flatMap((r) => r.frames.map((f) => ({ ...f, row: r.key })));
const LOCKUP = `<div class="brand"><img src="file://${path.join(root, 'brand/marks/veedu-lockup-colour.svg')}" alt="Veedu" style="width:91px;height:28px;display:block"></div>`;
const withBrand = (h) => h.replace(/<div class="brand">[\s\S]*?<span>Veedu<\/span><\/div>/g, LOCKUP);
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}</head>
<body style="margin:0"><main class="frame${f.tabbed ? ' tabbed' : ''}"${f.k ? ` style="--k:${f.k}"` : ''}>${withBrand(f.html)}</main><script>${drawLines.toString()}</script></body></html>`;

(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0;
  for (const f of frames) {
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate(([scroll, lines]) => {
      if (lines) drawLines();
      const vs = document.querySelector('.body.vs');
      if (scroll) { const e = document.getElementById(scroll.id); if (e) vs.scrollTop += e.getBoundingClientRect().top - vs.getBoundingClientRect().top - scroll.top; }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const t of fr.querySelectorAll('[data-touch]')) {
        const rg = document.createRange(); rg.selectNodeContents(t); const tq = rg.getBoundingClientRect();
        const d = document.createElement('div'); d.className = 'touch';
        d.style.left = (tq.left + Math.min(tq.width / 2, 110) - r.left - 23) + 'px'; d.style.top = (tq.top + tq.height / 2 - r.top - 23) + 'px'; fr.appendChild(d);
      }
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5)) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.input,.choice')) if (e.scrollWidth > e.clientWidth + 1) o.push('text cut: ' + e.textContent);
      for (const e of fr.querySelectorAll('.qadd,.prow,.choice,.input,.tedit,.topbar .slot')) {
        const q = e.getBoundingClientRect(); if (!q.height) continue;
        if (q.height < 47.5 || q.width < 47.5) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`);
      }
      return o;
    }, [f.scroll, f.lines]);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(pngDir, f.id + '.png') });
  }

  // ---------- overview ----------
  const logo = `<img src="file://${path.join(root, 'brand/marks/veedu-mark-colour.svg')}" alt="" style="width:44px;height:44px">`;
  const figure = (f, r) => `<figure style="width:375px"><div class="${r.tag}">${f.tagText || r.tagText}</div><div class="lbl">${T(f.lbl)}</div><div class="cap">${T(f.note)}</div>
    <div class="shot"><img style="width:375px" src="file://${path.join(pngDir, f.id + '.png')}"></div></figure>`;
  const TABLE = [
    ['Rule', 'What happens'],
    ['Guess', 'One word: Called name. Two or more words, initials included: Full name. Checked as she types; the tiles and the second box’s label change together.'],
    ['Her choice wins', 'Once she taps a tile, the guess stops for this form. Typing never changes it again.'],
    ['Calm', 'No hint line, no animation, nothing moves: only the tick moves between tiles and the label under it changes. Tiles stay in view right under the box.'],
    ['Existing people', 'The edit form shows what was saved and never guesses.'],
    ['Same name twice', '“Same as above. Saved once.” The second name is saved empty.'],
    ['Main name', 'Whatever is entered first, called or full, is shown everywhere: heading, rows, Search, Dates.'],
    ['Data', 'A’s flag: mainIsFull (missing = false). calledName stays the name shown (its 160 uses don’t change); legalName holds the other name.'],
  ];
  const table = `<table class="cmp">${TABLE.map((r, i) => `<tr>${r.map((c, j) => (i === 0 || j === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:72px} h2:first-of-type{margin-top:36px}
.cmp{border-collapse:collapse;margin-top:28px;font-size:18px;line-height:1.4;max-width:2100px}
.cmp th,.cmp td{border-bottom:1px solid #D9DBE0;padding:10px 18px 10px 0;text-align:left;vertical-align:top}
.cmp th{font-weight:700} .cmp tr:first-child th{font-size:20px}</style></head><body>
<header>${logo}<h1>Pet name or full name: the hybrid of A and C</h1></header>
<p class="idea" style="max-width:2000px">${T('Tony’s pick: one “Name” box with A’s tiles, “Which name is this?”, and the tile pre-selected from what is typed, as in C but with no hint line. The name entered first is the main name. Mary Paul, called Molly, Parambil family. True size, 375 wide.')}</p>
${ROWS.map((r) => `<h2>${T(r.h)}<span>${T(r.sub)}</span></h2><div class="row">${r.frames.map((f) => figure(f, r)).join('')}</div>`).join('\n')}
<h2>The rules</h2>${table}
<p class="note" style="max-width:2000px;margin-top:28px">${T('<b>Why this works:</b> the usual one-word pet name is today’s form; a typed full name needs no tap at all; a two-word pet name costs one tap, which she can see because the tiles sit right under the box. Her tap always wins, and an existing person is never re-guessed.')}</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'h-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('h-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

#!/usr/bin/env node
// Age or date of birth: one field, four options (Tony, 28 Dec 2026, after watching an elder use the app).
// Why: age orders "Eldest first", birth years are often not known, and changing an age should be fast. Today the form
// shows Birthday (Day, Month, Year, "Leave the year empty if you don't know it.") and a link "Don't know the birthday?
// Type a rough age." that people did not find. Drawing only; no app code.
//   A. Side by side (Tony's screenshot): "Age" | or | "Date of birth"; the date opens a sheet, year "(if known)".
//   B. One field, two ways: an "Age" / "Date of birth" choice above one input; Age first.
//   C. Age first: "Age" number; a quiet "Add birthday" row opens Day, Month, "Year if known".
//   D. Birthday with a "Don't know the year" tick (the contacts pattern); ticked, "About how old?" appears.
// Every option stores what the app stores today (app/src/beta/model/dates.ts): birthDate as 'YYYY-MM-DD', 'YYYY' or
// '--MM-DD', and a rough age (ageRecorded, ageRecordedOn). No data change.
// Same method as ../merge-person/build.js: the batch 1 kit, list and page files are read from ../backlog-batch-1/build.js,
// the live avatar figures (v2, colours B2) from ../avatar-v2/build.js. Nothing is copied.
// Renders every frame at 375 px, 2x, one PNG each, plus one overview sheet at 1x (under 3000 x 7500) into png/.
// Sample names only (UX-COPY.md): the Parambil family.
// Usage: node design/wireframes/age-dob/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-age-dob-'));
fs.mkdirSync(pngDir, { recursive: true });
for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(pngDir, f));
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

// ---------- live avatars: v2 figures, colours B2 ----------
const FIGS = new Function(cut(read('avatar-v2/build.js'), 'const SHOULDERS', 'const COL =', 'avatar v2 figures') + 'return FIGS;')();
const G = { Annie: 'f', Ben: 'm', Clara: 'f', David: 'm', 'Paul Parambil': 'm', 'Lucy Paul': 'f' };
const fig = (g) => `<svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[g]}</svg>`;
const AV = (name, tint, cls = '') => (G[name] ? `<div class="av ob g${G[name]} ${cls}">${fig(G[name])}</div>` : `<div class="av ${tint} ${cls}">${name[0]}</div>`);

// ---------- batch 1 kit, its family-page list and page files ----------
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- page parts ----------', 'batch 1 kit') +
  cut(b1src, 'const list = ', 'const ph = ', 'batch 1 list') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, mark, status, topbar, topbarEdit, tabs, group, trail, shead, field, gender, P, Q, rows, list, addsep, sheetCss, css, drawLines, pngSize };')(
  fs, path, b1dir, root, tmp, AV);
const { I, ic, mark, status, topbar, topbarEdit, tabs, group, trail, shead, field, gender, Q, rows, list, addsep, sheetCss, drawLines, pngSize } = K;
const T = (s) => s.replace(/'/g, '’');
I.tick = '<path d="m5 12.5 4.5 4.5L19 7.5"/>';
I.people = I.people || '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>';
const css = K.css + `<link rel="stylesheet" href="file://${path.join(wf, 'avatar-v2/avatar-v2.css')}">`;
const PAGE_CSS = `<style>
:root{--man-ink:#5985E8;--man-tint:#EEF3FF;--woman-ink:#D6628F;--woman-tint:#FFF0F5}
.frame{width:375px;height:812px}
.topbar{z-index:2;box-shadow:0 10px 0 #fff}
.av.ob .f2{width:32px;height:32px;stroke-width:1.5}
.av.ob.lg .f2{width:48px;height:48px;stroke-width:1.5}
.u{color:var(--muted);font-weight:500;margin-left:auto}
.input .v{font-weight:500}
.input .ic{flex:none;width:22px;height:22px;color:var(--ink)}
/* A: two equal boxes, "or" between */
.pair{display:grid;grid-template-columns:1fr auto 1fr;gap:0 10px;align-items:end}
.pair label{display:block;font-size:calc(16px*var(--k));line-height:1.4;font-weight:600}
.pair .or{height:56px;display:flex;align-items:center;font-size:calc(16px*var(--k));font-weight:600;color:var(--muted)}
.pair .input{padding:0 14px}
.pair .input.focus{padding:0 13.5px}
.below{margin-top:8px}
/* the sheet's day, month, year */
.row3.yk{grid-template-columns:76px 1fr 112px}
.row2{display:grid;grid-template-columns:76px 1fr;gap:8px}
.row2 small{display:block;font-size:calc(15px*var(--k));font-weight:600;color:var(--muted);margin-top:8px}
.row2 .input{margin-top:8px}
/* D: the tick */
.tickrow{display:flex;align-items:center;gap:12px;min-height:48px;margin-top:8px;font-size:calc(17px*var(--k));font-weight:500}
.tickrow .bx{flex:none;width:26px;height:26px;border:1.5px solid var(--border);border-radius:6px;display:flex;align-items:center;justify-content:center}
.tickrow.on .bx{background:var(--ink);border-color:var(--ink)}
.tickrow .bx .ic{width:20px;height:20px;color:#fff;stroke-width:2.5}
/* C: the quiet row under the age field */
.cadd{margin-top:4px}
.cadd .rows{margin:0}.cadd .qadd{padding-left:0;padding-right:0;gap:8px}.cadd .qadd .pc{width:24px;justify-content:flex-start} /* aligned to the gutter, like the fields */
/* person page heading (DESIGN.md "Person heading") */
.ident{margin-top:4px}
.rl1{font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted);margin-top:4px;overflow-wrap:anywhere}
.rl1 .r{color:var(--ink);font-weight:600}
.dets{margin-top:16px}
.det{display:flex;align-items:flex-start;gap:8px;font-size:calc(17px*var(--k));line-height:1.45;padding:2px 0}
.det .ic{width:20px;height:20px;flex:none;color:var(--muted);margin-top:3px}
.det .fl{color:var(--muted)} .det .fv{font-weight:500}
.addrel{margin-top:12px}
.tl{width:.5px!important;background:var(--border)!important} /* one device pixel at 2x (RULES 5.5) */
.frame[style*="--k:2"] .pair{grid-template-columns:1fr}
.frame[style*="--k:2"] .pair .or{height:auto;margin-top:8px}
.frame[style*="--k:2"] .row3,.frame[style*="--k:2"] .row3.yk,.frame[style*="--k:2"] .row2,.frame[style*="--k:2"] .choice2{grid-template-columns:1fr}
</style>`;

// ---------- form parts ----------
// The age keeps its number on its line (a no-break space, as ageText in dates.ts).
const echo = (t) => (t ? `<div class="echo">${ic('check')}<span>${t.replace(/(age|about) (\d+)/g, '$1&nbsp;$2')}</span></div>` : '');
const box = (v, ph, o = {}) => `<div class="input${v ? '' : ' ph'}${o.focus ? ' focus' : ''}"${o.btn ? ' role="button"' : ''}>${v ? `<span class="v">${v}</span>` : ph}${o.unit && v ? `<span class="u">${o.unit}</span>` : ''}${o.icon ? ic(o.icon) : ''}</div>`;
const d3 = (d = {}, o = {}) => `<div class="row3 yk"><div><small>Day</small>${box(d.day, 'Day')}</div><div><small>Month</small>${box(d.month, 'Month', { icon: 'down' })}</div><div><small>${o.yl || 'Year (if known)'}</small>${box(d.year, 'Year')}</div></div>`;
const d2 = (d = {}) => `<div class="row2"><div><small>Day</small>${box(d.day, 'Day')}</div><div><small>Month</small>${box(d.month, 'Month', { icon: 'down' })}</div></div>`;
const alive = (mem) => `<div class="field" id="alive"><label>Alive or in memory</label><div class="choice2"><div class="choice${mem ? '' : ' on'}"><i></i>With us</div><div class="choice${mem ? ' on' : ''}"><i></i>In memory</div></div></div>`;
const ormma = `<div class="field"><label>Ormma day (the day they passed)</label><div class="hint">Leave the year empty if you don’t know it.</div>
  <div class="row3"><div><small>Day</small>${box('1', 'Day')}</div><div><small>Month</small>${box('October', 'Month', { icon: 'down' })}</div><div><small>Year</small>${box('2019', 'Year')}</div></div>${echo('1 October 2019')}</div>`;
// The Edit form. ageBlock is the option's field; mem = in memory.
const form = (ageBlock, o = {}) => `${status}${topbar('back')}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">Edit Annie’s details</h1>
  ${field('Name the family uses', 'Annie', { hint: 'The name everyone calls them, like Joy or Annu.' })}
  <div id="g">${gender('f')}</div>
  <div id="full">${field('Full name (if you know it)', 'Annie Paul')}</div>
  <div id="age">${ageBlock}</div>
  ${alive(o.mem)}${o.mem ? ormma : ''}
  <div class="btn primary" id="save" style="margin-top:32px">Save</div>
  <div class="btn danger tgt" style="margin-top:32px">Remove Annie from the tree</div><div style="height:200px"></div>
</div>`;
const sheet = (title, body) => `<div class="scrim"></div><div class="sheet"><div class="handle"></div>${shead(T(title))}${body}</div><div class="home-ind abs"></div>`;

// A. Side by side. The date box is a button: it opens "Annie's date of birth" (Day, Month, Year (if known), Done).
// A year fills the age in (the year wins); with no year, the age typed stays, so age and birthday are kept together.
const A = (age, dob, o = {}) => `<div class="field">
  <div class="pair"><div><label>Age</label>${box(age, 'Years', { unit: 'years', focus: o.focus })}</div><div class="or">or</div>
  <div><label>Date of birth</label>${box(dob, 'Day, month', { btn: true, icon: dob ? '' : 'cal' })}</div></div>
  <div class="hint below">A rough age is fine. The year can stay empty.</div>${echo(o.echo)}</div>`;
const Asheet = (d, e) => sheet("Annie's date of birth", `<div style="margin-top:4px">${d3(d)}</div>${echo(e)}<div class="btn primary" style="margin-top:24px">Done</div>`);
// B. One field, two ways: the choice tiles used for "Man or woman", then one input. Age is chosen first.
const B = (way, v = {}, e) => `<div class="field"><label>Age or date of birth</label>
  <div class="choice2"><div class="choice${way === 'age' ? ' on' : ''}"><i></i>Age</div><div class="choice${way === 'dob' ? ' on' : ''}"><i></i>Date of birth</div></div>
  ${way === 'age' ? `${box(v.age, 'Years', { unit: 'years', focus: v.focus })}<div class="hint below">A rough age is fine.</div>` : `${d3(v)}`}${echo(e)}</div>`;
// C. Age first; "Add birthday" (a quiet add row) opens Day, Month, Year if known.
const C = (age, d, e) => `<div class="field"><label>Age</label><div class="hint">A rough age is fine.</div>${box(age, 'Years', { unit: 'years' })}</div>
  ${d ? `<div class="field"><label>Birthday</label>${d3(d, { yl: 'Year if known' })}${echo(e)}</div>` : `<div class="cadd">${rows(Q('Add birthday'))}</div>`}`;
// D. Birthday with the contacts tick; ticked, the year goes and "About how old?" comes.
const D = (d, tick, age, e) => `<div class="field"><label>Birthday</label>${tick ? d2(d) : d3(d, { yl: 'Year' })}
  <div class="tickrow${tick ? ' on' : ''}" role="checkbox"><span class="bx">${tick ? ic('tick') : ''}</span>Don’t know the year</div>${tick ? '' : echo(e)}</div>
  ${tick ? `<div class="field" style="margin-top:16px"><label>About how old?</label>${box(age, 'Years', { unit: 'years' })}${echo(e)}</div>` : ''}`;

// ---------- read back (the same for every option: the data is the same) ----------
const personPage = `${status}${topbarEdit('Clara')}
<div class="body vs">
  ${trail('Parambil family', 'Clara')}
  <div class="ident">${AV('Clara', '', 'lg')}<div class="who"><h1 class="display">Clara</h1>
  <p class="rl1"><span class="r">Paul Parambil’s daughter</span> · Parambil family</p></div></div>
  <div class="dets"><div class="det">${ic('people')}<span><span class="fl">Full name</span> <span class="fv">Clara Paul</span></span></div>
  <div class="det">${ic('cake')}<span><span class="fl">Birthday</span> <span class="fv">14 August · about 65</span></span></div></div>
  <div class="addrel">${rows(Q('Add a relative'))}</div>
  ${group('Parents')}${rows(K.P('Paul Parambil', 'Father · about 92', ''), K.P('Lucy Paul', 'Mother', '', { mem: true }))}
</div>${tabs()}`;
const famPage = `${status}${topbarEdit('Parambil')}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">Parambil family</h1>
  <p class="meta" style="margin-top:4px">6 people</p>
  <div class="group first">Eldest first</div>
  ${list([
    { q: T("Add Paul Parambil's father or mother") },
    { p: ['Paul Parambil', 'Parambil family · about 92', ''], id: 'pp' },
    { p: ['Lucy Paul', T("Paul's wife"), ''], id: 'lp', sp: 1, mem: 1 },
    { p: ['Annie', 'Daughter · age 70', ''], lv: 1, id: 'an' },
    { p: ['Ben', 'Son · about 68', ''], lv: 1, id: 'be' },
    { p: ['Clara', 'Daughter · about 65', ''], lv: 1, id: 'cl' },
    { p: ['David', 'Son', ''], lv: 1, id: 'da' },
    { q: 'Add a child of Paul Parambil', lv: 1 },
  ], [['lp', 'da']])}
  ${addsep}${rows(Q('Add someone to this family'))}
</div>${tabs()}`;

// ---------- frames ----------
const NOTE_MEM = 'In memory: today a rough age counts on from the day it is typed and is never shown. “85” now, or when she passed? See README.';
const ROWS = [
  { key: 'A', h: 'A · Side by side', sub: 'Tony’s screenshot: “Age” or “Date of birth”, two equal boxes', tag: 'rec', tagText: 'A · Recommended', frames: [
    { id: 'a1-empty', lbl: 'Empty', html: form(A('', '')), scroll: 'g', note: 'Both ways in view at once. The date box shows “Day, month”: the year is not asked for up front.' },
    { id: 'a2-age', lbl: 'Age only', html: form(A('70', '', { focus: true })), scroll: 'g', note: 'Tap Age, type 70, Save. One tap. Reads “about 70”.' },
    { id: 'a3-sheet', lbl: 'Date of birth: the sheet', html: form(A('', '')) + Asheet({ day: '14', month: 'August' }, 'Birthday 14 August'), scroll: 'g', note: 'The box opens Day, Month, “Year (if known)”, and Done. Here the year is left empty.' },
    { id: 'a4-daymonth', lbl: 'Day and month only', html: form(A('', '14 Aug', { echo: 'Birthday 14 August' })), scroll: 'g', note: 'The box shows “14 Aug”. With no age, she goes last in Eldest first; typing 70 as well keeps both.' },
    { id: 'a5-full', lbl: 'Full date', html: form(A('70', '14 Aug 1956', { echo: '14 August 1956 · age 70' })), scroll: 'g', note: 'The year fills the age in (70). Changing the age later clears the year; the line under it says so.' },
    { id: 'a6-memory', lbl: 'In memory', html: form(A('85', ''), { mem: true }), scroll: 'full', note: NOTE_MEM },
  ] },
  { key: 'B', h: 'B · One field, two ways', sub: 'an “Age” / “Date of birth” choice above one input; Age first', tag: 'prop', tagText: 'B · Option', frames: [
    { id: 'b1-empty', lbl: 'Empty', html: form(B('age')), scroll: 'g', note: 'The same tiles as “Man or woman”. Age is chosen, so the age box is there at once.' },
    { id: 'b2-age', lbl: 'Age only', html: form(B('age', { age: '70', focus: true })), scroll: 'g', note: 'Type 70, Save. One tap.' },
    { id: 'b3-daymonth', lbl: 'Day and month only', html: form(B('dob', { day: '14', month: 'August' }, 'Birthday 14 August')), scroll: 'g', note: 'Choosing Date of birth swaps the box for Day, Month, Year (if known). The age is gone from view.' },
    { id: 'b4-full', lbl: 'Full date', html: form(B('dob', { day: '14', month: 'August', year: '1956' }, '14 August 1956 · age 70')), scroll: 'g', note: 'The line under it gives the age.' },
    { id: 'b5-memory', lbl: 'In memory', html: form(B('age', { age: '85' }), { mem: true }), scroll: 'full', note: NOTE_MEM },
  ] },
  { key: 'C', h: 'C · Age first, birthday optional', sub: '“Age”; a quiet “Add birthday” row opens Day, Month, Year if known', tag: 'prop', tagText: 'C · Option', frames: [
    { id: 'c1-empty', lbl: 'Empty', html: form(C('')), scroll: 'g', note: 'Age is the field. The birthday waits behind a quiet row.' },
    { id: 'c2-age', lbl: 'Age only', html: form(C('70')), scroll: 'g', note: 'Type 70, Save. One tap.' },
    { id: 'c3-daymonth', lbl: 'Day and month', html: form(C('70', { day: '14', month: 'August' }, 'Birthday 14 August · about 70')), scroll: 'g', note: '“Add birthday” opens in place. Age and birthday are kept together.' },
    { id: 'c4-full', lbl: 'Full date', html: form(C('70', { day: '14', month: 'August', year: '1956' }, '14 August 1956 · age 70')), scroll: 'g', note: 'A year fills the age in. The same “year wins” rule as A.' },
    { id: 'c5-memory', lbl: 'In memory', html: form(C('85'), { mem: true }), scroll: 'full', note: NOTE_MEM },
  ] },
  { key: 'D', h: 'D · Birthday with “Don’t know the year”', sub: 'the contacts pattern; ticked, “About how old?” appears', tag: 'prop', tagText: 'D · Option', frames: [
    { id: 'd1-empty', lbl: 'Empty', html: form(D({}, false)), scroll: 'g', note: 'Today’s birthday row with a tick under it. No age in sight until it is ticked.' },
    { id: 'd2-age', lbl: 'Age only', html: form(D({}, true, '70')), scroll: 'g', note: 'Tick, then type 70; Day and Month stay empty under “Birthday”, which reads oddly.' },
    { id: 'd3-daymonth', lbl: 'Day and month', html: form(D({ day: '14', month: 'August' }, true, '70', 'Birthday 14 August · about 70')), scroll: 'g', note: 'Ticked: the year goes. Age and birthday are kept together.' },
    { id: 'd4-full', lbl: 'Full date', html: form(D({ day: '14', month: 'August', year: '1956' }, false, '', '14 August 1956 · age 70')), scroll: 'g', note: 'Three boxes, like today.' },
    { id: 'd5-memory', lbl: 'In memory', html: form(D({}, true, '85'), { mem: true }), scroll: 'full', note: NOTE_MEM },
  ] },
  { key: 'R', h: 'How it reads back', sub: 'the same for every option: the data is the same', tag: 'before', tagText: 'All options', frames: [
    { id: 'r1-person', lbl: 'Person page', html: personPage, tabbed: true, note: 'Age and birthday on one line: “Birthday 14 August · about 65”. Today a rough age hides the birthday (one small change in labels.ts).' },
    { id: 'r2-eldest', lbl: 'Eldest first', html: famPage, tabbed: true, lines: true, note: 'Annie full date “age 70”; Ben age only “about 68”; Clara age and birthday “about 65”; David birthday only, no age, last.' },
  ] },
  { key: 'Z', h: 'A at 200% text', sub: 'everything in one column; nothing cut off', tag: 'rec', tagText: 'A · Recommended', frames: [
    { id: 'z1-empty-200', lbl: 'Empty, 200%', html: form(A('', '')), scroll: 'age', k: 2, note: 'The two boxes stack: Age, “or”, Date of birth.' },
    { id: 'z2-full-200', lbl: 'Full date, 200%', html: form(A('70', '14 Aug 1956', { echo: '14 August 1956 · age 70' })), scroll: 'age', k: 2, note: 'The date and the line under it wrap; the age stays beside its word.' },
    { id: 'z3-sheet-200', lbl: 'Sheet, 200%', html: form(A('', '')) + Asheet({ day: '14', month: 'August' }, 'Birthday 14 August'), scroll: 'age', k: 2, note: 'Day, Month, Year (if known) stack; Done is in view.' },
  ] },
];
const frames = ROWS.flatMap((r) => r.frames.map((f) => ({ ...f, row: r.key })));
// The top bar carries the live A3 lockup (brand/marks/veedu-lockup-colour.svg, 91 x 28), as ../merge-person/build.js.
const LOCKUP = `<div class="brand"><img src="file://${path.join(root, 'brand/marks/veedu-lockup-colour.svg')}" alt="Veedu" style="width:91px;height:28px;display:block"></div>`;
const withBrand = (h) => { const out = h.replace(/<div class="brand">[\s\S]*?<span>Veedu<\/span><\/div>/g, LOCKUP); if (out === h && h.includes('class="brand"')) throw new Error('top bar brand changed: not replaced'); return out; };
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}</head>
<body style="margin:0"><main class="frame${f.tabbed ? ' tabbed' : ''}"${f.k ? ` style="--k:${f.k}"` : ''}>${withBrand(f.html)}</main><script>${drawLines.toString()}</script></body></html>`;

// ---------- render ----------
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
      if (scroll) vs.scrollTop += document.getElementById(scroll).getBoundingClientRect().top - vs.getBoundingClientRect().top - 16;
      const sh = document.querySelector('.sheet'); if (sh && sh.getBoundingClientRect().top < 44) { sh.style.top = '44px'; sh.style.overflow = 'auto'; sh.scrollTop = sh.scrollHeight; sh.style.overflow = 'hidden'; }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.input')) if (e.scrollWidth > e.clientWidth + 1) o.push('text cut in a box: ' + e.textContent);
      for (const e of fr.querySelectorAll('.tgt,.tickrow,.qadd,.prow,.choice,.input,.shead .x')) {
        const q = e.getBoundingClientRect(); if (!q.height) continue;
        if (q.height < 47.5 || q.width < 47.5) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`);
      }
      return o;
    }, [f.scroll, f.lines]);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(pngDir, f.id + '.png') });
  }

  // ---------- overview sheet ----------
  const logo = `<img src="file://${path.join(root, 'brand/marks/veedu-mark-colour.svg')}" alt="" style="width:44px;height:44px">`;
  const figure = (f, r) => `<figure style="width:375px"><div class="${r.tag}">${r.tagText}</div><div class="lbl">${f.lbl}</div><div class="cap">${T(f.note)}</div>
    <div class="shot"><img style="width:375px" src="file://${path.join(pngDir, f.id + '.png')}"></div></figure>`;
  const TABLE = [
    ['', 'A · Side by side', 'B · Two ways', 'C · Age first', 'D · Year tick'],
    ['Age in view on arrival', 'Yes, as one of two equal boxes', 'Yes (chosen first)', 'Yes, the only field', 'No: only after the tick'],
    ['Taps: age / day+month / full date', '1 / 5 / 6', '1 / 4 / 5', '1 / 4 / 5', '2 / 3 / 4'],
    ['Age and birthday together', 'Yes', 'No: one or the other', 'Yes', 'Yes'],
    ['“The year can be left out” is plain', 'Yes: “Day, month”, “Year (if known)”', 'Yes: “Year (if known)”', 'Yes: “Year if known”', 'Yes, but a tick for a missing thing'],
    ['New parts', 'Paired boxes, a date sheet', 'None (choice tiles exist)', 'None (quiet add row exists)', 'A tick box (none in the app)'],
    ['Data change', 'None; form + one label', 'None', 'None; form + one label', 'None; form + one label'],
  ];
  const table = `<table class="cmp">${TABLE.map((r, i) => `<tr>${r.map((c, j) => (i === 0 || j === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:96px} h2:first-of-type{margin-top:36px}
.cmp{border-collapse:collapse;margin-top:28px;font-size:18px;line-height:1.4;max-width:2400px}
.cmp th,.cmp td{border-bottom:1px solid #D9DBE0;padding:10px 18px 10px 0;text-align:left;vertical-align:top}
.cmp th{font-weight:700} .cmp tr:first-child th{font-size:20px}</style></head><body>
<header>${logo}<h1>Age or date of birth: one field, four options</h1></header>
<p class="idea" style="max-width:2400px">An elder using the app: age orders “Eldest first”, birth years are often not known, and changing an age should be fast. Today the form asks for a birthday first and hides a rough age behind a link (“Don’t know the birthday? Type a rough age.”) that people did not find. Each option makes the age easy to see and keeps the year optional. None changes what is stored. Edit form for Annie Paul; today is 28 December 2026. Sample names; true size, 375 wide.</p>
${ROWS.map((r) => `<h2>${T(r.h)}<span>${T(r.sub)}</span></h2><div class="row">${r.frames.map((f) => figure(f, r)).join('')}</div>`).join('\n')}
<h2>Compared</h2>${table}
<p class="note" style="max-width:2400px;margin-top:28px"><b>Recommendation: A.</b> It is Tony’s layout, and the only one where age and date of birth are both in view at once with equal weight: the age is one tap, the date says “Day, month” so the year is plainly optional, and a year simply fills the age in.<br>
Keep age and birthday together when there is no year (“Birthday 14 August · about 65”), so an elder gets both a place in Eldest first and a row on Dates.<br>
If the sheet feels like one step too many in testing, C is the fallback: the same rules, with the birthday behind “Add birthday”.</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'age-dob-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('age-dob-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

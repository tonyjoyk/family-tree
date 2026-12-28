#!/usr/bin/env node
// Pet name or full name: four options (28 Dec 2026, after watching an elder add people). Drawing only; no app code.
// Problem: people add someone sometimes by pet name, sometimes by full name. Today the form asks "Name the family uses"
// (required, shown everywhere) and "Full name (if you know it)", so they type the same name twice or skip the full name.
// Direction (explore only this): the first field is a neutral "Name"; say whether it is the pet name or the full name;
// the other one is the second field; whatever was entered first is the main name.
//   A. "Name" + "Which name is this?" Called name / Full name (choice tiles, as "Man or woman"); default Called name.
//   B. "Name" + "Other name (if any)": the Contacts "Nickname" / "Also known as" pattern; no kind asked.
//   C. One "Name" field that guesses from the words: two or more words is taken as a full name (tiles appear to correct it).
//   D. Two fields, either one enough, + "Show on pages as" (the iOS Contacts "Prefer nickname" / display-name choice).
// Same method as ../edit-and-sticky/build.js: the batch 1 kit, list and page files are read from ../backlog-batch-1/build.js,
// the live avatar figures (v2, colours B2) from ../avatar-v2/build.js. Nothing is copied.
// Sample names only (UX-COPY.md): the Parambil family. Mary Paul, called Molly, is the person added.
// Usage: node design/wireframes/names/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-names-'));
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
const ROWS = [
  { key: 'T', h: 'Today', sub: '“Name the family uses” (required, shown everywhere) + “Full name (if you know it)”', tag: 'before', tagText: 'Today', frames: [
    { id: 't1-twice', lbl: 'Full name typed first', html: form(today('Mary Paul'), { afterG: todayFull('Mary Paul') }), note: 'She knows her as Mary Paul, so she types it first, then again as the full name. The pet name Molly is never asked for.' },
    { id: 't2-skipped', lbl: 'Or the full name skipped', html: form(today('Mary Paul'), { afterG: todayFull('') }), note: 'Or she leaves the second box empty. Either way “Molly”, the name the family uses, is lost.' },
  ] },
  { key: 'A', h: 'A · “Name”, then “Which name is this?”', sub: 'choice tiles under the field, as “Man or woman”; Called name is chosen at the start', tag: 'rec', tagText: 'A · Recommended', frames: [
    { id: 'a1-empty', lbl: 'Empty', html: form(A('', 0, '', { focus: true })), note: 'One neutral box, “Name”. Called name is already chosen, so the usual case needs no extra tap.' },
    { id: 'a2-called', lbl: 'Called name typed', html: form(A('Molly', 0, 'Mary Paul')), note: 'Exactly today’s form, in new words: the second box asks for the full name.' },
    { id: 'a3-full', lbl: 'Full name typed', html: form(A('Mary Paul', 1, 'Molly', { tap: 1 })), note: 'She types Mary Paul and taps Full name. The second box becomes “Called name (if different)”.' },
    { id: 'a4-same', lbl: 'Same name twice', html: form(A('Mary Paul', 1, 'Mary Paul', { dup: true })), note: 'A grey line, no warning colour: “Same as above. Saved once.” Save still works.' },
    { id: 'a5-edit', lbl: 'Edit form', html: form(A('Mary Paul', 1, 'Molly'), { edit: true }), note: 'The same boxes and tiles. Changing the tile only changes what the names are called; to show Molly first, she retypes them (D adds a switch).' },
  ] },
  { key: 'B', h: 'B · “Name” + “Other name (if any)”', sub: 'the Contacts “Nickname” / Facebook “Other names” pattern: no question about which is which', tag: 'prop', tagText: 'B · Option', frames: [
    { id: 'b1-empty', lbl: 'Empty', html: form(B('', '', { focus: true })), note: 'Two plain boxes. The first is what pages show.' },
    { id: 'b2-full', lbl: 'Full name first', html: form(B('Mary Paul', 'Molly')), note: 'Either order works; nothing to choose.' },
    { id: 'b3-same', lbl: 'Same name twice', html: form(B('Mary Paul', 'Mary Paul', { dup: true })), note: 'The same quiet line as A.' },
    { id: 'b4-person', lbl: 'Person page', html: personPage('Mary Paul', 'Also called', 'Molly'), tabbed: true, note: 'The app no longer knows which is the full name, so the page says “Also called”.' },
  ] },
  { key: 'C', h: 'C · One “Name” box that guesses', sub: 'a smart default with a visible correction (as Contacts splitting a name into parts)', tag: 'prop', tagText: 'C · Option', frames: [
    { id: 'c1-one', lbl: 'One word', html: form(C('Molly', null, '')), note: 'One word is taken as the called name; no question shows. The second box asks for the full name.' },
    { id: 'c2-two', lbl: 'Two words', html: form(C('Mary Paul', true, 'Molly')), note: '“Looks like a full name.” The tiles appear with Full name chosen; the second box asks for the called name.' },
    { id: 'c3-wrong', lbl: 'A two-word pet name', html: form(C('Baby Mol', true, '', { tap: 0 })), note: 'Many pet names have two words. The guess is wrong, and she has to notice and tap Called name.' },
  ] },
  { key: 'D', h: 'D · Two boxes, either is enough, + “Show on pages as”', sub: 'the display-name choice of iOS Contacts (“Prefer nickname”) and Google accounts', tag: 'prop', tagText: 'D · Option', frames: [
    { id: 'd1-both', lbl: 'Both typed', html: form(D('Molly', 'Mary Paul', 0, { tap: 1 })), note: 'Neither box is required alone. Once both are filled, she picks which shows on pages; the one typed first is chosen.' },
    { id: 'd2-same', lbl: 'Same name twice', html: form(D('Mary Paul', 'Mary Paul', null, { dup: true })), note: 'Same line as A; the “Show on pages as” choice goes, as there is nothing to choose.' },
    { id: 'd3-edit', lbl: 'Edit form', html: form(D('Molly', 'Mary Paul', 1), { edit: true }), note: 'Switch the main name any time, without retyping.' },
  ] },
  { key: 'R', h: 'How it reads: the main name is the one entered first', sub: 'A, C and D (B says “Also called” on the person page); then A at 200% text', tag: 'rec', tagText: 'A · Recommended', frames: [
    { id: 'r1-person', lbl: 'Person page', html: personPage('Mary Paul', 'Called name', 'Molly'), tabbed: true, note: 'Full name as the heading; the fact under it says “Called name Molly” (today it says “Full name”).' },
    { id: 'r2-family', lbl: 'Family page', html: markMary(famPage(), 'Mary Paul'), tabbed: true, lines: true, note: 'The other name leads the second line, as the real-names rule does now: “Molly · Daughter”. The list mixes pet and full names.' },
    { id: 'r3-search', lbl: 'Search', html: markMary(searchPage('Mary Paul', 'Molly · Parambil family'), 'Mary Paul'), tabbed: true, note: '“Mol” finds her by either name; the row names her as the family page does.' },
    { id: 'r4-dates', lbl: 'Dates', html: markMary(datesPage('Mary Paul'), 'Mary Paul'), tabbed: true, note: 'Dates shows the main name only, as today.' },

    { id: 'z1-form-200', tagText: 'A at 200% text', lbl: 'Full name typed, 200%', html: form(A('Mary Paul', 1, 'Molly')), k: 2, scroll: { id: 'names', top: 0 }, note: 'Name, the question, Called name, Full name (chosen), then “Called name (if different)”.' },
    { id: 'z2-person-200', tagText: 'A at 200% text', lbl: 'Person page, 200%', html: personPage('Mary Paul', 'Called name', 'Molly'), tabbed: true, k: 2, note: 'The heading and the “Called name” fact wrap in one column.' },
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
    ['', 'A · Which name is this?', 'B · Other name', 'C · Guess from words', 'D · Show on pages as'],
    ['Pattern', 'Choice tiles (as “Man or woman”)', 'Contacts “Nickname”, Facebook “Other names”', 'Smart default with a visible correction', 'iOS Contacts “Prefer nickname”; display-name choice'],
    ['Taps, called name first', '0 extra (default)', '0 extra', '0 extra', '0 extra (one name) / 1 (both)'],
    ['Taps, full name first', '1 (Full name tile)', '0', '0, but 1 when the guess is wrong', '0; 1 to choose what shows'],
    ['Knows which is the full name', 'Yes', 'No (“Also called”)', 'Yes, if the guess was checked', 'Yes'],
    ['Same name twice', 'Saved once, quiet line', 'Saved once, quiet line', 'Saved once, quiet line', 'Saved once; choice goes'],
    ['Change the main name later', 'Retype', 'Retype', 'Retype', 'One tap'],
    ['Risk for elders', 'One more question, already answered', 'Unclear what “other” means', 'Two-word pet names guessed wrong', 'Most to read; a choice of two names'],
    ['Data', '+ mainIsFull flag', 'None (legalName = “other name”)', '+ mainIsFull flag', '+ mainIsFull flag; the switch swaps the two'],
    ['Build effort', 'Small', 'Very small', 'Small + guess rules', 'Medium'],
  ];
  const table = `<table class="cmp">${TABLE.map((r, i) => `<tr>${r.map((c, j) => (i === 0 || j === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:72px} h2:first-of-type{margin-top:36px}
.cmp{border-collapse:collapse;margin-top:28px;font-size:18px;line-height:1.4;max-width:2100px}
.cmp th,.cmp td{border-bottom:1px solid #D9DBE0;padding:10px 18px 10px 0;text-align:left;vertical-align:top}
.cmp th{font-weight:700} .cmp tr:first-child th{font-size:20px}</style></head><body>
<header>${logo}<h1>Pet name or full name: four options</h1></header>
<p class="idea" style="max-width:2000px">${T('Watching an elder add people: sometimes she starts with the pet name, sometimes with the full name, so she types the same name twice or skips the full name. Each option starts with one neutral “Name” box; whatever is entered first is the main name. Mary Paul, called Molly, Parambil family. Highlighted: where the main name and the other name show. True size, 375 wide.')}</p>
${ROWS.map((r) => `<h2>${T(r.h)}<span>${T(r.sub)}</span></h2><div class="row">${r.frames.map((f) => figure(f, r)).join('')}</div>`).join('\n')}
<h2>Compared</h2>${table}
<p class="note" style="max-width:2000px;margin-top:28px">${T('<b>Recommendation: A.</b> One neutral “Name” box with the question right under it, already answered “Called name”, so the usual case is today’s form in kinder words and a full name typed first costs one tap. The app still knows which name is the full name, so pages can label it, and the same name typed twice is saved once.<br>Data: keep calledName as the name shown everywhere (its 160 uses don’t change) and legalName as the other name; add one flag, mainIsFull. Existing people are unchanged.<br>If people ask to show the other name instead, add D’s “Show on pages as” to the Edit form only.')}</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'names-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('names-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

#!/usr/bin/env node
// Editing a profile, round 2 (Tony, 28 Dec 2026). Drawing only; no app code.
// Feedback on round 1: A (a pencil on every detail row) is intuitive but repeats the top-bar Edit; B's big button takes too
// much attention; C (a pencil by the name) is interesting, but say "Edit" in words. Direction: ONE Edit control, a little
// more obvious than today's top-right "Edit", and no pencil on each row. Known patterns only:
//   1. "Edit" (pencil + word, as the top bar's today) moved beside the name; the top bar keeps no Edit at the top.
//   2. As 1, and the name and each detail are tappable too, with no pencils (opens the form at that field).
//   3. An outlined "Edit" pill at the right of the name row (the "Edit profile" pill of X and Threads profiles).
//   4. The top-bar "Edit" made a bordered pill (iOS 26 capsule bar buttons; Material 3 top app bar with an outlined button).
// Sticky name A (chosen): scrolled, the name shrinks into the top bar; Edit rides with it at the right of the bar.
// Same kit as ../build.js (batch 1 kit, v2 avatars). Sample names only: Clara Paul, Parambil family.
// Usage: node design/wireframes/edit-and-sticky/round2/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '../..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-edit-r2-'));
fs.mkdirSync(pngDir, { recursive: true });
for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(pngDir, f));
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

const FIGS = new Function(cut(read('avatar-v2/build.js'), 'const SHOULDERS', 'const COL =', 'avatar v2 figures') + 'return FIGS;')();
const G = { Clara: 'f', 'Paul Parambil': 'm', 'Lucy Paul': 'f', 'Mark Gomez': 'm', 'Rosa Gomez': 'f', 'Leo Gomez': 'm', Annie: 'f', Ben: 'm', David: 'm' };
const fig = (g) => `<svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[g]}</svg>`;
const AV = (name, tint, cls = '') => (G[name] ? `<div class="av ob g${G[name]} ${cls}">${fig(G[name])}</div>` : `<div class="av ${tint} ${cls}">${name[0]}</div>`);
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- page parts ----------', 'batch 1 kit') +
  cut(b1src, 'const list = ', 'const ph = ', 'batch 1 list') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, status, topbar, tabs, group, trail, field, gender, P, Q, rows, sheetCss, css, pngSize };')(fs, path, b1dir, root, tmp, AV);
const { I, ic, status, topbar, tabs, group, trail, field, gender, P, Q, rows, sheetCss, pngSize } = K;
const T = (s) => s.replace(/'/g, '’');
I.people = I.people || '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>';
I.camera = '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>';
const css = K.css + `<link rel="stylesheet" href="file://${path.join(wf, 'avatar-v2/avatar-v2.css')}">`;
const PAGE_CSS = `<style>
:root{--man-ink:#5985E8;--man-tint:#EEF3FF;--woman-ink:#D6628F;--woman-tint:#FFF0F5}
.frame{width:375px;height:812px}
.topbar{z-index:2;box-shadow:0 10px 0 #fff}
.av.ob .f2{width:32px;height:32px;stroke-width:1.5}.av.ob.lg .f2{width:48px;height:48px;stroke-width:1.5}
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
/* 2: the details are rows (48 targets) with no pencil */
.drows{margin:8px calc(-1*var(--gutter)) 0}
.drow{display:flex;align-items:center;gap:8px;min-height:48px;padding:6px var(--gutter);font-size:calc(17px*var(--k));line-height:1.45}
.drow .ic{width:20px;height:20px;flex:none;color:var(--muted)}
.drow .fl{color:var(--muted)}.drow .fv{font-weight:500}
.drow.pressed{background:var(--surface-pressed)}
/* the name row: name, then Edit at the right; wraps under the name when there is no room */
.nmrow{display:flex;align-items:flex-start;flex-wrap:wrap;gap:0 8px}
.nmrow h1{flex:0 1 auto;min-width:0}
.ebtn{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:48px;padding:0 4px;margin:0 0 0 4px;align-self:center;font-size:calc(17px*var(--k));font-weight:600;color:var(--ink);border-radius:8px}
.ebtn .ic{width:min(calc(20px*var(--k)),32px);height:min(calc(20px*var(--k)),32px)}
.ebtn.pill{margin:0 0 0 auto;align-self:center;padding:0 16px;min-height:40px;border:1.5px solid var(--ink);border-radius:999px;position:relative}
.ebtn.pill::after{content:"";position:absolute;inset:-4px 0}
.topbar .ebtn{margin:0 4px 0 0}
.topbar .ebtn.pill{margin:0 8px 0 0}
.hline{height:1px;background:var(--hairline);margin:16px 0 0}
/* the collapsed top bar (sticky A) */
.topbar.tt{display:grid;grid-template-columns:104px minmax(0,1fr) 104px;align-items:center;height:auto;min-height:56px;gap:4px;border-bottom:1px solid var(--hairline);box-shadow:none}
.topbar.tt>:first-child{justify-self:start}.topbar.tt>:last-child{justify-self:end}
.ttl{text-align:center;font-weight:700;font-size:calc(18px*var(--k));line-height:1.25;padding:6px 0}
.topbar.r{display:grid;grid-template-columns:104px 1fr 104px;align-items:center}
.topbar.r>:first-child{justify-self:start}.topbar.r>:last-child{justify-self:end}
.topbar.r .brand{position:static;transform:none;justify-self:center}
.touch{position:absolute;width:46px;height:46px;border-radius:50%;background:rgba(31,90,224,.22);border:2.5px solid var(--focus);z-index:20;pointer-events:none}
.pair{display:grid;grid-template-columns:1fr auto 1fr;gap:0 10px;align-items:end}
.pair label{display:block;font-size:calc(16px*var(--k));line-height:1.4;font-weight:600}
.pair .or{height:56px;display:flex;align-items:center;font-size:calc(16px*var(--k));font-weight:600;color:var(--muted)}
.pair .input{padding:0 14px}.pair .input.focus{padding:0 13.5px}
.u{color:var(--muted);font-weight:500;margin-left:auto}
.input .v{font-weight:500}
.kb.num{height:auto;padding:0 0 34px;background:#D3D6DC}
.kb.num .acc{height:44px;display:flex;align-items:center;justify-content:flex-end;padding:0 16px;background:#F0F1F3;border-bottom:1px solid #C4C7CD;font-size:17px;font-weight:600;color:#1F5AE0}
.kb.num .kr{padding:0 6px}.kb.num .kr:first-of-type{margin-top:8px}.kb.num .kr+.kr{margin-top:7px}
.kb.num .k{width:auto;flex:1;height:46px;line-height:46px;font-size:25px}.kb.num .k.e{background:transparent;box-shadow:none}
.frame[style*="--k:2"] .topbar.tt{grid-template-columns:auto minmax(0,1fr) auto}
.frame[style*="--k:2"] .ttl{text-align:left}
.frame[style*="--k:2"] .pair{grid-template-columns:1fr}.frame[style*="--k:2"] .pair .or{height:auto;margin-top:8px}
</style>`;
const tap = 'data-touch';
const edit = (o = {}) => `<div class="ebtn${o.pill ? ' pill' : ''}" role="button" aria-label="Edit Clara’s details"${o.tap ? ` ${tap}` : ''}>${ic('edit')}<span>Edit</span></div>`;
// Top bars: at the top (logo; Edit only in version 4) and scrolled (sticky A: the name, with Edit at the right).
const barTop = (right = '') => `<div class="topbar r"><div class="slot">${ic('back')}</div><div class="brand"><span>Veedu</span></div><div>${right}</div></div>`;
const barScrolled = (right) => `<div class="topbar tt"><div class="slot">${ic('back')}</div><div class="ttl" aria-hidden="true">Clara</div>${right}</div>`;
const cam = `<div class="camb">${ic('camera')}</div>`;
const heading = (o = {}) => `<div class="ident" id="head"><div class="avw">${AV('Clara', '', 'lg')}${cam}</div><div class="who">
  <div class="nmrow"><h1 class="display"${o.tapName ? ` ${tap}` : ''}>Clara</h1>${o.edit || ''}</div>
  <p class="rl1"><span class="r">Paul Parambil’s daughter</span> · Parambil family</p></div></div>`;
const factsPlain = `<div class="dets"><div class="det">${ic('people')}<span><span class="fl">Full name</span> <span class="fv">Clara Paul</span></span></div>
  <div class="det">${ic('cake')}<span><span class="fl">Birthday</span> <span class="fv">14 August · about 65</span></span></div></div>`;
const factRows = (o = {}) => `<div class="drows">
  <div class="drow" role="button">${ic('people')}<span><span class="fl">Full name</span> <span class="fv">Clara Paul</span></span></div>
  <div class="drow${o.pressed ? ' pressed' : ''}" role="button"${o.tap ? ` ${tap}` : ''}>${ic('cake')}<span><span class="fl">Birthday</span> <span class="fv">14 August · about 65</span></span></div></div>`;
const relatives = `${group('Parents')}${rows(P('Paul Parambil', 'Father · about 92', ''), P('Lucy Paul', 'Mother', '', { mem: true }))}
  ${group('Husband')}${rows(P('Mark Gomez', 'Husband · age 67 · Gomez family', ''))}
  ${group('Children')}<div id="kids"></div>${rows(P('Rosa Gomez', 'Daughter · age 40', ''), P('Leo Gomez', 'Son · age 37', ''), Q('Add a child'))}
  ${group('Brothers and sisters')}${rows(P('Annie', 'Sister · age 70', ''), P('Ben', 'Brother · about 68', ''), P('David', 'Brother', ''), Q('Add a brother or sister'))}`;
const page = (o = {}) => `${status}${o.bar || barTop()}
<div class="body vs">
  ${trail('Parambil family', 'Clara')}${heading(o)}${o.facts || factsPlain}
  <div class="hline"></div>${rows(Q('Add a relative'))}
  ${relatives}<div style="height:24px"></div>
</div>${tabs()}`;
const NUMPAD = `<div class="kb num" aria-hidden="true"><div class="acc">Done</div>
  <div class="kr"><div class="k">1</div><div class="k">2</div><div class="k">3</div></div><div class="kr"><div class="k">4</div><div class="k">5</div><div class="k">6</div></div>
  <div class="kr"><div class="k">7</div><div class="k">8</div><div class="k">9</div></div><div class="kr"><div class="k e"></div><div class="k">0</div><div class="k e">⌫</div></div><div class="kh"></div></div>`;
const inp = (v, ph, o = {}) => `<div class="input${v ? '' : ' ph'}${o.focus ? ' focus' : ''}">${v ? `<span class="v">${v}</span>` : ph}${o.unit && v ? `<span class="u">${o.unit}</span>` : ''}</div>`;
const form = (o = {}) => `${status}${topbar('back')}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">Edit Clara’s details</h1>
  ${field('Name the family uses', 'Clara', { hint: 'The name everyone calls them, like Joy or Annu.', focus: o.nameFocus })}
  ${gender('f')}${field('Full name (if you know it)', 'Clara Paul')}
  <div class="field" id="age"><div class="pair"><div><label>Age</label>${inp('65', 'Years', { unit: 'years', focus: o.ageFocus })}</div><div class="or">or</div><div><label>Date of birth</label>${inp('14 Aug', '')}</div></div></div>
  <div class="field"><label>Alive or in memory</label><div class="choice2"><div class="choice on"><i></i>With us</div><div class="choice"><i></i>In memory</div></div></div>
  <div class="btn primary" style="margin-top:32px">Save</div><div style="height:200px"></div>
</div>${o.kb || ''}`;

const SCROLL = { id: 'kids', top: -60 };
const ROWS = [
  { key: '1', h: '1 · “Edit” beside the name', sub: 'the top bar’s own Edit (pencil + word) moved next to the name, where she looks; C from round 1 with the word', tag: 'prop', tagText: '1 · Option', frames: [
    { id: 'e2-1a-top', lbl: 'At the top', html: page({ edit: edit({ tap: true }) }), tabbed: true, note: 'One Edit, right after the name, where her finger went. The top bar keeps only Back and the logo.' },
    { id: 'e2-1b-form', lbl: 'Tap Edit', html: form({ nameFocus: true }), note: 'The usual form, from the top (as today).' },
    { id: 'e2-1c-scrolled', lbl: 'Scrolled', html: page({ edit: edit(), bar: barScrolled(edit()) }), tabbed: true, scroll: SCROLL, note: 'Sticky A: the name shrinks into the bar, and Edit goes with it, to the bar’s right. Edit is never out of reach.' },
  ] },
  { key: '2', h: '2 · “Edit” beside the name, and the details answer a tap', sub: 'as 1; the name and each detail also open the form at that field (iOS Settings rows), with no pencils', tag: 'rec', tagText: '2 · Recommended', frames: [
    { id: 'e2-2a-top', lbl: 'At the top', html: page({ edit: edit(), facts: factRows({ tap: true }) }), tabbed: true, note: 'It looks like 1. The details are now 48 px rows; no pencils, so nothing repeats.' },
    { id: 'e2-2b-pressed', lbl: 'Tap “Birthday”', html: page({ edit: edit(), facts: factRows({ pressed: true }) }), tabbed: true, note: 'The row darkens while pressed, like any row, so the tap is seen to land.' },
    { id: 'e2-2c-form', lbl: 'The form, at Age', html: form({ ageFocus: true, kb: NUMPAD }), scroll: { id: 'age', top: 16 }, note: 'The form opens at Age, the cursor in it, the number pad up. Tapping the name opens it at the name.' },
    { id: 'e2-2d-scrolled', lbl: 'Scrolled', html: page({ edit: edit(), facts: factRows(), bar: barScrolled(edit()) }), tabbed: true, scroll: SCROLL, note: 'As 1: “Clara” and Edit in the bar.' },
  ] },
  { key: '3', h: '3 · An outlined “Edit” pill on the name row', sub: 'the “Edit profile” pill of X and Threads profiles, aligned right of the name', tag: 'prop', tagText: '3 · Option', frames: [
    { id: 'e2-3a-top', lbl: 'At the top', html: page({ edit: edit({ pill: true, tap: true }) }), tabbed: true, note: 'A bordered capsule: plainly a button, much quieter than round 1’s full-width B. Not black (RULES 1.1).' },
    { id: 'e2-3b-scrolled', lbl: 'Scrolled', html: page({ edit: edit({ pill: true }), bar: barScrolled(edit({ pill: true })) }), tabbed: true, scroll: SCROLL, note: 'The pill moves into the bar with the name.' },
  ] },
  { key: '4', h: '4 · The top-bar “Edit” as a bordered pill', sub: 'iOS 26 capsule bar buttons; Material 3 top app bar with an outlined button', tag: 'prop', tagText: '4 · Option', frames: [
    { id: 'e2-4a-top', lbl: 'At the top', html: page({ bar: barTop(edit({ pill: true, tap: true })) }), tabbed: true, note: 'Edit stays where it is today, but bordered, so it reads as a button. Still 300 px from the name she tapped.' },
    { id: 'e2-4b-scrolled', lbl: 'Scrolled', html: page({ bar: barScrolled(edit({ pill: true })) }), tabbed: true, scroll: SCROLL, note: 'Nothing moves: the same pill, with the name beside it.' },
  ] },
  { key: 'Z', h: '2 at 200% text', sub: 'Edit stays after the name (or wraps under it); in the bar, Edit keeps its word', tag: 'rec', tagText: '2 · Recommended', frames: [
    { id: 'e2-z1-top-200', lbl: 'At the top, 200%', html: page({ edit: edit(), facts: factRows() }), tabbed: true, k: 2, scroll: { id: 'head', top: 0 }, note: 'Edit still fits after a short name; after a long one it wraps under the name, left-aligned. Always a 48 px target.' },
    { id: 'e2-z2-scrolled-200', lbl: 'Scrolled, 200%', html: page({ edit: edit(), facts: factRows(), bar: barScrolled(edit()) }), tabbed: true, k: 2, scroll: SCROLL, note: 'The bar title sits left after Back (as chosen for sticky A); Edit at the right.' },
  ] },
];
const frames = ROWS.flatMap((r) => r.frames);
const LOCKUP = `<div class="brand"><img src="file://${path.join(root, 'brand/marks/veedu-lockup-colour.svg')}" alt="Veedu" style="width:91px;height:28px;display:block"></div>`;
const withBrand = (h) => h.replace(/<div class="brand">[\s\S]*?<span>Veedu<\/span><\/div>/g, LOCKUP);
const html = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}</head>
<body style="margin:0"><main class="frame${f.tabbed ? ' tabbed' : ''}"${f.k ? ` style="--k:${f.k}"` : ''}>${withBrand(f.html)}</main></body></html>`;

(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0;
  for (const f of frames) {
    fs.writeFileSync(path.join(tmp, f.id + '.html'), html(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate((scroll) => {
      const vs = document.querySelector('.body.vs');
      if (scroll) { const e = document.getElementById(scroll.id); vs.scrollTop += e.getBoundingClientRect().top - vs.getBoundingClientRect().top - scroll.top; }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const t of fr.querySelectorAll('[data-touch]')) {
        const rg = document.createRange(); rg.selectNodeContents(t); const tq = rg.getBoundingClientRect();
        const d = document.createElement('div'); d.className = 'touch';
        d.style.left = (tq.left + Math.min(tq.width / 2, 110) - r.left - 23) + 'px'; d.style.top = (tq.top + tq.height / 2 - r.top - 23) + 'px'; fr.appendChild(d);
      }
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.drows')) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.ebtn:not(.pill),.drow,.prow,.qadd,.topbar .slot,.choice,.input')) {
        const q = e.getBoundingClientRect(); if (!q.height) continue;
        if (q.height < 47.5 || q.width < 47.5) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`);
      }
      for (const e of fr.querySelectorAll('.ebtn.pill')) { const q = e.getBoundingClientRect(); if (q.height + 8 < 47.5 || q.width < 47.5) o.push('small pill ' + q.height); }
      return o;
    }, f.scroll);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(pngDir, f.id + '.png') });
  }
  const logo = `<img src="file://${path.join(root, 'brand/marks/veedu-mark-colour.svg')}" alt="" style="width:44px;height:44px">`;
  const figure = (f, r) => `<figure style="width:375px"><div class="${r.tag}">${r.tagText}</div><div class="lbl">${T(f.lbl)}</div><div class="cap">${T(f.note)}</div>
    <div class="shot"><img style="width:375px" src="file://${path.join(pngDir, f.id + '.png')}"></div></figure>`;
  const TABLE = [
    ['', '1 · Edit beside the name', '2 · + details answer a tap', '3 · Outlined pill', '4 · Bordered top-bar Edit'],
    ['Pattern', 'Labelled text button (the top bar’s Edit, moved)', '1 + iOS Settings-style rows, no pencils', '“Edit profile” pill (X, Threads)', 'iOS 26 capsule bar button; Material 3 outlined app-bar button'],
    ['Where she looks (the name)', 'Yes', 'Yes, and the name itself works', 'Yes', 'No: top right, as today'],
    ['How obvious', 'Clear, quiet', 'Clear, quiet', 'Most obvious of the four', 'A little more than today'],
    ['Edit controls on the page', 'One', 'One (rows are a shortcut)', 'One', 'One'],
    ['Taps to change the age', '2 + scroll + typing', '2 + typing (Birthday row, Save)', '2 + scroll + typing', '2 + scroll + typing'],
    ['When scrolled (sticky A)', 'Edit moves into the bar', 'Edit moves into the bar', 'Pill moves into the bar', 'Unchanged'],
    ['Build effort', 'Very small', 'Small (field route + scroll-to-field)', 'Very small', 'Very small'],
  ];
  const table = `<table class="cmp">${TABLE.map((r, i) => `<tr>${r.map((c, j) => (i === 0 || j === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
  const sheet = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:96px} h2:first-of-type{margin-top:36px}
.cmp{border-collapse:collapse;margin-top:28px;font-size:18px;line-height:1.4;max-width:2100px}
.cmp th,.cmp td{border-bottom:1px solid #D9DBE0;padding:10px 18px 10px 0;text-align:left;vertical-align:top}
.cmp th{font-weight:700} .cmp tr:first-child th{font-size:20px}</style></head><body>
<header>${logo}<h1>Editing a profile, round 2: one Edit</h1></header>
<p class="idea" style="max-width:2000px">${T('Round 1 feedback: a pencil on every row repeats the Edit button; the full-width button takes too much attention; a pencil by the name is interesting but should say “Edit”. So: one Edit control, a little more obvious than today’s, and no pencil per row. Every version uses sticky name A (chosen): scrolled, the name and Edit sit in the top bar. Clara Paul, Parambil family; true size, 375 wide.')}</p>
${ROWS.map((r) => `<h2>${T(r.h)}<span>${T(r.sub)}</span></h2><div class="row">${r.frames.map((f) => figure(f, r)).join('')}</div>`).join('\n')}
<h2>Compared</h2>${table}
<p class="note" style="max-width:2000px;margin-top:28px">${T('<b>Recommendation: 2.</b> One Edit, the same pencil and word as today, moved from the top right to just after the name, where she looked first. Tapping the name or a detail also works and opens the form at that field, but adds nothing to see: no pencils, no second button. Scrolled, Edit rides in the top bar beside the name (sticky A), so it is always one tap away.<br>If testing shows the plain “Edit” is still missed, give it 3’s border: same place, same word.<br>Screen readers: one Edit in reading order, “Edit Clara’s details”; while the bar shows its own Edit, the one in the heading is hidden. Detail rows are buttons: “Birthday, 14 August, about 65. Change”.')}</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, sheet);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'e2-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('e2-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true });
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

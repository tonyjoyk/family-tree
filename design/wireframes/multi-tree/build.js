#!/usr/bin/env node
// Many family trees: four wireframe directions for Tony to choose from (plan v2, section 8 decisions fixed in all four).
//   D1 "Two doors": two buttons on Start; Join = a search page, then a separate code page.
//   D2 "One join screen": type the name, tap your family, the code field opens under the chosen row.
//   D3 "Search first": Start leads with "Find your family"; the black "Start a family tree" sits below.
//   D4 "Create in two steps": join as D1; Create = family name, then "Choose a family code", then the code shown large.
// Same method as ../remove-link/build.js: HTML in the app's look (design/veedu/comps/veedu.css, the kit icons and status
// bar read from ../beta-married-in/build.js, the live top-bar lockup from app/src/beta/ui/brand.ts, the live illustrations
// from app/src/beta/ui/svgs.ts), rendered with Playwright at 375 wide, 2x. Nothing is copied.
// Writes png/d1-01-start.png … and one overview per direction, png/d1-overview.png … (1x).
// Usage: node design/wireframes/multi-tree/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-multi-tree-'));
fs.mkdirSync(pngDir, { recursive: true });
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

// ---------- kit ----------
const { I, ic, status } = new Function(cut(read('design/wireframes/beta-married-in/build.js'), 'const I = {', 'const screens = [];', 'married-in kit') + '\nreturn { I, ic, status };')();
I.alert = '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5"/><circle cx="12" cy="16.6" r="1.1" fill="currentColor" stroke="none"/>';
I.copy = '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>';
I.del = '<path d="M9 6h11v12H9l-6-6z"/><path d="m12 9.5 5 5M17 9.5l-5 5"/>';
const svgConst = (file, name) => { const m = read(file).match(new RegExp(name.replace(/ /g, '\\s+') + '\\s*=?\\s*("(?:[^"\\\\]|\\\\.)*")')); if (!m) throw new Error(name + ' changed: not found'); return JSON.parse(m[1]); };
const LOCKUP = svgConst('app/src/beta/ui/brand.ts', 'svg:').replace('width="521" height="160"', 'width="91" height="28"');
const HERO = svgConst('app/src/beta/ui/svgs.ts', 'export const ILLO_HERO');
const SUCCESS = svgConst('app/src/beta/ui/svgs.ts', 'export const ILLO_SUCCESS');
const illo = (svg, w, h) => svg.replace(/width="\d+" height="\d+"/, `width="${w}" height="${h}"`);

const PAGE_CSS = `<style>
.topbar .brand svg{width:91px;height:28px}
.body{overflow:hidden;display:flex;flex-direction:column}
.body>.title{padding-top:12px}
.sub{margin-top:4px}
.dock .stack{display:flex;flex-direction:column;gap:8px}.dock .stack>*+*{margin-top:0}
.caution{text-align:center;margin-bottom:4px}
.input.err,.input.focus.err{border:2px solid var(--danger);padding:0 15.5px;box-shadow:none}
.input.code{font-size:28px;font-weight:600;letter-spacing:.32em;font-variant-numeric:tabular-nums}
.input.code .cur,.input .cur{display:inline-block;width:2px;height:1.1em;background:var(--ink);vertical-align:-.15em;margin-left:1px}
.input.code.focus .cur{margin-left:-.28em}
.errmsg{display:flex;gap:8px;align-items:flex-start;margin-top:8px;color:var(--danger);font-size:16px;line-height:1.4;font-weight:600}
.errmsg .ic{width:20px;height:20px;margin-top:1px;flex:none}
.truth{margin-top:16px}
.p.center,.meta.center{text-wrap:balance}
/* family rows: a rounded-square tile for a family (DESIGN.md, Avatar) */
.trow{display:flex;align-items:center;gap:14px;min-height:76px;padding:12px var(--gutter);position:relative}
.trow+.trow:before{content:"";position:absolute;left:82px;right:var(--gutter);top:0;height:1px;background:var(--hairline)}
.trow .txt{flex:1;min-width:0}.trow .nm{font-size:19px;line-height:1.26;font-weight:600}.trow .rel{font-size:16px;line-height:1.4;color:var(--muted);margin-top:1px}
.trow .chev{color:var(--border);width:20px;height:20px}
.trow.on{background:var(--surface)}.trow.on .chev{transform:rotate(90deg);color:var(--ink)}
.open{background:var(--surface);padding:0 var(--gutter) 20px;margin:0}
.open .field{margin-top:0}.open .input{background:#fff}
.open+.trow:before{display:none}
.open .btn{margin-top:16px}
.rows.t{margin-top:12px;border-top:1px solid var(--hairline);border-bottom:1px solid var(--hairline)}
.empty{margin-top:24px}.empty .heading{font-size:19px}.empty .meta{margin-top:4px}.empty .btn{margin-top:20px}
.hero{display:flex;justify-content:center;padding:20px 0 0}
/* the code shown large (Share), and D4's five boxes */
.codeblk{margin-top:24px}
.codeblk label{display:block;font-size:16px;line-height:1.4;font-weight:600}
.bignum{margin-top:6px;font-size:40px;line-height:1.1;font-weight:700;letter-spacing:.18em;font-variant-numeric:tabular-nums}
.boxes{display:flex;gap:8px;margin-top:10px}
.boxes b{flex:1;height:72px;display:flex;align-items:center;justify-content:center;border:1.5px solid var(--border);border-radius:8px;font-size:36px;font-weight:700;font-variant-numeric:tabular-nums;background:#fff}
.boxes b.on{border:2px solid var(--ink);box-shadow:0 0 0 2px #fff,0 0 0 5px var(--focus)}
.boxes b.on:after{content:"";width:2px;height:36px;background:var(--ink)}
.boxes.err b{border:2px solid var(--danger)}
.boxes.ro b{background:var(--surface);border:1px solid var(--hairline);height:80px;font-size:42px}
.step{margin-top:12px;font-size:16px;font-weight:600;color:var(--muted)}
.step+.title{padding-top:2px}
/* the phone's number keypad (drawn: it shows the field takes numbers only) */
.kp{flex:none;background:#D3D6DC;padding:6px 6px 0;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.kp i{font-style:normal;height:46px;border-radius:6px;background:#fff;box-shadow:0 1px 0 #898A8D;display:flex;align-items:center;justify-content:center;font-size:25px;font-weight:500}
.kp i.n{background:transparent;box-shadow:none}.kp i .ic{width:26px;height:26px}
.kpwrap{flex:none;background:#D3D6DC}.kpwrap .home-ind:after{background:#111}
</style>`;
const css = `<link rel="stylesheet" href="file://${path.join(root, 'design/veedu/comps/veedu.css')}">${PAGE_CSS}`;

// ---------- parts ----------
const T = (s) => s.replace(/'/g, '’');
const topbar = (left = '') => `<div class="topbar"><div class="slot">${left ? ic(left) : ''}</div><div class="brand" role="img" aria-label="Veedu">${LOCKUP}</div><div class="slot"></div></div>`;
const btn = (label, kind = 'primary') => `<div class="btn ${kind}">${T(label)}</div>`;
const dock = (...items) => `<div class="dock"><div class="stack">${items.join('')}</div></div>`;
const home = '<div class="home-ind"></div>';
const keypad = `<div class="kpwrap"><div class="kp">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k) => (k === 'del' ? `<i class="n">${ic('del')}</i>` : k ? `<i>${k}</i>` : '<i class="n"></i>')).join('')}</div>${home}</div>`;
const err = (t) => `<div class="errmsg" role="alert">${ic('alert')}<span>${T(t)}</span></div>`;
const field = (label, value, o = {}) => `<div class="field"${o.top != null ? ` style="margin-top:${o.top}px"` : ''}><label>${T(label)}</label>${o.hint ? `<div class="hint">${T(o.hint)}</div>` : ''}
  <div class="input${o.code ? ' code' : ''}${o.ph ? ' ph' : ''}${o.focus ? ' focus' : ''}${o.err ? ' err' : ''}">${o.icon ? `<span style="display:flex;align-items:center;gap:12px">${ic(o.icon)}${value}</span>` : `<span>${value}${o.focus ? '<span class="cur"></span>' : ''}</span>`}</div>${o.err ? err(o.err) : ''}</div>`;
const tile = (letter, tint) => `<div class="av sq ${tint}">${letter}</div>`;
const trow = (name, line, o = {}) => `<div class="trow${o.on ? ' on' : ''}" role="button">${tile(name[0], o.tint || 'mint')}<div class="txt"><div class="nm">${name}</div>${line ? `<div class="rel">${line}</div>` : ''}</div>${ic('chev', 'chev')}</div>`;
const pts = (second) => `<div style="margin-top:28px;padding:0 4px"><div class="pt">${ic('check')}<div><b>One link for everyone</b><span>The whole family sees the same tree.</span></div></div>
  <div class="pt">${ic('check')}<div><b>Nothing to sign up for</b><span>${second}</span></div></div></div>`;
const page = (body, foot) => `${status}${body}${foot}`;

// ---------- copy (plan v2, checked against design/veedu/UX-COPY.md) ----------
const C = {
  tag: 'One family tree that your whole family builds together.',
  point2: 'Open the link, or find your family and type its code.',
  start: 'Start a family tree', join: 'Join a family tree',
  yours: 'Your family trees',
  findHint: 'Type the first 4 letters.',
  noMatch: 'No family tree found with this name.', noMatch2: 'Check the spelling, or ask your family for the link.',
  joinTitle: 'Join the Kokkad family tree', codeHint: '5 numbers. Ask someone in the family.',
  wrong: "That code doesn't match. Check the numbers and try again.", open: 'Open the tree',
  createTitle: 'Start your family tree', famQ: 'What is your family called?', famHint: 'For example, Kokkad. You can add more families later.',
  codeLabel: 'Family code', codeMake: '5 numbers your family will remember. They type it to join.',
  weak: 'Pick numbers that are harder to guess.',
  truth: 'Anyone who finds your family name and types this code can open and change the tree.',
  ready: 'Your family tree is ready', send: 'Send the link to your family. Or tell them to find Kokkad and type the code.',
  caution: 'Anyone with the link, or the name and code, can change this tree.',
  link: 'veeduapp.vercel.app/t/…',
};
const OCT = 'Started Oct 2026', DEC = 'Started Dec 2026';
const TREES = trow('Kokkad family', '', { tint: 'mint' }) + trow('Chempakamattom family', '', { tint: 'blue' });
const RESULTS = (o = {}) => trow('Kokkad family', OCT, { on: o.on }) + (o.open || '') + trow('Kokkad family', DEC, { tint: 'yellow' });

// ---------- screens shared by the directions ----------
const startNew = () => page(`${topbar()}<div class="body">
  <div class="hero">${illo(HERO, 260, 168)}</div>
  <h1 class="display center" style="margin-top:8px">Veedu</h1><p class="p center" style="margin-top:8px">${C.tag}</p>${pts(C.point2)}</div>`,
  dock(btn(C.start), btn(C.join, 'secondary')) + home);
const startBack = () => page(`${topbar()}<div class="body"><h1 class="title">${C.yours}</h1>
  <div class="rows t">${TREES}</div></div>`, dock(btn(C.start), btn(C.join, 'secondary')) + home);
const findPage = (typed, inner) => page(`${topbar('back')}<div class="body"><h1 class="title">${C.join}</h1>
  ${field('Family name', typed, { hint: C.findHint, focus: true })}${inner}</div>`, home);
const noMatch = (withBtn = true) => `<div class="empty"><div class="heading">${C.noMatch}</div><p class="meta">${C.noMatch2}</p>${withBtn ? btn(C.start, 'secondary') : ''}</div>`;
const codePage = (value, o = {}) => page(`${topbar('back')}<div class="body"><h1 class="title">${C.joinTitle}</h1><p class="meta sub">${OCT}</p>
  ${field(C.codeLabel, value, { hint: C.codeHint, code: true, focus: true, err: o.err })}</div>`, dock(btn(C.open)) + keypad);
const createPage = () => page(`${topbar('back')}<div class="body"><h1 class="title">${C.createTitle}</h1>
  ${field(C.famQ, 'Kokkad', { hint: C.famHint })}
  ${field(C.codeLabel, '12345', { hint: C.codeMake, code: true, focus: true, err: C.weak })}
  <p class="meta truth">${C.truth}</p></div>`, dock(btn('Start')) + home);
const shareDock = dock(`<p class="meta caution">${C.caution}</p>`, `<div class="btn primary">${ic('copy')}Copy link</div>`, btn('Share on WhatsApp', 'secondary'), btn(C.open, 'text')) + home;
const sharePage = () => page(`${topbar()}<div class="body">
  <div class="hero" style="padding-top:12px">${illo(SUCCESS, 154, 98)}</div>
  <h1 class="title center" style="margin-top:8px">${C.ready}</h1><p class="p center" style="margin-top:8px;color:var(--muted)">${C.send}</p>
  <div class="linkbox" style="margin-top:20px"><span>${C.link}</span></div>
  <div class="codeblk" style="margin-top:20px"><label>${C.codeLabel}</label><div class="bignum" aria-label="Family code: 4 8 2 9 1">48291</div></div></div>`,
  shareDock);

// ---------- D2: the code field opens under the chosen row ----------
const openUnder = (value, o = {}) => `<div class="open">${field(C.codeLabel, value, { hint: C.codeHint, code: true, focus: true, err: o.err })}${btn(C.open)}</div>`;
const d2Join = (value, o = {}) => page(`${topbar('back')}<div class="body"><h1 class="title">${C.join}</h1>
  ${field('Family name', 'Kokk', { hint: C.findHint })}<div class="rows t">${RESULTS({ on: true, open: openUnder(value, o) })}</div></div>`, keypad);

// ---------- D3: Start leads with the search ----------
const d3Start = (typed, inner = '') => page(`${topbar()}<div class="body">
  ${typed ? '' : `<div class="hero" style="padding-top:8px">${illo(HERO, 200, 129)}</div><p class="p center" style="margin-top:12px">${C.tag}</p>`}
  ${typed ? '<h1 class="title">Find your family</h1>' : ''}
  ${field(typed ? 'Family name' : 'Find your family', typed || 'Family name', { hint: 'Type the first 4 letters of the family name.', ph: !typed, focus: !!typed, icon: typed ? '' : 'search', top: typed ? 16 : 24 })}${inner}</div>`,
  dock(btn(C.start)) + home);
const d3Back = () => page(`${topbar()}<div class="body"><h1 class="title">${C.yours}</h1>
  <div class="rows t">${TREES}</div>
  ${field('Find another family', 'Family name', { hint: 'Type the first 4 letters of the family name.', ph: true, icon: 'search', top: 32 })}</div>`, dock(btn(C.start)) + home);

// ---------- D4: create in two calm steps ----------
const boxes = (digits, o = {}) => `<div class="boxes${o.err ? ' err' : ''}${o.ro ? ' ro' : ''}">${[0, 1, 2, 3, 4].map((i) => (digits[i] ? `<b>${digits[i]}</b>` : i === digits.length && !o.ro ? '<b class="on"></b>' : '<b></b>')).join('')}</div>`;
const d4Name = () => page(`${topbar('back')}<div class="body"><p class="step">Step 1 of 2</p><h1 class="title">${C.createTitle}</h1>
  ${field(C.famQ, 'Kokkad', { hint: C.famHint, focus: true })}</div>`, dock(btn('Next')) + home);
const d4Code = (digits, o = {}) => page(`${topbar('back')}<div class="body"><p class="step">Step 2 of 2</p><h1 class="title">Choose a family code</h1>
  <p class="p" style="margin-top:8px;color:var(--muted)">${C.codeMake}</p>${boxes(digits, o)}${o.err ? err(o.err) : ''}
  <p class="meta truth">Anyone who finds Kokkad and types this code can open and change the tree.</p></div>`, dock(btn('Start')) + keypad);
const d4Ready = () => page(`${topbar()}<div class="body"><h1 class="title center" style="padding-top:28px">${C.ready}</h1>
  <div class="codeblk"><label class="center">${C.codeLabel}</label>${boxes('48291', { ro: true })}</div>
  <p class="p center" style="margin-top:16px">Tell your family: find Kokkad and type this code.</p>
  <p class="meta center" style="margin-top:20px">Or send them the link.</p><div class="linkbox" style="margin-top:8px"><span>${C.link}</span></div></div>`,
  shareDock);

// ---------- directions ----------
const D = [
  { id: 'd1', name: 'D1 · Two doors', line: 'Two buttons on Start. Join is a search page, then a separate code page (the plan v2 flow).', frames: [
    { n: '01-start', lbl: 'Start, new visitor', html: startNew(), cap: 'Black “Start a family tree”, outlined “Join a family tree”. Two clear doors.' },
    { n: '02-start-returning', lbl: 'Start, returning', html: startBack(), cap: 'Trees on this phone first, most recent at the top. The hero goes, so the list is above the fold.' },
    { n: '03-join-find', lbl: 'Join: find by name', html: findPage('Kokk', `<div class="rows t">${RESULTS()}</div>`), cap: 'Results after 4 letters, family name only. Two with the same name get the month they started.' },
    { n: '04-join-nomatch', lbl: 'Join: no match', html: findPage('Kokad', noMatch()), cap: 'Says what to do next. Outlined “Start a family tree” for someone in the wrong place.' },
    { n: '05-join-code', lbl: 'Join: wrong code', html: codePage('48219', { err: C.wrong }), cap: 'Its own page, one field, number keypad. Shown with a wrong code: red border, message under it.' },
    { n: '06-create', lbl: 'Create', html: createPage(), cap: 'Name and code on one form. “12345” is refused with one plain line; the truth line says who can change the tree.' },
    { n: '07-share', lbl: 'Share with the code', html: sharePage(), cap: 'The code under the link in large numerals. Everyone in the tree sees it here.' },
  ] },
  { id: 'd2', name: 'D2 · One join screen', line: 'Type the name, tap your family, and the code field opens right under the chosen row. No second page.', frames: [
    { n: '01-start', lbl: 'Start, new visitor', html: startNew(), cap: 'Same as D1.' },
    { n: '02-start-returning', lbl: 'Start, returning', html: startBack(), cap: 'Same as D1.' },
    { n: '03-join-find', lbl: 'Join: find by name', html: findPage('Kokk', `<div class="rows t">${RESULTS()}</div>`), cap: 'Same list as D1. Tapping a row opens the code under it instead of a new page.' },
    { n: '04-join-code', lbl: 'Join: code under the row', html: d2Join('482'), scroll: true, cap: 'The chosen row turns grey and the code field opens under it with “Open the tree”. The other Kokkad tree moves down.' },
    { n: '05-join-wrong', lbl: 'Join: wrong code', html: d2Join('48219', { err: C.wrong }), scroll: true, cap: 'The message sits inside the open row. With the keypad up, the name field and the other result scroll away.' },
    { n: '06-join-nomatch', lbl: 'Join: no match', html: findPage('Kokad', noMatch()), cap: 'Same as D1.' },
    { n: '07-create', lbl: 'Create', html: createPage(), cap: 'Same as D1.' },
    { n: '08-share', lbl: 'Share with the code', html: sharePage(), cap: 'Same as D1.' },
  ] },
  { id: 'd3', name: 'D3 · Search first', line: 'Start leads with “Find your family”. The black “Start a family tree” sits below; picking a result asks for the code.', frames: [
    { n: '01-start', lbl: 'Start, new visitor', html: d3Start(''), cap: 'A smaller picture, the one line, then the search. One black button; no “Join” button needed.' },
    { n: '02-start-typing', lbl: 'Start: typing a name', html: d3Start('Kokk', `<div class="rows t">${RESULTS()}</div>`), cap: 'The picture goes while typing; results show under the field on the Start screen itself.' },
    { n: '03-start-returning', lbl: 'Start, returning', html: d3Back(), cap: 'Trees on this phone first, then “Find another family”.' },
    { n: '04-nomatch', lbl: 'No match', html: d3Start('Kokad', noMatch(false)), cap: 'No outlined button: the black “Start a family tree” is already right below.' },
    { n: '05-join-code', lbl: 'Join: wrong code', html: codePage('48219', { err: C.wrong }), cap: 'Same code page as D1.' },
    { n: '06-create', lbl: 'Create', html: createPage(), cap: 'Same as D1.' },
    { n: '07-share', lbl: 'Share with the code', html: sharePage(), cap: 'Same as D1.' },
  ] },
  { id: 'd4', name: 'D4 · Create in two steps', line: 'Join as D1. Create is two calm steps: the family name, then “Choose a family code”, then the code shown large to share.', frames: [
    { n: '01-start', lbl: 'Start, new visitor', html: startNew(), cap: 'Same as D1. Returning visitors, Join and no match are also as D1.' },
    { n: '02-create-name', lbl: 'Create, step 1', html: d4Name(), cap: 'Only the family name. Black “Next”.' },
    { n: '03-create-code', lbl: 'Create, step 2', html: d4Code('48'), cap: 'Five big boxes and the keypad. The hint says to pick numbers the family will remember.' },
    { n: '04-create-weak', lbl: 'Create: weak code', html: d4Code('11111', { err: C.weak }), cap: 'Same plain line as D1 when the code is one number repeated or a straight run.' },
    { n: '05-ready', lbl: 'Ready: code first', html: d4Ready(), cap: 'The code is the hero; the link comes second. Easy to read out on a phone call.' },
    { n: '06-join-find', lbl: 'Join: find by name', html: findPage('Kokk', `<div class="rows t">${RESULTS()}</div>`), cap: 'Same as D1.' },
    { n: '07-join-code', lbl: 'Join: wrong code', html: codePage('48219', { err: C.wrong }), cap: 'Same as D1.' },
  ] },
];

// ---------- render ----------
const pngSize = (file) => { const d = fs.readFileSync(file); return [d.readUInt32BE(16), d.readUInt32BE(20)]; };
(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0;
  for (const d of D) for (const f of d.frames) {
    const id = `${d.id}-${f.n}`;
    fs.writeFileSync(path.join(tmp, id + '.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}</head><body style="margin:0"><main class="frame">${f.html}</main></body></html>`);
    await p.goto('file://' + path.join(tmp, id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate((scroll) => {
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      const body = fr.querySelector('.body');
      // D2: with the keypad up, the page scrolls so the open row (code field and its button) is in view.
      if (scroll) { const op = fr.querySelector('.open').getBoundingClientRect(), bb = body.getBoundingClientRect(); body.scrollTop += op.bottom + 12 - bb.bottom; }
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5)) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      if (!scroll && body.scrollHeight > body.clientHeight + 1) o.push(`clipped: body ${body.scrollHeight} > ${body.clientHeight}`);
      for (const e of fr.querySelectorAll('.btn,.trow,.input,.kp i:not(.n)')) { const q = e.getBoundingClientRect(); if (q.height && q.height < 45.5) o.push('small: ' + e.className); }
      return o;
    }, !!f.scroll);
    if (out.length) { warnings++; console.log('WARN', id, [...new Set(out)]); }
    f.png = path.join(pngDir, id + '.png');
    await p.locator('.frame').screenshot({ path: f.png });
  }

  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  const font = (w) => `@font-face{font-family:"Hanken Grotesk";font-weight:${w};src:url(file://${root}/design/veedu/fonts/hanken-grotesk-latin-${w}-normal.woff2)}`;
  for (const d of D) {
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${[400, 600, 700].map(font).join('')}
body{margin:0;padding:48px 56px 56px;background:#F1F2F5;font-family:"Hanken Grotesk",sans-serif;color:#111;width:max-content}
header{display:flex;align-items:center;gap:20px}header h1{font-size:40px;margin:0;letter-spacing:-.02em}
.idea{font-size:22px;line-height:1.4;color:#4A4D55;margin:10px 0 36px;max-width:1800px}
.row{display:flex;gap:40px;align-items:flex-start}
figure{margin:0;width:375px}.lbl{font-size:20px;font-weight:700}.cap{font-size:16px;line-height:1.4;color:#4A4D55;margin:6px 0 12px;min-height:90px}
.shot img{width:375px;display:block;border-radius:6px;box-shadow:0 1px 0 #d5d8de,0 8px 24px rgba(17,17,17,.08)}
.num{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.06em;color:#085C55;background:#E2F6F3;border-radius:4px;padding:2px 8px;margin-bottom:6px}
</style></head><body><header>${LOCKUP.replace('width="91" height="28"', 'width="130" height="40"')}<h1>Many family trees · ${d.name}</h1></header>
<p class="idea">${d.line} Fixed in every direction: a 5-number family code chosen by the person who starts the tree; join = family name, then code; search after 4 letters, name only. Sample data, true size, 375 wide.</p>
<div class="row">${d.frames.map((f) => `<figure><div class="num">${d.id.toUpperCase()}-${f.n.slice(0, 2)}</div><div class="lbl">${f.lbl}</div><div class="cap">${f.cap}</div><div class="shot"><img src="file://${f.png}"></div></figure>`).join('')}</div></body></html>`;
    const t = path.join(tmp, d.id + '-sheet.html'); fs.writeFileSync(t, html);
    await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
    await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
    const out = path.join(pngDir, d.id + '-overview.png');
    await sp.locator('body').screenshot({ path: out });
    console.log(path.basename(out), pngSize(out).join('x'));
  }
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

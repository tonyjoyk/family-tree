#!/usr/bin/env node
// Three explorations from watching an elder use the app (28 Dec 2026). Drawing only; no app code.
//   1. EDIT   (e*): she tapped the name to change an age; "Edit" at the top right was too far out of the way.
//   2. STICKY (s*): keep the person's name (and the family name) in view while the page scrolls.
//   3. MEMORY (m*): on the form, tapping "In memory" adds the Ormma day field below the fold; she never saw it.
// Every option reuses a pattern people already know (iOS, Android, Google, WhatsApp, GOV.UK); none is invented.
// Same method as ../age-dob/build.js: the batch 1 kit, list and page files are read from ../backlog-batch-1/build.js,
// the live avatar figures (v2, colours B2) from ../avatar-v2/build.js. Nothing is copied.
// The age field is age-dob option A, no hint line ("Age" | or | "Date of birth").
// Renders every frame at 375 px, 2x, one PNG each, plus one overview sheet per exploration at 1x into png/.
// Sample names only (UX-COPY.md): the Parambil and Gomez families.
// Usage: node design/wireframes/edit-and-sticky/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-edit-sticky-'));
fs.mkdirSync(pngDir, { recursive: true });
for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(pngDir, f));
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

// ---------- live avatars: v2 figures, colours B2 ----------
const FIGS = new Function(cut(read('avatar-v2/build.js'), 'const SHOULDERS', 'const COL =', 'avatar v2 figures') + 'return FIGS;')();
const G = { Annie: 'f', Ben: 'm', Clara: 'f', David: 'm', 'Paul Parambil': 'm', 'Lucy Paul': 'f', 'Mark Gomez': 'm', 'Rosa Gomez': 'f', 'Leo Gomez': 'm', 'George Gomez': 'm', Maria: 'f', Sam: 'm' };
const fig = (g) => `<svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[g]}</svg>`;
const AV = (name, tint, cls = '') => (G[name] ? `<div class="av ob g${G[name]} ${cls}">${fig(G[name])}</div>` : `<div class="av ${tint} ${cls}">${name[0]}</div>`);

// ---------- batch 1 kit, its family-page list and page files ----------
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- page parts ----------', 'batch 1 kit') +
  cut(b1src, 'const list = ', 'const ph = ', 'batch 1 list') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, status, topbar, topbarEdit, tabs, group, trail, shead, field, gender, P, Q, rows, list, addsep, sheetCss, css, drawLines, pngSize };')(
  fs, path, b1dir, root, tmp, AV);
const { I, ic, status, topbar, topbarEdit, tabs, group, trail, shead, field, gender, P, Q, rows, list, addsep, sheetCss, drawLines, pngSize } = K;
const T = (s) => s.replace(/'/g, '’');
I.people = I.people || '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>';
I.pen = '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>';
I.camera = '<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>';
I.lamp = '<path d="M12 3c1.5 2 1.5 3.5 0 5-1.5-1.5-1.5-3 0-5zM6 11h12l-1.5 4h-9zM9 15v3h6v-3M7 21h10"/>';
const css = K.css + `<link rel="stylesheet" href="file://${path.join(wf, 'avatar-v2/avatar-v2.css')}">`;
const PAGE_CSS = `<style>
:root{--man-ink:#5985E8;--man-tint:#EEF3FF;--woman-ink:#D6628F;--woman-tint:#FFF0F5}
.frame{width:375px;height:812px}
.topbar{z-index:2;box-shadow:0 10px 0 #fff}
.av.ob .f2{width:32px;height:32px;stroke-width:1.5}
.av.ob.lg .f2{width:48px;height:48px;stroke-width:1.5}
.av.ob.sm{width:32px;height:32px}.av.ob.sm .f2{width:22px;height:22px}
.u{color:var(--muted);font-weight:500;margin-left:auto}
.input .v{font-weight:500}
.input .ic{flex:none;width:22px;height:22px;color:var(--ink)}
/* age-dob A: two equal boxes, "or" between; no hint line */
.pair{display:grid;grid-template-columns:1fr auto 1fr;gap:0 10px;align-items:end}
.pair label{display:block;font-size:calc(16px*var(--k));line-height:1.4;font-weight:600}
.pair .or{height:56px;display:flex;align-items:center;font-size:calc(16px*var(--k));font-weight:600;color:var(--muted)}
.pair .input{padding:0 14px}.pair .input.focus{padding:0 13.5px}
.row3.yk{grid-template-columns:76px 1fr 112px}
/* person heading, as live: avatar with the camera badge, name, how related, family */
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
.memtag{display:inline-flex;align-items:center;gap:6px;background:var(--memory-tint);color:var(--memory-ink);border-radius:999px;padding:2px 12px;font-weight:600;font-size:calc(15px*var(--k))}
.memtag .ic{width:18px;height:18px;margin:0}
/* E-A, E-D: each detail is a row, a 48 target, with a pencil at the right (WhatsApp profile, iOS Settings) */
.drows{margin:12px calc(-1*var(--gutter)) 0}
.drow{display:flex;align-items:center;gap:10px;min-height:48px;padding:8px var(--gutter);font-size:calc(17px*var(--k));line-height:1.4}
.drow .ic{width:min(calc(20px*var(--k)),32px);height:min(calc(20px*var(--k)),32px);flex:none;color:var(--muted)}
.drow .tx{flex:1;min-width:0}.drow .fl{color:var(--muted)}.drow .fv{font-weight:500}
.drow .pn{color:var(--muted);width:min(calc(22px*var(--k)),32px);height:min(calc(22px*var(--k)),32px)}
.drow.pressed{background:var(--surface-pressed)}
.drow.q .tx{color:var(--muted);font-weight:500}
/* E-B: an outlined button under the details */
.editbtn{margin-top:16px}
/* E-C: a pencil button beside the name */
.who .nmrow{display:flex;align-items:flex-start;gap:4px}
.pbtn{flex:none;width:48px;height:48px;display:flex;align-items:center;justify-content:center;border-radius:8px;margin:-2px -8px 0 0}
.pbtn .ic{width:26px;height:26px}
.hline{height:1px;background:var(--hairline);margin:16px 0 0}
.addrel{margin-top:4px}
.tl{width:.5px!important;background:var(--border)!important} /* one device pixel at 2x (RULES 5.5) */
/* where the finger taps */
.touch{position:absolute;width:46px;height:46px;border-radius:50%;background:rgba(31,90,224,.22);border:2.5px solid var(--focus);z-index:20;pointer-events:none}
/* S-A, S-C: a name in the top bar */
.topbar.tt{display:grid;grid-template-columns:96px minmax(0,1fr) 96px;align-items:center;height:auto;min-height:56px;gap:4px}
.frame[style*="--k:2"] .topbar.tt{grid-template-columns:auto minmax(0,1fr) auto}
.frame[style*="--k:2"] .ttl{text-align:left;overflow-wrap:normal}
.topbar.tt>:first-child{justify-self:start}.topbar.tt>:last-child{justify-self:end}
.ttl{text-align:center;font-weight:700;font-size:calc(18px*var(--k));line-height:1.25;letter-spacing:-.01em;overflow-wrap:anywhere;padding:6px 0}
.topbar.line{border-bottom:1px solid var(--hairline);box-shadow:none}
.tedit{font-size:calc(17px*var(--k))}
/* S-B: a slim bar pinned under the top bar */
.pin{flex:none;display:flex;align-items:center;gap:12px;min-height:56px;padding:8px var(--gutter);border-top:1px solid var(--hairline);border-bottom:1px solid var(--hairline);background:#fff;z-index:2;font-size:calc(17px*var(--k));line-height:1.3}
.pin b{font-weight:700}.pin span{color:var(--muted)}
/* forms */
.reveal{margin-top:16px}
.reveal label{display:block;font-size:calc(16px*var(--k));line-height:1.4;font-weight:600}
.btn.text u{text-underline-offset:3px}
/* the number pad (drawn, not part of the UI), iPhone size with the bar above it */
.kb.num{height:auto;padding:0 0 34px;background:#D3D6DC}
.kb.num .acc{height:44px;display:flex;align-items:center;justify-content:flex-end;padding:0 16px;background:#F0F1F3;border-bottom:1px solid #C4C7CD;font-size:17px;font-weight:600;color:#1F5AE0}
.kb.num .kr{padding:0 6px}.kb.num .kr:first-of-type{margin-top:8px}
.kb.num .kr+.kr{margin-top:7px}
.kb.num .k{width:auto;flex:1;height:46px;line-height:46px;font-size:25px}
.kb.num .k.e{background:transparent;box-shadow:none}
.frame[style*="--k:2"] .pair{grid-template-columns:1fr}
.frame[style*="--k:2"] .pair .or{height:auto;margin-top:8px}
.frame[style*="--k:2"] .row3,.frame[style*="--k:2"] .row3.yk,.frame[style*="--k:2"] .choice2{grid-template-columns:1fr}
</style>`;

// ---------- shared parts ----------
const tap = 'data-touch';
const sheet = (title, body, o = {}) => `<div class="scrim"></div><div class="sheet"${o.style ? ` style="${o.style}"` : ''}><div class="handle"></div>${shead(T(title))}${body}</div>${o.kb ? '' : '<div class="home-ind abs"></div>'}`;
const echo = (t) => (t ? `<div class="echo">${ic('check')}<span>${t.replace(/(age|about) (\d+)/g, '$1&nbsp;$2')}</span></div>` : '');
const box = (v, ph, o = {}) => `<div class="input${v ? '' : ' ph'}${o.focus ? ' focus' : ''}"${o.btn ? ' role="button"' : ''}${o.id ? ` id="${o.id}"` : ''}${o.tap ? ` ${tap}` : ''}>${v ? `<span class="v">${v}</span>` : ph}${o.focus && !v ? '' : ''}${o.unit && v ? `<span class="u">${o.unit}</span>` : ''}${o.icon ? ic(o.icon) : ''}</div>`;
const d3 = (d = {}, o = {}) => `<div class="row3 yk"><div><small>Day</small>${box(d.day, 'Day', { focus: o.focusDay })}</div><div><small>Month</small>${box(d.month, 'Month', { icon: 'down' })}</div><div><small>${o.yl || 'Year (if known)'}</small>${box(d.year, 'Year')}</div></div>`;
const NUMPAD = `<div class="kb num" aria-hidden="true"><div class="acc">Done</div>
  <div class="kr"><div class="k">1</div><div class="k">2</div><div class="k">3</div></div>
  <div class="kr"><div class="k">4</div><div class="k">5</div><div class="k">6</div></div>
  <div class="kr"><div class="k">7</div><div class="k">8</div><div class="k">9</div></div>
  <div class="kr"><div class="k e"></div><div class="k">0</div><div class="k e">⌫</div></div><div class="kh"></div></div>`;
const saved = (t) => `<div class="statusline ok" role="status">${ic('check')}<span>${T(t)}</span></div>`;

// The age field: age-dob option A, no hint line.
const ageA = (age, dob, o = {}) => `<div class="field">
  <div class="pair"><div><label>Age</label>${box(age, 'Years', { unit: 'years', focus: o.focus })}</div><div class="or">or</div>
  <div><label>Date of birth</label>${box(dob, 'Day, month', { btn: true, icon: dob ? '' : 'cal' })}</div></div>${echo(o.echo)}</div>`;
// Alive or in memory. o.mem: In memory chosen; o.tap: the finger on "In memory"; o.after: what shows under the tiles.
const alive = (o = {}) => `<div class="field" id="alive"><label>Alive or in memory</label><div class="choice2"><div class="choice${o.mem ? '' : ' on'}"><i></i>With us</div><div class="choice${o.mem ? ' on' : ''}" id="inmem"${o.tap ? ` ${tap}` : ''}><i></i>In memory</div></div>${o.after || ''}</div>`;
// Today's Ormma day field: label, hint, Day Month Year, the echo line.
const ormmaToday = (d = {}, o = {}) => `<div class="field" id="ormma"><label>Ormma day (the day they passed)</label><div class="hint">Leave the year empty if you don’t know it.</div>
  <div class="row3"><div><small>Day</small>${box(d.day, 'Day', { focus: o.focusDay, id: 'oday' })}</div><div><small>Month</small>${box(d.month, 'Month', { icon: 'down' })}</div><div><small>Year</small>${box(d.year, 'Year')}</div></div>${echo(o.echo)}</div>`;
// M-B: the date as one box right under the tiles; it opens the date sheet, as Date of birth does.
const ormmaBox = (v, o = {}) => `<div class="reveal" id="ormma"><label>Ormma day (the day they passed)</label>${box(v, 'Day, month, year', { btn: true, icon: v ? '' : 'cal', tap: o.tap })}</div>`;
// The Edit form. who: 'Annie' | 'Clara'. o.age: the age block; o.alive: the alive block; o.ormma: today's field under it.
const form = (who, o = {}) => `${status}${topbar('back')}${o.status || ''}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px" id="ftop">Edit ${who}’s details</h1>
  <div id="nm">${field('Name the family uses', who, { hint: 'The name everyone calls them, like Joy or Annu.', focus: o.nameFocus })}</div>
  <div id="g">${gender('f')}</div>
  <div id="full">${field('Full name (if you know it)', who === 'Clara' ? 'Clara Paul' : 'Annie Paul')}</div>
  <div id="age">${o.age || ageA('', '')}</div>
  ${o.alive || alive()}${o.ormma || ''}
  <div class="btn primary" id="save" style="margin-top:32px">Save</div>
  <div class="btn danger tgt" style="margin-top:32px">Remove ${who} from the tree</div><div style="height:200px"></div>
</div>${o.kb || ''}`;

// ---------- the person page (Clara) ----------
const cam = `<div class="camb" aria-label="Edit Clara’s photo">${ic('camera')}</div>`;
// head: how the heading looks; facts: how the details look; after: what sits between the details and the line.
const factsToday = (bday) => `<div class="dets"><div class="det">${ic('people')}<span><span class="fl">Full name</span> <span class="fv">Clara Paul</span></span></div>
  <div class="det">${ic('cake')}<span><span class="fl">Birthday</span> <span class="fv">${bday}</span></span></div></div>`;
const factRows = (bday, o = {}) => `<div class="drows" role="list">
  <div class="drow" role="button" aria-label="Full name Clara Paul. Edit">${ic('people')}<span class="tx"><span class="fl">Full name</span> <span class="fv">Clara Paul</span></span>${ic('pen', 'pn')}</div>
  ${bday ? `<div class="drow${o.pressed ? ' pressed' : ''}" id="bday" role="button"${o.tap ? ` ${tap}` : ''}>${ic('cake')}<span class="tx"><span class="fl">Birthday</span> <span class="fv">${bday}</span></span>${ic('pen', 'pn')}</div>`
    : `<div class="drow q" id="bday" role="button"${o.tap ? ` ${tap}` : ''}>${ic('plus')}<span class="tx">Add age or date of birth</span></div>`}</div>`;
const heading = (o = {}) => `<div class="ident" id="head">${`<div class="avw">${AV('Clara', '', 'lg')}${cam}</div>`}<div class="who">
  ${o.pencil ? `<div class="nmrow"><h1 class="display" style="flex:1">Clara</h1><div class="pbtn" role="button" aria-label="Edit Clara’s details" id="pbtn"${o.tapPencil ? ` ${tap}` : ''}>${ic('pen')}</div></div>` : `<h1 class="display" id="h1"${o.tapName ? ` ${tap}` : ''}>Clara</h1>`}
  <p class="rl1"><span class="r">Paul Parambil’s daughter</span> · Parambil family</p></div></div>`;
const relatives = `${group('Parents')}<div id="par"></div>${rows(P('Paul Parambil', 'Father · about 92', ''), P('Lucy Paul', 'Mother', '', { mem: true }))}
  ${group('Husband')}${rows(P('Mark Gomez', 'Husband · age 67 · Gomez family', ''))}
  ${group('Children')}<div id="kids"></div>${rows(P('Rosa Gomez', 'Daughter · age 40', ''), P('Leo Gomez', 'Son · age 37', ''), Q('Add a child'))}
  ${group('Brothers and sisters')}${rows(P('Annie', 'Sister · age 70', ''), P('Ben', 'Brother · about 68', ''), P('David', 'Brother', ''), Q('Add a brother or sister'))}`;
// o.top: the top bar; o.pin: the pinned bar; o.status; o.head, o.facts, o.mid.
const personPage = (o = {}) => `${status}${o.top || topbarEdit('Clara')}${o.pin || ''}${o.status || ''}
<div class="body vs">
  ${trail('Parambil family', 'Clara')}
  ${o.head || heading()}
  ${o.facts || factsToday('14 August · about 65')}
  ${o.mid || ''}
  <div class="hline"></div><div class="addrel">${rows(Q('Add a relative'))}</div>
  ${relatives}<div style="height:24px"></div>
</div>${tabs()}`;

// ---------- the family page (Parambil) ----------
const famPage = (o = {}) => `${status}${o.top || topbarEdit('Parambil')}${o.pin || ''}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px" id="fh1">Parambil family</h1>
  <p class="meta" style="margin-top:4px">11 people</p>
  <div class="group first">Eldest first</div>
  ${list([
    { q: T("Add Paul Parambil's father or mother") },
    { p: ['Paul Parambil', 'Parambil family · about 92', ''], id: 'pp' },
    { p: ['Lucy Paul', T("Paul's wife"), ''], id: 'lp', sp: 1, mem: 1 },
    { p: ['Annie', 'Daughter · age 70', ''], lv: 1, id: 'an' },
    { p: ['George Gomez', T("Annie's husband"), ''], lv: 1, id: 'gg', sp: 1 },
    { p: ['Maria', 'Daughter · age 44', ''], lv: 2, id: 'ma' },
    { p: ['Sam', 'Son · age 41', ''], lv: 2, id: 'sa' },
    { p: ['Ben', 'Son · about 68', ''], lv: 1, id: 'be' },
    { p: ['Clara', 'Daughter · about 65', ''], lv: 1, id: 'cl' },
    { p: ['Mark Gomez', T("Clara's husband"), ''], lv: 1, id: 'mg', sp: 1 },
    { p: ['David', 'Son', ''], lv: 1, id: 'da' },
    { q: 'Add a child of Paul Parambil', lv: 1 },
  ], [['lp', 'da'], ['gg', 'sa']], o.flat)}
  ${addsep}${rows(Q('Add someone to this family'))}
</div>${tabs()}`;

// ---------- top bars for the sticky options ----------
const titleBar = (title, who, o = {}) => `<div class="topbar tt${o.line ? ' line' : ''}"><div class="slot">${ic('back')}</div><div class="ttl" aria-hidden="${o.ariaHidden === false ? 'false' : 'true'}">${title}</div><div class="tedit" role="button" aria-label="Edit ${who}’s details">${ic('edit')}<span>Edit</span></div></div>`;
const pinPerson = `<div class="pin" aria-hidden="true">${AV('Clara', '', 'sm')}<div><b>Clara</b> <span>· Parambil family</span></div></div>`;
const pinFamily = `<div class="pin" aria-hidden="true"><div><b>Parambil family</b> <span>· 11 people</span></div></div>`;

// ===================================================================================================
// 1. EDIT
// ===================================================================================================
const BDAY = '14 August · about 65', BDAY2 = '14 August · about 66';
const formAt = (o = {}) => form('Clara', { age: ageA(o.age ?? '65', '14 Aug', { focus: o.focus }), kb: o.kb, nameFocus: o.nameFocus });
const EDIT = [
  { key: 'E0', h: 'Today', sub: 'the details are plain text; “Edit” is at the top right', tag: 'before', tagText: 'Today', frames: [
    { id: 'e0-today', lbl: 'Person page', html: personPage({ head: heading({ tapName: true }) }), tabbed: true, note: 'She taps the name to change the age. Nothing happens. “Edit” is 300 px away, top right, beside the logo.' },
  ] },
  { key: 'EA', h: 'A · Tap a detail to change it', sub: 'iOS Settings and WhatsApp’s profile: each detail is a row with a pencil; tapping it opens the form at that field', tag: 'rec', tagText: 'A · Recommended', frames: [
    { id: 'ea1-page', lbl: 'Person page', html: personPage({ facts: factRows(BDAY, { tap: true }) }), tabbed: true, note: 'Each detail is a full-width 48 px row with a pencil. Tapping the name does the same, at the name. “Edit” stays in the top bar.' },
    { id: 'ea2-form', lbl: 'Tap “Birthday”', html: formAt({ focus: true, kb: NUMPAD }), scroll: { id: 'age', top: 16 }, note: 'The usual Edit form opens scrolled to Age, with the cursor in it and the number pad up. Type 66, Done, Save.' },
    { id: 'ea3-saved', lbl: 'Saved', html: personPage({ facts: factRows(BDAY2), status: saved("Saved Clara's details.") }), tabbed: true, note: 'Back on Clara, the status line says it is saved; the row reads “about 66”.' },
    { id: 'ea4-missing', lbl: 'No age yet', html: personPage({ facts: factRows('', { tap: true }) }), tabbed: true, note: 'A missing detail is a quiet add row in its place: “Add age or date of birth”. Same form, same field.' },
  ] },
  { key: 'EB', h: 'B · “Edit Clara’s details” under the details', sub: 'the full-width “Edit profile” button under the header (Instagram, Facebook)', tag: 'prop', tagText: 'B · Option', frames: [
    { id: 'eb1-page', lbl: 'Person page', html: personPage({ mid: `<div class="btn secondary editbtn" ${tap}>${ic('edit')}Edit Clara’s details</div>` }), tabbed: true, note: 'An outlined button right under the details, in thumb reach. Not black: the person page has none (RULES 1.1).' },
    { id: 'eb2-form', lbl: 'Tap it', html: formAt(), scroll: null, note: 'The form opens at the top, as today. The age is four fields down: she still has to find it.' },
    { id: 'eb3-saved', lbl: 'Saved', html: personPage({ facts: factsToday(BDAY2), mid: `<div class="btn secondary editbtn">${ic('edit')}Edit Clara’s details</div>`, status: saved("Saved Clara's details.") }), tabbed: true, note: 'The same result line as today.' },
  ] },
  { key: 'EC', h: 'C · A pencil beside the name', sub: 'WhatsApp’s own profile and LinkedIn: a pencil icon next to what it edits', tag: 'prop', tagText: 'C · Option', frames: [
    { id: 'ec1-page', lbl: 'Person page', html: personPage({ head: heading({ pencil: true, tapPencil: true }) }), tabbed: true, note: 'A 48 px pencil right of the name, where she already looks. Icon only: its name is “Edit Clara’s details”.' },
    { id: 'ec2-form', lbl: 'Tap the pencil', html: formAt({ nameFocus: true }), scroll: null, note: 'The form opens at the top with the name ready. The age is still four fields down.' },
  ] },
  { key: 'ED', h: 'D · Change one detail in a sheet', sub: 'Material bottom sheet; WhatsApp’s “Enter your name” sheet; Google Contacts’ single-field edit', tag: 'prop', tagText: 'D · Option', frames: [
    { id: 'ed1-page', lbl: 'Person page', html: personPage({ facts: factRows(BDAY, { tap: true }) }), tabbed: true, note: 'The same rows as A. The tap opens a sheet instead of the whole form.' },
    { id: 'ed2-sheet', lbl: 'Tap “Birthday”', html: personPage({ facts: factRows(BDAY) }) + `<div class="scrim"></div><div style="position:absolute;left:0;right:0;bottom:0;z-index:6;display:flex;flex-direction:column"><div class="sheet" style="position:relative;padding-bottom:20px"><div class="handle"></div>${shead(T("Clara's age or date of birth"))}${ageA('65', '14 Aug', { focus: true })}<div class="btn primary" style="margin-top:24px">Save</div></div>${NUMPAD}</div>`, tabbed: true, note: 'Only this field, Save, and the number pad. “Date of birth” would open a second sheet on top of this one.' },
    { id: 'ed3-saved', lbl: 'Saved', html: personPage({ facts: factRows(BDAY2), status: saved("Saved Clara's details.") }), tabbed: true, note: 'The sheet closes; the page never left.' },
  ] },
  { key: 'EZ', h: 'A at 200% text', sub: 'rows grow and wrap; the pencil stays at the right', tag: 'rec', tagText: 'A · Recommended', frames: [
    { id: 'ez1-page-200', lbl: 'Person page, 200%', html: personPage({ facts: factRows(BDAY, { tap: true }) }), tabbed: true, k: 2, scroll: { id: 'head', top: 0 }, note: 'Each detail wraps inside its own row; the whole row is still the target.' },
    { id: 'ez2-form-200', lbl: 'Form at Age, 200%', html: formAt({ focus: true }), k: 2, scroll: { id: 'age', top: 16 }, note: 'The form still lands on Age; the two boxes stack: Age, or, Date of birth.' },
  ] },
];

// ===================================================================================================
// 2. STICKY
// ===================================================================================================
const PSCROLL = { id: 'kids', top: -60 }, FSCROLL = { id: 'be', top: -40 };
const STICKY = [
  { key: 'S0', h: 'Today', sub: 'the logo stays; the name scrolls away', tag: 'before', tagText: 'Today', frames: [
    { id: 's0-person', lbl: 'Person page, scrolled', html: personPage(), tabbed: true, scroll: PSCROLL, note: 'Whose children are these? The page no longer says.' },
    { id: 's0-family', lbl: 'Family page, scrolled', html: famPage(), tabbed: true, lines: true, scroll: FSCROLL, note: 'Which family is this? Only the logo is left.' },
  ] },
  { key: 'SA', h: 'A · The big name shrinks into the top bar', sub: 'iOS large title (Settings, Mail, Contacts); Material “large top app bar” that collapses on scroll', tag: 'rec', tagText: 'A · Recommended', frames: [
    { id: 'sa1-person-top', lbl: 'Person page, at the top', html: personPage(), tabbed: true, note: 'On arrival nothing changes: logo in the bar, big name on the page.' },
    { id: 'sa2-person-scrolled', lbl: 'Scrolled', html: personPage({ top: titleBar('Clara', 'Clara', { line: true }) }), tabbed: true, scroll: PSCROLL, note: 'Once the big name has gone under the bar, the bar shows “Clara” in place of the logo, with a hairline under it.' },
    { id: 'sa3-family-top', lbl: 'Family page, at the top', html: famPage(), tabbed: true, lines: true, note: 'The same on the family page.' },
    { id: 'sa4-family-scrolled', lbl: 'Scrolled', html: famPage({ top: titleBar('Parambil family', 'Parambil', { line: true }) }), tabbed: true, lines: true, scroll: FSCROLL, note: '“Parambil family” in the bar. Scrolling back up brings the logo back.' },
  ] },
  { key: 'SB', h: 'B · A slim bar with the photo and name', sub: 'the pinned header of WhatsApp and Telegram profiles on Android (photo and name stay as the page scrolls)', tag: 'prop', tagText: 'B · Option', frames: [
    { id: 'sb1-person-scrolled', lbl: 'Person page, scrolled', html: personPage({ pin: pinPerson }), tabbed: true, scroll: PSCROLL, note: 'Under the logo bar, a 56 px bar: small photo, “Clara · Parambil family”. The photo helps someone who reads slowly.' },
    { id: 'sb2-family-scrolled', lbl: 'Family page, scrolled', html: famPage({ pin: pinFamily }), tabbed: true, lines: true, scroll: FSCROLL, note: '“Parambil family · 11 people”. Two bars take 112 px of a 812 px screen; more at 200%.' },
  ] },
  { key: 'SC', h: 'C · The name is always the top-bar title', sub: 'the standard title bar of most apps (WhatsApp chat, Android Settings); the logo only on Home', tag: 'prop', tagText: 'C · Option', frames: [
    { id: 'sc1-person-top', lbl: 'Person page, at the top', html: personPage({ top: titleBar('Clara', 'Clara', { ariaHidden: true }) }), tabbed: true, note: '“Clara” twice on arrival: in the bar and in the big heading. The logo is only on Home.' },
    { id: 'sc2-person-scrolled', lbl: 'Scrolled', html: personPage({ top: titleBar('Clara', 'Clara', { line: true }) }), tabbed: true, scroll: PSCROLL, note: 'Nothing moves while scrolling: the bar never changes.' },
    { id: 'sc3-family-top', lbl: 'Family page, at the top', html: famPage({ top: titleBar('Parambil family', 'Parambil') }), tabbed: true, lines: true, note: 'The family name twice on arrival.' },
  ] },
  { key: 'SZ', h: 'A at 200% text', sub: 'the bar grows; a long name wraps, never cut', tag: 'rec', tagText: 'A · Recommended', frames: [
    { id: 'sz1-person-200', lbl: 'Person page scrolled, 200%', html: personPage({ top: titleBar('Clara', 'Clara', { line: true }) }), tabbed: true, k: 2, scroll: PSCROLL, note: 'At 200% the bar title sits left, after Back (as Android does), so a long name has room; Back and Edit keep their places.' },
    { id: 'sz2-family-200', lbl: 'Family page scrolled, 200%', html: famPage({ top: titleBar('Parambil family', 'Parambil', { line: true }), flat: true }), tabbed: true, k: 2, scroll: { id: 'cl', top: -20 }, note: '“Parambil family” wraps to two lines and the bar grows; never cut (RULES 6.6). The flat 200% list scrolls under it.' },
  ] },
];

// ===================================================================================================
// 3. IN MEMORY
// ===================================================================================================
const annie = (o = {}) => form('Annie', { age: ageA('', '14 Aug'), ...o });
const BOTTOM = { id: 'alive', bottom: 8 };
const dateSheet = (title, d, e, o = {}) => sheet(title, `<div style="margin-top:4px">${d3(d)}</div>${echo(e)}<div class="btn primary" style="margin-top:24px">Done</div>${o.notNow ? '<div class="btn text" style="margin-top:8px"><u>Not now</u></div>' : ''}`);
const MEM = [
  { key: 'M0', h: 'Today', sub: '“In memory” adds the Ormma day field under it, out of sight', tag: 'before', tagText: 'Today', frames: [
    { id: 'm0-before', lbl: 'Before the tap', html: annie({ age: ageA('85', '14 Aug', { focus: true }), alive: alive({ tap: true }), kb: NUMPAD }), scroll: BOTTOM, note: 'She has just typed the age; the number pad is up. “In memory” is the last thing above it. She taps it.' },
    { id: 'm0-after', lbl: 'After the tap', html: annie({ age: ageA('85', '14 Aug'), alive: alive({ mem: true }), ormma: ormmaToday(), kb: NUMPAD }), scroll: BOTTOM, note: 'The tile is ticked. The new field opens behind the keyboard, so nothing seems to happen; she taps Save.' },
    { id: 'm0-nokb', lbl: 'After the tap, no keyboard', html: annie({ alive: alive({ mem: true }), ormma: ormmaToday() }), scroll: BOTTOM, note: 'Without the keyboard it is little better: only the label peeks in at the foot of the screen.' },
  ] },
  { key: 'MA', h: 'A · Scroll the new field into view', sub: 'progressive disclosure + scroll into view (sign-up and checkout forms; Android’s requestRectangleOnScreen)', tag: 'prop', tagText: 'A · Option', frames: [
    { id: 'ma1-after', lbl: 'After the tap', html: annie({ alive: alive({ mem: true }), ormma: ormmaToday() }), scroll: { id: 'alive', top: 12 }, note: 'The page glides up (about ⅓ s; a jump with Reduce Motion) until the choice and the whole new field are in view.' },
  ] },
  { key: 'MB', h: 'B · The date right under the choice, scrolled into view', sub: 'GOV.UK “conditionally revealing a related question” + scroll into view; the date box from age-dob A', tag: 'rec', tagText: 'B · Recommended', frames: [
    { id: 'mb1-after', lbl: 'After the tap', html: annie({ alive: alive({ mem: true, after: ormmaBox('', { tap: true }) }) }), scroll: { id: 'alive', top: 12 }, note: 'One box, 16 under the tiles, inside the same field. The page scrolls it into view, as in A. It is half the height of today’s field.' },
    { id: 'mb2-sheet', lbl: 'Tap the box', html: annie({ alive: alive({ mem: true, after: ormmaBox('') }) }) + dateSheet("Annie's Ormma day", { day: '1', month: 'October' }, 'Ormma day 1 October'), scroll: { id: 'alive', top: 12 }, note: 'The same date sheet as Date of birth: Day, Month, “Year (if known)”, Done.' },
    { id: 'mb3-done', lbl: 'Done', html: annie({ alive: alive({ mem: true, after: ormmaBox('1 Oct 2019') }) }), scroll: { id: 'alive', top: 12 }, note: 'The box reads “1 Oct 2019”. Save is in view below it.' },
  ] },
  { key: 'MC', h: 'C · A sheet asks for the date at once', sub: 'a follow-up sheet (Material modal bottom sheet), the date sheet from age-dob A', tag: 'prop', tagText: 'C · Option', frames: [
    { id: 'mc1-sheet', lbl: 'After the tap', html: annie({ alive: alive({ mem: true, after: ormmaBox('') }) }) + dateSheet('When did Annie pass away?', {}, '', { notNow: true }), scroll: { id: 'alive', top: 12 }, note: 'The tap opens the sheet straight away. “Not now” (not “Skip”, RULES 6.5) leaves the date empty.' },
    { id: 'mc2-done', lbl: 'Done', html: annie({ alive: alive({ mem: true, after: ormmaBox('1 Oct 2019') }) }), scroll: { id: 'alive', top: 12 }, note: 'Back on the form, the date sits under the choice, as in B.' },
  ] },
  { key: 'MD', h: 'D · Put the cursor in the date and lift the page above the keyboard', sub: 'keyboard-aware forms (iOS and Android scroll the focused field above the keyboard)', tag: 'prop', tagText: 'D · Option', frames: [
    { id: 'md1-after', lbl: 'After the tap', html: annie({ alive: alive({ mem: true }), ormma: ormmaToday({}, { focusDay: true }), kb: NUMPAD }), scroll: { id: 'alive', top: 4 }, note: 'The cursor jumps to Day and the number pad opens; the page lifts so the date sits above it.' },
  ] },
  { key: 'MZ', h: 'B at 200% text', sub: 'one column; the box and the sheet still fit', tag: 'rec', tagText: 'B · Recommended', frames: [
    { id: 'mz1-after-200', lbl: 'After the tap, 200%', html: annie({ alive: alive({ mem: true, after: ormmaBox('', {}) }) }), k: 2, scroll: { id: 'alive', top: 12 }, note: 'The tiles stack; the date box is right under “In memory”, in view.' },
    { id: 'mz2-sheet-200', lbl: 'The sheet, 200%', html: annie({ alive: alive({ mem: true, after: ormmaBox('') }) }) + dateSheet("Annie's Ormma day", { day: '1', month: 'October' }, 'Ormma day 1 October'), k: 2, scroll: { id: 'alive', top: 12 }, note: 'Day, Month, Year (if known) stack; Done is in view.' },
  ] },
];

const SETS = [
  { name: 'edit', title: 'Changing a detail: four options', rows: EDIT, idea: 'Watching an elder: to change an age she tapped the name itself; the “Edit” in the top bar was too far out of the way. Each option reuses a pattern people already know. The form is the live Edit form with the new “Age | or | Date of birth” field (age-dob A). Clara Paul, Parambil family; true size, 375 wide.',
    table: [
      ['', 'A · Tap a detail', 'B · Button under details', 'C · Pencil by name', 'D · One-field sheet'],
      ['Pattern', 'iOS Settings rows; WhatsApp profile rows with a pencil', '“Edit profile” button (Instagram, Facebook)', 'Pencil icon (WhatsApp own profile, LinkedIn)', 'Material bottom sheet; WhatsApp “Enter your name”'],
      ['Answers “I tapped the name”', 'Yes: the name and every detail respond', 'No: a new button to find', 'Nearly: the pencil is beside the name', 'Yes, like A'],
      ['Lands on the age', 'Yes, cursor in Age', 'No: top of the form', 'No: top of the form', 'Yes, only Age'],
      ['Taps to change the age', '2 + typing (row, Save)', '3 + scroll + typing', '3 + scroll + typing', '2 + typing'],
      ['Risk for elders', 'Low: rows look like rows, pencil says “change”', 'Low; one more box on the page', 'Icon only, can read as decoration', 'A second sheet for Date of birth; two ways to edit the same thing'],
      ['New parts', 'Fact row (a list row with a pencil); form opens at a field', 'None (outlined button exists)', 'Icon button in the heading', 'A sheet per field; partial saves'],
      ['Build effort', 'Small: rows + a “field” route param + scroll-to-field', 'Very small', 'Very small', 'Medium: a sheet per field, its own save and errors'],
    ],
    rec: '<b>Recommendation: A.</b> It answers what she did: the name and each detail respond to a tap and open the form she already knows, scrolled to that field with the cursor in it. The pencil on each row says “change” without a new word, and “Edit” stays in the top bar for everything else.<br>A missing detail becomes a quiet add row in its place (“Add age or date of birth”), so there is always something to tap.<br>B is the cheapest fallback if rows with pencils test poorly; it still opens the form at the top. D looks quick but splits editing into two places and needs a sheet on a sheet for Date of birth.' },
  { name: 'sticky', title: 'Keep the name in view while scrolling: three directions', rows: STICKY, idea: 'Once the big heading scrolls away, nothing on the page says whose page it is; on the family page, which family. Each direction keeps the name in view with a pattern people already know. Clara Paul and the Parambil family; true size, 375 wide.',
    table: [
      ['', 'A · Big name shrinks into the bar', 'B · Slim bar with photo', 'C · Name always in the bar'],
      ['Pattern', 'iOS large title; Material large top app bar', 'Pinned profile header (WhatsApp, Telegram on Android)', 'Standard title bar; logo only on Home'],
      ['On arrival', 'Unchanged (logo, big name)', 'Unchanged', 'Name twice (bar and heading)'],
      ['While scrolling', 'Name in the bar, logo gone', 'Logo bar + 56 px bar with photo and name', 'Name in the bar'],
      ['Space used', 'None extra', '56 px more (about 110 at 200%)', 'None extra'],
      ['Risk for elders', 'The bar changes as you scroll (slight)', 'Least ambiguous (photo), but less page', 'Duplicate name; logo gone from most pages'],
      ['Screen readers', 'Bar title hidden (the heading is still the page’s H1)', 'Bar hidden, same reason', 'Bar title hidden on arrival or the name is read twice'],
      ['Build effort', 'Small: watch the H1 leave view, swap the bar centre', 'Small: same trigger, one more bar', 'Very small'],
    ],
    rec: '<b>Recommendation: A.</b> It is the pattern she described: the name gets smaller and stays at the top. On arrival nothing changes; once the big name has gone under the bar, “Clara” (or “Parambil family”) takes the logo’s place, with a hairline under the bar. Scrolling back up brings the logo back.<br>Screen readers: the bar title is aria-hidden, as the H1 is still on the page; the document title is “Clara · Parambil family” so it is announced on arrival; Back keeps its name (“Back to Parambil family”).<br>If testing shows the bar title is missed, B (photo and name) is the next step; it costs a bar’s height.' },
  { name: 'mem', title: '“In memory” adds a field she can’t see: four options', rows: MEM, idea: 'Watching an elder: on the form she tapped “In memory”; the Ormma day field it adds appeared below the edge of the screen, so she never filled it. Each option uses a known pattern to bring the new field into view. Edit form for Annie Paul (Parambil family); true size, 375 wide.',
    table: [
      ['', 'A · Scroll into view', 'B · Date under the choice + scroll', 'C · Sheet at once', 'D · Cursor in Day'],
      ['Pattern', 'Progressive disclosure + scroll into view', 'GOV.UK conditional reveal + scroll; date box from age-dob A', 'Follow-up bottom sheet', 'Keyboard-aware form'],
      ['She sees the new field', 'Yes', 'Yes, joined to the choice', 'Yes, it cannot be missed', 'Yes'],
      ['Taps to add day + month + year', '6 (Day, type, Month, pick, Year, type)', '6 (box, then the same sheet as Date of birth, Done)', '5 (no box tap)', '5, keyboard already up'],
      ['Risk for elders', 'Page moves by itself (gentle)', 'Page moves (gentle); one more sheet', 'A pop-up she did not ask for; may feel like an error', 'Keyboard appears unasked; Month is a list, so the pad closes again'],
      ['Same as Date of birth', 'No (three boxes)', 'Yes (box + sheet)', 'Yes (sheet)', 'No'],
      ['Build effort', 'Very small: scrollIntoView on reveal', 'Small: box + reuse the date sheet + scroll', 'Small: open the sheet on change', 'Small, but iOS web focus rules are fiddly'],
    ],
    rec: '<b>Recommendation: B</b> (with A’s scroll). The date becomes one box directly under “In memory”, inside the same field, and the page glides it into view. Tapping it opens the same sheet as Date of birth, so there is one way to enter any date. Nothing pops up unasked, and the field is half today’s height, so it fits even near the foot of the screen.<br>Screen readers: the reveal is announced with the choice (“In memory, selected. Ormma day, button, empty”); focus stays on the tile, never moved.<br>Respect Reduce Motion: jump, don’t glide. If testing shows the box is still missed, C’s sheet is the stronger nudge.' },
];

const frames = SETS.flatMap((s) => s.rows.flatMap((r) => r.frames.map((f) => ({ ...f, row: r.key }))));
const LOCKUP = `<div class="brand"><img src="file://${path.join(root, 'brand/marks/veedu-lockup-colour.svg')}" alt="Veedu" style="width:91px;height:28px;display:block"></div>`;
const withBrand = (h) => h.replace(/<div class="brand">[\s\S]*?<span>Veedu<\/span><\/div>/g, LOCKUP);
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
      if (scroll) {
        const e = document.getElementById(scroll.id), vr = vs.getBoundingClientRect(), er = e.getBoundingClientRect();
        vs.scrollTop += scroll.bottom !== undefined ? er.bottom - (vr.bottom - scroll.bottom) : er.top - vr.top - scroll.top;
      }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const t of fr.querySelectorAll('[data-touch]')) {
        const rg = document.createRange(); rg.selectNodeContents(t); const tq = rg.getBoundingClientRect();
        const q = t.getBoundingClientRect(), d = document.createElement('div'); d.className = 'touch';
        const x = tq.width ? tq.left + Math.min(tq.width / 2, 110) : q.left + q.width / 2;
        d.style.left = (x - r.left - 23) + 'px'; d.style.top = (q.top + q.height / 2 - r.top - 23) + 'px'; fr.appendChild(d);
      }
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim') && !e.closest('.drows')) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.input')) if (e.scrollWidth > e.clientWidth + 1) o.push('text cut in a box: ' + e.textContent);
      for (const e of fr.querySelectorAll('.tgt,.qadd,.prow,.choice,.input,.shead .x,.drow,.pbtn,.tedit,.topbar .slot')) {
        const q = e.getBoundingClientRect(); if (!q.height) continue;
        if (q.height < 47.5 || q.width < 47.5) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`);
      }
      return o;
    }, [f.scroll, f.lines]);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(pngDir, f.id + '.png') });
  }

  // ---------- overview sheets ----------
  const logo = `<img src="file://${path.join(root, 'brand/marks/veedu-mark-colour.svg')}" alt="" style="width:44px;height:44px">`;
  const figure = (f, r) => `<figure style="width:375px"><div class="${r.tag}">${r.tagText}</div><div class="lbl">${T(f.lbl)}</div><div class="cap">${T(f.note)}</div>
    <div class="shot"><img style="width:375px" src="file://${path.join(pngDir, f.id + '.png')}"></div></figure>`;
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  for (const s of SETS) {
    const table = `<table class="cmp">${s.table.map((r, i) => `<tr>${r.map((c, j) => (i === 0 || j === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px} figure .cap{min-height:96px} h2:first-of-type{margin-top:36px}
.cmp{border-collapse:collapse;margin-top:28px;font-size:18px;line-height:1.4;max-width:2100px}
.cmp th,.cmp td{border-bottom:1px solid #D9DBE0;padding:10px 18px 10px 0;text-align:left;vertical-align:top}
.cmp th{font-weight:700} .cmp tr:first-child th{font-size:20px}</style></head><body>
<header>${logo}<h1>${T(s.title)}</h1></header>
<p class="idea" style="max-width:2000px">${T(s.idea)}</p>
${s.rows.map((r) => `<h2>${T(r.h)}<span>${T(r.sub)}</span></h2><div class="row">${r.frames.map((f) => figure(f, r)).join('')}</div>`).join('\n')}
<h2>Compared</h2>${table}
<p class="note" style="max-width:2000px;margin-top:28px">${T(s.rec)}</p>
</body></html>`;
    const t = path.join(tmp, s.name + '-sheet.html'); fs.writeFileSync(t, html);
    await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
    await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
    const out = path.join(pngDir, s.name + '-overview.png');
    await sp.locator('body').screenshot({ path: out });
    const [w, h] = pngSize(out);
    if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
    console.log(s.name + '-overview.png', w + 'x' + h);
  }
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

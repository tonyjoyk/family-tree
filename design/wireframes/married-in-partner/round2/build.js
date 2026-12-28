#!/usr/bin/env node
// Married-in husbands and wives, round 2 (Tony, 28 Dec 2026: option 2 "Inside the arrow" is the right direction; improve
// it, and draw a version much closer to the person page, which his mother found easy to navigate).
// Line 1, option 2 improved. The fold control becomes a full-width row right under the child: one 48 target, one line,
// lined up with the child's avatar and name; open and closed told apart by the chevron AND the words.
//   2A: names. "Married to Elsa" on the child's row; the round chevron in the avatar column, "Children: Jose and Mary".
//   2B: counts, partner in the fold. No extra line; "His wife Elsa and 2 children".
//   2C: words. "Married to Elsa" on the child's row; "Show wife and 2 children" with the chevron at the right, no circle.
// Line 2, the family page in the person-page look: section headings with a rule, plain full-width rows, no lines.
//   PA: "Paul and Lucy", "Their children"; the partner and grandchildren are reached by tapping the child.
//   PB: sections by generation: "Their children", "Grandchildren" (small "Thomas's children" headings), and last
//       "Married into the family".
//   PC: "Their children", each married child with a row that opens a small profile in place (Wife, Children).
// Same kit and method as ../build.js (batch 1 kit, live v2 avatars, the real lockup). Drawing only; no app code.
// Renders every frame at 375 px, 2x, plus one overview sheet at 1x (under 3000 x 7500) into png/.
// Usage: node design/wireframes/married-in-partner/round2/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '../..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-married-in-r2-'));
fs.mkdirSync(pngDir, { recursive: true });
for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(pngDir, f));
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

// ---------- live avatars and the batch 1 kit (as ../build.js) ----------
const FIGS = new Function(cut(read('avatar-v2/build.js'), 'const SHOULDERS', 'const COL =', 'avatar v2 figures') + 'return FIGS;')();
const G = { 'Paul Parambil': 'm', 'Lucy Paul': 'f', Thomas: 'm', Elsa: 'f', Jose: 'm', Mary: 'f', Annie: 'f', George: 'm', Rosy: 'f', Ben: 'm', David: 'm' };
const AV = (name, tint, cls = '') => (G[name] ? `<div class="av ob g${G[name]} ${cls}"><svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[G[name]]}</svg></div>` : `<div class="av ${tint} ${cls}">${name[0]}</div>`);
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- page parts ----------', 'batch 1 kit') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, status, topbarEdit, tabs, group, P, Q, rows, addsep, sheetCss, css, pngSize };')(fs, path, b1dir, root, tmp, AV);
const { I, ic, status, topbarEdit, tabs, group, P, Q, rows, addsep, sheetCss, pngSize } = K;
const T = (s) => s.replace(/'/g, '’');
const AGE = (s) => s.replace(/age (\d+)/g, 'age&nbsp;$1'); // the age keeps its number on its line
I.up = '<path d="m5 15 7-7 7 7"/>';
const css = K.css + `<link rel="stylesheet" href="file://${path.join(wf, 'avatar-v2/avatar-v2.css')}">`;
const PAGE_CSS = `<style>
:root{--man-ink:#5985E8;--man-tint:#EEF3FF;--woman-ink:#D6628F;--woman-tint:#FFF0F5}
.topbar{z-index:4;box-shadow:0 10px 0 #fff}
.av.ob .f2{width:32px;height:32px;stroke-width:1.5}
.tl,.tt{position:absolute;width:.5px;z-index:0}
.tl{background:var(--border)} .tt{background:var(--accent)}
.thread .prow.spouse:after{display:none}
.prow .rel2{margin-top:2px}
.prow.gapb{margin-bottom:12px}
/* Line 1: the fold row. One 48 target, one line, at the child's step: the chevron circle in the avatar column, the words in the name column */
.frow{position:relative;display:flex;align-items:center;gap:14px;min-height:48px;padding:0 var(--gutter) 0 calc(var(--gutter) + var(--lv,0)*var(--step,32px));margin:0 0 8px}
.frow .fc{flex:none;width:48px;display:flex;justify-content:center;position:relative;z-index:2}
.frow .fc i{width:24px;height:24px;border-radius:12px;background:#fff;box-shadow:0 0 0 1px var(--border);display:flex;align-items:center;justify-content:center;color:var(--muted)}
.frow .fc .ic{width:16px;height:16px;stroke-width:2}
.frow .ft{flex:1;min-width:0;font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted)}
.frow .ft b{color:var(--ink);font-weight:600}
.frow .ph{display:inline-block}
.frow.wc{padding-left:calc(var(--gutter) + 62px + var(--lv,0)*var(--step,32px))}
.frow.wc .ft{font-weight:500}
.frow .chev{flex:none;width:20px;height:20px;color:var(--muted)}
.frow.tapme{outline:3px solid var(--focus);outline-offset:-3px;border-radius:12px}
.thread.flt .frow{margin:0}
.thread.flt .prow.dv:before,.thread.flt .frow:before,.thread.flt .qadd.dv:before{display:block;content:"";position:absolute;left:calc(var(--gutter) + 62px);right:var(--gutter);top:0;height:1px;background:var(--hairline)}
.thread.flt .qadd.dv:before{left:var(--gutter)}
/* Line 2: person-page look. Small headings inside a section, and the folded row */
.sub{font-size:calc(16px*var(--k));line-height:1.4;font-weight:600;color:var(--ink);margin:16px 0 0}
.sub span{color:var(--muted);font-weight:400}
.shw{position:relative;display:flex;align-items:center;gap:14px;min-height:56px;padding:8px var(--gutter) 8px calc(var(--gutter) + 62px)}
.shw .ft{flex:1;min-width:0;font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted);font-weight:500}
.shw .ft b{color:var(--ink);font-weight:600}
.shw .chev{flex:none;width:20px;height:20px;color:var(--muted)}
.rows .shw:before{content:"";position:absolute;left:calc(var(--gutter) + 62px);right:var(--gutter);top:0;height:1px;background:var(--hairline)}
.inset{margin:0 0 8px 32px;padding-bottom:4px;border-left:0}
.inset .group{margin-top:12px;font-size:calc(13px*var(--k))}
.inset .group:first-child{margin-top:4px}
.frame[style*="--k:2"] .inset{margin-left:0}
</style>`;

// ---------- the Parambil family (as round 1) ----------
const KIDS = {
  th: { c: ['Thomas', 'Son · age 62'], s: ['Elsa', "Thomas's wife", 'Wife', 'Wife · from the Gomez family', 'his wife'], k: [['Jose', 'Son · age 34'], ['Mary', 'Daughter · age 31']] },
  an: { c: ['Annie', 'Daughter · age 59'], s: ['George', "Annie's husband · age 61", 'Husband', 'Husband · age 61', 'her husband'], k: [['Rosy', 'Daughter · age 30']] },
};
const kidList = (k) => (k.length === 1 ? k[0][0] : `${k.slice(0, -1).map((x) => x[0]).join(', ')} and ${k[k.length - 1][0]}`);
const nKids = (k) => (k.length === 1 ? '1 child' : `${k.length} children`);
// A person row with an optional extra meta line (RULES 5.3; not a target).
const PX = (name, rel, extra, o = {}) => {
  let h = P(name, AGE(T(rel)), '', o);
  if (extra) h = h.replace(`<div class="rel">${AGE(T(rel))}</div>`, `<div class="rel">${AGE(T(rel))}</div><div class="rel rel2">${T(extra)}</div>`);
  return h;
};
const head = (title = 'Parambil family') => `${status}${topbarEdit('Parambil')}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">${title}</h1>
  <p class="meta" style="margin-top:4px">11 people</p>`;
const foot = `${addsep}${rows(Q('Add someone to this family'))}</div>${tabs()}`;

// ---------- Line 1: option 2 improved (thread page) ----------
// v: '2a' | '2b' | '2c'; st.th / st.an true = that line open (everything starts folded). o.flat: 150% and over; o.focus: id of the row ringed.
const famPage = (v, st = {}, o = {}) => {
  const flat = !!o.flat, out = [], lines = [];
  let n = 0;
  const lv = (l) => (flat ? 0 : l);
  const dv = (h, cls) => (flat && n > 0 ? h.replace(`class="${cls}`, `class="${cls} dv`) : h);
  const R = (name, rel, x = {}) => {
    let h = PX(name, rel, x.extra, { lv: lv(x.lv || 0), id: x.id, spouse: !flat && x.sp, mem: x.mem });
    if (x.gap && !flat) h = h.replace('class="prow', 'class="prow gapb');
    out.push(dv(h, 'prow')); n++;
  };
  const A = (text, l) => { out.push(dv(Q(T(text), { lv: lv(l) }), 'qadd')); n++; };
  const line = (a, b) => { if (!flat) lines.push(`<div class="tl" data-from="${a}" data-to="${b}"></div>`); };
  const thread = (a, b) => { if (!flat) lines.push(`<div class="tt" data-from="${a}" data-to="${b}"></div>`); };
  let paulBtn = '';
  A("Add Paul Parambil's father or mother", 0);
  R('Paul Parambil', 'Parambil family', { id: 'pp', mem: true });
  R('Lucy Paul', "Paul's wife", { id: 'lp', sp: 1, mem: true, gap: 1 }); thread('pp', 'lp');
  if (!flat) paulBtn = `<div class="fold" data-at="lp"><i>${ic('up')}</i></div>`; // Paul's own line: today's round button, unchanged
  for (const key of ['th', 'an']) {
    const { c, s, k } = KIDS[key], open = !!st[key];
    const married = `Married to ${s[0]}`;
    R(c[0], c[1], { lv: 1, id: key, extra: v === '2b' ? '' : married });
    // The fold row: words that say the state, and a chevron that agrees.
    let words;
    if (v === '2a') words = open ? '<span class="ph">Hide wife and children</span>'.replace('wife', s[2].toLowerCase()) : `<span class="ph">Children: <b>${kidList(k)}</b></span>`;
    else if (v === '2b') words = open ? `Hide ${s[0]} and ${key === 'th' ? 'the children' : 'Rosy'}` : `<span class="ph">${s[4][0].toUpperCase() + s[4].slice(1)} <b>${s[0]}</b></span> <span class="ph">and <b>${nKids(k)}</b></span>`;
    else words = `${open ? 'Hide' : 'Show'} ${s[2].toLowerCase()} and ${nKids(k)}`;
    const label = `${open ? 'Hide' : 'Show'} ${T(c[0])}’s ${s[2].toLowerCase()} and ${nKids(k)}`;
    const fr = v === '2c'
      ? `<div class="frow wc${o.focus === key ? ' tapme' : ''}" id="${key}f" style="--lv:${lv(1)}" role="button" aria-expanded="${open}" aria-label="${label}"><div class="ft">${words}</div>${ic(open ? 'up' : 'down', 'chev')}</div>`
      : `<div class="frow${o.focus === key ? ' tapme' : ''}" id="${key}f" style="--lv:${lv(1)}" role="button" aria-expanded="${open}" aria-label="${label}"><span class="fc"><i>${ic(open ? 'up' : 'down')}</i></span><div class="ft">${words}</div></div>`;
    out.push(fr); n++;
    if (open) {
      R(s[0], s[1], { lv: 1, id: key + 's', sp: 1 }); thread(key, key + 's');
      k.forEach(([nm, rel], i) => R(nm, rel, { lv: 2, id: `${key}k${i}` })); line(key + 's', `${key}k${k.length - 1}`);
    }
  }
  R('Ben', 'Son · age 55', { lv: 1, id: 'be' });
  R('David', 'Son · age 50', { lv: 1, id: 'da' }); line('lp', 'da');
  A('Add a child of Paul Parambil', 1);
  return `${head()}
  <div class="group first">Eldest first</div>
  <div class="rows thread m4${flat ? ' flt' : ''}">${out.join('')}${lines.join('')}${paulBtn}</div>
  ${foot}`;
};

// ---------- Line 2: the person-page look (sections, full-width rows, no lines) ----------
const showRow = (id, words, open, label) => `<div class="shw" id="${id}" role="button" aria-expanded="${open}" aria-label="${T(label)}"><div class="ft">${words}</div>${ic(open ? 'up' : 'down', 'chev')}</div>`;
const top2 = `${group('Paul and Lucy')}${rows(PX('Paul Parambil', 'Parambil family', '', { mem: true }), PX('Lucy Paul', "Paul's wife", '', { mem: true }), Q(T("Add Paul Parambil's father or mother")))}`;
// PA: the couple, their children; the rest on each child's page.
const pagePA = () => `${head()}${top2.replace('class="group"', 'class="group first"')}
  ${group('Their children')}${rows(
    PX('Thomas', 'Son · age 62', 'Married to Elsa · 2 children', { id: 'th' }),
    PX('Annie', 'Daughter · age 59', 'Married to George · 1 child', { id: 'an' }),
    PX('Ben', 'Son · age 55', ''), PX('David', 'Son · age 50', ''), Q(T('Add a child of Paul Parambil')))}
  ${foot}`;
// PB: by generation. st.gc: grandchildren open (they start folded on a page over 12 people, as today).
const pagePB = (st = {}) => `${head()}${top2.replace('class="group"', 'class="group first"')}
  ${group('Their children')}${rows(
    PX('Thomas', 'Son · age 62', 'Married to Elsa', { id: 'th' }), PX('Annie', 'Daughter · age 59', 'Married to George', { id: 'an' }),
    PX('Ben', 'Son · age 55', ''), PX('David', 'Son · age 50', ''), Q(T('Add a child of Paul Parambil')))}
  ${group('Grandchildren', '3')}${st.gc
    ? `<p class="sub">${T("Thomas's children")}</p>${rows(PX('Jose', 'Son · age 34', '', { id: 'jo' }), PX('Mary', 'Daughter · age 31', ''))}
       <p class="sub">${T("Annie's children")}</p>${rows(PX('Rosy', 'Daughter · age 30', ''))}
       ${rows(showRow('gcf', 'Hide grandchildren', true, 'Hide the 3 grandchildren'))}`
    : rows(showRow('gcf', 'Show <b>Jose, Mary and Rosy</b>', false, 'Grandchildren: Jose, Mary and Rosy. Show all 3.'))}
  ${group('Married into the family')}${rows(PX('Elsa', "Thomas's wife · from the Gomez family", '', { id: 'el' }), PX('George', "Annie's husband · age 61", '', { id: 'ge' }))}
  ${foot}`;
// PC: each married child has a row that opens a small profile in place: Wife, Children, as on the person page.
const pagePC = (st = {}) => {
  const child = (key) => {
    const { c, s, k } = KIDS[key], open = !!st[key];
    const fr = showRow(key + 'f', `${open ? 'Hide' : 'Show'} ${s[2].toLowerCase()} and ${nKids(k)}`, open, `${open ? 'Hide' : 'Show'} ${c[0]}'s ${s[2].toLowerCase()} and ${nKids(k)}`);
    const body = open ? `</div><div class="inset">${group(s[2])}${rows(PX(s[0], s[3], '', { id: key + 's' }))}${group('Children')}${rows(...k.map(([nm, rel]) => PX(nm, rel, '')))}</div><div class="rows">` : '';
    return PX(c[0], c[1], `Married to ${s[0]}`, { id: key }) + fr + body;
  };
  return `${head()}${top2.replace('class="group"', 'class="group first"')}
  ${group('Their children')}<div class="rows">${child('th')}${child('an')}${PX('Ben', 'Son · age 55', '')}${PX('David', 'Son · age 50', '')}${Q(T('Add a child of Paul Parambil'))}</div>
  ${foot}`;
};

// ---------- frames ----------
const ROWS = [
  { key: 'L1', h: 'Line 1 · Option 2, improved', sub: 'the fold is a full-width row under the child: one target, one line, lined up; the words say open or closed', frames: [
    { id: '2a-folded', tag: 'rec', tagText: '2A · Names', lbl: '2A · Folded (the start)', html: famPage('2a', {}, { focus: 'th' }), long: true, note: '“Married to Elsa” on Thomas’s row. The circle sits in his avatar column, “Children: Jose and Mary” in his name column: one row. Blue ring: the whole row is the target.' },
    { id: '2a-open', tag: 'rec', tagText: '2A · Names', lbl: '2A · Thomas open', html: famPage('2a', { th: true }), long: true, note: 'The circle points up and the words change: “Hide wife and children”. Elsa, joined by the thread, then Jose and Mary.' },
    { id: '2b-folded', tag: 'prop', tagText: '2B · Counts', lbl: '2B · Folded', html: famPage('2b'), long: true, note: 'No extra line on Thomas. One line in the fold: “His wife Elsa and 2 children”. Shortest rows; the children’s names wait for the tap.' },
    { id: '2b-open', tag: 'prop', tagText: '2B · Counts', lbl: '2B · Thomas open', html: famPage('2b', { th: true }), long: true, note: 'Open: “Hide Elsa and the children”.' },
    { id: '2c-folded', tag: 'prop', tagText: '2C · Words', lbl: '2C · Folded', html: famPage('2c'), long: true, note: 'No circle. “Show wife and 2 children” in the name column, the chevron at the right like every row’s. Reads as a sentence.' },
    { id: '2c-open', tag: 'prop', tagText: '2C · Words', lbl: '2C · Thomas open', html: famPage('2c', { th: true }), long: true, note: '“Hide wife and 2 children”, chevron up. The thread runs left of the words.' },
  ] },
  { key: 'L2', h: 'Line 2 · The person-page look', sub: 'section headings with a rule, plain full-width rows, no lines', frames: [
    { id: 'pa-page', tag: 'prop', tagText: 'PA · Couple and children', lbl: 'PA · Family page', html: pagePA(), long: true, note: '“Paul and Lucy”, then “Their children”. Partner and grandchildren are on the child’s page, one tap, as on any person page.' },
    { id: 'pb-folded', tag: 'rec', tagText: 'PB · By generation', lbl: 'PB · Grandchildren folded', html: pagePB(), long: true, note: 'Every generation in its own section; married-in people last, under “Married into the family”. Big pages start with grandchildren as one row.' },
    { id: 'pb-open', tag: 'rec', tagText: 'PB · By generation', lbl: 'PB · Grandchildren open', html: pagePB({ gc: true }), long: true, note: 'Grandchildren under a small “Thomas’s children” heading per parent. Everyone is on the page, no lines needed.' },
    { id: 'pc-folded', tag: 'prop', tagText: 'PC · Opens in place', lbl: 'PC · Folded', html: pagePC(), long: true, note: 'Under each married child, “Show wife and 2 children”. The child’s row still opens their page.' },
    { id: 'pc-open', tag: 'prop', tagText: 'PC · Opens in place', lbl: 'PC · Thomas open', html: pagePC({ th: true }), long: true, note: 'A small profile in place, one step in: WIFE (Elsa), CHILDREN (Jose, Mary), in the person-page look.' },
  ] },
  { key: 'Z', h: 'At 200% text', sub: 'one frame per variant', frames: [
    { id: 'z2a', tag: 'rec', tagText: '2A', lbl: '2A at 200%', html: famPage('2a', {}, { flat: true }), scroll: 'th', at: 12, k: 2, tabbed: true, note: 'Flat list; the circle stays in the avatar column; “Children: Jose and Mary” wraps whole.' },
    { id: 'z2b', tag: 'prop', tagText: '2B', lbl: '2B at 200%', html: famPage('2b', {}, { flat: true }), scroll: 'th', at: 12, k: 2, tabbed: true, note: 'Wraps between “His wife Elsa” and “and 2 children”.' },
    { id: 'z2c', tag: 'prop', tagText: '2C', lbl: '2C at 200%', html: famPage('2c', {}, { flat: true }), scroll: 'th', at: 12, k: 2, tabbed: true, note: 'The sentence wraps; the chevron stays at the right.' },
    { id: 'zpa', tag: 'prop', tagText: 'PA', lbl: 'PA at 200%', html: pagePA(), scroll: 'th', at: 60, k: 2, tabbed: true, note: 'The plainest page at 200%: headings and rows.' },
    { id: 'zpb', tag: 'rec', tagText: 'PB', lbl: 'PB at 200%', html: pagePB({ gc: true }), scroll: 'jo', at: 120, k: 2, tabbed: true, note: 'The small heading wraps; rows as on the person page.' },
    { id: 'zpc', tag: 'prop', tagText: 'PC', lbl: 'PC at 200%', html: pagePC({ th: true }), scroll: 'thf', at: 12, k: 2, tabbed: true, note: 'The small profile loses its step at 150% and over; its headings keep it apart.' },
  ] },
];
const frames = ROWS.flatMap((r) => r.frames);
const LOCKUP = `<div class="brand"><img src="file://${path.join(root, 'brand/marks/veedu-lockup-colour.svg')}" alt="Veedu" style="width:91px;height:28px;display:block"></div>`;
const withBrand = (h) => { const out = h.replace(/<div class="brand">[\s\S]*?<span>Veedu<\/span><\/div>/g, LOCKUP); if (out === h && h.includes('class="brand"')) throw new Error('top bar brand changed: not replaced'); return out; };
function place() {
  const avOf = (id) => document.getElementById(id).querySelector('.av').getBoundingClientRect();
  document.querySelectorAll('.tl,.tt').forEach((l) => {
    const th = l.closest('.thread').getBoundingClientRect(), a = avOf(l.dataset.from), b = avOf(l.dataset.to), grey = l.classList.contains('tl');
    const top = a.bottom + (grey ? 8 : 0) - th.top, bottom = (grey ? b.top + b.height / 2 : b.top) - th.top;
    Object.assign(l.style, { left: a.left + a.width / 2 - th.left + 'px', top: top + 'px', height: bottom - top + 'px' });
  });
  document.querySelectorAll('.fold').forEach((f) => {
    const th = f.closest('.thread').getBoundingClientRect(), a = avOf(f.dataset.at);
    Object.assign(f.style, { left: a.left + a.width / 2 - th.left + 'px', top: a.bottom + 20 - th.top + 'px' });
  });
}
const FOLD_CSS = `<style>.fold{position:absolute;width:48px;height:48px;display:flex;align-items:center;justify-content:center;z-index:3;transform:translate(-50%,-50%)}
.fold i{width:24px;height:24px;border-radius:12px;background:#fff;box-shadow:0 0 0 1px var(--border);display:flex;align-items:center;justify-content:center;color:var(--muted)}
.fold .ic{width:16px;height:16px;stroke-width:2}</style>`;
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}${FOLD_CSS}</head>
<body style="margin:0"><main class="frame${f.tabbed ? ' tabbed' : ''}${f.long ? ' long' : ''}"${f.k ? ` style="--k:${f.k}"` : ''}>${withBrand(f.html)}</main><script>${place.toString()}</script></body></html>`;

(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0;
  for (const f of frames) {
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate(([scroll, at]) => {
      place();
      const vs = document.querySelector('.frame:not(.long) .body.vs');
      if (vs && scroll) { vs.scrollTop += document.getElementById(scroll).getBoundingClientRect().top - vs.getBoundingClientRect().top - at; place(); }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5)) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.fold,.frow,.shw,.prow,.qadd,.tedit')) { const q = e.getBoundingClientRect(); if (q.height && (q.height < 47.5 || q.width < 47.5)) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`); }
      // Targets must not overlap (RULES 8.2); lines and circles must not cross an avatar or text.
      const tg = [...fr.querySelectorAll('.frow,.shw,.prow,.qadd,.fold')].map((e) => [e, e.getBoundingClientRect()]);
      for (let i = 0; i < tg.length; i++) for (let j = i + 1; j < tg.length; j++) { const [ea, a] = tg[i], [eb, c] = tg[j]; if (ea.contains(eb) || eb.contains(ea) || ea.classList.contains('fold') && eb.classList.contains('prow') || eb.classList.contains('fold') && ea.classList.contains('prow')) continue; if (a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1) o.push('targets overlap: ' + ea.className + ' / ' + eb.className); }
      for (const l of fr.querySelectorAll('.tl,.tt,.fold i')) { const q = l.getBoundingClientRect(); for (const e of fr.querySelectorAll('.av,.nm,.rel,.ft,.qadd .t')) { const s = e.getBoundingClientRect(); if (q.left < s.right - 1 && q.right > s.left + 1 && q.top < s.bottom - 1 && q.bottom > s.top + 1) o.push('crosses ' + e.className + ' ' + e.textContent.slice(0, 20)); } }
      return o;
    }, [f.scroll, f.at ?? 16]);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(pngDir, f.id + '.png') });
  }

  // ---------- overview sheet ----------
  const logo = `<img src="file://${path.join(root, 'brand/marks/veedu-mark-colour.svg')}" alt="" style="width:44px;height:44px">`;
  const figure = (f) => `<figure style="width:375px"><div class="${f.tag}">${f.tagText}</div><div class="lbl">${T(f.lbl)}</div><div class="cap">${T(f.note)}</div>
    <div class="shot"><img style="width:375px" src="file://${path.join(pngDir, f.id + '.png')}"></div></figure>`;
  const TABLE = [
    ['', '2A · Names', '2B · Counts', '2C · Words', 'PA · Couple and children', 'PB · By generation', 'PC · Opens in place'],
    ['On arrival', 'Children; partner named on their row', 'Children; partner named in the fold', 'Children; partner named on their row', 'Parents and children only', 'Everyone, grandchildren folded on big pages', 'Children; partner named on their row'],
    ['Taps to the partner / a grandchild', '2 / 2', '2 / 2', '2 / 2', '2 / 2', '1 / 1 (2 folded)', '2 / 2'],
    ['Open or closed, for an elder', 'Chevron and words', 'Chevron and words', 'Words and chevron (a sentence)', 'Nothing folds', 'Words and chevron', 'Words and chevron'],
    ['Same look as the person page', 'No (lines)', 'No (lines)', 'No (lines)', 'Yes', 'Yes', 'Yes'],
    ['Scales to 4 generations, 40 people', 'Yes (lines, folds)', 'Yes', 'Yes', 'Yes, but 2 generations only', 'Needs a section per generation; long', 'Yes (opens one level at a time)'],
    ['Build effort', 'Small (on the built fold)', 'Small', 'Small', 'Medium (new page shape)', 'Medium to large (sections, sub-headings)', 'Medium (in-place profile)'],
  ];
  const table = `<table class="cmp">${TABLE.map((r, i) => `<tr>${r.map((c, j) => (i === 0 || j === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px;flex-wrap:nowrap} figure .cap{min-height:120px} h2{margin-top:48px}
.cmp{border-collapse:collapse;margin-top:28px;font-size:18px;line-height:1.4;max-width:2600px}
.cmp th,.cmp td{border-bottom:1px solid #D9DBE0;padding:10px 18px 10px 0;text-align:left;vertical-align:top}
.cmp th{font-weight:700} .cmp tr:first-child th{font-size:20px}</style></head><body>
<header>${logo}<h1>Married-in husbands and wives, round 2</h1></header>
<p class="idea" style="max-width:2600px">Option 2 (the partner inside the fold) is the right direction. Line 1 fixes what was off: the button far left and the words far right, a summary on two lines, a small target, and a state shown by an arrow alone. Line 2 tries the family page in the person-page look, which elders found easy: section headings, plain rows, no lines. The Parambil family, 11 people; married children start folded. Sample names; true size, 375 wide.</p>
${ROWS.map((r) => `<h2>${T(r.h)}<span>${T(r.sub)}</span></h2><div class="row">${r.frames.map(figure).join('')}</div>`).join('\n')}
<h2>Compared</h2>${table}
<p class="note" style="max-width:2600px;margin-top:28px"><b>Recommendation: build 2A now; test PB against it.</b> 2A is a small change to the fold that is live: one full-width row, the circle under the child’s photo, “Children: Jose and Mary” beside it, “Married to Elsa” on the child’s row, and “Hide …” when open.<br>
PB is the person-page look applied to the whole family: everyone on one page, married-in people last under their own heading, no lines to read. It is the bigger change, so put it in front of the elder who found the person page easy before building it.<br>
Skip PA (grandchildren leave the page, as round 1 option 3) and 2C (a long sentence on every married child).</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'round2-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('round2-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

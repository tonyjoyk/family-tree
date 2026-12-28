#!/usr/bin/env node
// Married-in husbands and wives on the family page: three ways to give them less room than the family's own children
// (Tony, 28 Dec 2026, from his mother's feedback: "after dad and mom, the husband and wife both get equal priority").
// Today (app/src/beta/model/familyPage.ts threadView, memberInfo): each child born here is a row ("Son · age 62"), the
// husband or wife who married in is a full row right under them, joined by the teal couple thread ("Thomas's wife"),
// and the children hang one step in, behind the round fold button on the line (third generation folded on pages
// over 12 people). Drawing only; no app code.
//   1. Less prominence. 1a: the partner keeps a row, but a quiet one (32 avatar, 17/500 name, 56 high).
//                       1b: no row; the child's row names them ("Elsa's husband"), the line starts under the child.
//   2. Inside the arrow. The round button sits under the child; folded, "Wife: Elsa · Children: Jose and Mary";
//      open, the partner first (with the thread), then the children.
//   3. Off the family page. Neither the partner nor the couple's children are rows; the child's row says
//      "Elsa's husband · 2 children"; the person page (as today) shows Wife and Children.
// Same method as ../age-dob/build.js: the batch 1 kit, list and page files are read from ../backlog-batch-1/build.js,
// the live avatar figures (v2, colours B2) from ../avatar-v2/build.js. Nothing is copied.
// Renders every frame at 375 px, 2x, one PNG each, plus one overview sheet at 1x (under 3000 x 7500) into png/.
// Sample names only (UX-COPY.md): the Parambil family; Elsa from the Gomez family.
// Usage: node design/wireframes/married-in-partner/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-married-in-'));
fs.mkdirSync(pngDir, { recursive: true });
for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(pngDir, f));
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };

// ---------- live avatars: v2 figures, colours B2 ----------
const FIGS = new Function(cut(read('avatar-v2/build.js'), 'const SHOULDERS', 'const COL =', 'avatar v2 figures') + 'return FIGS;')();
const G = { 'Paul Parambil': 'm', 'Lucy Paul': 'f', Thomas: 'm', Elsa: 'f', Jose: 'm', Mary: 'f', Annie: 'f', George: 'm', Rosy: 'f', Ben: 'm', David: 'm' };
const fig = (g) => `<svg class="f2" viewBox="0 0 24 24" aria-hidden="true">${FIGS[g]}</svg>`;
const AV = (name, tint, cls = '') => (G[name] ? `<div class="av ob g${G[name]} ${cls}">${fig(G[name])}</div>` : `<div class="av ${tint} ${cls}">${name[0]}</div>`);

// ---------- batch 1 kit, its family-page list and page files ----------
const b1src = fs.readFileSync(path.join(b1dir, 'build.js'), 'utf8');
const K = new Function('fs', 'path', 'dir', 'root', 'tmp', 'AV',
  cut(b1src, '// ---------- kit:', '// ---------- page parts ----------', 'batch 1 kit') +
  cut(b1src, '// ---------- page files ----------', '// ---------- render ----------', 'batch 1 page files') +
  '\nreturn { I, ic, mark, status, topbarEdit, tabs, group, trail, P, Q, rows, addsep, sheetCss, css, pngSize };')(
  fs, path, b1dir, root, tmp, AV);
const { I, ic, status, topbarEdit, tabs, group, trail, P, Q, rows, addsep, sheetCss, pngSize } = K;
const T = (s) => s.replace(/'/g, '’');
I.up = '<path d="m5 15 7-7 7 7"/>';
I.people = I.people || '<circle cx="12" cy="8.5" r="4"/><path d="M4.5 21c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5"/>';
const css = K.css + `<link rel="stylesheet" href="file://${path.join(wf, 'avatar-v2/avatar-v2.css')}">`;
const PAGE_CSS = `<style>
:root{--man-ink:#5985E8;--man-tint:#EEF3FF;--woman-ink:#D6628F;--woman-tint:#FFF0F5}
.topbar{z-index:4;box-shadow:0 10px 0 #fff}
.av.ob .f2{width:32px;height:32px;stroke-width:1.5}
.av.ob.lg .f2{width:48px;height:48px;stroke-width:1.5}
/* lines: one device pixel at 2x (RULES 5.5), grey for parent to children, teal for the couple */
.tl,.tt{position:absolute;width:.5px;z-index:0}
.tl{background:var(--border)}
.tt{background:var(--accent)}
.thread .prow.spouse:after{display:none} /* the couple thread is drawn as .tt, so it can cross the gap above a fold button */
.prow.gapb{margin-bottom:12px}
.prow.gapb2{margin-bottom:16px}
/* 1a: the quiet row. Smaller in size and weight, not only in colour: 32 avatar centred in the 48 column, name 17/500, 56 high */
.prow.quiet{min-height:56px;padding-top:4px;padding-bottom:4px}
.prow.quiet .av{width:32px;height:32px;margin:0 8px}
.prow.quiet .av.ob .f2{width:22px;height:22px;stroke-width:1.6}
.prow.quiet .nm{font-size:calc(17px*var(--k));font-weight:500}
.prow .rel2{margin-top:2px}
/* the round fold button on the line (DESIGN.md "Fold button"): 24 circle, white, 1px border ring, 16 chevron inkMuted; 48 target */
.fold{position:absolute;width:48px;height:48px;display:flex;align-items:center;justify-content:center;z-index:3;transform:translate(-50%,-50%)}
.fold i{width:24px;height:24px;border-radius:12px;background:#fff;box-shadow:0 0 0 1px var(--border);display:flex;align-items:center;justify-content:center;color:var(--muted)}
.fold .ic{width:16px;height:16px;stroke-width:2}
/* the folded Children row: lined up with the names of the rows it stands for; no arrow of its own beside a button */
.fsum{position:relative;display:flex;align-items:center;gap:14px;min-height:48px;padding:4px var(--gutter) 12px calc(var(--gutter) + 62px + var(--lv,0)*var(--step,32px))}
.fsum .txt{flex:1;min-width:0}
.fsum .k1{font-size:calc(16px*var(--k));line-height:1.4;font-weight:600;color:var(--ink)}
.fsum .k1 .m{color:var(--muted);font-weight:400}
.fsum .ph{display:inline-block}
.fsum .chev{color:var(--border);width:20px;height:20px;flex:none}
.fsum.flat{padding:12px var(--gutter) 12px calc(var(--gutter) + 62px)}
.thread.flt .prow.dv:before,.thread.flt .fsum:before,.thread.flt .qadd.dv:before{display:block;content:"";position:absolute;left:calc(var(--gutter) + 62px);right:var(--gutter);top:0;height:1px;background:var(--hairline)}
.thread.flt .qadd.dv:before{left:var(--gutter)}
/* person page heading (DESIGN.md "Person heading"), as ../age-dob */
.ident{margin-top:4px}
.rl1{font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted);margin-top:4px;overflow-wrap:anywhere}
.rl1 .r{color:var(--ink);font-weight:600}
.dets{margin-top:16px}
.det{display:flex;align-items:flex-start;gap:8px;font-size:calc(17px*var(--k));line-height:1.45;padding:2px 0}
.det .ic{width:20px;height:20px;flex:none;color:var(--muted);margin-top:3px}
.det .fl{color:var(--muted)} .det .fv{font-weight:500}
.addrel{margin-top:12px}
</style>`;

// ---------- the Parambil family (11 people; today 28 Dec 2026) ----------
// Paul Parambil and Lucy Paul, both in memory. Their children, eldest first: Thomas 62 (wife Elsa, from the Gomez
// family; Jose 34, Mary 31), Annie 59 (husband George, no family of his own yet; Rosy 30), Ben 55, David 50.
// opt: 'today' | '1a' | '1b' | '2' | '3'. st.th / st.an: true = that couple's line folded. o.flat: 150% text and over.
const famPage = (opt, st = {}, o = {}) => {
  const flat = !!o.flat, out = [], lines = [], btns = [];
  let n = 0;
  const lv = (l) => (flat ? 0 : l);
  const R = (name, rel, x = {}) => {
    rel = rel.replace(/age (\d+)/g, 'age&nbsp;$1'); // the age keeps its number on its line (as ageText in dates.ts)
    let h = P(name, T(rel), '', { lv: lv(x.lv || 0), id: x.id, spouse: !flat && x.sp, mem: x.mem });
    if (x.extra) h = h.replace('<div class="rel">' + T(rel) + '</div>', `<div class="rel">${T(rel)}</div><div class="rel rel2">${T(x.extra)}</div>`);
    const cls = [x.quiet && 'quiet', flat && n > 0 && 'dv', x.gap && !flat && x.gap].filter(Boolean).join(' ');
    if (cls) h = h.replace('class="prow', `class="prow ${cls}`);
    out.push(h); n++;
  };
  const A = (text, l) => { let h = Q(T(text), { lv: lv(l) }); if (flat && n > 0) h = h.replace('class="qadd', 'class="qadd dv'); out.push(h); n++; };
  const line = (from, to) => { if (!flat) lines.push(`<div class="tl" data-from="${from}" data-to="${to}"></div>`); };
  const thread = (from, to) => { if (!flat) lines.push(`<div class="tt" data-from="${from}" data-to="${to}"></div>`); };
  // A folded line: the round button points at the Children row (named for screen readers by the row); flat: the row keeps its down chevron.
  const sum = (id, l, at, html, label) => {
    out.push(`<div class="fsum${flat ? ' flat' : ''}" id="${id}" style="--lv:${lv(l)}" role="button" aria-label="${T(label)}"><div class="txt"><div class="k1">${T(html)}</div></div>${flat ? ic('down', 'chev') : ''}</div>`);
    if (!flat) btns.push(`<div class="fold" data-at="${at}" data-sum="${id}" aria-hidden="true"><i>${ic('down')}</i></div>`);
    n++;
  };
  const openBtn = (at, label) => { if (!flat) btns.push(`<div class="fold" data-at="${at}" role="button" aria-expanded="true" aria-label="${T(label)}"><i>${ic('up')}</i></div>`); };
  const kidsTxt = (k) => `<span class="ph"><span class="m">Children:</span> ${k}</span>`;
  const wifeTxt = (w, word) => `<span class="ph"><span class="m">${word}:</span> ${w} ·</span> `;

  A("Add Paul Parambil's father or mother", 0);
  R('Paul Parambil', 'Parambil family', { id: 'pp', mem: true });
  R('Lucy Paul', "Paul's wife", { id: 'lp', sp: 1, mem: true, gap: 'gapb' }); thread('pp', 'lp'); openBtn('lp', "Hide Paul Parambil's children");
  // One married child's couple. c: the child born here; s: who married in; kids: on the line, one step in.
  const couple = (c, s, kids, key) => {
    const folded = !!st[key];
    const childWord = c.word, sWord = s.word; // "Son" / "Wife"
    if (opt === '3') { R(c.name, c.rel, { lv: 1, id: c.id, extra: `${s.name}'s ${c.spw} · ${kids.length === 1 ? '1 child' : kids.length + ' children'}` }); return; }
    if (opt === '1b') {
      R(c.name, c.rel, { lv: 1, id: c.id, extra: `${s.name}'s ${c.spw}`, gap: folded ? '' : 'gapb' });
      if (folded) sum(c.id + 's', 2, c.id, kidsTxt(kids.map((k) => k.name).join(' and ')), `${c.name}'s children: ${kids.map((k) => k.name).join(' and ')}. Show all ${kids.length}.`);
      else { openBtn(c.id, `Hide ${c.name}'s children`); kids.forEach((k) => R(k.name, k.rel, { lv: 2, id: k.id })); line(c.id, kids[kids.length - 1].id); }
      return;
    }
    if (opt === '2') {
      const who = `${c.name}'s ${sWord.toLowerCase()} and children`;
      R(c.name, c.rel, { lv: 1, id: c.id, gap: folded ? '' : 'gapb2' });
      if (folded) { sum(c.id + 's', 2, c.id, wifeTxt(s.name, sWord) + kidsTxt(kids.map((k) => k.name).join(' and ')), `${who}: ${s.name}, ${kids.map((k) => k.name).join(' and ')}. Show all ${kids.length + 1}.`); return; }
      openBtn(c.id, `Hide ${who}`);
      R(s.name, s.rel, { lv: 1, id: s.id, sp: 1 }); thread(c.id, s.id);
      kids.forEach((k) => R(k.name, k.rel, { lv: 2, id: k.id })); line(s.id, kids[kids.length - 1].id);
      return;
    }
    // today and 1a: the partner is a row under the child; the line and its button start under the partner.
    R(c.name, c.rel, { lv: 1, id: c.id });
    R(s.name, s.rel, { lv: 1, id: s.id, sp: 1, quiet: opt === '1a', gap: folded ? '' : 'gapb' }); thread(c.id, s.id);
    if (folded) sum(c.id + 's', 2, s.id, kidsTxt(kids.map((k) => k.name).join(' and ')), `${c.name}'s children: ${kids.map((k) => k.name).join(' and ')}. Show all ${kids.length}.`);
    else { openBtn(s.id, `Hide ${c.name}'s children`); kids.forEach((k) => R(k.name, k.rel, { lv: 2, id: k.id })); line(s.id, kids[kids.length - 1].id); }
  };
  couple({ name: 'Thomas', rel: 'Son · age 62', id: 'th', spw: 'husband' }, { name: 'Elsa', rel: "Thomas's wife", id: 'el', word: 'Wife' },
    [{ name: 'Jose', rel: 'Son · age 34', id: 'jo' }, { name: 'Mary', rel: 'Daughter · age 31', id: 'ma' }], 'th');
  couple({ name: 'Annie', rel: 'Daughter · age 59', id: 'an', spw: 'wife' }, { name: 'George', rel: "Annie's husband · age 61", id: 'ge', word: 'Husband' },
    [{ name: 'Rosy', rel: 'Daughter · age 30', id: 'ro' }], 'an');
  R('Ben', 'Son · age 55', { lv: 1, id: 'be' });
  R('David', 'Son · age 50', { lv: 1, id: 'da' }); line('lp', 'da');
  A('Add a child of Paul Parambil', 1);
  return `${status}${topbarEdit('Parambil')}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">Parambil family</h1>
  <p class="meta" style="margin-top:4px">11 people</p>
  <div class="group first">Eldest first</div>
  <div class="rows thread m4${flat ? ' flt' : ''}">${out.join('')}${lines.join('')}${btns.join('')}</div>
  ${addsep}${rows(Q('Add someone to this family'))}
</div>${tabs()}`;
};

// ---------- person pages (as today: PersonScreen groups Parents, Wife or Husband, Children, Brothers and sisters) ----------
const personPage = (who) => {
  const th = who === 'Thomas';
  const g = (t, ...r) => `${group(t)}${rows(...r)}`;
  return `${status}${topbarEdit(who)}
<div class="body vs end24">
  ${trail('Parambil family', who)}
  <div class="ident">${AV(who, '', 'lg')}<div class="who"><h1 class="display">${who}</h1>
  <p class="rl1"><span class="r">${T(`Paul Parambil's ${th ? 'son' : 'daughter'}`)}</span> · Parambil family</p></div></div>
  <div class="dets"><div class="det">${ic('cake')}<span><span class="fl">Birthday</span> <span class="fv">${th ? '3 March 1964 · age 62' : '20 June 1967 · age 59'}</span></span></div></div>
  <div class="addrel">${rows(Q('Add a relative'))}</div>
  ${g('Parents', P('Paul Parambil', 'Father', '', { mem: true }), P('Lucy Paul', 'Mother', '', { mem: true }))}
  ${th ? g('Wife', P('Elsa', 'Wife · from the Gomez family', '', { id: 'el' })) : g('Husband', P('George', 'Husband · age 61', '', { id: 'ge' }))}
  ${th ? g('Children', P('Jose', 'Son · age 34', ''), P('Mary', 'Daughter · age 31', ''), Q('Add a child')) : g('Children', P('Rosy', 'Daughter · age 30', ''), Q('Add a child'))}
  ${th ? g('Brothers and sisters', P('Annie', 'Younger sister · age 59', ''), P('Ben', 'Younger brother · age 55', ''), P('David', 'Younger brother · age 50', ''), Q('Add a brother or sister'))
    : g('Brothers and sisters', P('Thomas', 'Elder brother · age 62', ''), P('Ben', 'Younger brother · age 55', ''), P('David', 'Younger brother · age 50', ''), Q('Add a brother or sister'))}
</div>${tabs()}`;
};

// ---------- frames ----------
const ROWS = [
  { key: 'T', h: 'Today', sub: 'the married-in husband or wife is a full row under the child', tag: 'before', tagText: 'Today', frames: [
    { id: 't1-open', lbl: 'Today, open', html: famPage('today'), long: true, note: 'Elsa and George get the same row as Thomas and Annie: same avatar, same name size. Only the second line and the teal thread tell them apart.' },
    { id: 't2-folded', lbl: 'Today, third generation folded', html: famPage('today', { th: true, an: true }), long: true, note: 'Pages over 12 people start like this. The partners still sit between the children like one of them.' },
  ] },
  { key: '1', h: '1 · Less prominence', sub: 'the partner stays in view, but quieter', tag: 'prop', tagText: 'Option 1', frames: [
    { id: '1a-open', lbl: '1a · Quiet row, open', html: famPage('1a'), long: true, note: 'Elsa keeps a row: 32 avatar, name 17 regular, 56 high (not 76). Smaller by size and weight, not by colour. Still one tap to her page.' },
    { id: '1a-folded', lbl: '1a · Quiet row, folded', html: famPage('1a', { th: true, an: true }), long: true, note: 'The children’s line still starts under the partner, so the button sits under the small avatar.' },
    { id: '1b-open', lbl: '1b · Named on the child’s row, open', html: famPage('1b'), long: true, note: 'No row for Elsa: Thomas’s row says “Elsa’s husband” on a second meta line (the “case B” line we already have). The children hang from Thomas.' },
    { id: '1b-folded', lbl: '1b · Named on the row, folded', html: famPage('1b', { th: true, an: true }), long: true, note: 'The button moves up under Thomas. To open Elsa’s page: Thomas, then Elsa (2 taps).' },
  ] },
  { key: '2', h: '2 · Inside the arrow', sub: 'the partner folds with the children', tag: 'prop', tagText: 'Option 2', frames: [
    { id: '2-folded', lbl: '2 · Folded (the start, every page)', html: famPage('2', { th: true, an: true }), long: true, note: 'Only the family’s own children show. The button sits under Thomas; beside it “Wife: Elsa · Children: Jose and Mary”.' },
    { id: '2-open-one', lbl: '2 · Thomas’s line open', html: famPage('2', { an: true }), long: true, note: 'One tap: Elsa first, joined by the teal thread through the button, then Jose and Mary one step in. Exactly today’s rows.' },
    { id: '2-open-all', lbl: '2 · All open', html: famPage('2'), long: true, note: 'Fully open it is today’s page, with the button under the child instead of the partner.' },
  ] },
  { key: '3', h: '3 · Off the family page', sub: 'partner and the couple’s children only on the person page', tag: 'prop', tagText: 'Option 3', frames: [
    { id: '3-family', lbl: '3 · Family page', html: famPage('3'), long: true, note: 'Six rows for 11 people. “Elsa’s husband · 2 children” says there is more; the row opens Thomas. No third generation, so only Paul’s line folds.' },
    { id: '3-thomas', lbl: '3 · Thomas’s page (as today)', html: personPage('Thomas'), long: true, note: 'Wife, then Children: where Elsa, Jose and Mary now live. 2 taps from the family page to any of them.' },
    { id: '3-annie', lbl: '3 · Annie’s page: George', html: personPage('Annie'), scroll: 'ge', at: 200, tabbed: true, note: 'George has no family page of his own. In 3 he shows only here, in Search (“Annie’s husband”) and on Dates.' },
  ] },
  { key: 'Z', h: 'At 200% text', sub: 'the flat list: no steps, no lines; one frame per option', tag: 'rec', tagText: '200% text', frames: [
    { id: 'z1a', lbl: '1a at 200%', html: famPage('1a', { th: true, an: true }, { flat: true }), scroll: 'th', at: 12, k: 2, tabbed: true, note: 'Elsa’s quiet row is still plainly smaller; the Children row keeps its down chevron (no line, no button).' },
    { id: 'z1b', lbl: '1b at 200%', html: famPage('1b', { th: true, an: true }, { flat: true }), scroll: 'th', at: 12, k: 2, tabbed: true, note: 'Thomas’s row grows to three lines; “Elsa’s husband” wraps whole.' },
    { id: 'z2', lbl: '2 at 200%', html: famPage('2', { th: true, an: true }, { flat: true }), scroll: 'th', at: 12, k: 2, tabbed: true, note: 'The folded row wraps between phrases: “Wife: Elsa ·” / “Children: Jose and Mary”.' },
    { id: 'z3', lbl: '3 at 200%', html: famPage('3', {}, { flat: true }), scroll: 'th', at: 12, k: 2, tabbed: true, note: 'The shortest page at 200%: four children, one row each.' },
  ] },
];
const frames = ROWS.flatMap((r) => r.frames.map((f) => ({ ...f, row: r.key })));
// The top bar carries the live A3 lockup (brand/marks/veedu-lockup-colour.svg, 91 x 28), as ../age-dob/build.js.
const LOCKUP = `<div class="brand"><img src="file://${path.join(root, 'brand/marks/veedu-lockup-colour.svg')}" alt="Veedu" style="width:91px;height:28px;display:block"></div>`;
const withBrand = (h) => { const out = h.replace(/<div class="brand">[\s\S]*?<span>Veedu<\/span><\/div>/g, LOCKUP); if (out === h && h.includes('class="brand"')) throw new Error('top bar brand changed: not replaced'); return out; };

// Lines and fold buttons, placed from the drawn avatars (DESIGN.md "Thread line", "Fold button").
function place() {
  const avOf = (id) => document.getElementById(id).querySelector('.av').getBoundingClientRect();
  document.querySelectorAll('.tl,.tt').forEach((l) => {
    const th = l.closest('.thread').getBoundingClientRect(), a = avOf(l.dataset.from), b = avOf(l.dataset.to);
    const grey = l.classList.contains('tl');
    const top = a.bottom + (grey ? 8 : 0) - th.top, bottom = (grey ? b.top + b.height / 2 : b.top) - th.top;
    Object.assign(l.style, { left: a.left + a.width / 2 - th.left + 'px', top: top + 'px', height: bottom - top + 'px' });
  });
  document.querySelectorAll('.fold').forEach((f) => {
    const th = f.closest('.thread').getBoundingClientRect(), a = avOf(f.dataset.at);
    let y = a.bottom + 20;
    if (f.dataset.sum) { const k = document.getElementById(f.dataset.sum).querySelector('.k1').getBoundingClientRect(); y = Math.max(y, k.top + 11); }
    Object.assign(f.style, { left: a.left + a.width / 2 - th.left + 'px', top: y - th.top + 'px' });
  });
}
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}</head>
<body style="margin:0"><main class="frame${f.tabbed ? ' tabbed' : ''}${f.long ? ' long' : ''}"${f.k ? ` style="--k:${f.k}"` : ''}>${withBrand(f.html)}</main><script>${place.toString()}</script></body></html>`;

// ---------- render ----------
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
      for (const e of fr.querySelectorAll('.fold,.fsum,.prow,.qadd,.tedit')) { const q = e.getBoundingClientRect(); if (q.height && (q.height < 47.5 || q.width < 47.5)) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`); }
      // A fold button's circle must not cover an avatar or any text; a line must not cross an avatar or text.
      for (const fb of fr.querySelectorAll('.fold i')) { const q = fb.getBoundingClientRect(); for (const e of fr.querySelectorAll('.av,.nm,.rel,.k1,.qadd .t')) { const s = e.getBoundingClientRect(); if (q.left < s.right - 1 && q.right > s.left + 1 && q.top < s.bottom - 1 && q.bottom > s.top + 1) o.push('fold covers ' + e.className + ' ' + e.textContent.slice(0, 20)); } }
      for (const l of fr.querySelectorAll('.tl,.tt')) { const q = l.getBoundingClientRect(); for (const e of fr.querySelectorAll('.av,.nm,.rel,.k1,.qadd .t')) { const s = e.getBoundingClientRect(); if (q.left < s.right - 1 && q.right > s.left + 1 && q.top < s.bottom - 1 && q.bottom > s.top + 1) o.push('line crosses ' + e.className + ' ' + e.textContent.slice(0, 20)); } }
      return o;
    }, [f.scroll, f.at ?? 16]);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(pngDir, f.id + '.png') });
  }

  // ---------- overview sheet ----------
  const logo = `<img src="file://${path.join(root, 'brand/marks/veedu-mark-colour.svg')}" alt="" style="width:44px;height:44px">`;
  const figure = (f, r) => `<figure style="width:375px"><div class="${r.tag}">${r.tagText}</div><div class="lbl">${f.lbl}</div><div class="cap">${T(f.note)}</div>
    <div class="shot"><img style="width:375px" src="file://${path.join(pngDir, f.id + '.png')}"></div></figure>`;
  const SR = `<figure style="width:560px"><div class="before">All options</div><div class="lbl">Screen readers and Eldest first</div><div class="cap">Heard in screen order (RULES 4.5); lines are decoration.</div>
    <div class="note" style="margin-top:0;font-size:17px;line-height:1.5">
    <b>Today, 1a:</b> “Thomas. Son, age 62.” “Elsa. Thomas’s wife.” The quiet row sounds the same as any row.<br><br>
    <b>1b:</b> “Thomas. Son, age 62. Elsa’s husband.” Elsa is not heard on this page.<br><br>
    <b>2:</b> “Thomas. Son, age 62.” then the row “Thomas’s wife and children: Elsa, Jose and Mary. Show all 3.” Open: “Hide Thomas’s wife and children”, button, expanded; then Elsa, Jose, Mary.<br><br>
    <b>3:</b> “Thomas. Son, age 62. Elsa’s husband, 2 children.”<br><br>
    <b>Eldest first</b> orders only people born here in every option: a husband or wife never had a place of their own in it, they sit under their partner. 1b and 3 take them out of the list; 3 also takes out the grandchildren, so the order covers two generations.</div></figure>`;
  const TABLE = [
    ['', '1a · Quiet row', '1b · Named on the row', '2 · Inside the arrow', '3 · Off the family page'],
    ['Partner on arrival', 'Yes, smaller row', 'As words on the child’s row', 'As words in the folded row', 'As words on the child’s row'],
    ['Grandchildren on the family page', 'Yes', 'Yes', 'Yes, one tap', 'No: on the parent’s page'],
    ['Taps to the partner’s page', '1', '2', '2 (1 if open)', '2'],
    ['Taps to a grandchild’s page', '1 (2 if folded)', '1 (2 if folded)', '2 (1 if open)', '2'],
    ['Children of the family lead', 'Partly: still a row between them', 'Yes', 'Yes', 'Yes'],
    ['New parts', 'Quiet row style', 'None (case B line exists)', 'None (fold exists); new summary words', 'None (person page exists)'],
    ['Build effort', 'Small (style)', 'Small to medium (model, lines)', 'Medium (button position, summary, default)', 'Medium (model, count, Search paths)'],
  ];
  const table = `<table class="cmp">${TABLE.map((r, i) => `<tr>${r.map((c, j) => (i === 0 || j === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;
  const rowHtml = (keys) => `<div class="row">${ROWS.filter((r) => keys.includes(r.key)).map((r) => r.frames.map((f) => figure(f, r)).join('')).join('')}</div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:40px;flex-wrap:nowrap} figure .cap{min-height:120px} h2{margin-top:48px}
.cmp{border-collapse:collapse;margin-top:28px;font-size:18px;line-height:1.4;max-width:2600px}
.cmp th,.cmp td{border-bottom:1px solid #D9DBE0;padding:10px 18px 10px 0;text-align:left;vertical-align:top}
.cmp th{font-weight:700} .cmp tr:first-child th{font-size:20px}</style></head><body>
<header>${logo}<h1>Married-in husbands and wives on the family page: three options</h1></header>
<p class="idea" style="max-width:2600px">Feedback from an elder: after the father and mother, a son and his wife get the same place in the list. The person who married in should not; the family’s own children should lead. The Parambil family, 11 people: Paul and Lucy (in memory); Thomas (wife Elsa, from the Gomez family; Jose, Mary), Annie (husband George, no family of his own yet; Rosy), Ben, David. The top couple stays as today in every option. Sample names; true size, 375 wide.</p>
<h2>Today and option 1 · Less prominence<span>1a keeps a quiet row; 1b names the partner on the child’s row</span></h2>${rowHtml(['T', '1'])}
<h2>Option 2 · Inside the arrow, and option 3 · Off the family page<span>2 folds the partner with the children; 3 moves them to the person page</span></h2>${rowHtml(['2', '3'])}
<h2>At 200% text<span>one frame per option</span></h2><div class="row">${ROWS.find((r) => r.key === 'Z').frames.map((f) => figure(f, ROWS.find((r) => r.key === 'Z'))).join('')}${SR}</div>
<h2>Compared</h2>${table}
<p class="note" style="max-width:2600px;margin-top:28px"><b>Recommendation: 2, Inside the arrow.</b> It answers the feedback (only the family’s own children on arrival) with the fold that is already built and learned, and keeps the grandchildren on their own family’s page.<br>
Fold every married child’s line at the start, on every page, and name the partner first in the folded row (“Wife: Elsa · Children: Jose and Mary”) so who married whom is still read without a tap.<br>
If elders miss the partners in testing, fall back to 1a (a quiet row, nothing hidden); keep 3 off the table: grandchildren would leave their own family page.</p>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'married-in-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('married-in-overview.png', w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

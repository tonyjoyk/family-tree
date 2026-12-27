#!/usr/bin/env node
// Adding relatives: wireframes for the four concepts in CONCEPTS.md (this folder).
// Renders the 16 frames, one sheet per concept and an overview sheet into png/ at 2x.
// Usage: node design/wireframes/relations/build.js
// Styles: ../../veedu/comps/veedu.css + ../beta-married-in/wire.css + ../profile-page/profile.css + relations.css.
// Page HTML is written to a temporary folder and removed after rendering.
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, pngDir = path.join(dir, 'png'), root = path.join(dir, '../../..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-relations-'));
fs.mkdirSync(pngDir, { recursive: true });

// ---------- kit: helpers from the married-in kit and the person-page kit ----------
// Both build.js files render as soon as they are required, so we take only their helper blocks and run those.
const kitSrc = fs.readFileSync(path.join(dir, '../beta-married-in/build.js'), 'utf8');
const kitStart = kitSrc.indexOf('const I = {'), kitEnd = kitSrc.indexOf('const screens = [];');
const proSrc = fs.readFileSync(path.join(dir, '../profile-page/build.js'), 'utf8');
const proStart = proSrc.indexOf('I.cake ='), proEnd = proSrc.indexOf('const joyRelatives');
if (kitStart < 0 || kitEnd < kitStart) throw new Error('married-in kit changed: helper block not found');
if (proStart < 0 || proEnd < proStart) throw new Error('person-page kit changed: helper block not found');
const { I, ic, mark, status, tabs, av, prow, group, trail, addRow, ok, field, nameField, birthday, gender, crow, shead,
  mem, topbarEdit, trailBig, detail, details, frow } = new Function(
  kitSrc.slice(kitStart, kitEnd) + proSrc.slice(proStart, proEnd) +
  '\nreturn { I, ic, mark, status, tabs, av, prow, group, trail, addRow, ok, field, nameField, birthday, gender, crow, shead, mem, topbarEdit, trailBig, detail, details, frow };')();

// ---------- parts ----------
const CHEV = ic('chev', 'chev');
// Attributes for a row: id, indent level, marker number(s), extra classes.
const attrs = (o) => `${o.id ? ` id="${o.id}"` : ''}${o.lv != null ? ` style="--lv:${o.lv}"` : ''}${o.mark ? ` data-mark="${o.mark}"` : ''}${o.badge ? ' data-badge="1"' : ''}`;
const cls = (o) => `${o.self ? ' self' : ''}${o.ph ? ' ph' : ''}${o.mark ? ' tapme' : ''}`;
// Person row (kit prow) with options: spouse (teal thread), self (Joy on his own page: ring, 700, no chevron),
// ph ("Name not added": surface avatar, no letter, no chevron, "Add his name" link), mem (In memory tag).
const P = (name, rel, tint, o = {}) => {
  let h = prow(name + (o.mem ? mem : ''), rel, tint, { spouse: o.spouse });
  h = h.replace('<div class="prow', `<div${attrs(o)} class="prow${cls(o)}`);
  if (o.self || o.ph) h = h.replace(CHEV, '');
  if (o.ph) h = h.replace(/<div class="av [a-z]+ ">.<\/div>/, '<div class="av ph"></div>')
    .replace(`<div class="rel">${rel}</div>`, `<div class="rel">${rel}</div><a class="addname">${o.ph}</a>`);
  return h;
};
// Add row (kit addRow): plus on surface, chevron, an optional second line.
const A = (title, line = '', o = {}) => {
  let h = addRow(title, line);
  if (!line) h = h.replace('<div class="rel"></div>', '');
  return h.replace('<div class="prow', `<div${attrs(o)} class="prow${cls(o)}`);
};
// Concept 4: line add row, Show row, parent line.
const L = (text, lv, o = {}) => `<div${attrs({ ...o, lv })} class="ladd${cls(o)}"><div class="pc">${ic('plus')}</div><div class="t">${text}</div></div>`;
const S = (text, lv) => `<div style="--lv:${lv}" class="lshow"><div class="pc">${ic('down')}</div><div class="t">${text}</div></div>`;
const TL = (from, to) => `<div class="tl" data-from="${from}" data-to="${to}"></div>`;
const thread = (inner, big) => `<div class="rows thread${big ? ' big' : ''}">${inner}</div>`;
const rows = (...r) => `<div class="rows">${r.join('')}</div>`;

// Concept 2: family map. Chips are 80 wide; the panel holds Joy and his wife.
const chip = (name, tint, o = {}) => `<div${attrs(o)} class="chip${o.self ? ' self' : ''}${o.mark ? ' tapme' : ''}">${av(name, tint)}<div class="cn">${name}</div></div>`;
const pchip = (label, o = {}) => `<div${attrs({ ...o, badge: !!o.mark })} class="chip plus${o.mark ? ' tapme' : ''}"><div class="av plus">${ic('plus')}</div><div class="cn">${label}</div></div>`;
// Bands 1 and 3 are centred on the panel (centre x 88) and kept inside the map.
const PANEL_MID = 88;
const bandAt = (n, gap) => Math.max(0, Math.round(PANEL_MID - (n * 80 + (n - 1) * gap) / 2));
const fmap = (b1, panel, b2rest, b3) => `<div class="fmap">
  <div class="band b1" style="margin-left:${bandAt(b1.length, 12)}px">${b1.join('')}</div>
  <div class="tick" style="margin-left:${PANEL_MID - 0.75}px"></div>
  <div class="band b2"><div class="fpanel">${panel.join('')}</div>${b2rest.join('')}</div>
  <div class="tick" style="margin-left:${PANEL_MID - 0.75}px"></div>
  <div class="band b3" style="margin-left:${bandAt(b3.length, 8)}px">${b3.join('')}</div>
</div>`;

// Concept 3: picture tile. Joy is a filled ink dot 12; the new person a 14 circle, 1.5 ink outline, small plus.
const newP = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="#fff" stroke="#111" stroke-width="1.5"/><path d="M${x - 3} ${y}h6M${x} ${y - 3}v6" stroke="#111" stroke-width="1.5" stroke-linecap="round"/>`;
const joyDot = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#111"/>`;
const line = (d) => `<path d="${d}" stroke="#111" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
const POS = {
  parent: line('M24 19.5V30') + newP(24, 12) + joyDot(24, 36),
  wife: joyDot(17, 24) + newP(30, 24),
  sibling: line('M14 13H34M14 13V24M34 13V23') + joyDot(14, 30) + newP(34, 30),
  child: line('M24 18V29') + joyDot(24, 12) + newP(24, 36),
};
const pos = (k) => `<div class="pos" aria-hidden="true"><svg viewBox="0 0 48 48">${POS[k]}</svg></div>`;
const prow3 = (k, title, line2, o = {}) => crow(title, line2).replace('<div class="crow', `<div${attrs(o)} class="crow${o.mark ? ' tapme' : ''}`).replace('<div class="txt">', `${pos(k)}<div class="txt">`);

// ---------- Joy's page ----------
const S_LABEL = { S0: 'S0 start', S1: 'S1 after wife', S2: 'S2 after son', S3: 'S3 after brother' };
const OK_BROTHER = 'Added Jojy as Joy’s brother. Their father’s name isn’t added yet.';
const families = (state) => `${group('Families')}${rows(frow('Kokkad family', 'Born in this family', 'mint'), state !== 'S0' ? frow('Chempakamattom family', 'Also in this family', 'blue') : '')}`;
const joyPage = ({ state, okMsg, rl, big, rel }) => {
  const h = `${status}${topbarEdit('Joy')}${okMsg ? ok(okMsg) : ''}
<div class="body end24">
  ${big ? trailBig('Joy') : trail('Kokkad family', 'Joy')}
  <div class="ident">${av('Joy', 'mint', 'lg')}
    <div class="who"><h1 class="display">Joy</h1>${rl ? `<p class="rl">${rl}</p>` : ''}<p class="meta fm">Kokkad family</p></div></div>
  ${details(detail('cake', 'Birthday', '14 August 1964 · age 62'))}
  ${rel}
  ${families(state)}
</div>${tabs()}`;
  // At 200% "Chempakamattom" is wider than the text column: break it as "Chempaka-" / "mattom" (as frame D).
  return big ? h.replace(/Chempakamattom/g, 'Chempaka&shy;mattom') : h;
};
const mini = (o = {}) => P('Mini', 'Wife · from the Chempakamattom family', 'blue', o);
const tony = (o = {}) => P('Tony', 'Son · age 36', 'mint', o);
const tina = (o = {}) => P('Tina', 'Daughter · age 33', 'mint', o);
const jojy = (o = {}) => P('Jojy', 'Brother', 'mint', o);

// The form (shared copy). Year 1990 typed for Tony.
const birthday1990 = birthday.replace('<div class="input ph">Year</div>', '<div class="input">1990</div>');
const form = ({ title, sentence, name, bday, tile }) => `${status}<div class="topbar"><div class="slot">${ic('back')}</div><div class="brand">${mark}<span>Veedu</span></div><div class="slot"></div></div>
<div class="body">
  <p class="meta ovl">Add to Joy’s family</p>
  ${tile ? `<div class="tline">${pos(tile)}<h1 class="title">${title}</h1></div>` : `<h1 class="title">${title}</h1>`}
  <div class="note">${ic('check')}<span>${sentence}</span></div>
  ${nameField(name)}
  ${gender('m')}
  ${field('Family they were born in', 'Kokkad family', { select: true })}
  ${bday}
</div>
<div class="dock line"><div class="btn primary">Save</div></div><div class="home-ind"></div>`;
const formSon = form({ title: 'Joy’s son or daughter', sentence: 'Tony will be Joy’s son, and Mini’s son.', name: 'Tony', bday: birthday1990 });
const formBrother = (tile) => form({ title: 'Joy’s brother or sister', sentence: 'Jojy will be Joy’s brother. You can add their father’s name later.', name: 'Jojy', bday: birthday, tile });

// ---------- relatives per concept ----------
// Concept 1: every section ends with its own add row.
const c1 = (state, o = {}) => {
  const m = o.marks;
  const parents = o.parents ? rows(P('Ouseph', 'Father · about 88', 'mint'), P('Mariakutty', 'Mother', 'slate', { mem: true }))
    : state === 'S3' ? rows(A('Add Joy’s father'), A('Add Joy’s mother')) : rows(A('Add Joy’s father or mother'));
  const wife = state === 'S0' ? rows(A('Add Joy’s wife', '', { mark: m && 1 })) : rows(mini());
  const kids = rows(...(state === 'S0' || state === 'S1' ? [tina()] : [tony(), tina()]), A('Add a son or daughter', '', { mark: m && 2 }));
  const sibs = state === 'S3' ? rows(jojy(), A('Add a brother or sister'))
    : rows(A('Add a brother or sister', 'You don’t need their father’s name.', { mark: m && 3 }));
  return `${group('Parents')}${parents}${group('Wife')}${wife}${group('Children')}${kids}${group('Brothers and sisters')}${sibs}`;
};
// Concept 2: the map, then the list without add rows.
const c2 = (state, marks) => {
  if (state === 'S0') return fmap([pchip('Add father or mother')],
    [chip('Joy', 'mint', { self: true }), pchip('Add wife', { mark: marks && 1 })], [pchip('Add brother or sister', { mark: marks && 3 })],
    [chip('Tina', 'mint'), pchip('Add son or daughter', { mark: marks && 2 })]) + group('Children') + rows(tina());
  if (state === 'S2') return fmap([pchip('Add father or mother')],
    [chip('Joy', 'mint', { self: true }), chip('Mini', 'blue')], [pchip('Add brother or sister')],
    [chip('Tony', 'mint'), chip('Tina', 'mint'), pchip('Add son or daughter')]) + group('Wife') + rows(mini()) + group('Children') + rows(tony(), tina());
  return fmap([pchip('Add father'), pchip('Add mother')],
    [chip('Joy', 'mint', { self: true }), chip('Mini', 'blue')], [chip('Jojy', 'mint'), pchip('Add brother or sister')],
    [chip('Tony', 'mint'), chip('Tina', 'mint'), pchip('Add son or daughter')])
    + group('Wife') + rows(mini()) + group('Children') + rows(tony(), tina()) + group('Brothers and sisters') + rows(jojy());
};
// Concept 3: today's page and its single add row.
const addsep = '<div class="addsep"></div>';
const c3 = (state, marks) => {
  if (state === 'S0') return `${group('Children')}${rows(tina())}${addsep}${rows(A('Add a relative', 'Parent, wife, child, brother or sister', { mark: marks && '1 2 3' }))}`;
  const top = state === 'S3' ? `${group('Parents')}${rows(P('Name not added', 'Father', 'slate', { ph: 'Add his name' }))}` : '';
  const sib = state === 'S3' ? `${group('Brothers and sisters')}${rows(jojy())}` : '';
  return `${top}${group('Wife')}${rows(mini())}${group('Children')}${rows(tony(), tina())}${sib}${addsep}${rows(A('Add a relative', 'Parent, child, brother or sister'))}`;
};
// Concept 4: one thread on Joy's page.
const c4 = (state, o = {}) => {
  const m = o.marks;
  if (state === 'S0') return group('Relatives') + thread(`
    ${L('Add Joy’s father or mother', 0, { id: 'h0' })}
    ${P('Joy', 'This page', 'mint', { self: true, lv: 1 })}
    ${L('Add Joy’s wife', 1, { id: 'w', mark: m && 1 })}
    ${tina({ lv: 2 })}
    ${L('Add a son or daughter of Joy', 2, { id: 'ak', mark: m && 2 })}
    ${L('Add a brother or sister of Joy', 1, { id: 'as', mark: m && 3 })}
    ${TL('h0', 'as')}${TL('w', 'ak')}`);
  const head = state === 'S3' ? P('Name not added', 'Father', 'slate', { ph: 'Add his name', id: 'h0', lv: 0 }) : L('Add Joy’s father or mother', 0, { id: 'h0' });
  return group('Relatives') + thread(`
    ${head}
    ${P('Joy', 'This page', 'mint', { self: true, lv: 1 })}
    ${mini({ spouse: true, lv: 1, id: 'w' })}
    ${tony({ lv: 2 })}${tina({ lv: 2 })}
    ${L('Add a son or daughter of Joy', 2, { id: 'ak' })}
    ${state === 'S3' ? jojy({ lv: 1 }) : ''}
    ${L('Add a brother or sister of Joy', 1, { id: 'as' })}
    ${TL('h0', 'as')}${TL('w', 'ak')}`, o.big);
};

// ---------- frames ----------
const frames = [];
// id, concept number, state label, caption, html; o.fixed = phone-height frame (sheets), o.big = 200% text, o.note = side note.
const add = (id, c, state, caption, html, o = {}) => frames.push({ id, c, state, caption, html, ...o });

add('1a-joy-page', 1, S_LABEL.S0, 'Each group ends with its own add row. Where you tap is the relation.', joyPage({ state: 'S0', rel: c1('S0', { marks: true }) }));
add('1b-add-son-form', 1, 'S1, adding Tony', 'The form already knows the relation and says the result before Save.', formSon);
add('1c-added-brother', 1, S_LABEL.S3, 'Jojy is Joy’s brother. The father’s place stays open; no name was needed.', joyPage({ state: 'S3', okMsg: OK_BROTHER, rel: c1('S3') }));
add('1d-joy-page-full', 1, 'S3 with both parents', 'A full family shows two add rows, not four.', joyPage({ state: 'S3', rl: 'Ouseph’s son', rel: c1('S3', { parents: true }) }));

add('2a-joy-page-map', 2, S_LABEL.S0, 'A small picture of Joy’s family. Empty places are plus circles.', joyPage({ state: 'S0', rel: c2('S0', true) }));
add('2b-add-brother-form', 2, 'S2, adding Jojy', 'Tapping the plus beside Joy opens the form with the relation set.', formBrother());
add('2c-added-brother', 2, S_LABEL.S3, 'Jojy sits beside Joy. The parents’ places are still open.', joyPage({ state: 'S3', okMsg: OK_BROTHER, rel: c2('S3') }));
add('2d-joy-page-200', 2, 'S3, 200% text', 'At 200% text the map becomes the same places as rows.', joyPage({ state: 'S3', big: true, rel: c1('S3') }), { big: true });

add('3a-joy-page', 3, S_LABEL.S0, 'The approved page, unchanged. One add row.', joyPage({ state: 'S0', rel: c3('S0', true) }));
add('3b-where-sheet', 3, S_LABEL.S0, 'One sheet. Each row shows where the new person goes.', joyPage({ state: 'S0', rel: c3('S0') }) + `
<div class="scrim"></div>
<div class="sheet">
  <div class="handle"></div>
  ${shead('Who are you adding to Joy’s family?')}
  <div class="crows" style="margin-top:8px">
    ${prow3('parent', 'Joy’s father or mother', 'Above Joy')}
    ${prow3('wife', 'Joy’s wife', 'Beside Joy', { mark: 1 })}
    ${prow3('sibling', 'Joy’s brother or sister', 'Beside Joy, same father and mother')}
    ${prow3('child', 'Joy’s son or daughter', 'Below Joy')}
  </div>
</div><div class="home-ind abs"></div>`, { fixed: true });
add('3c-add-brother-form', 3, 'S2, adding Jojy', 'The form repeats the choice in words before Save.', formBrother('sibling'));
add('3d-added-brother', 3, S_LABEL.S3, 'The status line says the relation back. The father shows as ‘Name not added’.', joyPage({ state: 'S3', okMsg: OK_BROTHER, rel: c3('S3') }));

add('4a-family-page-threads', 4, 'A long family', 'One line per parent. Children sit on it, eldest first; grandchildren one step in.', `${status}<div class="topbar"><div class="slot">${ic('back')}</div><div class="brand">${mark}<span>Veedu</span></div><div class="slot"></div></div>
<div class="body end24">
  <h1 class="title" style="padding-top:12px">Kokkad family</h1>
  <p class="meta" style="margin-top:4px">22 people · <a>Rename</a></p>
  <div style="margin-top:16px">${thread(`
    ${P('Ouseph', 'Kokkad family · about 88', 'mint', { lv: 0 })}
    ${P('Mariakutty', 'Ouseph’s wife', 'slate', { mem: true, spouse: true, lv: 0, id: 'mk' })}
    ${P('Baby', 'Ouseph’s son · age 68', 'mint', { lv: 1 })}
    ${P('Lissy', 'Ouseph’s daughter · age 66', 'mint', { lv: 1 })}
    ${P('Jojy', 'Ouseph’s son · age 64', 'mint', { lv: 1 })}
    ${P('Jaya', 'Jojy’s wife', 'slate', { spouse: true, lv: 1, id: 'jaya' })}
    ${P('Kiran', 'Jojy’s son · age 34', 'mint', { lv: 2, id: 'kiran' })}
    ${S('Show 5 more children', 1)}
    ${L('Add a son or daughter of Ouseph', 1, { id: 'ao' })}
    ${TL('mk', 'ao')}${TL('jaya', 'kiran')}`)}</div>
  <div class="btn primary" style="margin-top:20px">${ic('plus')}Add someone to this family</div>
</div>${tabs()}`, { note: 'Not in the UI: Joy, Thomas, Annie, Babu and Molly are behind “Show 5 more children”. A fourth generation would show as “3 children” on Kiran’s row.' });
add('4b-joy-page-threads', 4, S_LABEL.S0, 'Joy’s page as a thread. A wife goes under Joy, a child on Joy’s line, a brother on his parent’s line.', joyPage({ state: 'S0', rel: c4('S0', { marks: true }) }));
add('4c-added-brother', 4, S_LABEL.S3, 'Jojy joins the line of Joy’s father, whose name can come later.', joyPage({ state: 'S3', okMsg: OK_BROTHER, rel: c4('S3') }));
add('4d-joy-page-threads-200', 4, 'S3, 200% text', 'At 200% text the steps are half as deep and every row wraps.', joyPage({ state: 'S3', big: true, okMsg: OK_BROTHER, rel: c4('S3', { big: true }) }), { big: true });

// Overview frames: Joy's page in S2 for each concept (rendered for the overview sheet only).
const over = [
  { id: 'o1', c: 1, caption: '1. Slots in place. Each group has its own add row. 3 add rows here.', html: joyPage({ state: 'S2', rel: c1('S2') }) },
  { id: 'o2', c: 2, caption: '2. Family map. A small picture on top, the list under it. 3 plus circles here.', html: joyPage({ state: 'S2', rel: c2('S2') }) },
  { id: 'o3', c: 3, caption: '3. One add. The page is unchanged; the choice comes in a sheet. 1 add row here.', html: joyPage({ state: 'S2', rel: c3('S2') }) },
  { id: 'o4', c: 4, caption: '4. Thread lines. Lines show who belongs to whom; add points sit on them. 3 add rows here.', html: joyPage({ state: 'S2', rel: c4('S2') }) },
];

// ---------- page files ----------
const css = ['design/veedu/comps/veedu.css', 'design/wireframes/beta-married-in/wire.css', 'design/wireframes/profile-page/profile.css', 'design/wireframes/relations/relations.css']
  .map((f) => `<link rel="stylesheet" href="file://${path.join(root, f)}">`).join('');
// Draws each parent line from 8 below its head's avatar to level with the centre of the last avatar on it.
function drawLines() {
  document.querySelectorAll('.tl').forEach((l) => {
    const th = l.closest('.thread').getBoundingClientRect();
    const a = document.getElementById(l.dataset.from).querySelector('.av,.pc').getBoundingClientRect();
    const b = document.getElementById(l.dataset.to).querySelector('.av,.pc').getBoundingClientRect();
    const top = a.bottom + 8 - th.top, bottom = b.top + b.height / 2 - th.top;
    Object.assign(l.style, { left: a.left + a.width / 2 - 1 - th.left + 'px', top: top + 'px', height: bottom - top + 'px' });
  });
}
const writePage = (f) => fs.writeFileSync(path.join(tmp, f.id + '.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Veedu · ${f.id}</title>${css}</head>
<body><main class="frame${f.fixed ? '' : ' long'}"${f.big ? ' style="--k:2"' : ''}>
${f.html}
</main><script>${drawLines.toString()}</script></body></html>
`);

// ---------- render ----------
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const shots = {};
  for (const f of [...frames, ...over]) {
    writePage(f);
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const res = await p.evaluate(() => {
      drawLines();
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), out = [];
      for (const e of fr.querySelectorAll('*')) {
        const q = e.getBoundingClientRect();
        if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) out.push('wide: ' + e.className.baseVal + e.className + ' ' + (e.textContent || '').trim().slice(0, 30));
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden' && !e.classList.contains('frame')) out.push('clipped: ' + e.className);
      }
      // Targets: 48 high (chips also 80 wide), buttons 56.
      for (const e of fr.querySelectorAll('.prow:not(.ph),.ladd,.lshow,.chip,.crow,.tedit,.topbar .slot,.tab,.shead .x')) {
        const q = e.getBoundingClientRect();
        if (q.height < 47.5) out.push('small target: ' + e.className + ' ' + Math.round(q.height));
      }
      for (const e of fr.querySelectorAll('.btn')) if (e.getBoundingClientRect().height < 55.5) out.push('small button');
      for (const e of fr.querySelectorAll('.addname')) { const q = e.getBoundingClientRect(); if (q.height + 26 < 47.5) out.push('small link'); }
      // Text overlaps: every pair of text runs on the same layer (page or sheet).
      const runs = [];
      const walker = document.createTreeWalker(fr, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const n = walker.currentNode; if (!n.textContent.trim()) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const q of rg.getClientRects()) runs.push({ q, n, layer: n.parentElement.closest('.sheet') ? 1 : 0, t: n.textContent.trim().slice(0, 24) });
      }
      for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) {
        const a = runs[i], c = runs[j]; if (a.layer !== c.layer || a.n === c.n) continue;
        const w = Math.min(a.q.right, c.q.right) - Math.max(a.q.left, c.q.left), h = Math.min(a.q.bottom, c.q.bottom) - Math.max(a.q.top, c.q.top);
        if (w > 1 && h > 2) out.push(`text overlap: "${a.t}" / "${c.t}"`);
      }
      // Parent lines: does a line run under an avatar or plus circle that is not one of its ends?
      let under = 0;
      for (const l of fr.querySelectorAll('.tl')) {
        const lq = l.getBoundingClientRect();
        for (const a of fr.querySelectorAll('.thread .av,.thread .pc')) {
          const q = a.getBoundingClientRect();
          if (lq.left + 1 > q.left && lq.left + 1 < q.right && lq.bottom > q.top + 2 && lq.top < q.bottom - 2) under++;
        }
      }
      if (under) out.push(`lines under ${under} avatars`);
      const marks = [];
      for (const e of fr.querySelectorAll('[data-mark]')) {
        const q = e.getBoundingClientRect();
        marks.push({ n: e.dataset.mark.split(' '), badge: !!e.dataset.badge, top: q.top - r.top, bottom: q.bottom - r.top, left: q.left - r.left, right: q.right - r.left });
      }
      return { out, marks, h: r.height };
    });
    if (res.out.length) console.log('WARN', f.id, res.out);
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
    shots[f.id] = res;
    console.log(f.id, '390x' + Math.round(res.h));
  }

  // ---------- sheets ----------
  const font = (w) => `@font-face{font-family:"Hanken Grotesk";font-weight:${w};src:url(file://${root}/design/veedu/fonts/hanken-grotesk-latin-${w}-normal.woff2)}`;
  const sheetCss = `${font(400)}${font(500)}${font(700)}
*{box-sizing:border-box;margin:0}
body{background:#E9EBEF;font-family:"Hanken Grotesk",system-ui,sans-serif;color:#111;padding:48px 56px 56px;width:max-content}
header{display:flex;align-items:center;gap:14px}
header h1{font-size:34px;letter-spacing:-.8px}
.idea{font-size:21px;font-weight:500;color:#2A2D33;margin-top:12px;max-width:1500px;line-height:1.4}
.row{display:flex;align-items:flex-start;gap:24px;margin-top:32px}
figure{flex:none;position:relative}
figure .lbl{font-size:20px;font-weight:700}
figure .lbl span{font-weight:500;color:#4A4D55;margin-left:6px}
figure .cap{font-size:17px;font-weight:500;color:#2A2D33;line-height:1.4;margin:6px 0 16px;width:390px;min-height:48px}
  .side{margin-top:160px;width:300px;font-size:17px;font-weight:500;color:#4A4D55;line-height:1.45;border-left:3px solid #C9CCD2;padding-left:14px}
.shot{position:relative;width:390px;margin-right:72px}
.shot img{display:block;width:390px;border-radius:24px;box-shadow:0 0 0 2px #D5D8DE,0 12px 30px rgba(17,17,17,.10);background:#fff}
.co{position:absolute;left:100%;margin-left:12px;width:10px;border:3px solid #1F5AE0;border-left:0;border-radius:0 8px 8px 0}
.co .ns{position:absolute;left:20px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;gap:4px}
.n{width:36px;height:36px;border-radius:50%;background:#1F5AE0;color:#fff;font-size:20px;font-weight:700;display:flex;align-items:center;justify-content:center}
.bd{position:absolute;width:28px;height:28px;font-size:16px;box-shadow:0 0 0 2px #fff}
.steps{list-style:none;padding:0;margin-top:24px;display:flex;flex-direction:column;gap:10px}
.steps li{display:flex;gap:12px;align-items:flex-start;font-size:19px;line-height:1.4;font-weight:500;max-width:1560px}
.steps li .n{flex:none;width:30px;height:30px;font-size:17px;margin-top:-1px}
.steps strong{font-weight:700}
.sub{font-size:21px;font-weight:500;color:#4A4D55;margin-left:8px}
.ov figure .cap{min-height:0;margin:16px 0 0;font-size:18px}
.rec{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#E2F6F3;color:#085C55;border-radius:4px;padding:3px 8px;margin-bottom:8px}
.norec{height:31px}
table{border-collapse:collapse;margin-top:40px;font-size:18px;background:#fff;border-radius:16px;overflow:hidden}
th,td{text-align:left;padding:12px 20px;border-bottom:1px solid #E4E6EA;vertical-align:top}
th{font-weight:700;background:#F5F6F8}
td:first-child{font-weight:700}
tr:last-child td{border-bottom:0}
.recnote{margin-top:28px;font-size:19px;line-height:1.5;font-weight:500;max-width:1640px;background:#fff;border-radius:16px;padding:20px 24px}
.recnote b{font-weight:700}`;
  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  // A frame image with its markers: a bracket and number(s) beside each tapped row, or a badge on a tapped chip.
  const shot = (id) => {
    const m = shots[id].marks.map((k) => k.badge
      ? `<div class="n bd" style="left:${Math.round(k.right - 22)}px;top:${Math.round(k.top - 8)}px">${k.n.join('')}</div>`
      : `<div class="co" style="top:${Math.round(k.top - 2)}px;height:${Math.round(k.bottom - k.top + 4)}px"><div class="ns">${k.n.map((x) => `<div class="n">${x}</div>`).join('')}</div></div>`).join('');
    return `<div class="shot"><img src="${id}.png">${m}</div>`;
  };
  const fig = (f) => `<figure><div class="lbl">${f.id}<span>${f.state}</span></div><div class="cap">${f.caption}</div>${shot(f.id)}</figure>`;
  const sheet = async (file, html) => {
    const t = path.join(tmp, '.sheet.html');
    fs.writeFileSync(t, `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}</style></head><body>${html}</body></html>`);
    const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 })).newPage();
    await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
    await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
    await sp.locator('body').screenshot({ path: path.join(pngDir, file) });
    console.log(file, 'written');
  };

  // One PNG per frame: label, caption, the frame and its markers.
  for (const f of frames) await sheet(f.id + '.png', `<div class="row" style="margin-top:0">${fig(f)}${f.note ? `<div class="side">${f.note}</div>` : ''}</div>`);

  const CONCEPTS = {
    1: { name: 'Slots in place', idea: 'Each relatives group ends with its own quiet add row, so where you tap is the relation.', steps: [
      ['Add his wife, Mini.', 'On Joy’s page, tap “Add Joy’s wife” under WIFE. Type Mini and save. Her row takes the place of the add row.'],
      ['Add his son, Tony.', 'Tap “Add a son or daughter” under CHILDREN. The form already says “Tony will be Joy’s son, and Mini’s son.” Save.'],
      ['Add his brother, Jojy.', 'Tap “Add a brother or sister” under BROTHERS AND SISTERS. Type Jojy and save. No father’s name is needed; his place stays open as “Add Joy’s father”.']] },
    2: { name: 'Family map', idea: 'A small fixed picture of Joy’s closest family sits above the relatives; empty places are plus circles.', steps: [
      ['Add his wife, Mini.', 'Tap the plus beside Joy inside the grey box (“Add wife”). Type Mini and save. She appears in the box with Joy.'],
      ['Add his son, Tony.', 'Tap the plus in the bottom row (“Add son or daughter”). Type Tony and save. He appears below Joy and Mini.'],
      ['Add his brother, Jojy.', 'Tap the plus to the right of the grey box (“Add brother or sister”). Type Jojy and save. He appears beside the box; the parents’ places stay open.']] },
    3: { name: 'One add, then “where do they go?”', idea: 'Keep the single “Add a relative” row; it opens one sheet whose rows each carry a tiny picture of the place.', steps: [
      ['Add his wife, Mini.', 'Tap “Add a relative”, then “Joy’s wife”. Type Mini and save.'],
      ['Add his son, Tony.', 'Tap “Add a relative”, then “Joy’s son or daughter”. Type Tony and save.'],
      ['Add his brother, Jojy.', 'Tap “Add a relative”, then “Joy’s brother or sister”. Type Jojy and save. His father shows as “Name not added”, with “Add his name”.']] },
    4: { name: 'Thread lines', idea: 'A quiet grey line runs down from each parent; their children sit on it, eldest first, and the add points sit on the lines.', steps: [
      ['Add his wife, Mini.', 'Tap “Add Joy’s wife”, right under Joy’s own row. Type Mini and save. She sits under Joy, joined by the teal thread.'],
      ['Add his son, Tony.', 'Tap “Add a son or daughter of Joy” at the foot of Joy’s line. Type Tony and save. He goes above Tina: eldest first.'],
      ['Add his brother, Jojy.', 'Tap “Add a brother or sister of Joy” at the foot of the outer line. Type Jojy and save. He joins Joy on their father’s line; the father’s name can come later.']] },
  };
  for (const c of [1, 2, 3, 4]) {
    const C = CONCEPTS[c];
    await sheet(`concept-${c}.png`, `
<header>${logo}<h1>Concept ${c}: ${C.name}</h1></header>
<p class="idea">${C.idea}</p>
<ol class="steps">${C.steps.map(([a, s], i) => `<li><b class="n">${i + 1}</b><span><strong>${a}</strong> ${s}</span></li>`).join('')}</ol>
<div class="row">${frames.filter((f) => f.c === c).map((f) => fig(f)).join('')}</div>
${frames.filter((f) => f.c === c && f.note).map((f) => `<p class="idea" style="font-size:17px;color:#4A4D55">${f.id}: ${f.note}</p>`).join('')}`);
  }

  const REC = { 1: 'Recommended for adding on the person page', 4: 'Recommended for the family page first' };
  await sheet('overview.png', `
<header>${logo}<h1>Adding a relative: four ways</h1><span class="sub">Same people on every page. Look at where the plus is.</span></header>
<p class="idea">Joy’s page in state S2: no parents added, wife Mini, children Tony and Tina, no brothers or sisters.</p>
<div class="row ov">${over.map((o) => `<figure>${REC[o.c] ? `<div class="rec">${REC[o.c]}</div>` : '<div class="norec"></div>'}<div class="shot" style="margin-right:0"><img src="${o.id}.png"></div><div class="cap">${o.caption}</div></figure>`).join('')}</div>
<table>
  <tr><th></th><th>1 Slots</th><th>2 Map</th><th>3 One add</th><th>4 Threads</th></tr>
  <tr><td>Taps to the form</td><td>1</td><td>1</td><td>2</td><td>1</td></tr>
  <tr><td>Shows the shared parent</td><td>no</td><td>partly</td><td>no</td><td>yes</td></tr>
  <tr><td>Works at 200% text</td><td>yes</td><td>turns into 1</td><td>yes</td><td>yes, to be tested</td></tr>
  <tr><td>8 brothers and sisters</td><td>long list</td><td>a count</td><td>no change</td><td>fold and “Show” rows</td></tr>
  <tr><td>New components</td><td>none</td><td>map</td><td>picture tile</td><td>line, small add row, Show row</td></tr>
  <tr><td>Effort</td><td>S to M</td><td>L</td><td>S</td><td>L (M for the family page alone)</td></tr>
</table>
<p class="recnote"><b>Recommended:</b> build Concept 1 for adding on the person page. Use Concept 4’s lines on the family page first, and bring them to the person page only after two elders pass a test with frames 4b and 4c. Keep the sentence on the form and the status line that says the result, whichever is chosen. Concept 3 is the fallback if Concept 1’s add rows feel cluttered.</p>`);

  await b.close();
  fs.rmSync(tmp, { recursive: true, force: true });
})();

#!/usr/bin/env node
// Backlog batch 1: review wireframes for _bmad-output/planning-artifacts/backlog-batch-1-spec.md, items 1 to 4
// (item 5 and idea E need none). Same kit and method as ../search-first/build.js: the married-in and person-page
// helpers, the search-first parts (person row, quiet add row, thread lines), the same CSS and the same sheet styles.
// Renders every frame at 375 px (or 320), 2x, one PNG per frame, plus one overview sheet per item into png/,
// and writes the avatar figures to svg/. Every PNG is kept at or under 7,500 px on its longer side.
// Usage: node design/wireframes/backlog-batch-1/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, pngDir = path.join(dir, 'png'), svgDir = path.join(dir, 'svg'), root = path.join(dir, '../../..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-batch1-'));
fs.mkdirSync(pngDir, { recursive: true }); fs.mkdirSync(svgDir, { recursive: true });
const MAX = 7500;

// ---------- the figures (item 1) ----------
// Our own drawing on a 24 grid, after the Health Icons "person" outline (CC0 1.0, github.com/resolvetosavelives/healthicons,
// public/icons/svg/outline/people/person.svg): round head over open shoulders. No face, no fill.
const SHOULDERS = '<path d="M4.5 22.5c0-4.2 3.4-6.5 7.5-6.5s7.5 2.3 7.5 6.5"/>';
const HEAD = '<circle cx="12" cy="8.5" r="4.5"/>';
const FIGS = {
  m: SHOULDERS + HEAD + '<path d="M7.59 7.6C10.3 7.7 12.8 6.9 14.45 4.73"/>', // one short hair line across the top
  f: SHOULDERS + '<path d="M6.6 13.6C6.1 12.2 5.5 10.6 5.5 9a6.5 6.5 0 0 1 13 0c0 1.6-.6 3.2-1.1 4.6"/><circle cx="12" cy="9.6" r="3.9"/>', // a bob, to the jaw
  n: SHOULDERS + HEAD, // gender not added; also the "Name not added" figure
};
const figSvg = (k, cls = '') => `<svg class="fig${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${FIGS[k]}</svg>`;
// Files for the builder. currentColor = ink (#111111); the neutral ones are `border` (#868A93).
const svgFile = (k, size, sw, o = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${o.color || 'currentColor'}" stroke-width="${sw}" stroke-linecap="${o.dash ? 'butt' : 'round'}" stroke-linejoin="round"${o.dash ? ' stroke-dasharray="1.7143 1.7143"' : ''} aria-hidden="true">
<!-- Veedu avatar figure: ${o.what}. Drawn on a 24 grid for a ${size} x ${size} box (${size === 28 ? 'in a 48 circle; stroke lands on 2 px' : 'in a 72 circle; stroke lands on 2.5 px'}).
     After Health Icons "person" (CC0 1.0 Universal, github.com/resolvetosavelives/healthicons, licence read 27 Dec 2026); our own drawing. -->
${FIGS[k].replace(/\/>/g, '/>\n')}</svg>
`;
const SVGS = {
  'figure-man.svg': svgFile('m', 28, 1.7143, { what: 'man (gender m)' }),
  'figure-woman.svg': svgFile('f', 28, 1.7143, { what: 'woman (gender f)' }),
  'figure-not-added.svg': svgFile('n', 28, 1.7143, { what: 'gender not added' }),
  'figure-man-72.svg': svgFile('m', 42, 1.4286, { what: 'man, person heading' }),
  'figure-woman-72.svg': svgFile('f', 42, 1.4286, { what: 'woman, person heading' }),
  'figure-not-added-72.svg': svgFile('n', 42, 1.4286, { what: 'gender not added, person heading' }),
  'figure-neutral.svg': svgFile('n', 28, 1.7143, { color: '#868A93', what: '"Name not added", option A (recommended): solid, in border, inside the dashed ring' }),
  'figure-neutral-dashed.svg': svgFile('n', 28, 1.7143, { color: '#868A93', dash: true, what: '"Name not added", option B: dashed, in border, inside the dashed ring' }),
};
for (const [f, s] of Object.entries(SVGS)) fs.writeFileSync(path.join(svgDir, f), s);

// The avatar. FIG on: figure for people (letter for families); FIG off: today's letter. PH: 'solid' | 'dashed'.
const G = { Ouseph: 'm', Mariakutty: 'f', Joy: 'm', Mini: 'f', Tony: 'm', Tina: 'f', Kunjamma: 'f', Rosamma: 'f', Jojy: 'm', Jaya: 'f',
  Kiran: 'm', Baby: 'm', Thomas: 'm', Annie: 'f', Mathew: 'm', Appu: 'm', Annu: 'f', 'Chempakamattom Mariakutty': 'f' };
let FIG = false, PH = 'solid';
const AV = (name, tint, cls = '') => {
  if (name === 'Name not added') return `<div class="av nn ${cls}">${FIG ? figSvg('n', PH === 'dashed' ? 'dash' : '') : '?'}</div>`;
  if (!FIG || / family$/.test(name)) return `<div class="av ${tint} ${cls}">${name[0]}</div>`;
  return `<div class="av ${tint} ${cls}">${figSvg(G[name] || 'n')}</div>`;
};

// ---------- kit: the married-in and person-page helpers, and the search-first parts (as search-first/build.js) ----------
const src = (f) => fs.readFileSync(path.join(dir, '..', f), 'utf8');
const slice = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };
const kitSrc = slice(src('beta-married-in/build.js'), 'const I = {', 'const screens = [];', 'married-in kit').replace(/^const av = .*$/m, '');
const proSrc = slice(src('profile-page/build.js'), 'I.cake =', 'const joyRelatives', 'person-page kit');
const sfSrc = src('search-first/build.js');
const partsSrc = slice(sfSrc, '// ---------- parts ----------', '// A drawn keyboard', 'search-first parts');
const { I, ic, mark, status, topbar, tabs, group, trail, field, birthday, gender, shead, mem, topbarEdit, trailBig, frow, P, Q, TL, rows, okU, addsep } =
  new Function('av', kitSrc + proSrc + partsSrc +
  '\nreturn { I, ic, mark, status, topbar, tabs, group, trail, field, birthday, gender, shead, mem, topbarEdit, trailBig, frow, P, Q, TL, rows, okU, addsep };')((...a) => AV(...a));
// The sheet styles, as search-first.
const font = (w) => `@font-face{font-family:"Hanken Grotesk";font-weight:${w};src:url(file://${root}/design/veedu/fonts/hanken-grotesk-latin-${w}-normal.woff2)}`;
const sheetCss = new Function('font', 'root', 'return `' + slice(sfSrc, 'const sheetCss = `', '.ov .box b{font-weight:700}`;', 'search-first sheet css').slice('const sheetCss = `'.length) + '.ov .box b{font-weight:700}`;')(font, root) + `
.row{flex-wrap:nowrap}
figure .cap{min-height:118px}
.before{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#ECEFF5;color:#3F4C68;border-radius:4px;padding:3px 8px;margin-bottom:6px}
.arrow{flex:none;align-self:center;font-size:44px;color:#4A4D55;margin:0 -28px}
td code{font-family:inherit;font-weight:700}`;

// ---------- page parts ----------
// A row list: {p:[name, line, tint], lv, id, sp (married-in, under the spouse), mem, dv (hairline above)} or {q: label, lv, id, dv}.
// flat: the 150%-and-up list (no steps, no lines, no couple thread, a hairline between all rows).
const list = (items, lines = [], flat = false) => {
  const html = items.map((it, i) => {
    const dv = flat ? i > 0 && !it.nodv : it.dv;
    if (it.q) return Q(it.q, { lv: flat ? 0 : it.lv || 0, id: it.id }).replace('class="qadd', `class="qadd${dv ? ' dv' : ''}`);
    if (it.label) return `<div class="hhl${dv ? ' dv' : ''}">${it.label}</div>`;
    const [n, line, tint] = it.p;
    return P(n, line, tint, { lv: flat ? 0 : it.lv || 0, id: it.id, spouse: !flat && it.sp, mem: it.mem })
      .replace('class="prow', `class="prow${dv ? ' dv' : ''}${n === 'Name not added' ? ' nnrow' : ''}`);
  }).join('');
  return `<div class="rows thread m4${flat ? ' flt' : ''}">${html}${flat ? '' : lines.map(([a, b]) => TL(a, b)).join('')}</div>`;
};
// The family page (S2) as live: title, count, ELDEST FIRST with its hint, the rows, NOT LINKED YET, the quiet foot row.
const famPage = (o) => `${status}${topbar('back')}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">${o.title || 'Kokkad family'}</h1>
  <p class="meta" style="margin-top:4px">${o.count} · <a>Rename</a></p>
  <div class="group first">Eldest first</div>
  <p class="meta hint1">Tap a person to add their relatives.</p>
  ${o.main}
  ${o.nl || ''}
  ${addsep}${rows(Q('Add someone to this family'))}
</div>${tabs()}`;
// The beta-12 page: Ouseph's line. extra: rows after Tina, inside Ouseph's line; after: rows after "Add a child of Ouseph".
const ousephLine = (o = {}) => [
  { q: "Add Ouseph's father or mother" },
  { p: ['Ouseph', 'Kokkad family · about 88', 'mint'], id: 'ou' },
  { p: ['Mariakutty', "Ouseph's wife", 'mint'], id: 'mk', sp: 1, mem: 1 },
  { p: ['Joy', "Ouseph's son · age 62", 'mint'], lv: 1, id: 'joy' },
  { p: ['Mini', "Joy's wife", 'blue'], lv: 1, id: 'mini', sp: 1 },
  { p: ['Tony', "Joy's son · age 36", 'mint'], lv: 2, id: 'tony' },
  { p: ['Tina', "Joy's daughter · age 33", 'mint'], lv: 2, id: 'tina' },
  ...(o.extra || []),
  { q: 'Add a child of Ouseph', lv: 1 },
  ...(o.after || []),
];
const OU_LINES = [['mk', 'joy'], ['mini', 'tina']];
const main = (o = {}) => list(ousephLine(o), o.lines || OU_LINES, o.flat);

// NOT LINKED YET. hh: households, each a list of {p:[…]}; o.labels: the household label (item 2); o.old: today's hint.
const hhLabel = (names) => (names.length === 2 ? `${names[0]} and ${names[1]}` : names.length === 3 ? `${names[0]}, ${names[1]} and ${names[2]}` : `${names[0]}, ${names[1]} and ${names.length - 2} more`);
const notLinked = (hh, o = {}) => {
  const n = hh.flat().length;
  const items = [];
  hh.forEach((h, hi) => {
    const lab = o.labels && h.length > 1;
    if (lab) items.push({ label: hhLabel(h.map((r) => r.p[0])), dv: hi > 0 });
    h.forEach((r, ri) => items.push({ ...r, dv: ri === 0 && hi > 0 && !lab, nodv: ri === 0 && lab }));
  });
  if (o.flat) items.forEach((it, i) => { if (i === 0 || it.nodv) it.nodv = true; });
  return `<div id="nl">${group('Not linked yet', n > 1 ? `${n} people` : '')}</div>
  <p class="meta nlh">${o.labels ? 'Tap a person to link them.' : 'Tap a person to link them to this family.'}</p>
  ${list(items, [], o.flat)}`;
};
const KUNJAMMA = [{ p: ['Kunjamma', 'Kokkad family', 'mint'] }];
const JOJY_HH = [{ p: ['Jojy', 'Kokkad family · age 64', 'mint'] }, { p: ['Jaya', "Jojy's wife", 'slate'] }, { p: ['Kiran', "Jojy's son · age 34", 'mint'] }];

// Person page (S3) as live (beta-10): heading, "Add a relative", PARENTS, WIFE, CHILDREN, BROTHERS AND SISTERS, FAMILIES.
// The birthday line is left out: these wireframes use no dates.
const joyPage = () => `${status}${topbarEdit('Joy')}
<div class="body vs end24">
  ${trail('Kokkad family', 'Joy')}
  <div class="ident" style="margin-top:4px">${AV('Joy', 'mint', 'lg')}
    <div class="who"><h1 class="display">Joy</h1><p class="rl">Ouseph's son</p><p class="meta fm">Kokkad family</p></div></div>
  <div style="height:8px"></div>${rows(Q('Add a relative'))}
  ${group('Parents')}${rows(P('Ouseph', 'Father · about 88', 'mint'), P('Mariakutty', 'Mother', 'slate', { mem: true }))}
  ${group('Wife')}${rows(P('Mini', 'Wife · from the Chempakamattom family', 'blue'))}
  ${group('Children')}${rows(P('Tony', 'Son · age 36', 'mint'), P('Tina', 'Daughter · age 33', 'mint'), Q('Add a child'))}
  ${group('Brothers and sisters')}${rows(Q('Add a brother or sister'))}
  ${group('Families')}${rows(frow('Kokkad family', 'Born in this family', 'mint'), frow('Chempakamattom family', 'Also in this family', 'blue'))}
</div>${tabs()}`;

// The Edit Joy form behind the Remove sheet (beta-17), scrolled to "Man or woman". Empty birthday: no dates.
const editForm = `${status}${topbar('back')}
<div class="body">
  ${gender('m').replace('class="field"', 'class="field" style="margin-top:20px"')}
  ${birthday}
  <div class="field"><label>Alive or in memory</label><div class="choice2"><div class="choice on"><i></i>With us</div><div class="choice"><i></i>In memory</div></div></div>
</div>`;
const removeSheet = (body) => `${editForm}<div class="scrim"></div>
<div class="sheet">
  <div class="handle"></div>
  ${shead('Remove Joy from the tree?')}
  <div class="sents"><p class="p">${body}</p></div>
  <div class="stack" style="margin-top:24px"><div class="btn primary">Keep Joy</div><div class="btn danger">Remove Joy</div></div>
</div><div class="home-ind abs"></div>`;

// ---------- frames ----------
const frames = [];
// id, item, label, caption, spec (section it illustrates), html; o: long, big, w320, tabbed, plain, scroll (id|'end'), at, fig, ph, wrapOk.
const add = (id, item, label, caption, spec, html, o = {}) => frames.push({ id, item, label, caption, spec, html, ...o });
const withFig = (on, fn, ph = 'solid') => { const a = FIG, b = PH; FIG = on; PH = ph; try { return fn(); } finally { FIG = a; PH = b; } };

// ---- Item 1: figures in avatars
const page12 = (o = {}) => famPage({ count: '6 people', main: main(o) });
add('1a-before', 1, 'Today: the first letter', 'The live page (beta-12). Tony and Tina are both a “T” on the same mint tint: the letter does not tell them apart.',
  '§1 The Tony and Tina trade-off', withFig(false, () => page12()), { long: true });
add('1a-family-375', 1, 'Figures on the family page', 'An ink outline on today’s family tint. Tony (man) above Tina (woman); Mini a woman on her blue tint. Rows stay 76; the lines still start 8 below the avatar.',
  '§1 Recommendation; frame 1a', withFig(true, () => page12()), { long: true });
add('1b-family-320', 1, 'The same at 320', 'Steps of 24. Avatars and figures keep their size; only the text column narrows.',
  '§1 frame 1b', withFig(true, () => page12()), { long: true, w320: true, wrapOk: ['father or mother'] });
add('1c-before', 1, 'Today: Joy’s page', 'The live person page (beta-10), birthday line left out. “J” at 72; letters at 48; family squares K and C.',
  '§1 frame 1c (before)', withFig(false, joyPage), { long: true });
add('1c-person-375', 1, 'Joy’s page with figures', 'The heading figure at 72 (42 box, 2.5 px). Rows at 48 (28 box, 2 px). Mariakutty keeps her figure and “In memory” tag; her avatar is not greyed. Family squares keep their letters.',
  '§1 frame 1c; States: in memory, family square', withFig(true, joyPage), { long: true });

// States strips, true size and 2x
const T3 = ['mint', 'blue', 'slate'];
const avk = (k, tint, cls = '') => `<div class="av ${tint} ${cls}">${figSvg(k)}</div>`;
const nn = (dash, cls = '') => `<div class="av nn ${cls}">${figSvg('n', dash ? 'dash' : '')}</div>`;
const figc = (a, c) => `<figure>${a}<figcaption>${c}</figcaption></figure>`;
const strip1x = `<div class="spec">
  <div class="sh">True size (1x)</div><p class="sl">Rows 48 on mint, blue and slate; the heading 72.</p>
  ${[['m', 'Man'], ['f', 'Woman'], ['n', 'Not added (no gender)']].map(([k, l]) => `<p class="sl" style="margin-top:16px;color:var(--ink)">${l}</p><div class="avs">${T3.map((t) => figc(avk(k, t), t)).join('')}${figc(avk(k, 'mint', 'lg'), '72')}</div>`).join('')}
  <div class="sh">“Name not added”</div>
  <div class="avs">${figc(nn(false), 'A: solid')}${figc(nn(true), 'B: dashed')}${figc('<div class="av nn">?</div>', 'today')}</div>
  <div class="sh">In memory</div>
  <div class="rows">${withFig(true, () => P('Mariakutty', "Ouseph's wife", 'mint', { mem: true }))}</div>
  <div class="sh">Family (square): no change</div>
  <div class="avs">${figc('<div class="av mint sq">K</div>', 'mint')}${figc('<div class="av blue sq">C</div>', 'blue')}${figc('<div class="av slate sq">K</div>', 'slate')}</div>
  <div class="sh">Add row: no change</div>
  <div class="rows">${Q('Add a child of Ouseph')}</div>
  <div class="sh">Greyscale check</div><p class="sl">Man, woman, not added: told apart by shape alone.</p>
  ${T3.map((t) => `<div class="avs grey">${['m', 'f', 'n'].map((k) => figc(avk(k, t), t)).join('')}</div>`).join('')}
</div>`;
add('1d-states-1x', 1, 'States at true size', 'Each figure at 48 on mint, blue and slate, and at 72. The two placeholder options beside today’s “?”. In memory, family square and add row unchanged. Greyscale: shape alone tells them apart.',
  '§1 The figure; States; frame 1d', strip1x, { plain: true });
const strip2x = `<div class="spec">
  <div class="sh">2x zoom</div><p class="sl">The 48 avatar at 2x: 28 box, 2 px stroke (4 here).</p>
  ${[['m', 'Man'], ['f', 'Woman'], ['n', 'Not added (no gender)']].map(([k, l]) => `<p class="sl" style="margin-top:16px;color:var(--ink)">${l}</p><div class="avs">${T3.map((t) => figc(avk(k, t, 'x2'), t)).join('')}</div>`).join('')}
  <p class="sl" style="margin-top:16px;color:var(--ink)">“Name not added”: A solid, B dashed</p>
  <div class="avs">${figc(nn(false, 'x2'), 'A: solid (recommended)')}${figc(nn(true, 'x2'), 'B: dashed')}</div>
  <div class="sh">Heading at 2x</div><p class="sl">The 72 avatar at 2x: 42 box, 2.5 px stroke (5 here).</p>
  <div class="avs">${figc(avk('m', 'mint', 'x2 lg'), 'man')}${figc(avk('f', 'blue', 'x2 lg'), 'woman')}</div>
</div>`;
add('1d-states-2x', 1, 'States at 2x', 'The same figures zoomed 2x, so the stroke and the clear space can be checked: the head is at least 8 from the edge at 48; only the shoulders come near it.',
  '§1 Sizes and stroke; frame 1d', strip2x, { plain: true });
// The two placeholder options in a row: an unnamed father heading Jojy's and Joy's line.
const nnLine = () => list([
  { p: ['Name not added', 'Father of Jojy and Joy', 'slate'], id: 'nnf' },
  { p: ['Jojy', 'Kokkad family · age 64', 'mint'], lv: 1 },
  { p: ['Joy', 'Kokkad family · age 62', 'mint'], lv: 1, id: 'nnj' },
], [['nnf', 'nnj']]);
const phPanel = (dash) => `<div class="spec">
  <div class="sh">True size (1x)</div>
  <div class="avs">${figc(nn(dash), '48')}</div>
  <div class="sh">2x zoom</div>
  <div class="avs">${figc(nn(dash, 'x2'), '96 (48 at 2x)')}</div>
  <div class="sh">In a family page row</div>
  ${withFig(true, nnLine, dash ? 'dashed' : 'solid')}
</div>`;
add('1d-placeholder-a', 1, 'Placeholder A: solid figure', 'Recommended. The plain figure, solid 2 px in `border` (#868A93), inside today’s dashed 1.5 ring on white. The ring says “not named yet”; the figure stays whole.',
  '§1 States: “Name not added”; open point 2', phPanel(false), { plain: true });
add('1d-placeholder-b', 1, 'Placeholder B: dashed figure', 'The other choice. The figure dashed as well (2 px dashes, 2 px gaps). At 28 px the head breaks into dots and reads less like a person.',
  '§1 States: “Name not added”; open point 2', phPanel(true), { plain: true });
add('1e-family-200', 1, 'Family page at 200% text', 'The flat list. Text doubles; avatars stay 48 and figures stay 28 with a 2 px stroke.',
  '§1 Sizes and stroke; frame 1e', withFig(true, () => famPage({ count: '6 people', main: main({ flat: true }) })), { big: true, tabbed: true });
const brothers = () => `<div class="spec" style="padding-top:12px">${list([
  { p: ['Ouseph', 'Kokkad family · about 88', 'mint'], id: 'b-ou' },
  { p: ['Mariakutty', "Ouseph's wife", 'mint'], id: 'b-mk', sp: 1, mem: 1 },
  { p: ['Baby', "Ouseph's son · age 68", 'mint'], lv: 1 },
  { p: ['Jojy', "Ouseph's son · age 64", 'mint'], lv: 1 },
  { p: ['Joy', "Ouseph's son · age 62", 'mint'], lv: 1 },
  { p: ['Thomas', "Ouseph's son · age 59", 'mint'], lv: 1, id: 'b-th' },
], [['b-mk', 'b-th']])}</div>`;
add('1f-brothers-before', 1, 'Four brothers today', 'Baby, Jojy, Joy and Thomas: B, J, J, T. Two of the four share a letter already.',
  '§1 The Tony and Tina trade-off; frame 1f', withFig(false, brothers), { plain: true });
add('1f-brothers-after', 1, 'Four brothers with figures', 'The one case where figures say less than letters: four identical men. The 19 px, weight 600 name beside each avatar does the work. Test “Open Thomas” with elders.',
  '§1 The Tony and Tina trade-off; frame 1f', withFig(true, brothers), { plain: true });

// ---- Item 2: households under NOT LINKED YET
const page18 = (hh, o = {}) => famPage({ count: `${6 + hh.flat().length} people`, main: main({ flat: o.flat }), nl: notLinked(hh, o) });
add('2-before', 2, 'Today', 'Kunjamma alone, then Jojy, Jaya and Kiran: loose rows split only by a hairline. Nothing says the three belong together. The hint says “to this family”, wrong for Jojy, who was born here.',
  '§2 Problem', page18([KUNJAMMA, JOJY_HH]), { long: true });
add('2a-households-375', 2, 'Household label, 375', 'The header and count are unchanged. One hint: “Tap a person to link them.” Kunjamma alone has no label. The Jojy household gets one grey line, “Jojy, Jaya and Kiran”: plain text, not a target. Rows unchanged.',
  '§2 Design; frame 2a', page18([KUNJAMMA, JOJY_HH], { labels: true }), { long: true });
add('2b-households-320', 2, 'The same at 320', 'The label still fits on one line with these names. Only the parent row above Ouseph wraps, as today.',
  '§2 Design: wrapping; frame 2b', page18([KUNJAMMA, JOJY_HH], { labels: true }), { long: true, w320: true, wrapOk: ['father or mother'] });
add('2c-households-200', 2, 'At 200% text', 'The flat list, a hairline above every row. The label grows with the text and sits after the hairline, before the household’s rows. It is not a target.',
  '§2 Acceptance: wraps at 200%; frame 2c', page18([KUNJAMMA, JOJY_HH], { labels: true, flat: true }), { big: true, tabbed: true, scroll: 'nl', at: 8 });
const FIVE = [...JOJY_HH, { p: ['Annu', "Jojy's daughter · age 31", 'mint'] }, { p: ['Appu', "Kiran's son · age 6", 'mint'] }];
add('2d-household-of-five', 2, 'A household of five', '“Jojy, Jaya and 3 more”. Every person is still a row below, so no name is hidden. The count says 5 people.',
  '§2 Label copy: four or more; frame 2d', page18([FIVE], { labels: true }), { tabbed: true, scroll: 'nl', at: 8 });
const LONG = [{ p: ['Jojy', 'Kokkad family · age 64', 'mint'] }, { p: ['Chempakamattom Mariakutty', "Jojy's wife", 'blue'] }, { p: ['Kiran', "Jojy's son · age 34", 'mint'] }];
add('2d-household-long-names', 2, 'Long names', '“Jojy, Chempakamattom Mariakutty and Kiran” still fits on one line at 375. The long name wraps inside its own row, never cut.',
  '§2 Design: wrapping; frame 2d', page18([LONG], { labels: true }), { tabbed: true, scroll: 'nl', at: 8, wrapOk: ['Chempakamattom'] });
add('2d-household-long-names-200', 2, 'Long names at 200% text', 'The same household in the flat list: the label wraps onto three lines, uncut, before the rows.',
  '§2 Design: wrapping; acceptance (8.3)', page18([LONG], { labels: true, flat: true }), { big: true, tabbed: true, scroll: 'nl', at: 8 });
add('2e-rosamma-alone', 2, 'Rosamma alone', 'A single married-in person (beta-34). No label: the row is as today. Only the hint is shorter.',
  '§2 One person alone; frame 2e', famPage({ count: '7 people', main: main(), nl: notLinked([[{ p: ['Rosamma', 'from the Chempakamattom family', 'blue'] }]], { labels: true }) }), { tabbed: true, scroll: 'nl', at: 8 });

// ---- Item 3: the Remove sheet
const OLD_A = "Joy's wife and 2 children stay in the tree, but will no longer be linked to Joy. It cannot be undone.";
const NEW_A = "Mini, Tony and Tina stay in the tree. This can't be undone.";
const OLD_B = "Joy's wife stays in the tree, but will no longer be linked to Joy. It cannot be undone. Mini stays in the Kokkad family, not linked.";
const NEW_B = "Mini stays in the Kokkad family, not linked yet. This can't be undone.";
add('3a-before', 3, 'Today: wife and children', 'The live sheet (beta-17). “Joy’s wife and 2 children”: nobody is named, and “no longer be linked to Joy” says what goes without saying.',
  '§3 Problem', removeSheet(OLD_A));
add('3a-remove-375', 3, 'Mini, Tony and Tina stay', 'Each person named once, three or fewer. Two sentences. Title, “Keep Joy” and the red “Remove Joy” last are unchanged.',
  '§3 Design: wife and children stay; frame 3a', removeSheet(NEW_A));
add('3b-before', 3, 'Today: Mini only', 'Mini is said twice: “Joy’s wife stays in the tree…” and then “Mini stays in the Kokkad family, not linked.”',
  '§3 Problem', removeSheet(OLD_B));
add('3b-remove-375', 3, 'Mini moves to “Not linked yet”', 'One sentence says where she goes, in our fixed phrase, and she is left out of “stay in the tree”. Then “This can’t be undone.”',
  '§3 Design: rule 4 (strandedByRemoval); frame 3b', removeSheet(NEW_B));
add('3c-remove-320', 3, '3a at 320', 'The body wraps to three lines. Buttons stay stacked and full width; “Remove Joy” is last.',
  '§3 frame 3c', removeSheet(NEW_A), { w320: true });
add('3c-remove-200', 3, '3a at 200% text', 'The title and body wrap; the buttons grow and stay stacked, “Keep Joy” black, “Remove Joy” last.',
  '§3 frame 3c', removeSheet(NEW_A), { big: true });

// ---- Item 4: a couple both born in the same family
const thomasRow = (line) => ({ p: ['Thomas', line, 'mint'], lv: 1, id: 'th' });
const caseA = (o) => famPage({ count: '8 people', main: list(ousephLine(o.after
  ? { extra: [thomasRow("Ouseph's son · age 59"), { p: ['Annie', "Thomas's wife", 'mint'], lv: 1, id: 'an', sp: 1 }] }
  : { extra: [thomasRow("Ouseph's son · age 59")], after: [{ q: "Add Annie's father or mother", dv: 1 }, { p: ['Annie', 'Kokkad family · age 57', 'mint'], id: 'an' }, { q: 'Add a child of Annie', lv: 1 }] }),
[['mk', 'th'], ['mini', 'tina']], o.flat) });
const caseB = (o) => famPage({ count: '9 people', main: list(ousephLine({
  extra: [thomasRow(o.after ? "Ouseph's son · Annie's husband" : "Ouseph's son · age 59")],
  after: [{ q: "Add Mathew's father or mother", dv: 1 }, { p: ['Mathew', 'Kokkad family', 'mint'], id: 'mat' },
    { p: ['Annie', o.after ? "Mathew's daughter · Thomas's wife" : "Mathew's daughter · age 57", 'mint'], lv: 1, id: 'an' }, { q: 'Add a child of Mathew', lv: 1 }] }),
[['mk', 'th'], ['mini', 'tina'], ['mat', 'an']], o.flat) });
add('4a-before', 4, 'Today, case A', 'Annie was born in the Kokkad family and has no parent on the page. She heads a line of her own, with two add rows. Nothing says she is Thomas’s wife.',
  '§4 Problem', caseA({}), { long: true });
add('4a-couple-375', 4, 'Case A: under her husband', 'Annie sits straight under Thomas with the teal couple thread, exactly like someone who married in. “Thomas’s wife”. The same mint tint on both: they are from the same family.',
  '§4 Case A; frame 4a', caseA({ after: true }), { long: true });
add('4a-couple-200', 4, 'Case A at 200% text', 'The flat list: Annie straight after Thomas, no thread. Her line still says “Thomas’s wife”.',
  '§4 Case A: 150% and over', caseA({ after: true, flat: true }), { big: true, tabbed: true, scroll: 'th', at: 8 });
add('4b-before', 4, 'Today, case B', 'Both have a parent on the page: Thomas in Ouseph’s line, Annie in Mathew’s. Their rows say nothing about each other.',
  '§4 Problem', caseB({}), { long: true });
add('4b-couple-375', 4, 'Case B: the words carry it', 'Each stays in their parents’ line. No thread: it would cross avatars and text. Both rows: the parent first, then the husband or wife. The age is left off these two rows.',
  '§4 Case B; frame 4b', caseB({ after: true }), { long: true });
add('4c-couple-320', 4, 'Case B at 320', 'Annie’s two-part line wraps in her stepped row, as “from the Chempakamattom family” does today. Never cut.',
  '§4 Case B; frame 4c', caseB({ after: true }), { long: true, w320: true, wrapOk: ['father or mother'] });
add('4c-couple-200', 4, 'Case B at 200% text', 'The flat list. Thomas’s and Annie’s lines wrap; the relationship is in words on both rows.',
  '§4 Case B; frame 4c', caseB({ after: true, flat: true }), { big: true, tabbed: true, scroll: 'th', at: 8 });

// ---------- page files ----------
const css = ['design/veedu/comps/veedu.css', 'design/wireframes/beta-married-in/wire.css', 'design/wireframes/profile-page/profile.css',
  'design/wireframes/relations/relations.css', 'design/wireframes/search-first/search-first.css', 'design/wireframes/backlog-batch-1/backlog-batch-1.css']
  .map((f) => `<link rel="stylesheet" href="file://${path.join(root, f)}">`).join('');
// Draws each parent line from 8 below its head's (or spouse's) avatar to the middle of the last child's row (as search-first, plus the narrow-screen offset).
function drawLines() {
  document.querySelectorAll('.tl').forEach((l) => {
    const th = l.closest('.thread').getBoundingClientRect();
    const a = document.getElementById(l.dataset.from).querySelector('.av,.pc').getBoundingClientRect();
    const b = document.getElementById(l.dataset.to).querySelector('.av,.pc').getBoundingClientRect();
    const top = a.bottom + 8 - th.top, bottom = b.top + b.height / 2 - th.top;
    // On screens under 360 wide the line runs 16 in from the parent's avatar edge, 8 left of the children's (DESIGN.md, Thread line).
    const x = l.closest('.w320') ? a.left + 16 : a.left + a.width / 2;
    Object.assign(l.style, { left: x - 1 - th.left + 'px', top: top + 'px', height: bottom - top + 'px' });
  });
}
const writePage = (f) => fs.writeFileSync(path.join(tmp, f.id + '.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Veedu · ${f.id}</title>${css}</head>
<body><main class="frame${f.long ? ' long' : ''}${f.tabbed ? ' tabbed' : ''}${f.w320 ? ' w320' : ''}"${f.big ? ' style="--k:2"' : f.plain ? ' style="min-height:0;height:auto"' : ''}>
${f.html}
</main><script>${drawLines.toString()}</script></body></html>
`);
const pngSize = (file) => { const d = fs.readFileSync(file); return [d.readUInt32BE(16), d.readUInt32BE(20)]; };

// ---------- render ----------
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  let warnings = 0;
  const sizes = [];
  for (const f of frames) {
    writePage(f);
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const res = await p.evaluate((f) => {
      drawLines();
      const vs = document.querySelector('.frame:not(.long) .body.vs');
      if (vs && f.scroll) {
        if (f.scroll === 'end') vs.scrollTop = vs.scrollHeight;
        else vs.scrollTop += document.getElementById(f.scroll).getBoundingClientRect().top - vs.getBoundingClientRect().top - (f.at ?? 0);
      }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), out = [], info = {};
      const vis = (q, el) => {
        const s = el.closest('.body.vs'); const c = s && !fr.classList.contains('long') ? s.getBoundingClientRect() : r;
        return q.bottom > Math.max(r.top, c.top) + 1 && q.top < Math.min(r.bottom, c.bottom) - 1;
      };
      for (const e of fr.querySelectorAll('*')) {
        const q = e.getBoundingClientRect();
        if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) out.push('wide: ' + (e.className.baseVal ?? e.className) + ' ' + (e.textContent || '').trim().slice(0, 30));
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden' && !e.classList.contains('frame') && !e.classList.contains('vs')) out.push('clipped: ' + e.className);
      }
      for (const e of fr.querySelectorAll('.prow,.qadd,.topbar .slot,.tab,.shead .x,.tedit')) if (e.getBoundingClientRect().height < 47.5) out.push('small target: ' + e.className);
      for (const e of fr.querySelectorAll('.btn')) if (e.getBoundingClientRect().height < (e.classList.contains('danger') ? 47.5 : 55.5)) out.push('small button');
      // Person rows stay 76 at normal text (§1 acceptance), when the second line is one line.
      if (!f.big) info.rowHeights = [...new Set([...fr.querySelectorAll('.prow')].map((e) => Math.round(e.getBoundingClientRect().height)))];
      // Household labels and quiet rows on one line at normal text (RULES 6.7), unless the frame shows a wrap.
      if (!f.big) for (const e of fr.querySelectorAll('.qadd .t,.hhl')) {
        const lines = Math.round((e.getBoundingClientRect().height - parseFloat(getComputedStyle(e).paddingTop) - parseFloat(getComputedStyle(e).paddingBottom)) / parseFloat(getComputedStyle(e).lineHeight));
        if (lines > 1) (f.wrapOk && f.wrapOk.some((w) => e.textContent.includes(w)) ? (info.wraps = (info.wraps || []).concat(e.textContent.trim())) : out.push('two lines: ' + e.textContent.trim()));
      }
      // The head never touches the circle: at least 8 clear at 48 (§1 Sizes). Checked on the head's bounding box.
      for (const a of fr.querySelectorAll('.av:not(.x2) .fig')) {
        const c = a.parentElement.getBoundingClientRect(), hd = a.querySelector('circle, path:nth-of-type(2)').getBoundingClientRect();
        const clear = hd.top - c.top - 1; if (clear < 7.9) out.push('head too near the edge: ' + clear.toFixed(1));
        info.headClear = Math.min(info.headClear ?? 99, Math.round(clear * 10) / 10);
      }
      // Text overlaps, per layer, counting only text that can be seen.
      const runs = [];
      const walker = document.createTreeWalker(fr, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const n = walker.currentNode; const el = n.parentElement; if (!n.textContent.trim()) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        // Clamp each run to what its scroll area shows, so text cut off under the tab bar is not counted.
        const sc = el.closest('.body.vs'); const cl = sc && !fr.classList.contains('long') ? sc.getBoundingClientRect() : r;
        for (const qq of rg.getClientRects()) if (vis(qq, el)) runs.push({ q: { left: qq.left, right: qq.right, top: Math.max(qq.top, cl.top), bottom: Math.min(qq.bottom, cl.bottom) }, n, layer: el.closest('.sheet') ? 1 : 0, t: n.textContent.trim().slice(0, 24) });
      }
      for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) {
        const a = runs[i], c = runs[j]; if (a.layer !== c.layer || a.n === c.n) continue;
        const w = Math.min(a.q.right, c.q.right) - Math.max(a.q.left, c.q.left), h = Math.min(a.q.bottom, c.q.bottom) - Math.max(a.q.top, c.q.top);
        if (w > 1 && h > 2) out.push(`text overlap: "${a.t}" / "${c.t}"`);
      }
      // Lines under an avatar that is not one of their ends?
      let under = 0;
      for (const l of fr.querySelectorAll('.tl')) {
        const lq = l.getBoundingClientRect();
        for (const a of fr.querySelectorAll('.thread .av,.thread .pc .ic')) {
          const q = a.getBoundingClientRect();
          if (lq.right > q.left + 0.5 && lq.left < q.right - 0.5 && lq.bottom > q.top + 2 && lq.top < q.bottom - 2) under++;
        }
      }
      if (under) out.push(`lines under ${under} avatars`);
      return { out, info, h: r.height, w: r.width };
    }, { scroll: f.scroll, at: f.at, big: f.big, wrapOk: f.wrapOk });
    if (res.out.length) { warnings++; console.log('WARN', f.id, res.out); }
    const out = path.join(pngDir, f.id + '.png');
    await p.locator('.frame').screenshot({ path: out });
    const [w, h] = pngSize(out); sizes.push([f.id + '.png', w, h]);
    console.log(f.id, Math.round(res.w) + 'x' + Math.round(res.h), JSON.stringify(res.info));
  }

  // ---------- overview sheets, one per item ----------
  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const byId = Object.fromEntries(frames.map((f) => [f.id, f]));
  const tagOf = (f) => (f.before ? `<div class="before">Today</div>` : f.rec ? `<div class="rec">${f.rec}</div>` : f.ask ? `<div class="ask">${f.ask}</div>` : '<div class="prop">After</div>');
  const fig = (id) => { const f = byId[id]; return `<figure style="${f.w320 ? 'width:320px' : ''}">${tagOf(f)}<div class="lbl">${id.split('-')[0]}<span>${f.label}</span></div><div class="cap">${f.caption}</div><div class="shot${f.w320 ? ' w320' : ''}"><img src="file://${path.join(pngDir, id + '.png')}"></div></figure>`; };
  const ARROW = '<div class="arrow">→</div>';
  const row = (ids) => `<div class="row">${ids.map((i) => (i === '>' ? ARROW : fig(i))).join('')}</div>`;
  const sheet = async (file, html) => {
    const t = path.join(tmp, '.sheet.html');
    fs.writeFileSync(t, `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}</style></head><body>${html}</body></html>`);
    const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 })).newPage();
    await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
    await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
    const out = path.join(pngDir, file);
    await sp.locator('body').screenshot({ path: out });
    await sp.context().close();
    const [w, h] = pngSize(out);
    if (Math.max(w, h) > MAX) { warnings++; console.log('WARN', file, 'is', w + 'x' + h, 'over', MAX); }
    sizes.push([file, w, h]);
  };
  for (const id of ['1a-before', '1c-before', '1f-brothers-before', '2-before', '3a-before', '3b-before', '4a-before', '4b-before']) byId[id].before = true;
  byId['1d-placeholder-a'].rec = 'Recommended';
  byId['1d-placeholder-b'].ask = 'The other choice';

  await sheet('item-1-avatars.png', `
<header>${logo}<h1>Backlog batch 1, item 1: man and woman figures in avatars</h1></header>
<p class="idea">An outline figure in ink on today’s family tint. The tint still shows the family a person was born in; the shape shows man or woman, so colour is never the cue (RULES 7.1, 7.2). No new colour, no letter on top. Sizes do not change: 48 in rows, 72 in the heading. Figures in <b>svg/</b>.</p>
<h2>The family page and the person page<span>before → after, 320, 200%</span></h2>
${row(['1a-before', '>', '1a-family-375', '1b-family-320', '1e-family-200', '1c-before', '>', '1c-person-375'])}
<h2>States, the two placeholder options, and the trade-off<span>true size and 2x</span></h2>
${row(['1d-states-1x', '1d-states-2x', '1d-placeholder-a', '1d-placeholder-b', '1f-brothers-before', '>', '1f-brothers-after'])}
<p class="note"><b>For Tony.</b> 1. Figure in ink on the family tint, no letter on top: agree? 2. “Name not added”: A, a faint solid figure in the dashed ring (recommended), or B, fully dashed? <b>Screen readers</b> hear nothing new from the avatar; “man” or “woman” is added after the name only when the second line doesn’t already say it (“Ouseph, man. Kokkad family · about 88”; “Tony. Joy’s son · age 36”).</p>`);

  await sheet('item-2-households.png', `
<header>${logo}<h1>Backlog batch 1, item 2: “Not linked yet” for a whole household</h1></header>
<p class="idea">The header keeps saying “not linked yet”; a new one-line household label says who belongs together. Only for two or more people. Plain grey text at the gutter, 16 above and 4 below, not a button or a heading. Screen readers hear Tony’s sentence: “Jojy, Jaya and Kiran. Not linked to the rest of the family yet.”</p>
<h2>Kunjamma alone, then the Jojy household<span>before → after, 320, 200%</span></h2>
${row(['2-before', '>', '2a-households-375', '2b-households-320', '2c-households-200'])}
<h2>Five people, long names, and one person alone</h2>
${row(['2d-household-of-five', '2d-household-long-names', '2d-household-long-names-200', '2e-rosamma-alone'])}
<p class="note"><b>Label copy:</b> two, “Jojy and Jaya”; three, “Jojy, Jaya and Kiran”; four or more, “Jojy, Jaya and 2 more”. Names in row order. <b>For Tony:</b> the label carries the names, the header carries “not linked yet”, and the full sentence is what a screen reader hears. Agree?</p>`);

  await sheet('item-3-remove-sheet.png', `
<header>${logo}<h1>Backlog batch 1, item 3: the Remove sheet says each person once</h1></header>
<p class="idea">Nothing moves: title, black “Keep Joy”, red “Remove Joy” last. Only the body changes. Each person is named once; say who stays; names for three or fewer, else a count; someone who moves to “Not linked yet” gets that sentence instead; end with “This can’t be undone.”</p>
<h2>Joy with Mini, Tony and Tina; Joy with Mini only<span>before → after, then 320 and 200%</span></h2>
${row(['3a-before', '>', '3a-remove-375', '3b-before', '>', '3b-remove-375', '3c-remove-320', '3c-remove-200'])}
<table>
  <tr><th>Case</th><th>New body</th></tr>
  <tr><td>No husband, wife or children</td><td>This removes Joy for everyone and can’t be undone.</td></tr>
  <tr><td>Three or fewer stay</td><td>Mini, Tony and Tina stay in the tree. This can’t be undone.</td></tr>
  <tr><td>One person stays</td><td>Mini stays in the tree. This can’t be undone.</td></tr>
  <tr><td>More than three, or one has no name</td><td>5 of Joy’s relatives stay in the tree. This can’t be undone.</td></tr>
  <tr><td>Wife or husband drops off the page</td><td>Mini stays in the Kokkad family, not linked yet. This can’t be undone.</td></tr>
  <tr><td>A parent drops off the page (removing Tina)</td><td>Anu stays in the Kokkad family, not linked yet. This can’t be undone.</td></tr>
  <tr><td>No name</td><td>This removes this person for everyone and can’t be undone.</td></tr>
</table>`);

  await sheet('item-4-couples.png', `
<header>${logo}<h1>Backlog batch 1, item 4: a couple both born in the same family</h1></header>
<p class="idea">A teal thread can only join two avatars one above the other, and never crosses an avatar or text (RULES 5.5). So it depends on whether both have a parent on the page. Every person still shows once; the count does not change.</p>
<h2>Case A: Annie has no parent on the page<span>she sits under Thomas, like someone who married in</span></h2>
${row(['4a-before', '>', '4a-couple-375', '4a-couple-200'])}
<h2>Case B: both have a parent on the page<span>no thread; the words carry it, on both rows</span></h2>
${row(['4b-before', '>', '4b-couple-375', '4c-couple-320', '4c-couple-200'])}
<p class="note"><b>For Tony:</b> case B is words only, and the age is left off those two rows (it is on each person’s page). Agree? <b>Person page:</b> no change; Thomas’s WIFE group shows Annie with the line “Wife”, with no “from the … family” part.</p>`);

  // Clean up PNGs that are not in this set.
  const keep = new Set(sizes.map(([f]) => f));
  for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png') && !keep.has(f)) { fs.unlinkSync(path.join(pngDir, f)); console.log('removed stale', f); }
  console.log('\nPNG');
  for (const [f, w, h] of sizes) console.log(f, w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

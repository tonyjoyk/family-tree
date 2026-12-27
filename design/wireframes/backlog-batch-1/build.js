#!/usr/bin/env node
// Backlog batch 1: review wireframes for _bmad-output/planning-artifacts/backlog-batch-1-spec.md, items 1 to 4
// (item 5 and idea E need none). Same kit and method as ../search-first/build.js: the married-in and person-page
// helpers, the search-first parts (person row, quiet add row, thread lines), the same CSS and the same sheet styles.
// Renders every frame at 375 px (or 320), 2x, one PNG per frame, plus one overview sheet per item into png/,
// and writes the avatar figures to svg/. Every PNG is kept at or under 7,500 px on its longer side.
// Round 2: every drawing and copy finding of _bmad-output/planning-artifacts/backlog-batch-1-wireframe-audit.md.
// Usage: node design/wireframes/backlog-batch-1/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, pngDir = path.join(dir, 'png'), svgDir = path.join(dir, 'svg'), root = path.join(dir, '../../..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-batch1-'));
fs.mkdirSync(pngDir, { recursive: true }); fs.mkdirSync(svgDir, { recursive: true });
const MAX = 7500;

// ---------- the figures (item 1) ----------
// Our own drawing on a 24 grid, after the Health Icons "person" outline (CC0 1.0, github.com/resolvetosavelives/healthicons,
// public/icons/svg/outline/people/person.svg): round head over open shoulders. No face.
// Round 2 (UX audit 1-C1, 1-M1): two figures only. The man's hair is a cap on the top third of the head, filled in ink
// (the one fill in the set: a filled cap survives 48 px, a line does not). A person with no gender added keeps today's letter.
const SHOULDERS = '<path d="M4.5 22.5c0-4.2 3.4-6.5 7.5-6.5s7.5 2.3 7.5 6.5"/>';
const HEAD = '<circle cx="12" cy="8.5" r="4.5"/>';
// The cap: the head's circle above a chord from temple to temple at y 7 (the top third of a head from y 4 to 13).
const CAP = '<path class="cap" fill="currentColor" d="M7.76 7A4.5 4.5 0 0 1 16.24 7Z"/>';
const FIGS = {
  m: SHOULDERS + HEAD + CAP, // a filled cap of hair on top of the head
  f: SHOULDERS + '<path d="M6.6 13.6C6.1 12.2 5.5 10.6 5.5 9a6.5 6.5 0 0 1 13 0c0 1.6-.6 3.2-1.1 4.6"/><circle cx="12" cy="9.6" r="3.9"/>', // a bob, to the jaw
};
// Round 1, kept only for the before/after blur check on the sheet (1-C1, 1-M1). Not shipped.
const OLD = { m: SHOULDERS + HEAD + '<path d="M7.59 7.6C10.3 7.7 12.8 6.9 14.45 4.73"/>', n: SHOULDERS + HEAD };
const figSvg = (k, cls = '') => `<svg class="fig${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true">${FIGS[k] || OLD[k.slice(4)]}</svg>`;
// Files for the builder. currentColor = ink (#111111); the placeholder ones are `border` (#868A93).
const svgFile = (k, size, sw, o = {}) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${o.color || 'currentColor'}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
<!-- Veedu avatar figure: ${o.what}. Drawn on a 24 grid for a ${size} x ${size} box (${size === 28 ? 'in a 48 circle; stroke lands on 2 px' : 'in a 72 circle; stroke lands on 2.5 px'}).
     After Health Icons "person" (CC0 1.0 Universal, github.com/resolvetosavelives/healthicons, licence read 27 Dec 2026); our own drawing. -->
${FIGS[k].replace(/ class="cap"/g, '').replace(/fill="currentColor"/g, `fill="${o.color || 'currentColor'}"`).replace(/\/>/g, '/>\n')}</svg>
`;
const SVGS = {
  'figure-man.svg': svgFile('m', 28, 1.7143, { what: 'man (gender m). Head with a filled cap of hair' }),
  'figure-woman.svg': svgFile('f', 28, 1.7143, { what: 'woman (gender f). Hair to the jaw on both sides' }),
  'figure-man-72.svg': svgFile('m', 42, 1.4286, { what: 'man, person heading' }),
  'figure-woman-72.svg': svgFile('f', 42, 1.4286, { what: 'woman, person heading' }),
  'figure-man-placeholder.svg': svgFile('m', 28, 1.7143, { color: '#868A93', what: '"Name not added", a man: faint and solid, in border, inside the dashed ring on white' }),
  'figure-woman-placeholder.svg': svgFile('f', 28, 1.7143, { color: '#868A93', what: '"Name not added", a woman: faint and solid, in border, inside the dashed ring on white' }),
};
for (const [f, s] of Object.entries(SVGS)) fs.writeFileSync(path.join(svgDir, f), s);
// Remove figures that are no longer in the set (round 1: not-added and the dashed placeholder).
for (const f of fs.readdirSync(svgDir)) if (f.endsWith('.svg') && !SVGS[f]) { fs.unlinkSync(path.join(svgDir, f)); console.log('removed stale', f); }

// The avatar. FIG on: figure for a man or woman, today's letter for no gender and for families; FIG off: today's letter.
// "Name not added": the dashed ring on white; with FIG on, a faint man or woman figure (tint 'm' or 'f'), else today's "?".
const G = { Ouseph: 'm', Mariakutty: 'f', Joy: 'm', Mini: 'f', Tony: 'm', Tina: 'f', Kunjamma: 'f', Rosamma: 'f', Jojy: 'm', Jaya: 'f',
  Kiran: 'm', Baby: 'm', Thomas: 'm', Annie: 'f', Mathew: 'm', Appu: 'm', Annu: 'f', Anil: 'm', Asha: 'f', Roy: 'm', Anu: 'f', 'Chempakamattom Mariakutty': 'f' };
let FIG = false;
const AV = (name, tint, cls = '') => {
  if (name === 'Name not added') return `<div class="av nn ${cls}">${FIG && (tint === 'm' || tint === 'f') ? figSvg(tint) : '?'}</div>`;
  if (!FIG || / family$/.test(name) || !G[name]) return `<div class="av ${tint} ${cls}">${name[0]}</div>`;
  return `<div class="av ${tint} ${cls}">${figSvg(G[name])}</div>`;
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
// A row list: {p:[name, line, tint, extra], lv, id, sp (married-in, under the spouse), mem, dv (hairline above)} or {q: label, lv, id, dv}
// or {label} (item 2's household label). dv: true = the hairline at the text column (next row, same line or household);
// 'full' = from gutter to gutter (a new household under NOT LINKED YET, UX audit 2-M1).
// extra: item 4's one extra meta line (the husband or wife), inkMuted, no dot, 4 below (RULES 5.3; audit 4-M1).
// flat: the 150%-and-up list (no steps, no lines, no couple thread, a hairline between all rows).
const list = (items, lines = [], flat = false) => {
  const html = items.map((it, i) => {
    const dv = it.dv === 'full' ? 'full' : flat ? i > 0 && !it.nodv : it.dv;
    const dc = dv === 'full' ? ' dvf' : dv ? ' dv' : '';
    if (it.q) return Q(it.q, { lv: flat ? 0 : it.lv || 0, id: it.id }).replace('class="qadd', `class="qadd${dc}`);
    if (it.label) return `<div class="hhl${dc}">${it.label}</div>`;
    const [n, line, tint, extra] = it.p;
    return P(n, extra ? `${line}</div><div class="rel rel2">${extra}` : line, tint, { lv: flat ? 0 : it.lv || 0, id: it.id, spouse: !flat && it.sp, mem: it.mem })
      .replace('class="prow', `class="prow${dc}${n === 'Name not added' ? ' nnrow' : ''}`);
  }).join('');
  return `<div class="rows thread m4${flat ? ' flt' : ''}">${html}${flat ? '' : lines.map(([a, b]) => TL(a, b)).join('')}</div>`;
};
// A second line in phrases: a wrap falls between phrases, never inside one (audit 4-M1). The dot stays with the phrase before it.
const ph = (...parts) => parts.map((t, i) => `<span class="ph">${t}${i < parts.length - 1 ? ' ·' : ''}</span>`).join(' ');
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

// NOT LINKED YET. hh: households, each a list of {p:[…]}; o.labels: round 2 (item 2: the household label, the hairline
// between households from the gutter, the shorter hint); otherwise today's page. o.flat: 150% and over, where the count
// drops to its own line under the header (audit 2-m3).
const hhLabel = (names) => (names.length === 2 ? `${names[0]} and ${names[1]}` : names.length === 3 ? `${names[0]}, ${names[1]} and ${names[2]}` : `${names[0]}, ${names[1]} and ${names.length - 2} more`);
const notLinked = (hh, o = {}) => {
  const n = hh.flat().length;
  const items = [];
  const cut = o.labels ? 'full' : true; // the hairline that starts a new household
  hh.forEach((h, hi) => {
    const lab = o.labels && h.length > 1;
    if (lab) items.push({ label: hhLabel(h.map((r) => r.p[0])), dv: hi > 0 && cut });
    h.forEach((r, ri) => items.push({ ...r, dv: ri === 0 && hi > 0 && !lab && cut, nodv: ri === 0 && (lab || hi === 0) }));
  });
  const head = group('Not linked yet', n > 1 ? `${n} people` : '');
  return `<div id="nl">${o.flat && o.labels ? head.replace('class="group"', 'class="group stk"') : head}</div>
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

// The Edit form behind the Remove sheet (beta-17), scrolled to "Man or woman". Empty birthday: no dates.
const editForm = (g) => `${status}${topbar('back')}
<div class="body">
  ${gender(g).replace('class="field"', 'class="field" style="margin-top:20px"')}
  ${birthday}
  <div class="field"><label>Alive or in memory</label><div class="choice2"><div class="choice on"><i></i>With us</div><div class="choice"><i></i>In memory</div></div></div>
</div>`;
const removeSheet = (body, who = 'Joy', g = 'm') => `${editForm(g)}<div class="scrim"></div>
<div class="sheet">
  <div class="handle"></div>
  ${shead(`Remove ${who} from the tree?`)}
  <div class="sents"><p class="p">${body}</p></div>
  <div class="stack" style="margin-top:24px"><div class="btn primary">Keep ${who}</div><div class="btn danger">Remove ${who}</div></div>
</div><div class="home-ind abs"></div>`;

// ---------- frames ----------
const frames = [];
// id, item, label, caption, spec (section it illustrates), html; o: long, big, w320, tabbed, plain, scroll (id|'end'), at, fig, ph, wrapOk.
const add = (id, item, label, caption, spec, html, o = {}) => frames.push({ id, item, label, caption, spec, html, ...o });
const withFig = (on, fn) => { const a = FIG; FIG = on; try { return fn(); } finally { FIG = a; } };

// ---- Item 1: figures in avatars
const page12 = (o = {}) => famPage({ count: '6 people', main: main(o) });
add('1a-before', 1, 'Today: the first letter', 'The live page (beta-12). Tony and Tina are both a “T” on the same mint tint: the letter does not tell them apart.',
  '§1 The Tony and Tina trade-off', withFig(false, () => page12()), { long: true });
add('1a-family-375', 1, 'Figures on the family page', 'Ink on today’s family tint. A man is a head with a filled cap of hair; a woman has hair to the jaw. Tony above Tina; Mini a woman on her blue tint. Rows stay 76; the lines still start 8 below the avatar.',
  '§1 Recommendation; frame 1a', withFig(true, () => page12()), { long: true });
add('1b-family-320', 1, 'The same at 320', 'Steps of 24. Avatars and figures keep their size; only the text column narrows.',
  '§1 frame 1b', withFig(true, () => page12()), { long: true, w320: true, wrapOk: ['father or mother'] });
add('1c-before', 1, 'Today: Joy’s page', 'The live person page (beta-10), birthday line left out. “J” at 72; letters at 48; family squares K and C.',
  '§1 frame 1c (before)', withFig(false, joyPage), { long: true });
add('1c-person-375', 1, 'Joy’s page with figures', 'The heading figure at 72 (42 box, 2.5 px). Rows at 48 (28 box, 2 px). Mariakutty keeps her figure and “In memory” tag; her avatar is not greyed. Family squares keep their letters.',
  '§1 frame 1c; States: in memory, family square', withFig(true, joyPage), { long: true });

// States strips, true size and 2x. Two figures; no gender keeps the letter (here "K", as for Kiran with no gender added).
const T3 = ['mint', 'blue', 'slate'];
const avk = (k, tint, cls = '') => (k === 'l' ? `<div class="av ${tint} ${cls}">K</div>` : `<div class="av ${tint} ${cls}">${figSvg(k)}</div>`);
const nn = (k, cls = '') => `<div class="av nn ${cls}">${k === 'n' ? '?' : figSvg(k)}</div>`;
const figc = (a, c) => `<figure>${a}<figcaption>${c}</figcaption></figure>`;
const KINDS = [['m', 'Man'], ['f', 'Woman'], ['l', 'No gender added: today’s letter']];
const strip1x = `<div class="spec">
  <div class="sh">True size (1x)</div><p class="sl">Rows 48 on mint, blue and slate; the heading 72.</p>
  ${KINDS.map(([k, l]) => `<p class="sl" style="margin-top:16px;color:var(--ink)">${l}</p><div class="avs">${T3.map((t) => figc(avk(k, t), t)).join('')}${figc(avk(k, 'mint', 'lg'), '72')}</div>`).join('')}
  <div class="sh">“Name not added”</div><p class="sl">White ground, dashed ring. Inside, faint and solid: the man or woman figure; no gender keeps the “?”.</p>
  <div class="avs">${figc(nn('m'), 'man')}${figc(nn('f'), 'woman')}${figc(nn('n'), 'no gender')}</div>
  <div class="sh">In memory</div>
  <div class="rows">${withFig(true, () => P('Mariakutty', "Ouseph's wife", 'mint', { mem: true }))}</div>
  <div class="sh">Family (square): no change</div>
  <div class="avs">${figc('<div class="av mint sq">K</div>', 'mint')}${figc('<div class="av blue sq">C</div>', 'blue')}${figc('<div class="av slate sq">K</div>', 'slate')}</div>
  <div class="sh">Add row: no change</div>
  <div class="rows">${Q('Add a child of Ouseph')}</div>
  <div class="sh">Greyscale check</div><p class="sl">Man, woman, letter: told apart by shape alone.</p>
  ${T3.map((t) => `<div class="avs grey">${['m', 'f', 'l'].map((k) => figc(avk(k, t), t)).join('')}</div>`).join('')}
</div>`;
add('1d-states-1x', 1, 'States at true size', 'Two figures, each at 48 on mint, blue and slate, and at 72. No gender added keeps today’s letter. “Name not added”: a faint figure in the dashed ring. In memory, family square and add row unchanged. Greyscale: shape alone tells them apart.',
  '§1 The figure; States; frame 1d', strip1x, { plain: true });

// True size and blurred (audit method: 1x, then a 1.2 px blur for reading without glasses). "1x pixels" is the same strip
// drawn on a 1x screen (rendered at 1x before the frames and placed here), so the cap can be judged at the real pixel count.
const trio = (cls = '', kinds = ['m', 'f', 'l'], tints = T3) => tints.map((t) => `<div class="avs ${cls}">${kinds.map((k) => figc(avk(k, t), k === 'm' ? 'man' : k === 'f' ? 'woman' : 'no gender')).join('')}</div>`).join('');
const oldPair = (cls) => `<div class="avs ${cls}">${figc(avk('old-m', 'mint'), 'man')}${figc(avk('old-n', 'mint'), 'not added')}${figc(avk('f', 'mint'), 'woman')}</div>`;
const newPair = (cls) => `<div class="avs ${cls}">${figc(avk('m', 'mint'), 'man')}${figc(avk('l', 'mint'), 'no gender')}${figc(avk('f', 'mint'), 'woman')}</div>`;
const blurPanel = () => `<div class="spec">
  <div class="sh">At 48, as drawn</div>
  ${trio('', undefined, ['mint', 'blue'])}
  <div class="sh">At 48, blurred 1.2 px</div><p class="sl">Reading without glasses. The cap stays a dark top; the bob a ring; the letter a letter.</p>
  ${trio('blur')}
  <div class="sh">1x pixels, blurred</div><p class="sl">The same on a 1x screen.</p>
  <img class="px1" src="file://${path.join(tmp, 'trio-1x.png')}" alt="">
  <div class="sh">Round 1 against round 2, blurred</div>
  <p class="sl">Round 1: the man’s hair was a stroke across the face, and “not added” was the same head without it. Blurred, the two were one figure (1‑C1).</p>
  ${oldPair('blur')}
  <p class="sl">Round 2: filled cap, and a letter for no gender. Three marks with three outlines.</p>
  ${newPair('blur')}
  <div class="sh">Blurred and in greyscale</div>
  ${newPair('blur grey')}
</div>`;
add('1d-true-size-blur', 1, 'True size and blurred', 'Man, woman and a person with no gender (today’s letter) at 48, then with a 1.2 px blur, then at 1x pixels. Below, round 1 against round 2: the old man and “not added” blur into one figure; the new man, letter and woman do not.',
  '§1 The figure (UX audit 1-C1, 1-M1); frame 1d', blurPanel(), { plain: true });
const strip2x = `<div class="spec">
  <div class="sh">2x zoom</div><p class="sl">The 48 avatar at 2x: 28 box, 2 px stroke (4 here). The cap is the one fill.</p>
  ${KINDS.map(([k, l]) => `<p class="sl" style="margin-top:16px;color:var(--ink)">${l}</p><div class="avs">${T3.map((t) => figc(avk(k, t, 'x2'), t)).join('')}</div>`).join('')}
  <p class="sl" style="margin-top:16px;color:var(--ink)">“Name not added”</p>
  <div class="avs">${figc(nn('m', 'x2'), 'man')}${figc(nn('f', 'x2'), 'woman')}${figc(nn('n', 'x2'), 'no gender')}</div>
  <div class="sh">Heading at 2x</div><p class="sl">The 72 avatar at 2x: 42 box, 2.5 px stroke (5 here).</p>
  <div class="avs">${figc(avk('m', 'mint', 'x2 lg'), 'man')}${figc(avk('f', 'blue', 'x2 lg'), 'woman')}</div>
</div>`;
add('1d-states-2x', 1, 'States at 2x', 'The same zoomed 2x, so the stroke, the cap and the clear space can be checked: the head is at least 8 from the edge at 48; only the shoulders come near it.',
  '§1 Sizes and stroke; frame 1d', strip2x, { plain: true });
// "Name not added" in a row: an unnamed father heading Jojy's and Joy's line, and an unnamed mother beside him.
const nnLine = () => list([
  { p: ['Name not added', 'Father of Jojy and Joy', 'm'], id: 'nnf' },
  { p: ['Name not added', 'Mother of Jojy and Joy', 'f'], id: 'nnm', sp: 1 },
  { p: ['Jojy', 'Kokkad family · age 64', 'mint'], lv: 1 },
  { p: ['Joy', 'Kokkad family · age 62', 'mint'], lv: 1, id: 'nnj' },
], [['nnm', 'nnj']]);
const phPanel = () => `<div class="spec">
  <div class="sh">True size (1x)</div>
  <div class="avs">${figc(nn('m'), 'man')}${figc(nn('f'), 'woman')}${figc(nn('n'), 'no gender, as today')}</div>
  <div class="sh">2x zoom</div>
  <div class="avs">${figc(nn('m', 'x2'), 'man')}${figc(nn('f', 'x2'), 'woman')}</div>
  <div class="sh">In a family page row</div>
  ${withFig(true, nnLine)}
</div>`;
add('1d-placeholder', 1, '“Name not added”', 'Option A, the default: white ground and today’s dashed 1.5 ring; inside, the man or woman figure, faint and solid, in `border` (#868A93). No gender added: today’s “?”. Option B (the figure dashed too) is dropped: at true size it broke into dots.',
  '§1 States: “Name not added”; open point 2', phPanel(), { plain: true });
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
add('1f-brothers-after', 1, 'Four brothers with figures', 'Four identical men: figures say less than letters here. The 19 px, weight 600 name does the work. Release gate: “Open Thomas” on this page against today’s. If more than one elder in five is slower or opens the wrong brother, hold item 1 until photos ship. No letter badge.',
  '§1 The Tony and Tina trade-off; release gate (audit 1-M2); frame 1f', withFig(true, brothers), { plain: true });

// ---- Item 2: households under NOT LINKED YET
const page18 = (hh, o = {}) => famPage({ count: `${6 + hh.flat().length} people`, main: main({ flat: o.flat }), nl: notLinked(hh, o) });
add('2-before', 2, 'Today', 'Kunjamma alone, then Jojy, Jaya and Kiran: loose rows split only by a hairline. Nothing says the three belong together. The hint says “to this family”, wrong for Jojy, who was born here.',
  '§2 Problem', page18([KUNJAMMA, JOJY_HH]), { long: true });
add('2a-households-375', 2, 'Household label, 375', 'One hint: “Tap a person to link them.” Kunjamma alone has no label. A hairline from the gutter starts the Jojy household; under it, the label “Jojy, Jaya and Kiran” in ink, weight 500, 24 above and 4 below. Plain text, not a target.',
  '§2 Design; frame 2a', page18([KUNJAMMA, JOJY_HH], { labels: true }), { long: true });
add('2b-households-320', 2, 'The same at 320', 'The label still fits on one line with these names. The household hairline still runs gutter to gutter. Only the parent row above Ouseph wraps, as today.',
  '§2 Design: wrapping; frame 2b', page18([KUNJAMMA, JOJY_HH], { labels: true }), { long: true, w320: true, wrapOk: ['father or mother'] });
add('2c-households-200', 2, 'At 200% text', 'The count drops to its own line under the header. Full-width hairline: a new household. Inset hairline: the next person in the same household. The label sits after the full hairline, before its rows.',
  '§2 Design: hairlines; header at 150% and over (audit 2-M1, 2-m3); frame 2c', page18([KUNJAMMA, JOJY_HH], { labels: true, flat: true }), { big: true, tabbed: true, scroll: 'nl', at: 8 });
const FIVE = [...JOJY_HH, { p: ['Annu', "Jojy's daughter · age 31", 'mint'] }, { p: ['Appu', "Kiran's son · age 6", 'mint'] }];
add('2d-household-of-five', 2, 'A household of five', '“Jojy, Jaya and 3 more”. Every person is still a row below, so no name is hidden. The count says 5 people.',
  '§2 Label copy: four or more; frame 2d', page18([FIVE], { labels: true }), { tabbed: true, scroll: 'nl', at: 8 });
const LONG = [{ p: ['Jojy', 'Kokkad family · age 64', 'mint'] }, { p: ['Chempakamattom Mariakutty', "Jojy's wife", 'blue'] }, { p: ['Kiran', "Jojy's son · age 34", 'mint'] }];
add('2d-household-long-names', 2, 'Long names', '“Jojy, Chempakamattom Mariakutty and Kiran” still fits on one line at 375. The long name wraps inside its own row, never cut.',
  '§2 Design: wrapping; frame 2d', page18([LONG], { labels: true }), { tabbed: true, scroll: 'nl', at: 8, wrapOk: ['Chempakamattom'] });
add('2d-household-long-names-200', 2, 'Long names at 200% text', 'The same household in the flat list: the label wraps, uncut, before the rows. Inside the household the hairlines are inset.',
  '§2 Design: wrapping; acceptance (8.3)', page18([LONG], { labels: true, flat: true }), { big: true, tabbed: true, scroll: 'nl', at: 8 });
add('2e-rosamma-alone', 2, 'Rosamma alone', 'A single married-in person (beta-34). No label: the row is as today. Only the hint is shorter.',
  '§2 One person alone; frame 2e', famPage({ count: '7 people', main: main(), nl: notLinked([[{ p: ['Rosamma', 'from the Chempakamattom family', 'blue'] }]], { labels: true }) }), { tabbed: true, scroll: 'nl', at: 8 });
const ROSAMMA = [{ p: ['Rosamma', 'from the Chempakamattom family', 'blue'] }];
add('2f-household-then-alone', 2, 'A household, then one person', 'Jojy’s household, then Rosamma. The full-width hairline sits above Rosamma’s row: a new household of one. No label on her.',
  '§2 Hairline between households (audit 2-M1, 2-m2)', page18([JOJY_HH, ROSAMMA], { labels: true }), { tabbed: true, scroll: 'nl', at: 8 });
add('2f-household-then-alone-200', 2, 'The same at 200% text', 'Inset hairlines between Jojy, Jaya and Kiran; a full-width one above Rosamma. Still no label on her.',
  '§2 Hairline between households (audit 2-M1, 2-m2)', page18([[{ ...JOJY_HH[0], id: 'f-jojy' }, ...JOJY_HH.slice(1)], ROSAMMA], { labels: true, flat: true }), { big: true, tabbed: true, scroll: 'f-jojy', at: 64 });

// ---- Item 3: the Remove sheet. Straight apostrophes, as the app's strings (audit 3-m3).
const OLD_A = "Joy's wife and 2 children stay in the tree, but will no longer be linked to Joy. It cannot be undone.";
// Removing Joy from the beta-12 family splits the page (model run: generationsFor keeps the larger group, Mini, Tony and
// Tina, under ELDEST FIRST; Ouseph and Mariakutty go to NOT LINKED YET). So the sheet says it (audit 3-M2).
const NEW_A = "Mini, Tony and Tina stay in the tree, not linked to the rest of the family. Removing Joy can't be undone.";
const OLD_B = "Joy's wife stays in the tree, but will no longer be linked to Joy. It cannot be undone. Mini stays in the Kokkad family, not linked.";
const NEW_B = "Mini stays in the Kokkad family, not linked yet. Removing Joy can't be undone.";
const BOTH = "Roy stays in the tree. Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone.";
add('3a-before', 3, 'Today: wife and children', 'The live sheet (beta-17). “Joy’s wife and 2 children”: nobody is named, and “no longer be linked to Joy” says what goes without saying.',
  '§3 Problem', removeSheet(OLD_A));
add('3a-remove-375', 3, 'Mini, Tony and Tina stay', 'Each person named once. Without Joy the page splits in two, so the sentence says so, in item 2’s words. The last sentence names the act: “Removing Joy can’t be undone.”',
  '§3 Design: the family splits (audit 3-M1, 3-M2); frame 3a', removeSheet(NEW_A));
const afterJoy = famPage({ count: '5 people', main: list([
  { p: ['Mini', "Tony's mother · from the Chempakamattom family", 'blue'], id: 'x-mini' },
  { p: ['Tony', "Mini's son · age 36", 'mint'], lv: 1 },
  { p: ['Tina', "Mini's daughter · age 33", 'mint'], lv: 1, id: 'x-tina' },
], [['x-mini', 'x-tina']]), nl: notLinked([[{ p: ['Ouseph', 'Kokkad family · about 88', 'mint'] }, { p: ['Mariakutty', "Ouseph's wife", 'mint'], mem: 1 }]], { labels: true }) });
add('3a-after', 3, 'The family page after 3a', 'What the model gives today (generationsFor, run on the beta-12 family): the larger group stays on top, so Ouseph and Mariakutty move to NOT LINKED YET. The sheet’s words hold either way. Which group stays on top is an open point.',
  '§3 Design: the family splits (audit 3-M2)', afterJoy, { long: true });
add('3b-before', 3, 'Today: Mini only', 'Mini is said twice: “Joy’s wife stays in the tree…” and then “Mini stays in the Kokkad family, not linked.”',
  '§3 Problem', removeSheet(OLD_B));
add('3b-remove-375', 3, 'Mini moves to “Not linked yet”', 'One sentence says where she goes, in our fixed phrase, and she is left out of “stay in the tree”. Then “Removing Joy can’t be undone.”: “This” would point at Mini.',
  '§3 Design: rule 4 (strandedByRemoval), rule 5; frame 3b', removeSheet(NEW_B));
add('3c-remove-320', 3, '3a at 320', 'The body wraps; buttons stay stacked and full width; “Remove Joy” is last.',
  '§3 frame 3c', removeSheet(NEW_A), { w320: true });
add('3c-remove-200', 3, '3a at 200% text', 'The title and body wrap; the buttons grow and stay stacked, “Keep Joy” black, “Remove Joy” last.',
  '§3 frame 3c', removeSheet(NEW_A), { big: true });
add('3d-both-320', 3, 'Both kinds at once, 320', 'The longest body (made-up names: removing Tina; her husband Roy stays; her mother Anu drops off the page). The plain “stays in the tree” first, so “not linked yet” is not read as “not in the tree”.',
  '§3 Design: both kinds (audit 3-m1)', removeSheet(BOTH, 'Tina', 'f'), { w320: true });
add('3d-both-200', 3, 'Both kinds at 200% text', 'The same body at 200%. Three short sentences; the buttons grow and stay stacked.',
  '§3 Design: both kinds (audit 3-m1)', removeSheet(BOTH, 'Tina', 'f'), { big: true });

// ---- Item 4: a couple both born in the same family. Case B: two lines, always (audit 4-M1).
const TH = ph("Ouseph's son", 'age 59'), AN = ph("Mathew's daughter", 'age 55');
const thomasRow = (line, extra) => ({ p: ['Thomas', line, 'mint', extra], lv: 1, id: 'th' });
const KIDS = [{ p: ['Anil', ph("Thomas's son", 'age 30'), 'mint'], lv: 2 }, { p: ['Asha', ph("Thomas's daughter", 'age 27'), 'mint'], lv: 2, id: 'as' }];
const caseA = (o) => famPage({ count: `${o.kids ? 10 : 8} people`, main: list(ousephLine(o.after
  ? { extra: [thomasRow(TH), { p: ['Annie', "Thomas's wife", 'mint'], lv: 1, id: 'an', sp: 1 }, ...(o.kids ? KIDS : [])] }
  : { extra: [thomasRow(TH)], after: [{ q: "Add Annie's father or mother", dv: 1 }, { p: ['Annie', ph('Kokkad family', 'age 55'), 'mint'], id: 'an' }, { q: 'Add a child of Annie', lv: 1 }] }),
[['mk', 'th'], ['mini', 'tina'], ...(o.kids ? [['an', 'as']] : [])], o.flat) });
const caseB = (o) => famPage({ count: `${o.kids ? 11 : 9} people`, main: list(ousephLine({
  extra: [o.after ? thomasRow(TH, "Annie's husband") : thomasRow(TH), ...(o.kids ? KIDS : [])],
  after: [{ q: "Add Mathew's father or mother", dv: 1 }, { p: ['Mathew', 'Kokkad family', 'mint'], id: 'mat' },
    { p: ['Annie', AN, 'mint', o.after ? "Thomas's wife" : ''], lv: 1, id: 'an' }, { q: 'Add a child of Mathew', lv: 1 }] }),
[['mk', 'th'], ['mini', 'tina'], ...(o.kids ? [['th', 'as']] : []), ['mat', 'an']], o.flat) });
// Case A the other way round: only Annie has a parent on the page, so Thomas sits under her (audit 4-m1).
const caseAHusband = () => famPage({ count: '9 people', main: list(ousephLine({
  after: [{ q: "Add Mathew's father or mother", dv: 1 }, { p: ['Mathew', 'Kokkad family', 'mint'], id: 'mat' },
    { p: ['Annie', AN, 'mint'], lv: 1, id: 'an' }, { p: ['Thomas', "Annie's husband", 'mint'], lv: 1, id: 'th', sp: 1 }, { q: 'Add a child of Mathew', lv: 1 }] }),
[['mk', 'joy'], ['mini', 'tina'], ['mat', 'an']]) });
add('4a-before', 4, 'Today, case A', 'Annie was born in the Kokkad family and has no parent on the page. She heads a line of her own, with two add rows. Nothing says she is Thomas’s wife.',
  '§4 Problem', caseA({}), { long: true });
add('4a-couple-375', 4, 'Case A: under her husband', 'Annie sits straight under Thomas with the teal couple thread, exactly like someone who married in. “Thomas’s wife”. The same mint tint on both: they are from the same family.',
  '§4 Case A; frame 4a', caseA({ after: true }), { long: true });
add('4a-couple-200', 4, 'Case A at 200% text', 'The flat list: Annie straight after Thomas, no thread. Her line still says “Thomas’s wife”.',
  '§4 Case A: 150% and over', caseA({ after: true, flat: true }), { big: true, tabbed: true, scroll: 'th', at: 8 });
add('4d-children-case-a', 4, 'Case A with two children', 'Anil and Asha hang under Thomas, the third step, with the line from Annie’s avatar as for any couple. No new part.',
  '§4 Case A: children (audit 4-M2)', caseA({ after: true, kids: true }), { tabbed: true, scroll: 'mini', at: 8 });
add('4f-husband-under-wife', 4, 'Case A: husband under wife', 'Only Annie has a parent on the page (Mathew), so Thomas sits under her on the couple thread: “Annie’s husband”.',
  '§4 Case A (audit 4-m1)', caseAHusband(), { tabbed: true, scroll: 'tony', at: 8 });
add('4b-before', 4, 'Today, case B', 'Both have a parent on the page: Thomas in Ouseph’s line, Annie in Mathew’s. Their rows say nothing about each other.',
  '§4 Problem', caseB({}), { long: true });
add('4b-couple-375', 4, 'Case B: the words carry it', 'Each stays in their parents’ line. No thread: it would cross avatars and text. Two lines, always: the usual line with the age, then the husband or wife on a line of its own (meta, no dot, 4 below).',
  '§4 Case B (audit 4-M1); frame 4b', caseB({ after: true }), { long: true });
add('4c-couple-320', 4, 'Case B at 320', 'Thomas keeps his two lines. Annie’s first line wraps at the dot, between phrases, never inside one; “Thomas’s wife” keeps its own line.',
  '§4 Case B; frame 4c', caseB({ after: true }), { tabbed: true, w320: true, scroll: 'tony', at: 8, wrapOk: ['father or mother'] });
add('4c-couple-200', 4, 'Case B at 200% text', 'The flat list. A line wraps only between phrases; the husband or wife keeps its own line.',
  '§4 Case B; frame 4c', caseB({ after: true, flat: true }), { big: true, tabbed: true, scroll: 'th', at: 8 });
add('4e-children-case-b', 4, 'Case B with two children', 'Anil and Asha hang under their father only, in Ouseph’s line, at the third step. Annie gets no “Children:” row: her extra line names Thomas, and the children are on this page under him.',
  '§4 Case B: children (audit 4-M2)', caseB({ after: true, kids: true }), { tabbed: true, scroll: 'th', at: 8 });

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
  // The 1x strip for 1d-true-size-blur: man, woman, letter on mint and blue, blurred 1.2 px, drawn on a 1x screen.
  {
    const c1 = await b.newContext({ viewport: { width: 335, height: 200 }, deviceScaleFactor: 1 });
    const p1 = await c1.newPage();
    fs.writeFileSync(path.join(tmp, 'trio-1x.html'), `<!doctype html><html><head><meta charset="utf-8">${css}</head><body style="margin:0;background:#fff">
<div class="spec" style="padding:0">${trio('blur', undefined, ['mint', 'blue'])}</div></body></html>`);
    await p1.goto('file://' + path.join(tmp, 'trio-1x.html')); await p1.evaluate(() => document.fonts.ready);
    await p1.locator('.spec').screenshot({ path: path.join(tmp, 'trio-1x.png') });
    await c1.close();
  }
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
  byId['1d-placeholder'].rec = 'Default';
  byId['1d-true-size-blur'].rec = 'Round 2 check';
  byId['3a-after'].ask = 'Model run';

  await sheet('item-1-avatars.png', `
<header>${logo}<h1>Backlog batch 1, item 1: man and woman figures in avatars (round 2)</h1></header>
<p class="idea">Two figures in ink on today’s family tint: a man is a head with a <b>filled cap</b> of hair; a woman has hair to the jaw. A person with <b>no gender added keeps today’s letter</b>, so the page has three marks with three outlines. The tint still shows the birth family; shape shows man or woman (RULES 7.1, 7.2). Sizes do not change: 48 in rows, 72 in the heading. Figures in <b>svg/</b>.</p>
<h2>The family page and the person page<span>before → after, 320, 200%</span></h2>
${row(['1a-before', '>', '1a-family-375', '1b-family-320', '1e-family-200', '1c-before', '>', '1c-person-375'])}
<h2>States, true size and blurred, “Name not added”, and the four brothers<span>true size and 2x</span></h2>
${row(['1d-states-1x', '1d-true-size-blur', '1d-states-2x', '1d-placeholder', '1f-brothers-before', '>', '1f-brothers-after'])}
<p class="note"><b>Round 2 (UX audit).</b> No third figure: no gender keeps the letter (1-C1). The man’s hair is a filled cap, not a line across the face (1-M1). “Name not added”: option A, a faint solid figure in the dashed ring, is the default; no gender keeps the “?” (1-m2). Release gate: the four-brothers “Open Thomas” check against today’s page (1-M2). <b>Screen readers</b> hear nothing from the avatar; “man” or “woman” is added after the name only when the row’s relation is not a gendered one, decided from the relation, not the words (“Ouseph, man. Kokkad family, about 88”; “Tony. Joy’s son, age 36”) (1-m1). <b>Defaults unless Tony says otherwise:</b> two figures plus the letter; placeholder A.</p>`);

  await sheet('item-2-households.png', `
<header>${logo}<h1>Backlog batch 1, item 2: “Not linked yet” for a whole household (round 2)</h1></header>
<p class="idea">The header keeps saying “not linked yet”; a one-line household label says who belongs together. Only for two or more people. The label is in <b>ink</b>, 16/22, weight 500, at the gutter, 24 above and 4 below: plain text, not a button or a heading. A <b>hairline from the gutter</b> starts each household; an inset one is the next person in the same household.</p>
<h2>Kunjamma alone, then the Jojy household<span>before → after, 320, 200%</span></h2>
${row(['2-before', '>', '2a-households-375', '2b-households-320', '2c-households-200'])}
<h2>Five people, long names, one person alone, a household then one person</h2>
${row(['2d-household-of-five', '2d-household-long-names', '2d-household-long-names-200', '2e-rosamma-alone', '2f-household-then-alone', '2f-household-then-alone-200'])}
<p class="note"><b>Label copy:</b> two, “Jojy and Jaya”; three, “Jojy, Jaya and Kiran”; four or more, “Jojy, Jaya and 2 more”. Names in row order. <b>Header:</b> as live, “NOT LINKED YET” with the count beside it and no dot; at 150% and over the count drops to its own line. <b>Screen readers:</b> each household of two or more is a group named by the full sentence (“Jojy, Jaya and Kiran. Not linked to the rest of the family yet.”); the visible label is hidden from the reader so it is not heard twice. <b>Default unless Tony says otherwise:</b> the label carries the names, the header carries “not linked yet”.</p>`);

  await sheet('item-3-remove-sheet.png', `
<header>${logo}<h1>Backlog batch 1, item 3: the Remove sheet says each person once (round 2)</h1></header>
<p class="idea">Nothing moves: title, black “Keep Joy”, red “Remove Joy” last. Only the body changes. Each person is named once; say who stays; names for three or fewer, else the roles; someone who moves to “Not linked yet” gets that sentence; if the family splits, say so; end by naming the act: “Removing Joy can’t be undone.”</p>
<h2>Joy with Mini, Tony and Tina; Joy with Mini only<span>before → after, and the page after 3a</span></h2>
${row(['3a-before', '>', '3a-remove-375', '3a-after', '3b-before', '>', '3b-remove-375'])}
<h2>320 and 200%, and both kinds at once</h2>
${row(['3c-remove-320', '3c-remove-200', '3d-both-320', '3d-both-200'])}
<table>
  <tr><th>Case</th><th>New body (straight apostrophes, as the app's strings)</th></tr>
  <tr><td>No husband, wife or children</td><td>This removes Joy for everyone and can't be undone.</td></tr>
  <tr><td>Three or fewer stay, and the family page stays whole</td><td>Mini, Tony and Tina stay in the tree. Removing Joy can't be undone.</td></tr>
  <tr><td>Three or fewer stay, and the page splits (3a, beta-12)</td><td>Mini, Tony and Tina stay in the tree, not linked to the rest of the family. Removing Joy can't be undone.</td></tr>
  <tr><td>One person stays</td><td>Mini stays in the tree. Removing Joy can't be undone.</td></tr>
  <tr><td>More than three stay, or one has no name</td><td>Joy's wife and 4 children stay in the tree. Removing Joy can't be undone.</td></tr>
  <tr><td>Wife or husband drops off the page</td><td>Mini stays in the Kokkad family, not linked yet. Removing Joy can't be undone.</td></tr>
  <tr><td>A parent drops off the page (removing Tina)</td><td>Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone.</td></tr>
  <tr><td>Both kinds at once</td><td>Roy stays in the tree. Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone.</td></tr>
  <tr><td>No name</td><td>This removes them for everyone and can't be undone.</td></tr>
</table>`);

  await sheet('item-4-couples.png', `
<header>${logo}<h1>Backlog batch 1, item 4: a couple both born in the same family (round 2)</h1></header>
<p class="idea">A teal thread can only join two avatars one above the other, and never crosses an avatar or text (RULES 5.5). So it depends on whether both have a parent on the page. Every person still shows once; the count does not change. Children hang under the father only.</p>
<h2>Case A: one of them has no parent on the page<span>they sit under the other, like someone who married in</span></h2>
${row(['4a-before', '>', '4a-couple-375', '4a-couple-200', '4d-children-case-a', '4f-husband-under-wife'])}
<h2>Case B: both have a parent on the page<span>no thread; two lines on both rows</span></h2>
${row(['4b-before', '>', '4b-couple-375', '4c-couple-320', '4c-couple-200', '4e-children-case-b'])}
<p class="note"><b>Case B, two lines, always:</b> “Ouseph’s son · age 59”, then “Annie’s husband”; “Mathew’s daughter · age 55”, then “Thomas’s wife”. The extra line is meta, inkMuted, no dot, 4 below, not a target (RULES 5.3). Screen reader: “Thomas. Ouseph’s son, age 59. Annie’s husband.” <b>Default unless Tony says otherwise:</b> words only, and the age stays. <b>Accepted:</b> the same tint is the only sign on the family page that Annie was born a Kokkad; her person page says so. <b>Person page:</b> no change; Thomas’s WIFE group shows Annie with the line “Wife”.</p>`);

  // Clean up PNGs that are not in this set.
  const keep = new Set(sizes.map(([f]) => f));
  for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png') && !keep.has(f)) { fs.unlinkSync(path.join(pngDir, f)); console.log('removed stale', f); }
  console.log('\nPNG');
  for (const [f, w, h] of sizes) console.log(f, w + 'x' + h);
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

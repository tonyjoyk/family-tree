#!/usr/bin/env node
// Search first when adding a relative: review wireframes for
// _bmad-output/planning-artifacts/search-first-add-relative.md (section 10, with Tony's answers in section 8).
// Renders every frame at 375 px, 2x, one PNG per frame with its caption, plus the sheets
// overview.png, find-flow.png, family-options.png and family-flows.png into png/.
// Usage: node design/wireframes/search-first/build.js
// Styles: ../../veedu/comps/veedu.css + ../beta-married-in/wire.css + ../profile-page/profile.css
//         + ../relations/relations.css + search-first.css. Page HTML goes to a temporary folder.
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, pngDir = path.join(dir, 'png'), root = path.join(dir, '../../..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-search-first-'));
fs.mkdirSync(pngDir, { recursive: true });

// ---------- kit: helpers from the married-in kit and the person-page kit (as relations/build.js) ----------
const kitSrc = fs.readFileSync(path.join(dir, '../beta-married-in/build.js'), 'utf8');
const kitStart = kitSrc.indexOf('const I = {'), kitEnd = kitSrc.indexOf('const screens = [];');
const proSrc = fs.readFileSync(path.join(dir, '../profile-page/build.js'), 'utf8');
const proStart = proSrc.indexOf('I.cake ='), proEnd = proSrc.indexOf('const joyRelatives');
if (kitStart < 0 || kitEnd < kitStart) throw new Error('married-in kit changed: helper block not found');
if (proStart < 0 || proEnd < proStart) throw new Error('person-page kit changed: helper block not found');
const { I, ic, mark, status, topbar, tabs, av, group, trail, field, birthday, gender, crow, shead,
  mem, topbarEdit, trailBig, detail, details, frow } = new Function(
  kitSrc.slice(kitStart, kitEnd) + proSrc.slice(proStart, proEnd) +
  '\nreturn { I, ic, mark, status, topbar, tabs, av, group, trail, field, birthday, gender, crow, shead, mem, topbarEdit, trailBig, detail, details, frow };')();

// ---------- parts ----------
const CHEV = ic('chev', 'chev');
const CH = 'Chem&shy;pa&shy;ka&shy;mattom'; // breaks between syllables in stepped rows (RULES 5.5)
const lvA = (o) => `${o.id ? ` id="${o.id}"` : ''}${o.lv != null ? ` style="--lv:${o.lv}"` : ''}`;
// Person row: avatar, name (+ In memory), one second line, chevron. o: lv, id, spouse, tap, mem.
const P = (name, rel, tint, o = {}) => `<div${lvA(o)} class="prow${o.spouse ? ' spouse' : ''}${o.tap ? ' tapme' : ''}">${av(name, tint)}<div class="txt"><div class="nm">${name}${o.mem ? mem : ''}</div>${rel ? `<div class="rel">${rel}</div>` : ''}</div>${CHEV}</div>`;
// Add row (RULES 5.4): the person row with a plus on `surface`.
const A = (title, line = '', o = {}) => `<div${lvA(o)} class="prow${o.tap ? ' tapme' : ''}"><div class="av plus">${ic('plus')}</div><div class="txt"><div class="nm">${title}</div>${line ? `<div class="rel">${line}</div>` : ''}</div>${CHEV}</div>`;
// Quiet line add row (relations-kit .ladd, text in inkMuted), with an optional second line.
const L = (text, lv, o = {}) => `<div${lvA({ ...o, lv })} class="ladd q${o.tap ? ' tapme' : ''}"><div class="pc">${ic('plus')}</div><div class="t">${text}${o.sub ? `<small>${o.sub}</small>` : ''}</div></div>`;
const TL = (from, to) => `<div class="tl" data-from="${from}" data-to="${to}"></div>`;
const rows = (...r) => `<div class="rows">${r.join('')}</div>`;
const thread = (inner) => `<div class="rows thread">${inner}</div>`;
const flat = (inner) => `<div class="rows flat">${inner}</div>`;
const okU = (t, undo, tap) => `<div class="statusline ok" role="status">${ic('check')}<span class="st">${t}</span>${undo ? `<a class="undo${tap ? ' tapme' : ''}">Undo</a>` : ''}</div>`;
const q = (s) => `“${s}”`;

// A drawn keyboard (not part of the UI): iPhone size, 291 high with the home area.
const keys = (s, cls = '') => [...s].map((c) => `<div class="k ${cls}">${c}</div>`).join('');
const KB = `<div class="kb" aria-hidden="true">
  <div class="kr">${keys('QWERTYUIOP')}</div>
  <div class="kr">${keys('ASDFGHJKL')}</div>
  <div class="kr"><div class="k g w42">⇧</div>${keys('ZXCVBNM')}<div class="k g w42">⌫</div></div>
  <div class="kr"><div class="k g w88">123</div><div class="k sp">space</div><div class="k g w88">search</div></div>
  <div class="kh"></div></div>`;

// ---------- the find screen ----------
// o: over (overline), title, typed, unfocused, header, hint, msg, list[], add (label), addTap,
//    place: 'pin' (held above the keyboard, the pick) | 'first' (under the field) | 'list' (last row, not pinned), kb.
const find = (o) => {
  const place = o.place || 'pin';
  const addR = A(o.add || 'Add a new person', '', { tap: o.addTap, id: 'addrow' });
  const fld = o.unfocused
    ? `<div class="search fx" id="fld">${ic('search')}<span class="tx">${o.typed || '<span class="phd">Type a name</span>'}</span></div>`
    : `<div class="search fx on" id="fld">${ic('search')}<span class="tx">${o.typed ? `${o.typed}<i class="caret"></i>` : '<i class="caret"></i><span class="phd">Type a name</span>'}</span></div>`;
  return `${status}${topbar('back')}
<div class="body vs fbody">
  ${o.over ? `<p class="meta ovl">${o.over}</p>` : '<div style="height:12px"></div>'}
  <h1 class="title">${o.title}</h1>
  ${fld}
  ${place === 'first' ? `<div style="margin-top:8px">${rows(addR)}</div>` : ''}
  ${o.header ? group(o.header) : ''}
  ${o.hint ? `<p class="p hintline">${o.hint}</p>` : ''}
  ${o.msg ? `<p class="p msg">${o.msg}</p>` : ''}
  ${o.list && o.list.length ? rows(...o.list) : ''}
  ${place === 'list' ? rows(addR) : ''}
</div>
${place === 'pin' ? `<div class="pin">${addR}</div>` : ''}
${o.kb === false ? '<div class="home-ind"></div>' : KB}`;
};

// A bottom sheet over a page: title with a visible Close, sentences, then buttons or choice rows.
const sheetH = (o) => `<div class="scrim"></div>
<div class="sheet">
  <div class="handle"></div>
  ${shead(o.title)}
  ${o.sents ? `<div class="sents">${o.sents.map((s) => `<p class="p">${s}</p>`).join('')}</div>` : ''}
  ${o.btns ? `<div class="stack" style="margin-top:24px">${o.btns.join('')}</div>` : ''}
  ${o.choices ? `<div class="crows" style="margin-top:8px">${o.choices.join('')}</div>` : ''}
</div><div class="home-ind abs"></div>`;
const btn2 = (t) => `<div class="btn secondary">${t}</div>`;

// ---------- person pages ----------
const personPage = (o) => {
  const fams = o.fams || frow('Kokkad family', 'Born in this family', 'mint') + frow('Chempakamattom family', 'Also in this family', 'blue');
  const h = `${status}${topbarEdit(o.who)}${o.ok ? okU(o.ok, o.undo, o.undoTap) : ''}
<div class="body vs end24">
  ${o.big ? trailBig(o.who) : trail('Kokkad family', o.who)}
  <div class="ident">${av(o.who, 'mint', 'lg')}
    <div class="who"><h1 class="display">${o.who}</h1>${o.rl ? `<p class="rl">${o.rl}</p>` : ''}<p class="meta fm">Kokkad family</p></div></div>
  ${details(detail('cake', 'Birthday', o.bday))}
  ${o.rel}
  ${group('Families')}${rows(fams)}
</div>${tabs()}`;
  return o.big ? h.replace(/Chempakamattom/g, 'Chempaka&shy;mattom') : h;
};
const ADD_REL = A('Add a relative', 'Father, mother, wife, child, brother or sister', { id: 'addrel' });
const addsep = '<div class="addsep"></div>';
// Joy's page. s: 'before' (frame 01) | 'after' (Jojy linked, father not named) | 'q' (frame 16 background)
const joyRel = (s, tap) => {
  const parents = s === 'before' ? rows(A('Add Joy’s father or mother'))
    : s === 'after' ? rows(A('Add Joy’s father', 'Name not added yet. Also the father of Jojy.'), A('Add Joy’s mother'))
      : rows(P('Ouseph', 'Father · about 88', 'mint'), P('Mariakutty', 'Mother', 'slate', { mem: true }));
  const sibs = s === 'before' ? rows(A('Add a brother or sister', 'You don’t need their father’s name.', { tap, id: 'addsib' }))
    : s === 'after' ? rows(P('Jojy', 'Brother', 'mint', { id: 'jojyrow' }), A('Add a brother or sister'))
      : rows(P('Lissy', 'Elder sister · age 66', 'mint'), P('Jojy', 'Brother', 'mint'), A('Add a brother or sister'));
  return `${group('Parents')}${parents}${group('Wife')}${rows(P('Mini', 'Wife · from the Chempakamattom family', 'blue'))}
${group('Children')}${rows(P('Tony', 'Son · age 36', 'mint'), P('Tina', 'Daughter · age 33', 'mint'), A('Add a son or daughter'))}
${group('Brothers and sisters')}${sibs}${addsep}${rows(ADD_REL)}`;
};
const joyPage = (s, o = {}) => personPage({ who: 'Joy', bday: '14 August 1964 · age 62', rel: joyRel(s, o.tap), ...o });
const OK_JOJY = 'Linked Jojy as Joy’s brother. Their father’s name isn’t added yet.';
const OK_THOMAS = 'Linked Ouseph as Thomas’s father. Mariakutty is his mother; Joy and Jojy are his brothers.';
const thomasPage = (o = {}) => personPage({
  who: 'Thomas', rl: 'Ouseph’s son', bday: '1967 · age 59', fams: frow('Kokkad family', 'Born in this family', 'mint'),
  rel: `${group('Parents')}${rows(P('Ouseph', 'Father · about 88', 'mint', { id: 'tpar' }), P('Mariakutty', 'Mother', 'slate', { mem: true }))}
${group('Wife')}${rows(A('Add Thomas’s wife'))}${group('Children')}${rows(A('Add a son or daughter'))}
${group('Brothers and sisters')}${rows(P('Joy', 'Elder brother · age 62', 'mint', { id: 'tsib' }), P('Jojy', 'Brother', 'mint'), A('Add a brother or sister'))}${addsep}${rows(ADD_REL)}`, ...o,
});

// ---------- the form ----------
const form = (o) => `${status}${topbar('back')}
<div class="body">
  <p class="meta ovl">${o.over}</p>
  <h1 class="title">${o.title}</h1>
  <div class="note">${ic('check')}<span>${o.sentence}</span></div>
  ${o.empty ? field('Name the family uses', '<span style="display:flex;align-items:center"><i class="caret" style="display:inline-block;width:2px;height:24px;background:var(--focus)"></i></span>', { top: 20, hint: 'The name everyone calls them, like Joy or Annu.', focus: true })
    : field('Name the family uses', o.name, { top: 20, hint: 'The name everyone calls them, like Joy or Annu.' })}
  ${gender(o.g)}
  ${field('Family they were born in', 'Kokkad family', { select: true })}
  ${birthday}
</div>
<div class="dock line"><div class="btn primary${o.saveTap ? ' tapme' : ''}">Save</div></div><div class="home-ind"></div>`;

// ---------- the family page ----------
// The sample Kokkad family (frame 4a's eight children): 15 people, one line headed by Ouseph.
// o.add: true for option 1's in-place rows; o.tina: 'line' (on Joy's line) | 'unlinked' (under Not linked yet).
const kokkad = (o = {}) => {
  const a = o.add, m = o.marks || {}, f = o.flat, lv = (n) => (f ? 0 : n);
  const r = [];
  if (a || o.ghost) r.push(L('Add Ouseph’s father or mother', 0, { id: 'ghost', tap: m.ghost }));
  r.push(P('Ouseph', 'Kokkad family · about 88', 'mint', { lv: 0, id: 'ou' }));
  r.push(P('Mariakutty', 'Ouseph’s wife', 'slate', { mem: true, spouse: true, lv: 0, id: 'mk' }));
  r.push(P('Baby', 'Ouseph’s son · age 68', 'mint', { lv: lv(1) }));
  r.push(P('Lissy', 'Ouseph’s daughter · age 66', 'mint', { lv: lv(1) }));
  r.push(P('Jojy', 'Ouseph’s son · age 64', 'mint', { lv: lv(1) }));
  r.push(P('Jaya', 'Jojy’s wife', 'slate', { spouse: true, lv: lv(1), id: 'jaya' }));
  r.push(P('Kiran', 'Jojy’s son · age 34', 'mint', { lv: lv(2), id: 'kiran' }));
  if (a) r.push(L('Add a son or daughter of Jojy', lv(2), { id: 'aj' }));
  r.push(P('Joy', 'Ouseph’s son · age 62', 'mint', { lv: lv(1), id: 'joy' }));
  r.push(P('Mini', `Joy’s wife · from the ${CH} family`, 'blue', { spouse: true, lv: lv(1), id: 'mini' }));
  r.push(P('Tony', 'Joy’s son · age 36', 'mint', { lv: lv(2), id: 'tony' }));
  if (o.tina !== 'unlinked') r.push(P('Tina', 'Joy’s daughter · age 33', 'mint', { lv: lv(2), id: 'tina' }));
  if (a) r.push(L('Add a son or daughter of Joy', lv(2), { id: 'ajoy', tap: m.joy }));
  r.push(P('Thomas', 'Ouseph’s son · age 59', 'mint', { lv: lv(1) }));
  r.push(P('Annie', 'Ouseph’s daughter · age 57', 'mint', { lv: lv(1) }));
  r.push(P('Babu', 'Ouseph’s son · age 55', 'mint', { lv: lv(1) }));
  r.push(P('Molly', 'Ouseph’s daughter · age 52', 'mint', { lv: lv(1), id: 'molly' }));
  if (a || o.ghost) r.push(L('Add a son or daughter of Ouseph', lv(1), { id: 'ao', sub: 'A brother or sister of Joy, Jojy and the others' }));
  if (a) r.push(L('Add a brother or sister of Ouseph', 0, { id: 'aos' }));
  if (f) return flat(r.join(''));
  const lines = [TL('mk', (a || o.ghost) ? 'ao' : 'molly'), TL('jaya', a ? 'aj' : 'kiran'), TL('mini', a ? 'ajoy' : (o.tina === 'unlinked' ? 'tony' : 'tina'))];
  return thread(r.join('') + lines.join(''));
};
// Option 3, mode on: every usual open place as a quiet row (no wife or husband places: Tony, 27 Dec 2026).
const kokkadMode = () => thread(`
  ${L('Add Ouseph’s father or mother', 0)}
  ${P('Ouseph', 'Kokkad family · about 88', 'mint', { lv: 0 })}
  ${P('Mariakutty', 'Ouseph’s wife', 'slate', { mem: true, spouse: true, lv: 0, id: 'mk' })}
  ${P('Baby', 'Ouseph’s son · age 68', 'mint', { lv: 1 })}${L('Add a son or daughter of Baby', 2)}
  ${P('Lissy', 'Ouseph’s daughter · age 66', 'mint', { lv: 1 })}${L('Add a son or daughter of Lissy', 2)}
  ${P('Jojy', 'Ouseph’s son · age 64', 'mint', { lv: 1 })}
  ${P('Jaya', 'Jojy’s wife', 'slate', { spouse: true, lv: 1, id: 'jaya' })}
  ${P('Kiran', 'Jojy’s son · age 34', 'mint', { lv: 2 })}${L('Add a son or daughter of Kiran', 3)}
  ${L('Add a son or daughter of Jojy', 2, { id: 'aj' })}
  ${P('Joy', 'Ouseph’s son · age 62', 'mint', { lv: 1 })}
  ${P('Mini', `Joy’s wife · from the ${CH} family`, 'blue', { spouse: true, lv: 1, id: 'mini' })}
  ${P('Tony', 'Joy’s son · age 36', 'mint', { lv: 2 })}${L('Add a son or daughter of Tony', 3)}
  ${P('Tina', 'Joy’s daughter · age 33', 'mint', { lv: 2 })}${L('Add a son or daughter of Tina', 3)}
  ${L('Add a son or daughter of Joy', 2, { id: 'ajoy' })}
  ${P('Thomas', 'Ouseph’s son · age 59', 'mint', { lv: 1 })}${L('Add a son or daughter of Thomas', 2)}
  ${P('Annie', 'Ouseph’s daughter · age 57', 'mint', { lv: 1 })}${L('Add a son or daughter of Annie', 2)}
  ${P('Babu', 'Ouseph’s son · age 55', 'mint', { lv: 1 })}${L('Add a son or daughter of Babu', 2)}
  ${P('Molly', 'Ouseph’s daughter · age 52', 'mint', { lv: 1 })}${L('Add a son or daughter of Molly', 2)}
  ${L('Add a son or daughter of Ouseph', 1, { id: 'ao' })}
  ${L('Add a brother or sister of Ouseph', 0)}
  ${TL('mk', 'ao')}${TL('jaya', 'aj')}${TL('mini', 'ajoy')}`);

const FOOT_ROW = (tap) => `${addsep}${rows(A('Add someone to this family', '', { id: 'foot', tap }))}`;
const FOOT_BTN = `<div class="btn primary" style="margin-top:20px">${ic('plus')}Add someone to this family</div>`;
// o: ok, undo, count, under (after the count line), rows, notLinked, foot, title
const famPage = (o) => `${status}${topbar('back')}${o.ok ? okU(o.ok, o.undo) : ''}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">${o.title || 'Kokkad family'}</h1>
  <p class="meta" style="margin-top:4px">${o.count || '15 people'} · <a>Rename</a></p>
  ${o.under || ''}
  ${group('Eldest first')}
  ${o.hint ? `<p class="meta" style="margin-top:8px">${o.hint}</p>` : ''}
  ${o.rows}
  ${o.notLinked || ''}
  ${o.foot}
</div>${tabs()}`;

// ---------- frames ----------
const frames = [];
// id, part ('find' | 'fam' | 'over'), label, caption, html; o.long, o.big, o.scroll (element id or 'end'), o.at, o.coveredOk.
const add = (id, part, label, caption, html, o = {}) => frames.push({ id, part, label, caption, html, ...o });

// The find flow
const SUG_JOJY = P('Jojy', 'Kokkad family · not linked yet', 'mint', { id: 'sjojy' });
const SUG_THOMAS = P('Thomas', 'Kokkad family · age 59', 'mint');
const findJoy = (o = {}) => find({ over: 'Add to Joy’s family', title: 'Joy’s brother or sister', ...o });

add('01-joy-page', 'find', 'Joy’s page', 'The approved person page. Tap “Add a brother or sister”.', joyPage('before', { tap: true }), { long: true });
add('02-find-before-typing', 'find', 'Find screen, before typing',
  'Opens with the cursor in the field and the keyboard up. IS IT ONE OF THESE? lists the best guesses, each with its reason. “Add a new person” sits just above the keyboard. Tapping Jojy links him at once.',
  findJoy({ header: 'Is it one of these?', list: [P('Jojy', 'Kokkad family · not linked yet', 'mint', { tap: true }), SUG_THOMAS] }));
add('03-find-scrolled', 'find', 'Find screen, scrolled',
  'As soon as you scroll, the keyboard closes (Tony). Up to five guesses show, and “Add a new person” is the last row of the list.',
  findJoy({ unfocused: true, header: 'Is it one of these?', place: 'list', kb: false,
    list: [SUG_JOJY, SUG_THOMAS, P('Lissy', 'Kokkad family · age 66', 'mint'), P('Annie', 'Kokkad family · age 57', 'mint'), P('Baby', 'Kokkad family · age 68', 'mint')] }));
add('04-find-typing', 'find', 'Find screen, typing “tho”',
  'Typing searches the whole tree (IN THE TREE). People who fit come first. Someone who can’t be linked is still listed, lower, with the reason on their second line.',
  findJoy({ typed: 'tho', header: 'In the tree', add: `Add ${q('Tho')} as a new person`,
    list: [SUG_THOMAS, P('Thomas', 'Joy’s grandson, so not his brother', 'mint')] }));
add('05-linked-status', 'find', 'Back on Joy’s page, linked',
  'No confirmation sheet (Tony): tapping Jojy linked him and brought you back. The status line says the link and what came with it. “Undo” is our proposal, because there is no sheet to catch a wrong tap.',
  joyPage('after', { ok: OK_JOJY, undo: true }), { long: true });
add('06-linked-knock-on', 'find', 'Knock-on links, said in words',
  'Scenario B from Thomas’s page: Ouseph tapped as father. Mariakutty, his only wife, becomes the mother without asking (Tony), and Joy and Jojy become brothers. All of it is in the status line. Undo: our proposal.',
  thomasPage({ ok: OK_THOMAS, undo: true }), { long: true });
add('07-cannot-link', 'find', 'Someone who can’t be linked',
  'The one sheet left, for a tap that would make a loop. Nothing changes; no black button. Nothing else is ever refused: a second mother or wife can always be added. Title and sentence are our wording; the plan gives none.',
  findJoy({ typed: 'tho', unfocused: true, header: 'In the tree', add: `Add ${q('Tho')} as a new person`, kb: false,
    list: [SUG_THOMAS, P('Thomas', 'Joy’s grandson, so not his brother', 'mint')] }) +
  sheetH({ title: 'Thomas can’t be linked as Joy’s brother', sents: ['Thomas is Joy’s grandson, so he can’t also be his brother.'], btns: [btn2('Open Thomas’s page'), btn2('Choose someone else')] }));
add('08-find-no-guess', 'find', 'No good guess',
  'People are in the tree but none is a likely husband for Tina. No header and no weak guesses: one hint, then the add row.',
  find({ over: 'Add to Tina’s family', title: 'Tina’s husband', hint: 'Type a name to see if they are already in the tree.' }));
add('09-find-not-found', 'find', 'Name not found',
  'The typed name finds no one. The add row carries the name.',
  findJoy({ typed: 'Jojy', msg: `No one called ${q('Jojy')} yet.`, add: `Add ${q('Jojy')} as a new person`, addTap: true }));
add('10-form-name-carried', 'find', 'The form, name carried over',
  'Today’s form, with the name already filled in and the sentence under the title. No yellow “Already in the tree?” panel: you just looked.',
  form({ over: 'Add to Joy’s family', title: 'Joy’s brother or sister', sentence: 'Jojy will be Joy’s brother. You can add their father’s name later.', name: 'Jojy', g: 'm' }), { long: true });
add('11-empty-tree-form', 'find', 'Empty tree: straight to the form',
  'Joy is the only person in the tree, so nobody could be his brother. The find screen is skipped and the form opens, as today.',
  form({ over: 'Add to Joy’s family', title: 'Joy’s brother or sister', sentence: 'This person will be Joy’s brother or sister.', empty: true, g: '' }), { long: true });
add('12-find-mother', 'find', 'Mother from another family',
  'Scenario C from Tony’s page. Mini comes first because of how she is linked to Joy, not because of a family name.',
  find({ over: 'Add to Tony’s family', title: 'Tony’s mother', header: 'Is it one of these?', list: [P('Mini', 'Joy’s wife · from the Chempakamattom family', 'blue', { tap: true })] }));
add('13-find-200', 'find', 'Find screen at 200% text',
  'Rows wrap and one guess shows above the keyboard. The add row is not pinned: it is the last row of the list, under the keyboard until you scroll, which closes the keyboard.',
  findJoy({ header: 'Is it one of these?', place: 'list', list: [SUG_JOJY, SUG_THOMAS] }), { big: true, coveredOk: true, scroll: 'fld', at: 8 });
add('14-linked-200', 'find', 'Status line at 200% text',
  'The status line wraps; “Undo” (our proposal) stays a 48 px target beside it.',
  joyPage('after', { ok: OK_JOJY, undo: true, big: true }), { long: true, big: true });
add('15a-place-pinned', 'find', 'A. Held above the keyboard (the pick)',
  'Always in view, always in the same place, still the last row.',
  findJoy({ header: 'Is it one of these?', list: [SUG_JOJY, SUG_THOMAS] }));
add('15b-place-first', 'find', 'B. First, under the field',
  'Simple, but “make a new one” comes before “look first”. Breaks RULES 5.4. Not recommended.',
  findJoy({ header: 'Is it one of these?', place: 'first', list: [SUG_JOJY, SUG_THOMAS] }));
add('15c-place-last', 'find', 'C. Last row, not pinned',
  'With three guesses the add row is under the keyboard and cannot be seen. Used only as the fall-back (200% text, short screens).',
  findJoy({ header: 'Is it one of these?', place: 'list', list: [SUG_JOJY, SUG_THOMAS, P('Lissy', 'Kokkad family · age 66', 'mint')] }), { coveredOk: true });
add('16-one-more-question', 'find', 'Phase 2: one more question',
  'After a link, one question for what is only likely. Nothing changes unless “Yes”. Close or “Not sure” leaves it for later.',
  joyPage('q', { ok: 'Linked Jojy as Joy’s brother. Ouseph, Jojy’s father, is Joy’s father too.', undo: true }) +
  sheetH({ title: 'Is Ouseph also Lissy’s father?', choices: [crow('Yes, Ouseph is Lissy’s father', ''), crow('No', ''), crow('Not sure', '')] }), { tabbed: true });

// The family page
const F1_ROWS = () => kokkad({ add: true });
add('F0-today', 'fam', 'Family page today',
  'The before. Thread lines and the black “Add someone to this family”, which opens an empty form with no relation. Nothing shows where a relative can go.',
  famPage({ rows: kokkad(), foot: FOOT_BTN }), { long: true });
add('F1a-option1', 'fam', 'Option 1: quiet rows in place (recommended)',
  'Five quiet rows, each where the new person would appear: a parent above Ouseph, a child at the end of each parent’s line, a brother or sister under the head. The black button becomes the last row. 15 rows today; 20 here plus the foot row.',
  famPage({ rows: F1_ROWS(), foot: FOOT_ROW() }), { long: true });
add('F1b-option1-200', 'fam', 'Option 1 at 200% text',
  'No steps and no lines: one flat list. Each add row comes after the people it belongs to and names the person, so it still reads.',
  famPage({ rows: kokkad({ add: true, flat: true }), foot: FOOT_ROW() }).replace(/Chem&shy;pa&shy;ka&shy;mattom/g, 'Chempaka&shy;mattom'), { long: true, big: true });
add('F1c-option1-small', 'fam', 'Option 1, a small family',
  'Joy and Mini only: no lines, so no line rows. Only the parent row above Joy and the foot row.',
  famPage({ count: '2 people', rows: thread(`${L('Add Joy’s father or mother', 0)}${P('Joy', 'Kokkad family · age 62', 'mint', { lv: 0 })}${P('Mini', `Joy’s wife · from the ${CH} family`, 'blue', { spouse: true, lv: 0 })}`), foot: FOOT_ROW() }), { long: true });
add('F2a-option2', 'fam', 'Option 2: edges only (calmer)',
  'Two rows: a parent above Ouseph and one row closing the top line. One hint sends you to a person for the rest. Joy’s child is not on this page.',
  famPage({ rows: kokkad({ ghost: true }), hint: 'Tap a person to add their relatives.', foot: FOOT_ROW() }), { long: true });
add('F3a-option3-off', 'fam', 'Option 3: a mode, off',
  'Today’s page with one link, “Add relatives”, under the title.',
  famPage({ rows: kokkad(), under: '<a class="morelink">Add relatives</a>', foot: FOOT_BTN }), { long: true });
add('F3b-option3-on', 'fam', 'Option 3: the mode, on',
  'Every usual open place as a row: 15 rows become 29. Only parent, child and brother or sister places; never a wife or husband. Shown so the cost is visible.',
  famPage({ rows: kokkadMode(), under: '<div class="modebar"><span>Tap a place to add someone.</span><a class="done">Done</a></div>', foot: FOOT_BTN }), { long: true });

// From the family page into the flow (option 1)
const F4_NOTLINKED = `${group('Not linked yet', '1 person')}<p class="meta" style="margin-top:8px">Tap a person to link them to this family.</p>${rows(P('Tina', 'Kokkad family · age 33', 'mint'))}`;
add('F4a-family-tap', 'flow', 'Family page: tap the row on Joy’s line',
  'Tina is in the family but not linked yet. Tap “Add a son or daughter of Joy” at the end of Joy’s line.',
  famPage({ rows: kokkad({ add: true, tina: 'unlinked', marks: { joy: true } }), notLinked: F4_NOTLINKED, foot: FOOT_ROW() }), { scroll: 'joy', tabbed: true });
add('F4b-find', 'flow', 'The same find screen',
  'Same screen and ranking as from Joy’s page. Tina is the first guess. One tap links her.',
  find({ over: 'Add to Joy’s family', title: 'Joy’s son or daughter', header: 'Is it one of these?', list: [P('Tina', 'Kokkad family · not linked yet · age 33', 'mint', { tap: true })] }));
add('F4c-family-after', 'flow', 'Back on the family page',
  'Tina is on Joy’s line and the status line says so, with Mini as her mother. Undo: our proposal.',
  famPage({ ok: 'Linked Tina as Joy’s daughter. Mini is her mother.', undo: true, rows: kokkad({ add: true }), foot: FOOT_ROW() }), { scroll: 'joy', tabbed: true });
add('F5a-family-tap-parent', 'flow', 'Growing upward: tap above the head',
  'Tap “Add Ouseph’s father or mother”, the quiet row above the eldest person.',
  famPage({ rows: kokkad({ add: true, marks: { ghost: true } }), foot: FOOT_ROW() }), { tabbed: true });
add('F5b-find', 'flow', 'Nobody to suggest, a name typed',
  'No one in the tree fits as Ouseph’s father, so there are no guesses. The typed name goes to the form.',
  find({ over: 'Add to Ouseph’s family', title: 'Ouseph’s father or mother', typed: 'Appachan', msg: `No one called ${q('Appachan')} yet.`, add: `Add ${q('Appachan')} as a new person`, addTap: true }));
add('F5c-form', 'flow', 'The form',
  'Name carried over, Man chosen, the sentence under the title.',
  form({ over: 'Add to Ouseph’s family', title: 'Ouseph’s father or mother', sentence: 'Appachan will be Ouseph’s father.', name: 'Appachan', g: 'm', saveTap: true }), { long: true });
add('F5d-family-after', 'flow', 'The new father heads the line',
  'Appachan heads the page and Ouseph steps in under him. The quiet parent row moves up above Appachan.',
  famPage({ ok: 'Added Appachan as Ouseph’s father.', count: '16 people', rows: thread(`
    ${L('Add Appachan’s father or mother', 0)}
    ${P('Appachan', 'Kokkad family', 'mint', { lv: 0, id: 'ap' })}
    ${P('Ouseph', 'Appachan’s son · about 88', 'mint', { lv: 1, id: 'ou2' })}
    ${P('Mariakutty', 'Ouseph’s wife', 'slate', { mem: true, spouse: true, lv: 1, id: 'mk2' })}
    ${P('Baby', 'Ouseph’s son · age 68', 'mint', { lv: 2 })}
    ${P('Lissy', 'Ouseph’s daughter · age 66', 'mint', { lv: 2 })}
    ${P('Jojy', 'Ouseph’s son · age 64', 'mint', { lv: 2 })}
    ${P('Jaya', 'Jojy’s wife', 'slate', { spouse: true, lv: 2, id: 'jaya2' })}
    ${P('Kiran', 'Jojy’s son · age 34', 'mint', { lv: 3 })}
    ${L('Add a son or daughter of Jojy', 3, { id: 'aj2' })}
    ${P('Joy', 'Ouseph’s son · age 62', 'mint', { lv: 2 })}
    ${P('Mini', `Joy’s wife · from the ${CH} family`, 'blue', { spouse: true, lv: 2, id: 'mini2' })}
    ${P('Tony', 'Joy’s son · age 36', 'mint', { lv: 3 })}
    ${P('Tina', 'Joy’s daughter · age 33', 'mint', { lv: 3 })}
    ${L('Add a son or daughter of Joy', 3, { id: 'ajoy2' })}
    ${P('Thomas', 'Ouseph’s son · age 59', 'mint', { lv: 2 })}
    ${P('Annie', 'Ouseph’s daughter · age 57', 'mint', { lv: 2 })}
    ${P('Babu', 'Ouseph’s son · age 55', 'mint', { lv: 2 })}
    ${P('Molly', 'Ouseph’s daughter · age 52', 'mint', { lv: 2 })}
    ${L('Add a son or daughter of Ouseph', 2, { id: 'ao2', sub: 'A brother or sister of Joy, Jojy and the others' })}
    ${L('Add a son or daughter of Appachan', 1, { id: 'aap', sub: 'A brother or sister of Ouseph' })}
    ${TL('ap', 'aap')}${TL('mk2', 'ao2')}${TL('jaya2', 'aj2')}${TL('mini2', 'ajoy2')}`), foot: FOOT_ROW() }), { tabbed: true });
add('F6a-foot-row', 'flow', 'Phase 2: the foot row, person first',
  '“Add someone to this family” is a plain add row, the last on the page. It is for everything the lines don’t show, like a wife.',
  famPage({ rows: F1_ROWS(), foot: FOOT_ROW(true) }), { scroll: 'end', tabbed: true });
add('F6b-find', 'flow', 'Find first, no relation yet',
  'Same find screen with only the family. Mini is already in the tree, in her own family.',
  find({ title: 'Add to the Kokkad family', typed: 'Mini', header: 'In the tree', add: `Add ${q('Mini')} as a new person`, list: [P('Mini', 'Chempakamattom family', 'blue', { tap: true })] }));
add('F6c-how', 'flow', '“How is Mini part of the Kokkad family?”',
  'The married-in screen, with one more answer: “She is someone’s sister”.',
  `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:20px">How is Mini part of the Kokkad family?</h1>
  <p class="p" style="margin-top:8px;color:var(--muted)">Mini is from the Chempakamattom family.</p>
  ${group('Link her to someone')}
  <div class="crows">
    ${crow('She is someone’s wife', 'Choose her husband', true)}
    ${crow('She is someone’s mother', 'Choose her son or daughter')}
    ${crow('She is someone’s daughter', 'Choose her father or mother')}
    ${crow('She is someone’s sister', 'Choose her brother or sister')}
  </div>
  ${group('Or')}
  <div class="crows">
    ${crow('Not now', 'She stays in the Kokkad family. Link her later.')}
    ${crow('She is not in the Kokkad family', 'Keep her only in the Chempakamattom family')}
  </div>
</div><div class="home-ind abs"></div>`);
add('F6d-husband', 'flow', '“Who is Mini’s husband?”, likely first',
  'The picker now ranks: Joy first, with his reason, not just the eldest first. Tapping links at once.',
  `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Who is Mini’s husband?</h1>
  ${group('Kokkad family', 'men with no wife added')}
  ${rows(P('Joy', 'Father of Tony and Tina · age 62', 'mint', { tap: true }), P('Baby', 'Ouseph’s son · age 68', 'mint'), P('Thomas', 'Ouseph’s son · age 59', 'mint'), P('Babu', 'Ouseph’s son · age 55', 'mint'), A('Add her husband', 'He is not in the tree yet.'))}
</div><div class="home-ind abs"></div>`);

// Overview-only crops (fixed height, scrolled to the part that matters)
add('o-01', 'over', '', '', joyPage('before', { tap: true }), { scroll: 'g:children', tabbed: true });
add('o-05', 'over', '', '', joyPage('after', { ok: OK_JOJY, undo: true }), { scroll: 'g:children', tabbed: true });
add('o-06', 'over', '', '', thomasPage({ ok: OK_THOMAS, undo: true }), { scroll: 'g:parents', tabbed: true });
add('o-F0', 'over', '', '', famPage({ rows: kokkad(), foot: FOOT_BTN }), { tabbed: true });
add('o-F1a', 'over', '', '', famPage({ rows: F1_ROWS(), foot: FOOT_ROW() }), { scroll: 'kiran', tabbed: true });
add('o-F2a', 'over', '', '', famPage({ rows: kokkad({ ghost: true }), hint: 'Tap a person to add their relatives.', foot: FOOT_ROW() }), { tabbed: true });
add('o-F3b', 'over', '', '', famPage({ rows: kokkadMode(), under: '<div class="modebar"><span>Tap a place to add someone.</span><a class="done">Done</a></div>', foot: FOOT_BTN }), { tabbed: true });

// Crops used on the sheets in place of two very long frames (the full frames stay as their own PNGs).
add('c-14-linked-200', 'over', '', '', joyPage('after', { ok: OK_JOJY, undo: true, big: true }), { big: true, tabbed: true });
add('c-F1b-option1-200', 'over', '', '', famPage({ rows: kokkad({ add: true, flat: true }), foot: FOOT_ROW() }).replace(/Chem&shy;pa&shy;ka&shy;mattom/g, 'Chempaka&shy;mattom'), { big: true, tabbed: true, scroll: 'kiran' });

// ---------- page files ----------
const css = ['design/veedu/comps/veedu.css', 'design/wireframes/beta-married-in/wire.css', 'design/wireframes/profile-page/profile.css',
  'design/wireframes/relations/relations.css', 'design/wireframes/search-first/search-first.css']
  .map((f) => `<link rel="stylesheet" href="file://${path.join(root, f)}">`).join('');
// Draws each parent line from 8 below its head's (or wife's) avatar to level with the middle of the last row on it.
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
<body><main class="frame${f.long ? ' long' : ''}${f.tabbed ? ' tabbed' : ''}"${f.big ? ' style="--k:2"' : ''}>
${f.html}
</main><script>${drawLines.toString()}</script></body></html>
`);

// ---------- render ----------
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  let warnings = 0;
  for (const f of frames) {
    writePage(f);
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const res = await p.evaluate((f) => {
      drawLines();
      const vs = document.querySelector('.frame:not(.long) .body.vs');
      if (vs && f.scroll) {
        if (f.scroll === 'end') vs.scrollTop = vs.scrollHeight;
        else {
          // 'g:children' = the group header that starts with that word; else an element id. Snapped to the top of the body.
          const el = f.scroll.startsWith('g:') ? [...document.querySelectorAll('.group')].find((g) => g.textContent.trim().toLowerCase().startsWith(f.scroll.slice(2)))
            : document.getElementById(f.scroll);
          vs.scrollTop += el.getBoundingClientRect().top - vs.getBoundingClientRect().top - (f.at ?? (f.scroll.startsWith('g:') ? 16 : 0));
        }
      }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), out = [];
      const vis = (q, el) => { // inside the frame and inside its scrolling body, if any
        const s = el.closest('.body.vs'); const c = s && !fr.classList.contains('long') ? s.getBoundingClientRect() : r;
        return q.bottom > Math.max(r.top, c.top) + 1 && q.top < Math.min(r.bottom, c.bottom) - 1;
      };
      for (const e of fr.querySelectorAll('*')) {
        const q = e.getBoundingClientRect();
        if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) out.push('wide: ' + (e.className.baseVal ?? e.className) + ' ' + (e.textContent || '').trim().slice(0, 30));
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden' && !e.classList.contains('frame')) out.push('clipped: ' + e.className);
      }
      // Targets: rows 48+, buttons 56, links 48 with their invisible tap area.
      for (const e of fr.querySelectorAll('.prow,.ladd,.crow,.topbar .slot,.tab,.shead .x,.tedit,.modebar .done,.morelink')) {
        const q = e.getBoundingClientRect();
        if (q.height < 47.5) out.push('small target: ' + e.className + ' ' + Math.round(q.height));
      }
      for (const e of fr.querySelectorAll('.btn')) if (e.getBoundingClientRect().height < 55.5) out.push('small button');
      for (const e of fr.querySelectorAll('.undo')) if (e.getBoundingClientRect().height + 28 < 47.5) out.push('small undo');
      // Text overlaps, per layer, counting only text that can be seen.
      const runs = [];
      const walker = document.createTreeWalker(fr, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const n = walker.currentNode; const el = n.parentElement; if (!n.textContent.trim() || el.closest('.kb')) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const qq of rg.getClientRects()) if (vis(qq, el)) runs.push({ q: qq, n, layer: el.closest('.sheet') ? 1 : el.closest('.pin') ? 2 : 0, t: n.textContent.trim().slice(0, 24) });
      }
      for (let i = 0; i < runs.length; i++) for (let j = i + 1; j < runs.length; j++) {
        const a = runs[i], c = runs[j]; if (a.layer !== c.layer || a.n === c.n) continue;
        const w = Math.min(a.q.right, c.q.right) - Math.max(a.q.left, c.q.left), h = Math.min(a.q.bottom, c.q.bottom) - Math.max(a.q.top, c.q.top);
        if (w > 1 && h > 2) out.push(`text overlap: "${a.t}" / "${c.t}"`);
      }
      // The keyboard must not cover "Add a new person" (except the frames that show exactly that).
      const kb = fr.querySelector('.kb'), ar = fr.querySelector('#addrow');
      if (kb && ar && !f.coveredOk && ar.getBoundingClientRect().bottom > kb.getBoundingClientRect().top + 0.5) out.push('keyboard covers the add row');
      // Lines: does a line run under an avatar or plus circle that is not one of its ends?
      let under = 0;
      for (const l of fr.querySelectorAll('.tl')) {
        const lq = l.getBoundingClientRect();
        for (const a of fr.querySelectorAll('.thread .av,.thread .pc')) {
          const q = a.getBoundingClientRect();
          if (lq.left + 1 > q.left && lq.left + 1 < q.right && lq.bottom > q.top + 2 && lq.top < q.bottom - 2) under++;
        }
      }
      if (under) out.push(`lines under ${under} avatars`);
      return { out, h: r.height };
    }, { scroll: f.scroll, at: f.at, coveredOk: f.coveredOk });
    if (res.out.length) { warnings++; console.log('WARN', f.id, res.out); }
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
    console.log(f.id, '375x' + Math.round(res.h));
  }

  // ---------- sheets ----------
  const font = (w) => `@font-face{font-family:"Hanken Grotesk";font-weight:${w};src:url(file://${root}/design/veedu/fonts/hanken-grotesk-latin-${w}-normal.woff2)}`;
  const sheetCss = `${font(400)}${font(500)}${font(700)}
*{box-sizing:border-box;margin:0}
body{background:#E9EBEF;font-family:"Hanken Grotesk",system-ui,sans-serif;color:#111;padding:48px 56px 56px;width:max-content}
header{display:flex;align-items:center;gap:14px}
header h1{font-size:34px;letter-spacing:-.8px}
.idea{font-size:21px;font-weight:500;color:#2A2D33;margin-top:12px;max-width:1500px;line-height:1.4}
h2{font-size:26px;margin-top:48px;letter-spacing:-.4px}
h2 span{font-weight:500;color:#4A4D55;font-size:20px;margin-left:10px;letter-spacing:0}
.row{display:flex;align-items:flex-start;gap:56px;margin-top:20px}
figure{flex:none;width:375px}
figure .lbl{font-size:20px;font-weight:700;line-height:1.3}
figure .lbl span{font-weight:500;color:#4A4D55;margin-left:6px}
figure .cap{font-size:17px;font-weight:500;color:#2A2D33;line-height:1.4;margin:6px 0 16px;min-height:96px}
.shot img{display:block;width:375px;border-radius:24px;box-shadow:0 0 0 2px #D5D8DE,0 12px 30px rgba(17,17,17,.10);background:#fff}
.rec{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#E2F6F3;color:#085C55;border-radius:4px;padding:3px 8px;margin-bottom:6px}
.prop{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#E8EFFF;color:#1746B0;border-radius:4px;padding:3px 8px;margin-bottom:6px}
.norec{height:27px}
table{border-collapse:collapse;margin-top:40px;font-size:18px;background:#fff;border-radius:16px;overflow:hidden;max-width:2200px}
th,td{text-align:left;padding:12px 20px;border-bottom:1px solid #E4E6EA;vertical-align:top;line-height:1.4}
th{font-weight:700;background:#F5F6F8}
td:first-child{font-weight:700}
tr:last-child td{border-bottom:0}
.note{margin-top:28px;font-size:19px;line-height:1.5;font-weight:500;max-width:2000px;background:#fff;border-radius:16px;padding:20px 24px}
.note b{font-weight:700}
/* overview: two columns, big captions, for reading on a phone */
.ov{padding:40px 36px 48px}
.ov header h1{font-size:44px}
.ov .idea{font-size:27px;max-width:830px}
.ov h2{font-size:36px;margin-top:56px}
.ov .grid{display:grid;grid-template-columns:375px 375px;gap:40px 48px;margin-top:20px}
.ov figure .cap{font-size:25px;line-height:1.35;min-height:0;margin:14px 0 0}
.ov .box{font-size:25px;line-height:1.4;font-weight:500;background:#fff;border-radius:24px;padding:28px}
.ov .box b{font-weight:700}`;
  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const byId = Object.fromEntries(frames.map((f) => [f.id, f]));
  const img = (id) => `<div class="shot"><img src="${byId['c-' + id] ? 'c-' + id : id}.png"></div>`;
  const tag = (f) => (f.rec ? `<div class="rec">${f.rec}</div>` : f.prop ? `<div class="prop">${f.prop}</div>` : '');
  const fig = (id, o = {}) => { const f = byId[id]; return `<figure>${o.badges ? (tag(f) || '<div class="norec"></div>') : ''}<div class="lbl">${id.split('-')[0]}<span>${f.label}</span></div><div class="cap">${f.caption}</div>${img(id)}</figure>`; };
  const row = (ids, o) => `<div class="row">${ids.map((i) => fig(i, o)).join('')}</div>`;
  const sheet = async (file, html, cls = '') => {
    const t = path.join(tmp, '.sheet.html');
    fs.writeFileSync(t, `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}</style></head><body class="${cls}">${html}</body></html>`);
    const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 })).newPage();
    await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
    await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
    await sp.locator('body').screenshot({ path: path.join(pngDir, file) });
    console.log(file, 'written');
  };
  byId['F1a-option1'].rec = 'Recommended';
  byId['15a-place-pinned'].rec = 'Recommended';
  byId['05-linked-status'].prop = 'Undo: our proposal';
  byId['06-linked-knock-on'].prop = 'Undo: our proposal';

  // One PNG per frame: label, caption, the frame.
  const full = (id) => `<div class="shot"><img src="${id}.png"></div>`;
  for (const f of frames.filter((x) => x.part !== 'over')) await sheet(f.id + '.png', `<div class="row" style="margin-top:0">${fig(f.id, { badges: true }).replace(/<div class="shot">.*<\/div><\/figure>$/, full(f.id) + '</figure>')}</div>`);

  await sheet('find-flow.png', `
<header>${logo}<h1>Search first when adding a relative: the find flow</h1></header>
<p class="idea">Tapping an add row opens a find screen, not a form. Likely people come first; one tap links them, with no confirmation sheet (Tony). “Add a new person” is always in reach and carries the typed name into the form. Fictional sample family.</p>
<h2>Connect someone already in the tree<span>scenario A from Joy’s page, B from Thomas’s</span></h2>
${row(['01-joy-page', '02-find-before-typing', '03-find-scrolled', '04-find-typing', '05-linked-status', '06-linked-knock-on'], { badges: true })}
<h2>When there is nothing to suggest, and new people</h2>
${row(['07-cannot-link', '08-find-no-guess', '09-find-not-found', '10-form-name-carried', '11-empty-tree-form', '12-find-mother'], { badges: true })}
<h2>200% text, where “Add a new person” goes, and phase 2</h2>
${row(['13-find-200', '14-linked-200', '15a-place-pinned', '15b-place-first', '15c-place-last', '16-one-more-question'], { badges: true })}
<p class="note"><b>Calls made while drawing.</b> Drawn on a 375 × 812 phone, so two guesses fit above the keyboard (the plan counted three on a 390 × 844 phone). The keyboard is a drawing, not part of the app; a web page cannot put a button on it, so “Add a new person” is held just above it. The sheets “Is Jojy Joy’s brother?” from the plan are gone: Tony chose to link at once, so the result and its knock-on links are in the status line, with “Undo” as our proposal. The one sheet left is for a tap that would make a loop (frame 07). Nothing else is refused: a second mother or wife can always be added.</p>`);

  await sheet('family-options.png', `
<header>${logo}<h1>The family page: three options for Tony</h1></header>
<p class="idea">The same Kokkad family in every frame (15 people), so they compare row for row. Only the usual places are offered on this page: a father or mother while one is missing, a son or daughter, a brother or sister. Never a second wife, husband, father or mother; those come from “Add a relative” on the person’s page. Every row opens the same find screen.</p>
${row(['F0-today', 'F1a-option1', 'F2a-option2', 'F3a-option3-off', 'F3b-option3-on'], { badges: true })}
<table>
  <tr><th></th><th>Today</th><th>1 Quiet rows in place</th><th>2 Edges only</th><th>3 A mode</th></tr>
  <tr><td>Rows added to 15</td><td>0</td><td>5 quiet rows; the black button becomes a row</td><td>2 quiet rows and a hint</td><td>1 link; 14 rows when on (29 in all)</td></tr>
  <tr><td>Taps to reach “Joy’s son or daughter”</td><td>2, and it opens an empty form</td><td>1</td><td>2 (Joy, then his row)</td><td>2 (Add relatives, then the row)</td></tr>
  <tr><td>Add Joy’s brother here</td><td>no</td><td>yes: the row ending Ouseph’s line says “A brother or sister of Joy, Jojy and the others”</td><td>yes, the same row</td><td>yes, when on</td></tr>
  <tr><td>How you find it</td><td>you have to know to open Joy</td><td>you see it while reading: each row sits where the new person will appear and says whose</td><td>the hint line, then the person’s page</td><td>you have to notice “Add relatives”, then remember “Done”</td></tr>
  <tr><td>What is hidden</td><td>everything</td><td>a wife or husband, and a first child (foot row or the person’s page)</td><td>every child but Ouseph’s, a wife or husband</td><td>nothing when on; it is a mode to learn and leave</td></tr>
</table>
<h2>Option 1 at 200% text, and in a small family</h2>
${row(['F1b-option1-200', 'F1c-option1-small'], { badges: true })}
<p class="note"><b>Quiet on purpose.</b> In option 1 the rows are 48 high (a person row is 76), with a 32 plus and the words in grey, so the names lead. They appear only where a line already exists, plus one above the eldest. <b>Brief conflict:</b> the plan’s brief draws the small family (F1c) with a parent row above Joy, while section 6 says a family of one or two shows only the foot row; F1c follows the brief.</p>`);

  await sheet('family-flows.png', `
<header>${logo}<h1>From the family page into the same flow</h1></header>
<p class="idea">Option 1’s rows lead to the same find screen and the same rules as the person page. The flow returns to the family page, with the result in the status line.</p>
<h2>Add a child already in the tree<span>3 taps, no typing</span></h2>
${row(['F4a-family-tap', 'F4b-find', 'F4c-family-after'])}
<h2>Grow the tree upward<span>a new person</span></h2>
${row(['F5a-family-tap-parent', 'F5b-find', 'F5c-form', 'F5d-family-after'])}
<h2>Phase 2: the foot row, person first</h2>
${row(['F6a-foot-row', 'F6b-find', 'F6c-how', 'F6d-husband'])}`);

  const ofig = (id, cap, rec) => `<figure>${rec ? `<div class="rec" style="font-size:20px">${rec}</div>` : ''}${img(id)}<div class="cap">${cap}</div></figure>`;
  await sheet('overview.png', `
<header>${logo}<h1>Search first: overview</h1></header>
<p class="idea">Connecting two people already in the tree should be the easy path, from a person’s page and from the family page. For Tony to choose: option 1, 2 or 3 for the family page. Full sheets: find-flow.png, family-options.png, family-flows.png. Fictional sample family.</p>
<h2>1. From a person’s page</h2>
<div class="grid">
${ofig('o-01', '1. Tap “Add a brother or sister”.')}
${ofig('02-find-before-typing', '2. Likely people first, keyboard up, “Add a new person” just above it.')}
${ofig('03-find-scrolled', '3. Scroll and the keyboard goes; more guesses show.')}
${ofig('o-05', '4. One tap links Jojy. The status line says so, with Undo (our proposal).')}
${ofig('o-06', 'Knock-on links in words: Mariakutty becomes the mother without asking.')}
${ofig('10-form-name-carried', 'Someone new: the form opens with the name filled in.')}
</div>
<h2>2. The family page: three options</h2>
<div class="grid">
${ofig('o-F1a', 'Option 1: quiet rows where the next person goes (here, the ends of Jojy’s and Joy’s lines).', 'Recommended')}
${ofig('o-F2a', 'Option 2: only above the eldest and at the end of the top line.')}
${ofig('o-F3b', 'Option 3: a mode that shows every place. Busy.')}
${ofig('o-F0', 'Today, for comparison: one black button, no places shown.')}
</div>
<h2>3. From the family page, the same flow</h2>
<p class="idea">The row opens the same find screen; one tap on Tina links her.</p>
<div class="grid">
${ofig('F4a-family-tap', '1. Tap the row at the end of Joy’s line.')}
${ofig('F4c-family-after', '2. Back on the family page, Tina on Joy’s line.')}
</div>`, 'ov');

  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} frames with warnings` : 'no warnings');
})();

#!/usr/bin/env node
// Search first when adding a relative: review wireframes, round 2.
// For _bmad-output/planning-artifacts/search-first-add-relative.md (section 10, the owner's answers in section 8),
// with search-first-wireframe-audit.md and family-page-add-expert-opinion.md applied.
// Renders every frame at 375 px, 2x, one PNG per frame with its caption, plus the sheets
// overview-N.png, find-flow-N.png, family-options-N.png, family-flows-N.png and person-page.png into png/.
// Every PNG is kept at or under 7,500 px on its longer side.
// Usage: node design/wireframes/search-first/build.js
// Styles: ../../veedu/comps/veedu.css + ../beta-married-in/wire.css + ../profile-page/profile.css
//         + ../relations/relations.css + search-first.css. Page HTML goes to a temporary folder.
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, pngDir = path.join(dir, 'png'), root = path.join(dir, '../../..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-search-first-'));
fs.mkdirSync(pngDir, { recursive: true });
const MAX = 7500;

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
const lvA = (o) => `${o.id ? ` id="${o.id}"` : ''}${o.lv != null ? ` style="--lv:${o.lv}"` : ''}`;
// Person row: avatar, name (+ In memory), one second line, chevron. o: lv, id, spouse, tap, mem, nochev.
const P = (name, rel, tint, o = {}) => `<div${lvA(o)} class="prow${o.spouse ? ' spouse' : ''}${o.tap ? ' tapme' : ''}${o.nochev ? ' nochev' : ''}">${av(name, tint)}<div class="txt"><div class="nm">${name}${o.mem ? mem : ''}</div>${rel ? `<div class="rel">${rel}</div>` : ''}</div>${o.nochev ? '' : CHEV}</div>`;
// The quiet add row, the one add-row style on every page: plus with no circle, grey label, no chevron, 48 high.
const Q = (text, o = {}) => `<div${lvA(o)} class="qadd${o.tap ? ' tapme' : ''}" role="button"><div class="pc">${ic('plus')}</div><div class="t">${text}</div></div>`;
const TL = (from, to) => `<div class="tl" data-from="${from}" data-to="${to}"></div>`;
const HL = '<div class="hl"></div>';
const rows = (...r) => `<div class="rows">${r.join('')}</div>`;
const okU = (t, undo, tap) => `<div class="statusline ok${undo ? ' u' : ''}" role="status">${ic('check')}<span class="st">${t}</span>${undo ? `<a class="undo${tap ? ' tapme' : ''}">Undo</a>` : ''}</div>`;
const OFFLINE = '<div class="statusline warnl" role="status"><span class="st">You’re offline. Your changes will be sent when you’re back online.</span></div>';
const q = (s) => `“${s}”`;
const NEWP = (name) => `New person: ${q(name)}`;
const addsep = '<div class="addsep"></div>';

// A drawn keyboard (not part of the UI): iPhone size, 291 high with the home area. The action key reads "done" (B-req 12).
const keys = (s, cls = '') => [...s].map((c) => `<div class="k ${cls}">${c}</div>`).join('');
const KB = `<div class="kb" aria-hidden="true">
  <div class="kr">${keys('QWERTYUIOP')}</div>
  <div class="kr">${keys('ASDFGHJKL')}</div>
  <div class="kr"><div class="k g w42">⇧</div>${keys('ZXCVBNM')}<div class="k g w42">⌫</div></div>
  <div class="kr"><div class="k g w88">123</div><div class="k sp">space</div><div class="k g w88">done</div></div>
  <div class="kh"></div></div>`;

// ---------- the find screen ----------
// o: over, title, typed, unfocused, header, hint, msg, list[], add (label), addTap,
//    place: 'pin' (held above the keyboard, the pick) | 'list' (last row, not pinned), kb.
const find = (o) => {
  const place = o.place || 'pin';
  const addR = Q(o.add || 'Add a new person', { tap: o.addTap, id: 'addrow' });
  const fld = o.unfocused
    ? `<div class="search fx" id="fld">${ic('search')}<span class="tx">${o.typed || '<span class="phd">Type a name</span>'}</span></div>`
    : `<div class="search fx on" id="fld">${ic('search')}<span class="tx">${o.typed ? `${o.typed}<i class="caret"></i>` : '<i class="caret"></i><span class="phd">Type a name</span>'}</span></div>`;
  return `${status}${topbar('back')}
<div class="body vs fbody">
  ${o.over ? `<p class="meta ovl">${o.over}</p>` : '<div style="height:12px"></div>'}
  <h1 class="title">${o.title}</h1>
  ${fld}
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
const ch = (t, tap) => `<div class="crow${tap ? ' tap' : ''}"><div class="txt"><div class="t">${t}</div></div></div>`;

// ---------- person pages ----------
// Relatives, each group with its people and then its quiet add row (RULES 5.6, in place).
// G (expert): BROTHERS AND SISTERS moves to the top of the relatives, so its add row is in view on arrival.
// g: { sibs, sibAdd, parents, parAdd[], wifeT, wife, wifeAdd, kids, kidAdd, tap: id of the row to ring }
const relatives = (g, order = 'g') => {
  const grp = (title, people = [], adds = []) => (people.length || adds.length
    ? `${group(title)}${rows(...people, ...adds.map(([t, id]) => Q(t, { id, tap: g.tap === id })))}` : '');
  const parts = {
    sibs: grp('Brothers and sisters', g.sibs, g.sibAdd === false ? [] : [['Add a brother or sister', 'addsib']]),
    parents: grp('Parents', g.parents, (g.parAdd || []).map((t, i) => [t, 'addpar' + i])),
    wife: grp(g.wifeT || 'Wife', g.wife, g.wifeAdd ? [[g.wifeAdd, 'addwife']] : []),
    kids: grp('Children', g.kids, [['Add a son or daughter', 'addkid']]),
  };
  const seq = order === 'g' ? ['sibs', 'parents', 'wife', 'kids'] : ['parents', 'wife', 'kids', 'sibs'];
  return seq.map((k) => parts[k]).join('') + `${addsep}${rows(Q('Add a relative', { id: 'addrel', tap: g.tap === 'addrel' }))}`;
};
const personPage = (o) => {
  const fams = o.fams || frow('Kokkad family', 'Born in this family', 'mint') + frow('Chempakamattom family', 'Also in this family', 'blue');
  const h = `${status}${topbarEdit(o.who)}${o.ok ? okU(o.ok, o.undo, o.undoTap) : ''}${o.offline ? OFFLINE : ''}
<div class="body vs end24">
  ${o.big ? trailBig(o.who) : trail(o.fam || 'Kokkad family', o.who)}
  <div class="ident">${av(o.who, o.tint || 'mint', 'lg')}
    <div class="who"><h1 class="display">${o.who}</h1>${o.rl ? `<p class="rl">${o.rl}</p>` : ''}<p class="meta fm">${o.fam || 'Kokkad family'}</p></div></div>
  ${details(detail('cake', 'Birthday', o.bday))}
  ${o.rel}
  ${group('Families')}${rows(fams)}
</div>${tabs()}`;
  return o.big ? h.replace(/Chempakamattom/g, 'Chempaka&shy;mattom') : h;
};
const MINI_W = P('Mini', 'Wife · age 59', 'blue');
const TONY_S = P('Tony', 'Son · age 36', 'mint'), TINA_D = P('Tina', 'Daughter · age 33', 'mint');
// Joy's page. s: 'before' (frame 01) | 'after' (Jojy linked, father not named) | 'undone' | 'q' (frame 16) | 'full' | 'empty'
const joyG = (s, tap) => {
  const base = { wife: [MINI_W], kids: [TONY_S, TINA_D], tap };
  if (s === 'before' || s === 'undone') return { ...base, sibs: [], parAdd: ['Add Joy’s father or mother'] };
  if (s === 'after') return { ...base, sibs: [P('Jojy', 'Brother', 'mint', { id: 'jojyrow' })], parAdd: ['Add Joy’s father', 'Add Joy’s mother'] };
  if (s === 'q') return { ...base, sibs: [P('Lissy', 'Elder sister · age 66', 'mint'), P('Jojy', 'Brother', 'mint')], parents: [P('Ouseph', 'Father · about 88', 'mint'), P('Mariakutty', 'Mother', 'slate', { mem: true })] };
  if (s === 'full') return { ...base, sibs: [P('Lissy', 'Elder sister · age 66', 'mint'), P('Jojy', 'Elder brother · age 64', 'mint')], parents: [P('Ouseph', 'Father · about 88', 'mint'), P('Mariakutty', 'Mother', 'slate', { mem: true })] };
  if (s === 'empty') return { wife: [MINI_W], sibs: [], kids: [], parAdd: ['Add Joy’s father or mother'], tap };
  throw new Error(s);
};
const joyPage = (s, o = {}) => personPage({ who: 'Joy', bday: '14 August 1964 · age 62', rl: ['q', 'full'].includes(s) ? 'Ouseph’s son' : '', rel: relatives(joyG(s, o.tap), o.order), ...o });
const OK_JOJY = 'Linked Jojy as Joy’s brother.';
const OK_THOMAS = 'Linked Ouseph as Thomas’s father.';
const thomasPage = (o = {}) => personPage({
  who: 'Thomas', rl: 'Ouseph’s son', bday: '1967 · age 59', fams: frow('Kokkad family', 'Born in this family', 'mint'),
  rel: relatives({ sibs: [P('Joy', 'Elder brother · age 62', 'mint'), P('Jojy', 'Elder brother · age 64', 'mint')],
    parents: [P('Ouseph', 'Father · about 88', 'mint', { id: 'tpar' }), P('Mariakutty', 'Mother', 'slate', { mem: true })],
    wife: [], wifeAdd: 'Add Thomas’s wife', kids: [] }), ...o,
});
// Tony's page: the live screenshot's content (beta-39), then the second mother.
const tonyPage = (o = {}) => personPage({
  who: 'Tony', rl: 'Joy’s son', bday: '26 December 1990 · age 36', fams: frow('Kokkad family', 'Born in this family', 'mint'),
  rel: relatives({ sibs: [P('Tina', 'Younger sister · age 33', 'mint')],
    parents: [P('Joy', 'Father · age 62', 'mint', { id: 'tjoy' }), P('Mini', 'Mother · age 59', 'blue'), ...(o.second ? [P('Kunjamma', 'Mother', 'slate', { id: 'kun' })] : [])],
    wife: [], wifeAdd: 'Add Tony’s wife', kids: [], tap: o.tap }, o.order), ...o,
});

// ---------- the form ----------
const form = (o) => `${status}${topbar('back')}
<div class="body">
  <p class="meta ovl">${o.over}</p>
  <h1 class="title">${o.title}</h1>
  <p class="meta formline">${o.sentence}</p>
  ${o.empty ? field('Name the family uses', '<span style="display:flex;align-items:center"><i class="caret" style="display:inline-block;width:2px;height:24px;background:var(--focus)"></i></span>', { top: 20, hint: 'The name everyone calls them, like Joy or Annu.', focus: true })
    : field('Name the family uses', o.name, { top: 20, hint: 'The name everyone calls them, like Joy or Annu.' })}
  ${gender(o.g)}
  ${field('Family they were born in', 'Kokkad family', { select: true })}
  ${birthday}
</div>
<div class="dock line"><div class="btn primary${o.saveTap ? ' tapme' : ''}">Save</div></div><div class="home-ind"></div>`;

// ---------- the family page ----------
// A family: people in page order (name, second line, tint, step, options) and the lines (parents with children).
// line: key (the name in "Add a child of …"), from (the avatar the line starts under), end (last child on it),
//       after (the last row of the line, where its quiet row goes), lv (the children's step), top (a head's line).
const per = (n, rel, tint, lv, o = {}) => ({ n, rel, tint, lv, ...o });
const K15 = {
  head: 'Ouseph', count: '15 people',
  people: [
    per('Ouseph', 'Kokkad family · about 88', 'mint', 0, { id: 'ou' }),
    per('Mariakutty', 'Ouseph’s wife', 'slate', 0, { mem: true, spouse: true, id: 'mk' }),
    per('Baby', 'Ouseph’s son · age 68', 'mint', 1),
    per('Lissy', 'Ouseph’s daughter · age 66', 'mint', 1),
    per('Jojy', 'Ouseph’s son · age 64', 'mint', 1),
    per('Jaya', 'Jojy’s wife', 'slate', 1, { spouse: true, id: 'jaya' }),
    per('Kiran', 'Jojy’s son · age 34', 'mint', 2, { id: 'kiran' }),
    per('Joy', 'Ouseph’s son · age 62', 'mint', 1, { id: 'joy' }),
    per('Mini', 'Joy’s wife', 'blue', 1, { spouse: true, id: 'mini' }),
    per('Tony', 'Joy’s son · age 36', 'mint', 2, { id: 'tony' }),
    per('Tina', 'Joy’s daughter · age 33', 'mint', 2, { id: 'tina' }),
    per('Thomas', 'Ouseph’s son · age 59', 'mint', 1),
    per('Annie', 'Ouseph’s daughter · age 57', 'mint', 1),
    per('Babu', 'Ouseph’s son · age 55', 'mint', 1),
    per('Molly', 'Ouseph’s daughter · age 52', 'mint', 1, { id: 'molly' }),
  ],
  lines: [
    { key: 'Jojy', from: 'jaya', end: 'kiran', after: 'kiran', lv: 2 },
    { key: 'Joy', from: 'mini', end: 'tina', after: 'tina', lv: 2 },
    { key: 'Ouseph', from: 'mk', end: 'molly', after: 'molly', lv: 1, top: true },
  ],
};
// 30 people over four generations, one line headed by Ouseph. Names are the repo's sample names.
const K30 = {
  head: 'Ouseph', count: '30 people',
  people: [
    per('Ouseph', 'Kokkad family · about 88', 'mint', 0, { id: 'ou' }),
    per('Mariakutty', 'Ouseph’s wife', 'slate', 0, { mem: true, spouse: true, id: 'mk' }),
    per('Baby', 'Ouseph’s son · age 68', 'mint', 1),
    per('Rosamma', 'Baby’s wife', 'lilac', 1, { spouse: true, id: 'ros' }),
    per('Saji', 'Baby’s son · age 44', 'mint', 2),
    per('Sunny', 'Baby’s son · age 41', 'mint', 2, { id: 'sunny' }),
    per('Lissy', 'Ouseph’s daughter · age 66', 'mint', 1),
    per('Mathew', 'Lissy’s husband', 'coral', 1, { spouse: true }),
    per('Jojy', 'Ouseph’s son · age 64', 'mint', 1),
    per('Jaya', 'Jojy’s wife', 'slate', 1, { spouse: true, id: 'jaya' }),
    per('Kiran', 'Jojy’s son · age 34', 'mint', 2, { id: 'kiran' }),
    per('Joy', 'Ouseph’s son · age 62', 'mint', 1, { id: 'joy' }),
    per('Mini', 'Joy’s wife', 'blue', 1, { spouse: true, id: 'mini' }),
    per('Tony', 'Joy’s son · age 36', 'mint', 2, { id: 'tony' }),
    per('Merin', 'Tony’s wife', 'yellow', 2, { spouse: true, id: 'merin' }),
    per('Appu', 'Tony’s son · age 6', 'mint', 3, { id: 'appu' }),
    per('Tina', 'Joy’s daughter · age 33', 'mint', 2, { id: 'tina' }),
    per('Thomas', 'Ouseph’s son · age 59', 'mint', 1),
    per('Leela', 'Thomas’s wife', 'slate', 1, { spouse: true, id: 'leela' }),
    per('Binu', 'Thomas’s son · age 30', 'mint', 2),
    per('Joseph', 'Thomas’s son · age 27', 'mint', 2, { id: 'joseph' }),
    per('Annie', 'Ouseph’s daughter · age 57', 'mint', 1),
    per('Kuttan', 'Annie’s husband', 'coral', 1, { spouse: true, id: 'kuttan' }),
    per('Anna', 'Annie’s daughter · age 31', 'mint', 2),
    per('Unni', 'Annie’s son · age 28', 'mint', 2, { id: 'unni' }),
    per('Babu', 'Ouseph’s son · age 55', 'mint', 1),
    per('Sheeba', 'Babu’s wife', 'lilac', 1, { spouse: true, id: 'sheeba' }),
    per('Annu', 'Babu’s daughter · age 26', 'mint', 2),
    per('Bibin', 'Babu’s son · age 24', 'mint', 2, { id: 'bibin' }),
    per('Molly', 'Ouseph’s daughter · age 52', 'mint', 1, { id: 'molly' }),
  ],
  lines: [
    { key: 'Baby', from: 'ros', end: 'sunny', after: 'sunny', lv: 2 },
    { key: 'Jojy', from: 'jaya', end: 'kiran', after: 'kiran', lv: 2 },
    { key: 'Tony', from: 'merin', end: 'appu', after: 'appu', lv: 3 },
    { key: 'Joy', from: 'mini', end: 'tina', after: 'tina', lv: 2 },
    { key: 'Thomas', from: 'leela', end: 'joseph', after: 'joseph', lv: 2 },
    { key: 'Annie', from: 'kuttan', end: 'unni', after: 'unni', lv: 2 },
    { key: 'Babu', from: 'sheeba', end: 'bibin', after: 'bibin', lv: 2 },
    { key: 'Ouseph', from: 'mk', end: 'molly', after: 'molly', lv: 1, top: true },
  ],
};
const KSMALL = {
  head: 'Joy', count: '2 people',
  people: [per('Joy', 'Kokkad family · age 62', 'mint', 0, { id: 'joy' }), per('Mini', 'Joy’s wife', 'blue', 0, { spouse: true, id: 'mini' })],
  lines: [{ key: 'Joy', from: 'mini', end: null, after: 'mini', lv: 1, top: true }],
};
// After Appachan is added above Ouseph (F5d): 16 people, four lines.
const K16 = {
  head: 'Appachan', count: '16 people',
  people: [per('Appachan', 'Kokkad family', 'mint', 0, { id: 'ap' }), ...K15.people.map((p) => ({ ...p,
    lv: p.lv + 1, id: p.id ? p.id + '2' : undefined, rel: p.n === 'Ouseph' ? 'Appachan’s son · about 88' : p.rel }))],
  lines: [
    { key: 'Jojy', from: 'jaya2', end: 'kiran2', after: 'kiran2', lv: 3 },
    { key: 'Joy', from: 'mini2', end: 'tina2', after: 'tina2', lv: 3 },
    { key: 'Ouseph', from: 'mk2', end: 'molly2', after: 'molly2', lv: 2 },
    { key: 'Appachan', from: 'ap', end: 'ou2', after: 'molly2', lv: 1, top: true },
  ],
};

// Which quiet rows a family page shows.
//  'today': none.
//  'main' (A + B): the head's parent row; every line's row while there are 3 lines or fewer, else only the top line's.
//  'opt1' (option 1 capped at five): parent row, top lines, the head's brother or sister row, then other lines
//         in page order until there are five quiet rows.
const famRows = (F, o = {}) => {
  const mode = o.mode || 'today', flat = !!o.flat, m = o.marks || {}, lv = (n) => (flat ? 0 : n);
  const shown = new Set();
  if (mode === 'main') F.lines.forEach((l) => { if (F.lines.length <= 3 || l.top) shown.add(l.key); });
  if (mode === 'opt1') {
    let n = 2; F.lines.filter((l) => l.top).forEach((l) => { shown.add(l.key); n++; });
    for (const l of F.lines.filter((x) => !x.top)) if (n < 5) { shown.add(l.key); n++; }
  }
  // a quiet row whose line ends on a hidden person goes after the row before it
  const hidden = new Set(o.hide || []), afterOf = {};
  F.people.forEach((p, i) => { let j = i; while (j > 0 && hidden.has(F.people[j].id)) j--; afterOf[p.id] = F.people[j].id; });
  const r = [];
  if (mode !== 'today') r.push(Q(`Add ${F.head}’s father or mother`, { lv: 0, id: 'ghost', tap: m.ghost }));
  for (const p of F.people) {
    if (hidden.has(p.id)) continue;
    r.push(P(p.n, p.rel, p.tint, { lv: lv(p.lv), id: p.id, spouse: p.spouse, mem: p.mem }));
    F.lines.filter((l) => (afterOf[l.after] || l.after) === p.id && shown.has(l.key)).sort((a, b) => b.lv - a.lv)
      .forEach((l) => r.push(Q(`Add a child of ${l.key}`, { lv: lv(l.lv), id: 'q-' + l.key, tap: m[l.key] })));
  }
  if (mode === 'opt1') r.push(HL, Q(`Add ${F.head}’s brother or sister`, { lv: 0, id: 'aos' }));
  const nQuiet = (mode === 'today' ? 0 : 1) + shown.size + (mode === 'opt1' ? 1 : 0);
  if (flat) return { html: `<div class="rows flat">${r.join('')}</div>`, nQuiet };
  const lines = F.lines.filter((l) => l.end).map((l) => {
    let end = l.end; if (hidden.has(end)) end = F.people[F.people.findIndex((p) => p.id === end) - 1].id;
    return TL(l.from, shown.has(l.key) ? 'q-' + l.key : end);
  });
  return { html: `<div class="rows thread">${r.join('')}${lines.join('')}</div>`, nQuiet };
};
const FOOT = (tap) => `${addsep}${rows(Q('Add someone to this family', { id: 'foot', tap }))}`;
const FOOT_BTN = `<div class="btn primary" style="margin-top:20px">${ic('plus')}Add someone to this family</div>`;
const HINT = 'Tap a person to add their relatives.';
// o: ok, undo, count, rows, hint, notLinked, foot, title
const famPage = (o) => `${status}${topbar('back')}${o.ok ? okU(o.ok, o.undo) : ''}
<div class="body vs end24">
  <h1 class="title" style="padding-top:12px">${o.title || 'Kokkad family'}</h1>
  <p class="meta" style="margin-top:4px">${o.count || '15 people'} · <a>Rename</a></p>
  ${group('Eldest first')}
  ${o.hint ? `<p class="meta" style="margin-top:8px;color:var(--muted)">${o.hint}</p>` : ''}
  ${o.rows}
  ${o.notLinked || ''}
  ${o.foot}
</div>${tabs()}`;
const fam = (F, mode, o = {}) => famPage({ count: F.count, rows: famRows(F, { mode, ...o }).html, hint: mode === 'main' ? HINT : '', foot: mode === 'today' ? FOOT_BTN : FOOT(o.footTap), ...o.page });

// ---------- frames ----------
const frames = [];
// id, part ('find' | 'fam' | 'flow' | 'person' | 'over'), label, caption, html;
// o: long, big, w320, tabbed, scroll (element id, 'g:<group>' or 'end'), at, screen (n: scroll n visible heights), coveredOk.
const add = (id, part, label, caption, html, o = {}) => frames.push({ id, part, label, caption, html, ...o });

// ---- The find flow
const SUG_JOJY = P('Jojy', 'Kokkad family · not linked yet', 'mint', { id: 'sjojy' });
const SUG_THOMAS = P('Thomas', 'Kokkad family · age 59', 'mint');
const SUG_LISSY = P('Lissy', 'Kokkad family · age 66', 'mint');
const findJoy = (o = {}) => find({ over: 'Add to Joy’s family', title: 'Joy’s brother or sister', ...o });

add('01-joy-page', 'find', 'Joy’s page',
  'Brothers and sisters now come first among the relatives, so “Add a brother or sister” is in view on arrival (expert G). Every add row is the quiet row.',
  joyPage('before', { tap: 'addsib' }), { tabbed: true });
add('02-find-before-typing', 'find', 'Find screen, before typing',
  'Cursor in the field, keyboard up. Best guesses first, each with a reason; a third peeks to show there are more. “Add a new person” sits above the keyboard. Tapping Jojy links him at once.',
  findJoy({ header: 'Is it one of these?', list: [P('Jojy', 'Kokkad family · not linked yet', 'mint', { tap: true }), SUG_THOMAS, SUG_LISSY] }));
add('03-find-scrolled', 'find', 'Find screen, scrolled',
  'The first scroll closes the keyboard. The rows stay where they were, so a finger never lands on a different person. “Add a new person” becomes the last row.',
  findJoy({ unfocused: true, header: 'Is it one of these?', place: 'list', kb: false,
    list: [SUG_JOJY, SUG_THOMAS, SUG_LISSY, P('Annie', 'Kokkad family · age 57', 'mint'), P('Baby', 'Kokkad family · age 68', 'mint')] }));
add('04-find-typing', 'find', 'Find screen, typing “tho”',
  'Typing searches the whole tree. People who fit come first. Someone who can’t be linked is still listed, lower, with no chevron and the reason on the second line.',
  findJoy({ typed: 'tho', header: 'In the tree', add: NEWP('Tho'),
    list: [SUG_THOMAS, P('Thomas', 'Joy’s grandson · can’t be linked', 'mint', { nochev: true })] }));
add('04b-find-close-spelling', 'find', 'A close spelling is listed',
  'New (audit W5). “Joji” finds Jojy, so nobody is told “No one called Joji” while Jojy is in the tree. No “Did you mean” header: a close name is simply listed.',
  findJoy({ typed: 'Joji', header: 'In the tree', add: NEWP('Joji'), list: [SUG_JOJY] }));
add('05-linked-status', 'find', 'Back on Joy’s page, linked',
  'No confirmation sheet. The status line names the two people, with Undo. It stays fixed under the top bar, Jojy’s row is in view, and Undo stays until Joy’s page is left or another change is made.',
  joyPage('after', { ok: OK_JOJY, undo: true }), { tabbed: true });
add('05b-offline', 'find', 'Linked while offline',
  'New (audit blocker 2). The result line and Undo come first; today’s offline line sits under it. Undo removes the change that is waiting to be sent.',
  joyPage('after', { ok: OK_JOJY, undo: true, offline: true }), { tabbed: true });
add('05c-after-undo', 'find', 'After Undo',
  'New. Joy’s page is as it was. The line says what Undo did and has no Undo of its own; it goes after the usual 10 seconds.',
  joyPage('undone', { ok: 'Undone. Jojy is not Joy’s brother now.' }), { tabbed: true });
add('06-linked-knock-on', 'find', 'Linked from Thomas’s page',
  'Ouseph tapped as Thomas’s father. Mariakutty becomes his mother and Joy and Jojy his brothers, but the line names only the two people (RULES 6.8). The page shows the rest. Undo takes all of it back.',
  thomasPage({ ok: OK_THOMAS, undo: true }), { tabbed: true, scroll: 'g:parents', at: 8 });
add('07-cannot-link', 'find', 'Someone who can’t be linked',
  'The one refusal: a link that would make a loop. Nothing changes and there is no black button. A second mother, father, wife or husband is never refused.',
  findJoy({ typed: 'tho', unfocused: true, header: 'In the tree', add: NEWP('Tho'), kb: false,
    list: [SUG_THOMAS, P('Thomas', 'Joy’s grandson · can’t be linked', 'mint', { nochev: true })] }) +
  sheetH({ title: 'Thomas can’t be Joy’s brother', sents: ['Thomas is Joy’s grandson.'], btns: [btn2('Choose someone else'), btn2('Open Thomas’s page')] }));
add('07b-father-or-mother', 'find', '“Father or mother?”',
  'New (audit W7). Baby has no Man or Woman set, so the app can’t tell which. This asks; it is not a confirmation.',
  find({ over: 'Add to Thomas’s family', title: 'Thomas’s father or mother', unfocused: true, kb: false, header: 'Is it one of these?', place: 'list',
    list: [P('Baby', 'Kokkad family · not linked yet', 'mint')] }) +
  sheetH({ title: 'Father or mother?', choices: [ch('Baby is Thomas’s father'), ch('Baby is Thomas’s mother')] }));
add('08-find-no-guess', 'find', 'No good guess',
  'People are in the tree but none is a likely husband for Tina. No header and no weak guesses: one hint, then the add row.',
  find({ over: 'Add to Tina’s family', title: 'Tina’s husband', hint: 'Type a name to check the tree.' }));
add('09-find-not-found', 'find', 'Name not found',
  'In a tree where Jojy is not added yet. Nothing close is found, so the line says so, and the add row carries the name.',
  findJoy({ typed: 'Jojy', msg: `No one called ${q('Jojy')} yet.`, add: NEWP('Jojy'), addTap: true }));
add('10-form-name-carried', 'find', 'The form, name carried over',
  'Today’s form with the name filled in. The sentence under the title has no tick, because nothing is saved yet (W10). No yellow “Already in the tree?” panel: you just looked.',
  form({ over: 'Add to Joy’s family', title: 'Joy’s brother or sister', sentence: 'Jojy will be Joy’s brother.', name: 'Jojy', g: 'm' }), { long: true });
add('11-empty-tree-form', 'find', 'Empty tree: straight to the form',
  'Joy is the only person in the tree, so nobody could be his brother. The find screen is skipped.',
  form({ over: 'Add to Joy’s family', title: 'Joy’s brother or sister', sentence: 'This person will be Joy’s brother or sister.', empty: true, g: '' }), { long: true });
add('12-find-mother', 'find', 'Mother from another family',
  'From Tony’s page. Mini comes first because she is Joy’s wife, not because of a family name.',
  find({ over: 'Add to Tony’s family', title: 'Tony’s mother', header: 'Is it one of these?', list: [P('Mini', 'Joy’s wife', 'blue', { tap: true })] }));
add('13-find-150-no-keyboard', 'find', '150% and up: no keyboard',
  'Our default for the open question, drawn at 200%: at 150% text and above, when there are guesses, the screen opens without the keyboard. Title, field and two guesses show; the third is cut at the foot, so the list goes on.',
  findJoy({ unfocused: true, header: 'Is it one of these?', place: 'list', kb: false, list: [SUG_JOJY, SUG_THOMAS, SUG_LISSY] }), { big: true, coveredOk: true });
add('13b-find-200-keyboard', 'find', '200% with the keyboard',
  'If the owner wants the keyboard open at every size. One guess shows, the next is cut mid-row, and the add row is under the keyboard until the first scroll closes it.',
  findJoy({ header: 'Is it one of these?', place: 'list', list: [SUG_JOJY, SUG_THOMAS] }), { big: true, coveredOk: true, scroll: 'fld', at: 8 });
add('14-linked-200', 'find', 'Status line at 200% text',
  'The sentence wraps; Undo stays beside it, a 48 px target 8 px clear of Edit.',
  joyPage('after', { ok: OK_JOJY, undo: true, big: true }), { big: true, tabbed: true });
add('02w-find-320', 'find', 'Find screen on a 320 px phone',
  'New (audit W12). Two guesses and the start of a third above the held add row. Nothing wraps but the guesses’ second lines.',
  findJoy({ header: 'Is it one of these?', list: [SUG_JOJY, SUG_THOMAS, SUG_LISSY] }), { w320: true });
add('16-one-more-question', 'find', 'Phase 2: one more question',
  'After a link, one question for what is only likely. Nothing changes unless “Yes”. Close or “Not sure” leaves it for later; “No” is gone (W11).',
  joyPage('q', { ok: OK_JOJY, undo: true }) +
  sheetH({ title: 'Is Ouseph also Lissy’s father?', choices: [ch('Yes, Ouseph is Lissy’s father'), ch('Not sure')] }), { tabbed: true });
add('17a-add-relative-sheet', 'find', 'A second mother: “Add a relative”',
  'New (audit W4). Tony already has Mini as his mother. “Add a relative” at the foot of his relatives lists every relation, with no note beside Mother.',
  tonyPage({ tap: 'addrel' }) + sheetH({ title: 'Add to Tony’s family', choices: ['Father', 'Mother', 'Wife', 'Son', 'Daughter', 'Brother', 'Sister'].map((t) => ch(t, t === 'Mother')) }),
  { tabbed: true });
add('17b-find-second-mother', 'find', 'The usual find screen',
  'No warning that Tony has a mother. Kunjamma is in the tree in another family; one tap links her.',
  find({ over: 'Add to Tony’s family', title: 'Tony’s mother', typed: 'Kun', header: 'In the tree', add: NEWP('Kun'),
    list: [P('Kunjamma', 'Pallathu family · not linked yet', 'lilac', { tap: true })] }));
add('17c-two-mothers', 'find', 'Two mothers, each a normal row',
  'PARENTS lists Joy, Mini and Kunjamma. No warning anywhere. A second mother is not passed on to Tina.',
  tonyPage({ second: true, ok: 'Linked Kunjamma as Tony’s mother.', undo: true }), { tabbed: true, scroll: 'g:parents', at: 8, wrapOk: ['Kunjamma'] });

// ---- The family page
const M15 = (o = {}) => fam(K15, 'main', o);
const O15 = (o = {}) => fam(K15, 'opt1', o);
add('F0-today', 'fam', 'Today',
  'The before: thread lines and the black “Add someone to this family”, which opens an empty form. Nothing shows where a relative can go.',
  fam(K15, 'today'), { long: true });
add('M1-15-people', 'fam', 'Recommended (A + B): 15 people',
  'The hint under the label, a parent row above Ouseph, and a child row closing each line: three lines, so B shows all three. Plain foot row. 4 quiet rows. No row for Ouseph’s brother or sister (see M-note).',
  M15(), { long: true });
add('M2-small-family', 'fam', 'Recommended: a small family',
  'Joy and Mini: a parent row above Joy and “Add a child of Joy” after Mini. Joy’s brother or sister is added from Joy’s page, where it is the first add row.',
  fam(KSMALL, 'main'), { tabbed: true });
add('M3a-30-screen-1', 'fam', 'Recommended: 30 people, screen 1',
  'Eight lines, past B’s cap of three, so only Ouseph’s line keeps its row. On the first screen: the hint and the parent row. Every other row is a person.',
  fam(K30, 'main'), { tabbed: true });
add('M3b-30-screen-2', 'fam', 'Recommended: 30 people, screen 2',
  'The second screenful: people only, no add rows. To add Tony’s son, tap Tony.',
  fam(K30, 'main'), { tabbed: true, screen: 1 });
add('M3-30-people-full', 'fam', 'Recommended: 30 people, full page',
  'Two quiet rows and the foot row for 30 people: the parent row and “Add a child of Ouseph” at the end of his line.',
  fam(K30, 'main'), { long: true });
add('M4a-200-screen-1', 'fam', 'Recommended, 200% text',
  'No steps and no lines: one flat list with a hairline between rows. Each quiet row comes after the people it belongs to and names the person.',
  famPage({ rows: famRows(K15, { mode: 'main', flat: true }).html, hint: HINT, foot: FOOT() }), { big: true, tabbed: true });
add('M4b-200-screen-2', 'fam', 'Recommended, 200%, further down',
  '“Add a child of Jojy” after Kiran; the quiet rows wrap only if a name is long.',
  famPage({ rows: famRows(K15, { mode: 'main', flat: true }).html, hint: HINT, foot: FOOT() }), { big: true, tabbed: true, scroll: 'jaya' });
add('M5-320', 'fam', 'Recommended, 320 px phone',
  'New (audit W12). Steps of 24. The child rows stay on one line; “Add Ouseph’s father or mother”, above this screen, wraps at 320, as the audit allows.',
  M15(), { tabbed: true, w320: true, scroll: 'jaya', wrapOk: ['father or mother'] });
add('O1-15-people', 'fam', 'Fallback (option 1): 15 people',
  'Five quiet rows: parent row, a child row closing each of the three lines, and “Add Ouseph’s brother or sister” below the hairline that ends his line (audit W2). No hint.',
  O15(), { long: true });
add('O2-small-family', 'fam', 'Fallback: a small family',
  'The head’s three places (audit W3): a parent row, “Add a child of Joy”, and “Add Joy’s brother or sister” below the hairline.',
  fam(KSMALL, 'opt1'), { tabbed: true });
add('O3a-30-screen-1', 'fam', 'Fallback: 30 people, screen 1',
  'Eight lines, capped at five rows: the parent row, Ouseph’s, Baby’s and Jojy’s child rows, the head’s brother row. Joy, Tony, Thomas, Annie and Babu get none.',
  fam(K30, 'opt1'), { tabbed: true });
add('O3b-30-screen-2', 'fam', 'Fallback: 30 people, screen 2',
  'Two grey rows here, on Baby’s and Jojy’s lines. Joy’s and Tony’s lines, just below, get none: the cap goes by page order, not need.',
  fam(K30, 'opt1'), { tabbed: true, screen: 1 });
add('O3-30-people-full', 'fam', 'Fallback: 30 people, full page',
  'Five quiet rows and the foot row. Uncapped, option 1 would show ten.',
  fam(K30, 'opt1'), { long: true });

// ---- From the family page into the flow (the recommended page)
const F4_NOTLINKED = `${group('Not linked yet', '1 person')}<p class="meta" style="margin-top:8px">Tap a person to link them to this family.</p>${rows(P('Tina', 'Kokkad family · age 33', 'mint'))}`;
add('F4a-family-tap', 'flow', 'Family page: the row on Joy’s line',
  'Tina is in the family but not linked yet. Tap “Add a child of Joy” at the end of Joy’s line.',
  M15({ hide: ['tina'], marks: { Joy: true }, page: { notLinked: F4_NOTLINKED } }), { scroll: 'joy', tabbed: true });
add('F4b-find', 'flow', 'The same find screen',
  'Same screen and ranking as from Joy’s page. Tina is the first guess. One tap links her.',
  find({ over: 'Add to Joy’s family', title: 'Joy’s son or daughter', header: 'Is it one of these?', list: [P('Tina', 'Kokkad family · not linked yet', 'mint', { tap: true })] }));
add('F4c-family-after', 'flow', 'Back on the family page',
  'Tina is on Joy’s line, in view; the status line names the two people, with Undo.',
  M15({ page: { ok: 'Linked Tina as Joy’s daughter.', undo: true } }), { scroll: 'joy', tabbed: true });
add('F5a-family-tap-parent', 'flow', 'Growing upward: above the head',
  'Tap “Add Ouseph’s father or mother”, the quiet row above the eldest person.',
  M15({ marks: { ghost: true } }), { tabbed: true });
add('F5b-find', 'flow', 'A name typed, nobody found',
  'No one in the tree fits as Ouseph’s father, so frame 08’s hint showed first. The typed name goes to the form.',
  find({ over: 'Add to Ouseph’s family', title: 'Ouseph’s father or mother', typed: 'Appachan', msg: `No one called ${q('Appachan')} yet.`, add: NEWP('Appachan'), addTap: true }));
add('F5c-form', 'flow', 'The form',
  'Name carried over, Man chosen, the sentence under the title.',
  form({ over: 'Add to Ouseph’s family', title: 'Ouseph’s father or mother', sentence: 'Appachan will be Ouseph’s father.', name: 'Appachan', g: 'm', saveTap: true }), { long: true });
add('F5d-family-after', 'flow', 'The new father heads the page',
  'Appachan heads the page; the parent row moves above him (a parent row only for a head with no parent, W14). Four lines now, past B’s cap, so only Appachan’s line keeps a child row: Jojy’s, Joy’s and Ouseph’s rows go. This is B’s cost.',
  fam(K16, 'main', { page: { ok: 'Added Appachan as Ouseph’s father.' } }), { tabbed: true });
add('F6a-foot-row', 'flow', 'Phase 2: the foot row, person first',
  '“Add someone to this family” is a quiet row, the last on the page. It is for everything the lines don’t show, like a wife.',
  M15({ footTap: true }), { scroll: 'end', tabbed: true });
add('F6b-find', 'flow', 'Find first, no relation yet',
  'Same find screen with only the family. Mini is already in the tree, in her own family.',
  find({ title: 'Add to the Kokkad family', typed: 'Mini', header: 'In the tree', add: NEWP('Mini'), list: [P('Mini', 'Chempakamattom family', 'blue', { tap: true })] }));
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
  'Joy first, with his reason. A find field, so a married man can still be found by typing (W15). Tapping links at once.',
  `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Who is Mini’s husband?</h1>
  <div class="search fx" id="fld">${ic('search')}<span class="tx"><span class="phd">Type a name</span></span></div>
  ${group('Kokkad family')}
  ${rows(P('Joy', 'Tony and Tina’s father', 'mint', { tap: true }), P('Baby', 'Ouseph’s son · age 68', 'mint'), P('Thomas', 'Ouseph’s son · age 59', 'mint'), P('Babu', 'Ouseph’s son · age 55', 'mint'), Q('Add her husband'))}
</div><div class="home-ind abs"></div>`);

// ---- The person page in the quiet style
add('P1-tony-after', 'person', 'After: Tony’s page, quiet add rows',
  'The same page as the live screenshot. Add rows are quiet rows: a plus with no circle, grey words, no chevron, 48 high. Brothers and sisters come first (G). “Add a relative” still closes the relatives.',
  tonyPage(), { long: true });
add('P2-joy-full', 'person', 'Joy’s page, every group with people',
  'At 375 × 812 the first add row in view is “Add a brother or sister”, in words (G). What moved: BROTHERS AND SISTERS, from after CHILDREN to the top of the relatives. Heading, details, relatives, families stay in RULES order.',
  joyPage('full'), { tabbed: true });
add('P3-joy-full-end', 'person', 'Joy’s page, further down',
  'Each group ends with its own quiet row; groups that are full (Parents, Wife) have none. “Add a relative” closes the relatives, before FAMILIES.',
  joyPage('full'), { tabbed: true, scroll: 'end' });
add('P4-joy-nearly-empty', 'person', 'A nearly empty page',
  'Joy with only Mini. Each open place is a quiet row under its heading, so the page reads as a list of places, not a form of black buttons.',
  joyPage('empty'), { tabbed: true });
add('P5-quiet-row-spec', 'person', 'The quiet add row',
  'One style on every page: person page, family page, find screen, pickers. Specs in README.md.',
  `<div class="body" style="padding-top:20px">
  ${group('A person row')}
  ${rows(P('Jojy', 'Elder brother · age 64', 'mint'))}
  ${group('The quiet add row')}
  ${rows(Q('Add a brother or sister'))}
  ${group('Pressed')}
  <div class="rows"><div class="qadd pressed"><div class="pc">${ic('plus')}</div><div class="t">Add a brother or sister</div></div></div>
  ${group('On a family-page line')}
  <div class="rows thread">${P('Joy', 'Ouseph’s son · age 62', 'mint', { lv: 0 })}${P('Mini', 'Joy’s wife', 'blue', { lv: 0, spouse: true, id: 'smini' })}${P('Tony', 'Joy’s son · age 36', 'mint', { lv: 1 })}${Q('Add a child of Joy', { lv: 1, id: 'sq' })}${TL('smini', 'sq')}</div>
  <div style="height:24px"></div>
</div>`, { long: true, plain: true });

// Overview-only crops
add('o-M1', 'over', '', '', M15(), { scroll: 'kiran', tabbed: true });
add('o-O1', 'over', '', '', O15(), { scroll: 'tina', tabbed: true });

// ---------- page files ----------
const css = ['design/veedu/comps/veedu.css', 'design/wireframes/beta-married-in/wire.css', 'design/wireframes/profile-page/profile.css',
  'design/wireframes/relations/relations.css', 'design/wireframes/search-first/search-first.css']
  .map((f) => `<link rel="stylesheet" href="file://${path.join(root, f)}">`).join('');
// Draws each parent line from 8 below its head's (or spouse's) avatar to level with the middle of the last row on it.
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
<body><main class="frame${f.long ? ' long' : ''}${f.tabbed ? ' tabbed' : ''}${f.w320 ? ' w320' : ''}"${f.big ? ' style="--k:2"' : f.plain ? ' style="min-height:0"' : ''}>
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
  const notes = {};
  for (const f of frames) {
    writePage(f);
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const res = await p.evaluate((f) => {
      drawLines();
      const vs = document.querySelector('.frame:not(.long) .body.vs');
      if (vs && f.screen) vs.scrollTop = f.screen * (vs.clientHeight - 56);
      else if (vs && f.scroll) {
        if (f.scroll === 'end') vs.scrollTop = vs.scrollHeight;
        else {
          const el = f.scroll.startsWith('g:') ? [...document.querySelectorAll('.group')].find((g) => g.textContent.trim().toLowerCase().startsWith(f.scroll.slice(2)))
            : document.getElementById(f.scroll);
          vs.scrollTop += el.getBoundingClientRect().top - vs.getBoundingClientRect().top - (f.at ?? (f.scroll.startsWith('g:') ? 16 : 0));
        }
      }
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), out = [], info = {};
      const vis = (q, el) => {
        const s = el.closest('.body.vs'); const c = s && !fr.classList.contains('long') ? s.getBoundingClientRect() : r;
        return q.bottom > Math.max(r.top, c.top) + 1 && q.top < Math.min(r.bottom, c.bottom) - 1;
      };
      for (const e of fr.querySelectorAll('*')) {
        const q = e.getBoundingClientRect();
        if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5) && !e.closest('.scrim')) out.push('wide: ' + (e.className.baseVal ?? e.className) + ' ' + (e.textContent || '').trim().slice(0, 30));
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden' && !e.classList.contains('frame')) out.push('clipped: ' + e.className);
      }
      // Targets: rows 48+, buttons 56, links 48 with their invisible tap area.
      for (const e of fr.querySelectorAll('.prow,.qadd,.crow,.topbar .slot,.tab,.shead .x,.tedit')) {
        const q = e.getBoundingClientRect();
        if (q.height < 47.5) out.push('small target: ' + e.className + ' ' + Math.round(q.height));
      }
      for (const e of fr.querySelectorAll('.btn')) if (e.getBoundingClientRect().height < 55.5) out.push('small button');
      // Undo: 48 high with its tap area, and 8 clear of Edit above it.
      for (const e of fr.querySelectorAll('.undo')) {
        const a = getComputedStyle(e, '::after'), q = e.getBoundingClientRect();
        const top = q.top + parseFloat(a.top), bottom = q.bottom - parseFloat(a.bottom);
        if (bottom - top < 47.5) out.push('small undo ' + Math.round(bottom - top));
        const ed = fr.querySelector('.tedit');
        if (ed) { const gap = top - ed.getBoundingClientRect().bottom; info.undoGap = Math.round(gap * 10) / 10; if (gap < 7.9) out.push('undo too close to Edit: ' + gap.toFixed(1)); }
      }
      // Quiet rows and status lines on one line (RULES 6.7) at normal text.
      if (!f.big) for (const e of fr.querySelectorAll('.qadd .t,.statusline.ok .st')) {
        const lines = Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight));
        if (lines > 1) (f.wrapOk && f.wrapOk.some((w) => e.textContent.includes(w)) ? (info.wrapsAllowed = (info.wrapsAllowed || []).concat(e.textContent.trim())) : out.push('two lines: ' + e.textContent.trim()));
      }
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
      // Lines under an avatar or plus that is not one of their ends?
      let under = 0;
      for (const l of fr.querySelectorAll('.tl')) {
        const lq = l.getBoundingClientRect();
        for (const a of fr.querySelectorAll('.thread .av,.thread .pc .ic')) {
          const q = a.getBoundingClientRect();
          if (lq.left + 1 > q.left && lq.left + 1 < q.right && lq.bottom > q.top + 2 && lq.top < q.bottom - 2) under++;
        }
      }
      if (under) out.push(`lines under ${under} avatars`);
      // Where is the first add row on a fixed page, and is the brother row in view? (G)
      if (vs) {
        const vb = vs.getBoundingClientRect();
        const sib = fr.querySelector('#addsib');
        if (sib) info.sibInView = sib.getBoundingClientRect().bottom <= vb.bottom + 0.5 && sib.getBoundingClientRect().top >= vb.top;
        const peek = [...fr.querySelectorAll('.fbody .prow')].map((e) => Math.round(Math.min(e.getBoundingClientRect().bottom, vb.bottom) - e.getBoundingClientRect().top)).filter((h) => h > 0 && h < 76);
        if (peek.length) info.peek = peek;
      }
      return { out, info, h: r.height, w: r.width };
    }, { scroll: f.scroll, at: f.at, coveredOk: f.coveredOk, screen: f.screen, big: f.big, wrapOk: f.wrapOk });
    if (res.out.length) { warnings++; console.log('WARN', f.id, res.out); }
    notes[f.id] = res.info;
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
    console.log(f.id, Math.round(res.w) + 'x' + Math.round(res.h), Object.keys(res.info).length ? JSON.stringify(res.info) : '');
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
figure .cap{font-size:17px;font-weight:500;color:#2A2D33;line-height:1.4;margin:6px 0 16px;min-height:144px}
.shot img{display:block;width:375px;border-radius:24px;box-shadow:0 0 0 2px #D5D8DE,0 12px 30px rgba(17,17,17,.10);background:#fff}
.shot.w320 img{width:320px}
.rec{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#E2F6F3;color:#085C55;border-radius:4px;padding:3px 8px;margin-bottom:6px}
.prop{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#E8EFFF;color:#1746B0;border-radius:4px;padding:3px 8px;margin-bottom:6px}
.ask{display:inline-block;font-size:14px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:#FFF6D6;color:#111;border-radius:4px;padding:3px 8px;margin-bottom:6px}
.norec{height:27px}
table{border-collapse:collapse;margin-top:40px;font-size:18px;background:#fff;border-radius:16px;overflow:hidden;max-width:2400px}
th,td{text-align:left;padding:12px 20px;border-bottom:1px solid #E4E6EA;vertical-align:top;line-height:1.4}
th{font-weight:700;background:#F5F6F8}
td:first-child{font-weight:700}
tr:last-child td{border-bottom:0}
.note{margin-top:28px;font-size:19px;line-height:1.5;font-weight:500;max-width:2000px;background:#fff;border-radius:16px;padding:20px 24px}
.note b{font-weight:700}
.ov{padding:40px 36px 48px}
.ov header h1{font-size:44px}
.ov .idea{font-size:27px;max-width:830px}
.ov h2{font-size:36px;margin-top:56px}
.ov .grid{display:grid;grid-template-columns:375px 375px;gap:40px 48px;margin-top:20px}
.ov figure .cap{font-size:25px;line-height:1.35;min-height:0;margin:14px 0 0}
.ov .box{font-size:25px;line-height:1.4;font-weight:500;background:#fff;border-radius:24px;padding:28px;margin-top:24px;max-width:798px}
.ov .box b{font-weight:700}`;
  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const byId = Object.fromEntries(frames.map((f) => [f.id, f]));
  const img = (id) => `<div class="shot${byId[id]?.w320 ? ' w320' : ''}"><img src="${id}.png"></div>`;
  const tag = (f) => (f.rec ? `<div class="rec">${f.rec}</div>` : f.ask ? `<div class="ask">${f.ask}</div>` : f.prop ? `<div class="prop">${f.prop}</div>` : '');
  const fig = (id, o = {}) => { const f = byId[id]; return `<figure>${o.badges !== false ? (tag(f) || '<div class="norec"></div>') : ''}<div class="lbl">${id.split('-')[0]}<span>${f.label}</span></div><div class="cap">${f.caption}</div>${img(id)}</figure>`; };
  const row = (ids, o) => `<div class="row">${ids.map((i) => (i.startsWith('<') ? i : fig(i, o))).join('')}</div>`;
  const sizes = [];
  const sheet = async (file, html, cls = '') => {
    const t = path.join(tmp, '.sheet.html');
    fs.writeFileSync(t, `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}</style></head><body class="${cls}">${html}</body></html>`);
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
  byId['M1-15-people'].rec = 'Recommended (A + B)';
  byId['M2-small-family'].rec = 'Recommended (A + B)';
  byId['M3a-30-screen-1'].rec = 'Recommended (A + B)';
  byId['M3b-30-screen-2'].rec = 'Recommended (A + B)';
  byId['M3-30-people-full'].rec = 'Recommended (A + B)';
  byId['P2-joy-full'].rec = 'Expert G';
  byId['01-joy-page'].rec = 'Expert G';
  byId['13-find-150-no-keyboard'].ask = 'Our default, owner to confirm';
  byId['13b-find-200-keyboard'].ask = 'The other choice';
  ['O1-15-people', 'O2-small-family', 'O3a-30-screen-1', 'O3b-30-screen-2', 'O3-30-people-full'].forEach((i) => { byId[i].prop = 'Fallback: option 1, max 5'; });
  ['05-linked-status', '06-linked-knock-on', '17c-two-mothers', 'F4c-family-after'].forEach((i) => { byId[i].prop = 'Undo on the status line'; });

  // One PNG per frame: label, caption, the frame (copied from the frame shot into the sheet).
  for (const f of frames.filter((x) => x.part !== 'over')) await sheet(f.id + '.png', `<div class="row" style="margin-top:0">${fig(f.id)}</div>`);

  // The find flow, in three parts
  const FF_IDEA = 'Tapping an add row opens a find screen, not a form. Likely people come first; one tap links them, with no confirmation sheet. Undo sits on the status line and stays until the page is left or another change is made. “Add a new person” is always in reach. Fictional sample family.';
  await sheet('find-flow-1.png', `
<header>${logo}<h1>Search first, part 1 of 3: connect someone already in the tree</h1></header>
<p class="idea">${FF_IDEA}</p>
<h2>From Joy’s page<span>2 taps, no typing; Thomas’s page for the knock-on links</span></h2>
${row(['01-joy-page', '02-find-before-typing', '03-find-scrolled', '04-find-typing', '04b-find-close-spelling', '05-linked-status', '06-linked-knock-on'])}
<h2>Undo, offline, and the only two sheets left</h2>
${row(['05b-offline', '05c-after-undo', '07-cannot-link', '07b-father-or-mother'])}`);
  await sheet('find-flow-2.png', `
<header>${logo}<h1>Search first, part 2 of 3: nothing to suggest, new people, large text</h1></header>
<p class="idea">When nobody fits, one hint and the add row. A new person’s name carries into the form. At 150% text and above the find screen opens without the keyboard when there are guesses: our default for the owner’s open question.</p>
<h2>Nothing to suggest, and new people</h2>
${row(['08-find-no-guess', '09-find-not-found', '10-form-name-carried', '11-empty-tree-form', '12-find-mother'])}
<h2>Large text and a small phone</h2>
${row(['13-find-150-no-keyboard', '13b-find-200-keyboard', '14-linked-200', '02w-find-320'])}`);
  await sheet('find-flow-3.png', `
<header>${logo}<h1>Search first, part 3 of 3: no limits, and phase 2</h1></header>
<p class="idea">Nothing is refused but a loop. A second mother is added from “Add a relative” on the person page, the usual way, with no warning or message.</p>
<h2>A second mother for Tony, and phase 2<span>3 taps if she is in the tree</span></h2>
${row(['17a-add-relative-sheet', '17b-find-second-mother', '17c-two-mothers', '16-one-more-question'])}
<p class="note"><b>Copy.</b> Every string follows the audit’s section 5 and RULES 6.7 to 6.10: status lines name only the two people (“Linked Jojy as Joy’s brother.”), reason lines have at most two parts (“Joy’s grandson · can’t be linked”), the new-person row reads <b>New person: “Jojy”</b>, and every add row is one line. <b>Quiet add row:</b> the find screen’s “Add a new person” uses the same quiet style as the pages, which also lets a third guess peek above the keyboard (B-req 9).</p>`);

  // The family page, in three parts
  await sheet('family-options-1.png', `
<header>${logo}<h1>The family page, part 1 of 3: the recommended page beside option 1</h1></header>
<p class="idea">Recommended, from the expert’s opinion: <b>A</b> a hint, a parent row above the head, one child row closing each top line, and a plain foot row; <b>B</b> while the family is small (three lines or fewer), every line keeps its row; <b>G</b> the person page shows “Add a brother or sister” on arrival. The fallback is option 1, capped at five quiet rows. Same 15 people in each, so they compare row for row.</p>
<h2>15 people<span>today, recommended, fallback</span></h2>
${row(['F0-today', 'M1-15-people', 'O1-15-people'])}
<h2>A small family<span>Joy and Mini</span></h2>
${row(['M2-small-family', 'O2-small-family'])}
<p class="note"><b>M-note, owner to confirm:</b> the recommended page drops “Add Ouseph’s brother or sister”. It is the expert’s suggestion: it is the row most likely to be tapped by mistake (it makes Jojy Joy’s uncle). It stays on Ouseph’s own page, first among his add rows. The fallback keeps it, below the hairline that ends Ouseph’s line.</p>`);
  await sheet('family-options-2.png', `
<header>${logo}<h1>The family page, part 2 of 3: 30 people, and the person page</h1></header>
<p class="idea">The same family grown to 30 people over four generations: eight parents with children. The first two screenfuls of each option, at 375 × 812.</p>
<h2>Recommended (A + B + G)<span>2 quiet rows on the page; tap Joy, and his page shows “Add a brother or sister” in view</span></h2>
${row(['M3a-30-screen-1', 'M3b-30-screen-2', 'P2-joy-full'])}
<h2>Fallback: option 1, capped at five<span>5 quiet rows on the page</span></h2>
${row(['O3a-30-screen-1', 'O3b-30-screen-2'])}
<table>
  <tr><th></th><th>Recommended (A + B + G)</th><th>Fallback: option 1, max 5</th></tr>
  <tr><td>Quiet rows, 15 people</td><td>4 and the foot row, and one hint line</td><td>5 and the foot row</td></tr>
  <tr><td>Quiet rows, 30 people</td><td>2 and the foot row</td><td>5 and the foot row (10 if uncapped)</td></tr>
  <tr><td>Joy’s child, 15 people</td><td>1 tap: the row on Joy’s line</td><td>1 tap</td></tr>
  <tr><td>Joy’s child, 30 people</td><td>2 taps and a scroll: Joy, then “Add a son or daughter” below his brothers, parents and wife</td><td>2 taps: the cap leaves Joy’s line without a row</td></tr>
  <tr><td>Joy’s brother</td><td>2 taps: Joy, then “Add a brother or sister”, in view (G)</td><td>1 tap on “Add a child of Ouseph”, if the user works that out</td></tr>
  <tr><td>Risk</td><td>People who don’t read the hint; rows that go once the family passes three lines</td><td>Rows chosen by page order; a busier page; the head’s brother row tapped by mistake</td></tr>
</table>`);
  await sheet('family-options-3.png', `
<header>${logo}<h1>The family page, part 3 of 3: large text and a small phone</h1></header>
<p class="idea">The recommended page at 200% text (one flat list, quiet rows after the people they belong to) and on a 320 px phone (steps of 24).</p>
${row(['M4a-200-screen-1', 'M4b-200-screen-2', 'M5-320'])}`);

  await sheet('family-flows-1.png', `
<header>${logo}<h1>From the family page into the same flow, part 1 of 2</h1></header>
<p class="idea">The recommended page’s rows lead to the same find screen as the person page, and back to the family page with the result in the status line.</p>
<h2>Add a child already in the tree<span>2 taps, no typing</span></h2>
${row(['F4a-family-tap', 'F4b-find', 'F4c-family-after'])}
<h2>Grow the tree upward<span>a new person</span></h2>
${row(['F5a-family-tap-parent', 'F5b-find', 'F5c-form', 'F5d-family-after'])}`);
  await sheet('family-flows-2.png', `
<header>${logo}<h1>From the family page into the same flow, part 2 of 2</h1></header>
<h2>Phase 2: the foot row, person first</h2>
${row(['F6a-foot-row', 'F6b-find', 'F6c-how', 'F6d-husband'])}`);

  // The person page: before and after
  const live = path.join(root, 'app/screenshots/beta-39-s3-person-slots.png');
  const liveFig = `<figure><div class="prop">Before: the live app</div><div class="lbl">Live<span>Tony’s page today</span></div><div class="cap">Add rows look like person rows: a plus in a grey circle, a 19 px label in ink, a chevron, 76 high. With every group full, “Add a brother or sister” is as loud as Tina.</div><div class="shot"><img src="file://${live}"></div></figure>`;
  await sheet('person-page.png', `
<header>${logo}<h1>The person page: quiet add rows, and the brother row in view</h1></header>
<p class="idea">People already added matter more than the add rows. One quiet add row style on every page: a plus with no circle, grey words, no chevron, one line, still a 48 px target. Brothers and sisters move to the top of the relatives so “Add a brother or sister” is in view on arrival (expert G).</p>
<h2>Before and after<span>the same page, Tony’s</span></h2>
${row([liveFig, 'P1-tony-after', 'P5-quiet-row-spec'])}
<h2>Joy’s page<span>375 × 812, as the phone shows it</span></h2>
${row(['P2-joy-full', 'P3-joy-full-end', 'P4-joy-nearly-empty'])}`);

  // Overview, in three parts, two columns to read on a phone
  const ofig = (id, cap, rec, kind = 'rec') => `<figure>${rec ? `<div class="${kind}" style="font-size:20px">${rec}</div>` : ''}${img(id)}<div class="cap">${cap}</div></figure>`;
  await sheet('overview-1.png', `
<header>${logo}<h1>Search first: overview, 1 of 3</h1></header>
<p class="idea">Connecting two people already in the tree should be the easy path, from a person’s page and from the family page. Full sheets: find-flow, family-options, family-flows, person-page. Fictional sample family.</p>
<h2>1. From a person’s page</h2>
<div class="grid">
${ofig('01-joy-page', '1. “Add a brother or sister” is in view on arrival, in the new quiet style.')}
${ofig('02-find-before-typing', '2. Likely people first, keyboard up, “Add a new person” just above it.')}
${ofig('05-linked-status', '3. One tap links Jojy. “Linked Jojy as Joy’s brother.” with Undo.')}
${ofig('04b-find-close-spelling', 'A close spelling is listed, so no second Jojy is made.')}
${ofig('17c-two-mothers', 'No limits: a second mother, with no warning.')}
${ofig('10-form-name-carried', 'Someone new: the form opens with the name filled in.')}
</div>`, 'ov');
  await sheet('overview-2.png', `
<header>${logo}<h1>Search first: overview, 2 of 3</h1></header>
<h2>2. The family page: recommended and fallback</h2>
<div class="grid">
${ofig('o-M1', 'Recommended (A + B), 15 people: a hint and a child row on each of three lines.', 'Recommended')}
${ofig('o-O1', 'Fallback: option 1 capped at five, with Ouseph’s brother or sister row.', 'Fallback', 'prop')}
${ofig('M3b-30-screen-2', 'Recommended, 30 people, second screen: people only.', 'Recommended')}
${ofig('O3b-30-screen-2', 'Fallback, 30 people, second screen: rows by page order.', 'Fallback', 'prop')}
</div>
<h2>3. The person page</h2>
<div class="grid">
${ofig('P2-joy-full', 'Quiet add rows under each group; brothers and sisters first.', 'Expert G')}
${ofig('P4-joy-nearly-empty', 'A nearly empty page reads as places, not black buttons.', 'Quiet add rows', 'prop')}
</div>`, 'ov');
  await sheet('overview-3.png', `
<header>${logo}<h1>Search first: overview, 3 of 3</h1></header>
<h2>4. From the family page, the same flow</h2>
<div class="grid">
${ofig('F4a-family-tap', '1. Tap the row at the end of Joy’s line.')}
${ofig('F4c-family-after', '2. Tina is on Joy’s line; Undo on the status line.')}
</div>
<div class="box"><b>For the owner to decide</b><br>1. Drop “Add Ouseph’s brother or sister” from the family page? (the expert’s suggestion; it stays on Ouseph’s page)<br>2. At 150% text and above, open the find screen without the keyboard when there are guesses? (our default, frame 13)<br>3. Brothers and sisters first on the person page, so the add row is in view? (frame 01, P2)<br>4. The quiet add row on the find screen too, for “Add a new person”?</div>`, 'ov');

  // Clean up PNGs that are not in this set.
  const keep = new Set(sizes.map(([f]) => f));
  for (const f of fs.readdirSync(pngDir)) if (f.endsWith('.png') && !keep.has(f)) { fs.unlinkSync(path.join(pngDir, f)); console.log('removed stale', f); }
  console.log('\nSHEETS');
  for (const [f, w, h] of sizes) if (!/^[0-9A-Z]/.test(f)) console.log(f, w + 'x' + h);
  console.log('\nFRAMES');
  for (const [f, w, h] of sizes) if (/^[0-9A-Z]/.test(f)) console.log(f, w + 'x' + h);

  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} frames with warnings` : 'no warnings');
})();

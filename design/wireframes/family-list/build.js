#!/usr/bin/env node
// The family page as a simple, scrollable list (Tony, 28 Dec 2026: the indented thread lines are "confusing to scroll and
// understand quickly"). Follows _bmad-output/planning-artifacts/family-page-critique.md. A 28-person, 4-generation family.
//   Today: the tree with steps and 1 px lines, for comparison.
//   L1 (critique A, recommended): a flat list grouped by household. Each household is a header row that folds; plain
//      full-width rows inside; everyone appears once: under their parents, with a quiet "Thomas's family ↓" line that
//      scrolls to and opens their own household further down.
//   L2 (critique C): generations as sections; line 2 says whose child.
//   L3 (critique B): couple rows with an in-place "Children: …" row that opens under them, one left bar, no steps.
// One shared tree: no "You" tag, no pinned group. Reuses ../remove-link/build.js (live avatars, batch 1 kit).
// One sheet at 1x: png/family-list-overview.png.  Usage: node design/wireframes/family-list/build.js
const fs = require('fs'), os = require('os'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, wf = path.join(dir, '..'), b1dir = path.join(wf, 'backlog-batch-1'), root = path.join(wf, '../..');
const pngDir = path.join(dir, 'png');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'veedu-family-list-'));
fs.mkdirSync(pngDir, { recursive: true });
const read = (f) => fs.readFileSync(path.join(wf, f), 'utf8');
const cut = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < i) throw new Error(what + ' changed: block not found'); return s.slice(i, j); };
const H = new Function('fs', 'path', 'wf', 'b1dir', 'root', 'tmp', 'read', 'cut',
  cut(read('remove-link/build.js'), '// ---------- live avatars', '// ---------- pages ----------', 'remove-link helpers') +
  '\nreturn { G, K, ic, mark, status, topbar, tabs, group, P, Q, sheetCss, pngSize, css, PAGE_CSS };')(
  fs, path, wf, b1dir, root, tmp, read, cut);
const { G, K, ic, mark, status, topbar, tabs, group, P, Q, sheetCss, pngSize, css, PAGE_CSS } = H;
const T = (s) => s.replace(/'/g, '’');

// ---------- the family: name → [second line (real name first where it differs), gender, in memory] ----------
const PEOPLE = {
  Appachan: ['Ouseph · Kokkad family', 'm', 1], Ammachi: ["Annamma · Appachan's wife", 'f', 1],
  Achachen: ["Varkey · Appachan's son · age 84", 'm'], Peramachi: ["Monamma · Achachen's wife · age 80", 'f'],
  Mathew: ["Appachan's son · age 80", 'm'], Annie: ["Mathew's wife · age 76", 'f'],
  Baby: ["Elizabeth · Appachan's daughter", 'f'], Thankachan: ["Baby's husband", 'm'],
  Memachan: ["James · Achachen's son · age 58", 'm'], Kunju: ["Mariamma · Memachan's wife", 'f'],
  Joy: ["Achachen's son · age 52", 'm'], Mini: ["Joy's wife · age 50", 'f'],
  Jojy: ["Achachen's son · age 49", 'm'], Jaya: ["Jojy's wife · age 46", 'f'],
  Kunjumol: ["Achachen's daughter · age 45", 'f'],
  Thomas: ["Mathew's son · age 50", 'm'], Lissy: ["Thomas's wife · age 47", 'f'], Achu: ["Mathew's son · age 46", 'm'],
  Tony: ["Memachan's son · age 30", 'm'], Tina: ["Memachan's daughter · age 27", 'f'], Anu: ["Memachan's daughter · age 24", 'f'],
  Rosy: ["Joy's daughter · age 26", 'f'], Biju: ["Joy's son · age 23", 'm'],
  Jose: ["Thomas's son · age 20", 'm'], Mary: ["Thomas's daughter · age 17", 'f'],
  Kuttan: ['Kokkad family', 'm'], Varghese: ['Kokkad family · age 61', 'm'], Rosamma: ["Varghese's wife", 'f'],
};
for (const [n, [, g]] of Object.entries(PEOPLE)) G[n] = g;
const row = (n, o = {}) => P(n, T(PEOPLE[n][0]), '', { lv: o.lv, id: o.id, spouse: o.sp, mem: PEOPLE[n][2] });
const kidsrow = (o = {}) => `<div class="kidsrow"${o.lv != null ? ` style="--lv:${o.lv}"` : ''}><div class="txt"><div class="k1"><span>Children:</span> Bibin, Binu</div><div class="k2">Puthenpurakkal family</div></div>${ic('chev', 'chev')}</div>`;
const names = (l) => (l.length <= 3 ? (l.length === 1 ? l[0] : `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}`) : `${l[0]}, ${l[1]} and ${l.length - 2} more`);
// Households, eldest first, each household's own children's households right after it (depth first).
const HH = [
  { id: 'h1', a: 'Appachan', b: 'Ammachi', top: true, kids: ['Achachen', 'Mathew', 'Baby'], fam: { Achachen: 'h2', Mathew: 'h6' }, after: { Baby: 'baby' }, adds: ['Add a child of Appachan', "Add Appachan's father or mother"] },
  { id: 'h2', a: 'Achachen', b: 'Peramachi', of: "Appachan's son", kids: ['Memachan', 'Joy', 'Jojy', 'Kunjumol'], fam: { Memachan: 'h3', Joy: 'h4', Jojy: 'h5' }, adds: ['Add a child of Achachen'] },
  { id: 'h3', a: 'Memachan', b: 'Kunju', of: "Achachen's son", kids: ['Tony', 'Tina', 'Anu'], adds: ['Add a child of Memachan'] },
  { id: 'h4', a: 'Joy', b: 'Mini', of: "Achachen's son", kids: ['Rosy', 'Biju'], adds: ['Add a child of Joy'] },
  { id: 'h5', a: 'Jojy', b: 'Jaya', of: "Achachen's son", kids: [], adds: ['Add a child of Jojy'] },
  { id: 'h6', a: 'Mathew', b: 'Annie', of: "Appachan's son", kids: ['Thomas', 'Achu'], fam: { Thomas: 'h7' }, adds: ['Add a child of Mathew'] },
  { id: 'h7', a: 'Thomas', b: 'Lissy', of: "Mathew's son", kids: ['Jose', 'Mary'], adds: ['Add a child of Thomas'] },
];
const count = (h) => (h.kids.length ? `${h.kids.length} ${h.kids.length === 1 ? 'child' : 'children'}` : 'No children added');
const countS = (h) => (h.kids.length ? count(h) : 'No children');
const topbarE = () => topbar('back').replace('<div class="slot"></div></div>', `<div class="tedit">${ic('edit')}<span>Edit</span></div></div>`);
const pageHead = (extra = '') => `${status}${topbarE()}<div class="body vs end24"><h1 class="title" style="padding-top:12px">Kokkad family</h1><p class="meta" style="margin-top:4px">28 people</p>${extra}`;
const foot = `<div class="addsep"></div><div class="rows">${Q('Add someone to this family')}</div></div>${tabs()}`;

// ---------- L1: households ----------
const shead = (h, open, o = {}) => `<div class="sh${o.big ? ' nost' : ''}" id="s-${h.id}" role="button" aria-expanded="${open}" aria-label="${T(`${h.a} and ${h.b}${h.of ? `, ${h.of}` : ''}, ${count(h)}`)}">
  <div class="st"><div class="sn">${h.a} and ${h.b}</div><div class="sm">${T(h.of ? `${h.of} · ${count(h)}` : count(h))}</div></div>${ic('down', open ? 'up' : '')}</div>`;
const famLine = (kid, hid) => `<a class="famlink" data-to="${hid}" role="button" aria-label="${T(`Go to ${kid}'s family`)}">${T(`${kid}'s family`)} ↓</a>`;
const l1Section = (h, folded, o) => {
  const open = !folded.has(h.id);
  let rowsHtml = '';
  if (open) {
    const r = [];
    if (h.top) r.push(row(h.a));
    r.push(row(h.b));
    for (const k of h.kids) {
      const kr = row(k);
      r.push(h.fam && h.fam[k] ? kr.replace('</div><svg class="ic chev"', `${famLine(k, h.fam[k])}</div><svg class="ic chev"`) : kr);
      if (h.after && h.after[k] === 'baby') r.push(row('Thankachan'), kidsrow());
    }
    for (const a of h.adds) r.push(Q(T(a)));
    rowsHtml = `<div class="rows">${r.join('')}</div>`;
  }
  return `<section class="hh">${shead(h, open, o)}${rowsHtml}</section>`;
};
const l1 = (folded = new Set(), o = {}) => `${pageHead()}
  <div class="group first gwith">Eldest first<a class="all tgt" role="button">${folded.size ? 'Open all' : 'Fold all'}</a></div>
  ${HH.map((h) => l1Section(h, folded, o)).join('')}
  ${group('Not linked yet', '3 people')}<p class="meta nlh">Tap a person to link them.</p>
  ${l1Section({ id: 'n1', a: 'Varghese', b: 'Rosamma', top: true, kids: [], adds: [] }, folded, o).replaceAll('No children added', '2 people')}
  <div class="rows">${row('Kuttan')}</div>
  ${foot}`;

// ---------- L1 with the family path (Tony, 28 Dec 2026: show grandfather → father → son) ----------
// Each household header: line 1 the couple (the fold button, with the chevron); line 2 the line of descent,
// "Appachan › Achachen › Joy · 2 children". Each earlier name is a link (48 target) that scrolls to and opens that
// household, so the path is also the way up: no extra "↑" control. The eldest household has no path, only its count.
// Wraps only after "›" (each name is kept whole). A 4-generation line is added: Tony and Neha, with Kevin.
Object.assign(PEOPLE, { Neha: ["Tony's wife · age 29", 'f'], Kevin: ["Tony's son · age 2", 'm'] });
G.Neha = 'f'; G.Kevin = 'm';
const HHP = HH.map((h) => ({ ...h }));
HHP.find((h) => h.id === 'h3').fam = { Tony: 'h3b' };
HHP.splice(HHP.findIndex((h) => h.id === 'h3') + 1, 0, { id: 'h3b', a: 'Tony', b: 'Neha', kids: ['Kevin'], adds: ['Add a child of Tony'] });
const LINE = { h1: [], h2: ['h1'], h3: ['h1', 'h2'], h3b: ['h1', 'h2', 'h3'], h4: ['h1', 'h2'], h5: ['h1', 'h2'], h6: ['h1'], h7: ['h1', 'h6'] };
const headOf = (id) => HHP.find((h) => h.id === id).a;
const pathLine = (h) => {
  const up = LINE[h.id] || [];
  if (!up.length) return '';
  const seg = up.map((id) => `<span class="seg"><a class="pl" data-to="${id}" aria-label="${T(`${headOf(id)}'s family`)}">${headOf(id)}</a><i>›</i></span>`).join('');
  return `<nav class="pp" aria-label="Family line">${seg}<span class="seg"><b>${h.a}</b></span></nav>`;
};
const sheadP = (h, open) => `<div class="shp" id="s-${h.id}"><div class="shb" role="button" aria-expanded="${open}" aria-label="${T(`${h.a} and ${h.b}, ${count(h)}`)}"><div class="sn">${h.a} and ${h.b}</div><span class="cnt">${countS(h)}</span>${ic('down', open ? 'up' : '')}</div>${pathLine(h)}</div>`;
const l1pSection = (h, folded) => {
  const open = !folded.has(h.id);
  let rowsHtml = '';
  if (open) {
    const r = [];
    if (h.top) r.push(row(h.a));
    r.push(row(h.b));
    for (const k of h.kids) {
      const kr = row(k);
      r.push(h.fam && h.fam[k] ? kr.replace('</div><svg class="ic chev"', `${famLine(k, h.fam[k])}</div><svg class="ic chev"`) : kr);
      if (h.after && h.after[k] === 'baby') r.push(row('Thankachan'), kidsrow());
    }
    for (const a of h.adds) r.push(Q(T(a)));
    rowsHtml = `<div class="rows">${r.join('')}</div>`;
  }
  return `<section class="hh">${sheadP(h, open)}${rowsHtml}</section>`;
};
const pageHeadP = () => `${status}${topbarE()}<div class="body vs end24"><h1 class="title" style="padding-top:12px">Kokkad family</h1><p class="meta" style="margin-top:4px">30 people</p>`;
const l1p = (folded = new Set()) => `${pageHeadP()}
  <div class="group first gwith">Eldest first<a class="all tgt" role="button">${folded.size ? 'Open all' : 'Fold all'}</a></div>
  ${HHP.map((h) => l1pSection(h, folded)).join('')}
  ${group('Not linked yet', '3 people')}<p class="meta nlh">Tap a person to link them.</p>
  ${l1pSection({ id: 'n1', a: 'Varghese', b: 'Rosamma', top: true, kids: [], adds: [] }, folded).replaceAll('No children added', '2 people')}
  <div class="rows">${row('Kuttan')}</div>
  ${foot}`;

// ---------- L2: generations ----------
const GENS = [
  ['Eldest generation', ['Appachan', 'Ammachi']],
  ['Second generation', ['Achachen', 'Peramachi', 'Mathew', 'Annie', 'Baby', 'Thankachan']],
  ['Third generation', ['Memachan', 'Kunju', 'Joy', 'Mini', 'Jojy', 'Jaya', 'Kunjumol', 'Thomas', 'Lissy', 'Achu']],
  ['Fourth generation', ['Tony', 'Tina', 'Anu', 'Rosy', 'Biju', 'Jose', 'Mary']],
];
const l2 = (folded = new Set()) => `${pageHead()}
  ${GENS.map(([g, ppl], i) => `<section class="hh"><div class="sh" role="button" aria-expanded="${!folded.has(i)}" aria-label="${g}, ${ppl.length} people"><div class="st"><div class="sn">${g}</div><div class="sm">${ppl.length} people</div></div>${ic('down', folded.has(i) ? '' : 'up')}</div>
  ${folded.has(i) ? '' : `<div class="rows">${ppl.map((n) => row(n) + (n === 'Thankachan' ? kidsrow() : '')).join('')}</div>`}</section>`).join('')}
  ${group('Not linked yet', '3 people')}<div class="rows">${row('Varghese')}${row('Rosamma')}${row('Kuttan')}</div>
  ${foot}`;

// ---------- L3: couple rows, "Children: …" opens in place, one left bar ----------
const sum = (kids, open, who) => `<div class="sumrow" role="button" aria-expanded="${open}" aria-label="${T(`${who}'s children: ${names(kids)}`)}"><div class="txt"><span>Children:</span> ${names(kids)}</div>${ic('down', open ? 'up' : '')}</div>`;
const l3 = (open = new Set(['h1'])) => {
  const block = (h) => {
    const r = [row(h.a), row(h.b)];
    if (h.kids.length) {
      r.push(sum(h.kids, open.has(h.id), h.a));
      if (open.has(h.id)) {
        const inner = [];
        for (const k of h.kids) {
          const sub = HH.find((x) => x.a === k);
          if (sub) inner.push(block(sub));
          else { inner.push(row(k)); if (h.after && h.after[k] === 'baby') inner.push(row('Thankachan'), kidsrow()); }
        }
        inner.push(Q(T(h.adds[0])));
        r.push(`<div class="bar">${inner.join('')}</div>`);
      }
    } else r.push(Q(T(h.adds[0])));
    return r.join('');
  };
  return `${pageHead()}<div class="group first">Eldest first</div><div class="rows">${block(HH[0])}${Q(T("Add Appachan's father or mother"))}</div>
  ${group('Not linked yet', '3 people')}<div class="rows">${row('Varghese')}${row('Rosamma')}${row('Kuttan')}</div>${foot}`;
};

// ---------- Today: steps and 1 px lines ----------
const today = () => {
  const r = [], lines = [];
  const R = (n, lv, x = {}) => r.push(row(n, { lv, ...x }));
  r.push(Q(T("Add Appachan's father or mother")));
  R('Appachan', 0, { id: 'ap' }); R('Ammachi', 0, { id: 'am', sp: 1 });
  R('Achachen', 1, { id: 'ac' }); R('Peramachi', 1, { id: 'pe', sp: 1 });
  R('Memachan', 2, { id: 'me' }); R('Kunju', 2, { id: 'ku', sp: 1 });
  R('Tony', 3); R('Tina', 3); R('Anu', 3, { id: 'anu' }); lines.push(['ku', 'anu']);
  R('Joy', 2); R('Mini', 2, { id: 'mi', sp: 1 }); R('Rosy', 3); R('Biju', 3, { id: 'bi' }); lines.push(['mi', 'bi']);
  R('Jojy', 2); R('Jaya', 2, { sp: 1 }); R('Kunjumol', 2, { id: 'km' }); lines.push(['pe', 'km']);
  r.push(Q(T('Add a child of Achachen'), { lv: 2 }));
  R('Mathew', 1, { id: 'ma' }); R('Annie', 1, { id: 'an', sp: 1 });
  R('Thomas', 2); R('Lissy', 2, { id: 'li', sp: 1 }); R('Jose', 3); R('Mary', 3, { id: 'mr' }); lines.push(['li', 'mr']);
  R('Achu', 2, { id: 'au' }); lines.push(['an', 'au']);
  R('Baby', 1, { id: 'ba' }); R('Thankachan', 1, { sp: 1 }); r.push(kidsrow({ lv: 1 })); lines.push(['am', 'ba']);
  r.push(Q(T('Add a child of Appachan'), { lv: 1 }));
  return `${pageHead()}<div class="group first">Eldest first</div><div class="rows thread m4">${r.join('')}${lines.map(([a, b]) => `<div class="tl" data-from="${a}" data-to="${b}"></div>`).join('')}</div>
  ${group('Not linked yet', '3 people')}<p class="meta nlh">Tap a person to link them.</p><div class="hhl">Varghese and Rosamma</div><div class="rows">${row('Varghese')}${row('Rosamma')}${row('Kuttan')}</div>${foot}`;
};

const LCSS = `<style>
.tl{width:1px!important}
.hh{border-top:1px solid var(--hairline)}
.hh+.group{margin-top:28px}
.sh{position:sticky;top:0;z-index:4;background:#fff;display:flex;align-items:center;gap:12px;min-height:56px;padding:8px 0;margin:0}
.sh.nost{position:static}
.sh .st{flex:1;min-width:0}
.sh .sn{font-size:calc(17px*var(--k));line-height:1.35;font-weight:700;overflow-wrap:anywhere}
.sh .sm{font-size:calc(16px*var(--k));line-height:1.35;color:var(--muted)}
.sh .ic{width:22px;height:22px;flex:none;color:var(--ink);transition:none}
.sh .ic.up{transform:rotate(180deg)}
.famlink{display:inline-flex;align-items:center;min-height:32px;margin:0 0 -6px;font-size:calc(16px*var(--k));font-weight:600;color:var(--ink);text-decoration:underline;text-underline-offset:3px;position:relative}
.famlink:after{content:"";position:absolute;left:-8px;right:-8px;top:-8px;bottom:-8px}
.gwith{display:flex;align-items:center;justify-content:space-between}
.gwith:after{display:none}
.all{display:inline-flex;align-items:center;min-height:48px;margin:-14px 0;font-size:calc(16px*var(--k));font-weight:500;letter-spacing:0;text-transform:none;color:var(--muted);text-decoration:underline;text-underline-offset:3px}
.sumrow{display:flex;align-items:center;gap:12px;min-height:48px;padding:4px var(--gutter) 12px calc(var(--gutter) + 62px);font-size:calc(16px*var(--k));line-height:1.4;font-weight:600}
.sumrow .txt{flex:1;min-width:0}
.sumrow span{color:var(--muted);font-weight:400}
.sumrow .ic{width:20px;height:20px;color:var(--border);flex:none}
.sumrow .ic.up{transform:rotate(180deg)}
.bar{margin-left:var(--gutter);border-left:3px solid var(--hairline)}
.bar .prow,.bar .qadd,.bar .kidsrow,.bar .sumrow{padding-left:12px}
.bar .sumrow{padding-left:74px}
.bar .kidsrow{padding-left:74px}
.kidsrow{padding-left:calc(var(--gutter) + 62px + var(--lv,0)*var(--step,32px))}
.frame[style*="--k:2"] .sh{position:static}
.shp{position:sticky;top:0;z-index:4;background:#fff;padding-bottom:4px}
.shb{display:flex;align-items:center;gap:12px;min-height:48px}
.shb .sn{flex:1;min-width:0;font-size:calc(17px*var(--k));line-height:1.35;font-weight:700;overflow-wrap:anywhere}
.shb .ic{width:22px;height:22px;flex:none}
.shb .ic.up{transform:rotate(180deg)}
.pp,.pp0{font-size:calc(16px*var(--k));line-height:1.4;color:var(--muted);margin-top:-6px}
.pp{display:flex;flex-wrap:wrap;align-items:baseline;column-gap:6px}
.pp .seg{white-space:nowrap;display:inline-flex;align-items:baseline;gap:6px}
.pp .pl{position:relative;color:var(--muted);font-weight:500;text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:3px}
.pp .pl:after{content:"";position:absolute;left:-6px;right:-6px;top:calc(50% - 24px);height:48px}
.pp i{font-style:normal;color:var(--border)}
.pp b{color:var(--ink);font-weight:500}
.shb .cnt{flex:none;font-size:calc(16px*var(--k));color:var(--muted);white-space:nowrap}
.frame[style*="--k:2"] .shb{flex-wrap:wrap;row-gap:0}
.frame[style*="--k:2"] .shb .sn{flex-basis:calc(100% - 34px)}
.frame[style*="--k:2"] .shp{position:static}
</style>`;

// ---------- frames ----------
const FOLD_SOME = new Set(['h3', 'h4', 'h5', 'h7']);
const ALL = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'h7', 'n1']);
const F = [
  { id: 'today', grp: 1, lbl: 'Today', tag: 'before', tagText: 'Live today', html: today(), long: true, note: 'Steps and lines: the name column shrinks with each step; scroll and a line loses its parent.' },
  { id: 'l1', grp: 1, lbl: 'L1 · all open', tag: 'before', tagText: 'L1 first draft', html: l1(), long: true, note: 'Households in eldest-first order; full-width rows; everyone once. “Thomas’s family ↓” scrolls to and opens his household.' },
  { id: 'l1f', grp: 1, lbl: 'L1 · some folded', tag: 'before', tagText: 'L1 first draft', html: l1(FOLD_SOME), note: 'Tap a header to fold it to one row; the count stays. Folds are kept on this phone.' },
  { id: 'l1all', grp: 1, lbl: 'L1 · all folded', tag: 'before', tagText: 'L1 first draft', html: l1(ALL), note: '“Fold all” gives a one-screen index of the households; “Open all” brings everyone back.' },
  { id: 'l1s', grp: 1, lbl: 'L1 · sticky header', tag: 'before', tagText: 'L1 first draft', html: l1(), scroll: 's-h3', at: -170, note: 'Scrolled into Memachan’s household: its header stays at the top, so you always know whose rows these are.' },
  { id: 'l1n', grp: 1, lbl: 'L1 · 320 px', tag: 'before', tagText: 'L1 first draft', html: l1(), w: 320, scroll: 's-h2', at: 0, note: 'Full width at every step; the same list as 375.' },
  { id: 'l1b', grp: 1, lbl: 'L1 · 200% text', tag: 'before', tagText: 'L1 first draft', html: l1(new Set(), { big: true }), k: 2, scroll: 's-h2', at: 0, note: 'The same list at every text size; headers don’t stick here (they’d cover too much).' },
  { id: 'l2', grp: 2, lbl: 'L2 · generations', tag: 'prop', tagText: 'Option', html: l2(), note: 'Simple to scan by age, but brothers sit apart from their wives’ families and add rows have no place.' },
  { id: 'l2f', grp: 2, lbl: 'L2 · two folded', tag: 'prop', tagText: 'Option', html: l2(new Set([0, 1])), note: 'Folding works the same way; “whose child” rests on line 2 alone.' },
  { id: 'l3', grp: 2, lbl: 'L3 · children open in place', tag: 'prop', tagText: 'Option', html: l3(new Set(['h1'])), note: 'Closest to today: a couple, then “Children: …”, opening under them behind one bar.' },
  { id: 'l3n', grp: 2, lbl: 'L3 · a second level open', tag: 'prop', tagText: 'Option', html: l3(new Set(['h1', 'h2'])), scroll: 'top', note: 'Opening Achachen’s children adds a second bar: nesting creeps back.' },
];
const PFOLD = new Set(['h1', 'h2', 'h3', 'h3b', 'h4', 'h5', 'h6', 'h7', 'n1']);
const FP = [
  { id: 'p-open', lbl: 'All open', html: l1p(), long: true, note: 'Under each couple, the line of descent: “Appachan › Achachen › Joy”; the count sits by the chevron. Earlier names are links up.' },
  { id: 'p-sticky', lbl: 'Sticky header, mid-scroll', html: l1p(), scroll: 's-h4', at: -150, note: 'Deep in Joy’s household: the header and its path stay at the top, so the generation is always in view.' },
  { id: 'p-fold', lbl: 'Fold all', html: l1p(PFOLD), note: 'Folded, the headers read like an outline of the family, generation by generation.' },
  { id: 'p-long', lbl: 'A 4-generation line', html: l1p(), scroll: 's-h3b', at: 0, note: '“Appachan › Achachen › Memachan › Tony” fits one line at 375.' },
  { id: 'p-long320', lbl: '4 generations, 320 px', html: l1p(), w: 320, scroll: 's-h3b', at: 0, note: 'At 320 it wraps after a “›”, never inside a name.' },
  { id: 'p-320', lbl: '320 px', html: l1p(), w: 320, scroll: 's-h2', at: 0, note: 'Full-width rows; the same list as at 375.' },
  { id: 'p-200', lbl: '200% text', html: l1p(), k: 2, scroll: 's-h4', at: 0, note: 'The path wraps name by name; headers don’t stick at this size.' },
];
const page = (f) => `<!doctype html><html lang="en"><head><meta charset="utf-8">${css}${PAGE_CSS}${LCSS}</head>
<body style="margin:0"><main class="frame tabbed${f.long ? ' long' : ''}${f.w === 320 ? ' w320' : ''}"${f.k ? ` style="--k:${f.k}"` : ''}>${f.html}</main>
<script>${K.drawLines.toString()}</script></body></html>`;

(async () => {
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 })).newPage();
  let warnings = 0;
  for (const f of [...F, ...FP]) {
    await p.setViewportSize({ width: f.w || 375, height: 812 });
    fs.writeFileSync(path.join(tmp, f.id + '.html'), page(f));
    await p.goto('file://' + path.join(tmp, f.id + '.html'));
    await p.evaluate(() => document.fonts.ready);
    const out = await p.evaluate(([scroll, at]) => {
      if (document.querySelector('.tl')) drawLines();
      const vs = document.querySelector('.frame:not(.long) .body.vs');
      if (vs && scroll && scroll !== 'top') vs.scrollTop += document.getElementById(scroll).getBoundingClientRect().top - vs.getBoundingClientRect().top - at;
      if (vs && scroll === 'top') vs.scrollTop = 330;
      const fr = document.querySelector('.frame'), r = fr.getBoundingClientRect(), o = [];
      for (const e of fr.querySelectorAll('*')) { const q = e.getBoundingClientRect(); if (q.width && (q.right > r.right + 0.5 || q.left < r.left - 0.5)) o.push('wide: ' + (e.className.baseVal ?? e.className)); }
      for (const e of fr.querySelectorAll('.sh,.shb,.sumrow,.tgt,.prow,.qadd,.kidsrow,.topbar .slot,.tedit')) { const q = e.getBoundingClientRect(); if (q.height && (q.height < 47.5 || q.width < 47.5)) o.push(`small target ${Math.round(q.width)}x${Math.round(q.height)}: ${e.className}`); }
      // The family link: its hit area (the ::after) is 48 tall; check the element plus 16.
      for (const e of fr.querySelectorAll('.famlink')) { const q = e.getBoundingClientRect(); if (q.height + 16 < 47.5) o.push('small famlink'); }
      // Path links: their hit areas (48 tall, 6 past each side) must not overlap each other.
      const pls = [...fr.querySelectorAll('.pp .pl')].map((e) => e.getBoundingClientRect());
      for (let i = 1; i < pls.length; i++) { const a = pls[i - 1], c = pls[i]; if (Math.abs(a.top - c.top) < 2 && c.left - 6 < a.right + 6) o.push('path links overlap'); }
      return o;
    }, [f.scroll, f.at ?? 0]);
    if (out.length) { warnings++; console.log('WARN', f.id, [...new Set(out)]); }
    await p.locator('.frame').screenshot({ path: path.join(tmp, f.id + '.png') });
  }
  const logo = mark.replace('<svg', '<svg width="44" height="44"');
  const fig = (f) => `<figure style="width:${f.w || 375}px"><div class="${f.tag}">${f.tagText}</div><div class="lbl">${f.lbl}</div><div class="cap">${f.note}</div>
    <div class="shot"><img style="width:${f.w || 375}px" src="file://${path.join(tmp, f.id + '.png')}"></div></figure>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:36px} figure .cap{min-height:96px} h2{margin-top:44px} .pc2{font-size:19px;font-weight:500;margin-top:8px;max-width:2480px;line-height:1.5} .pc2 b{font-weight:700}</style></head><body>
<header>${logo}<h1>The family page as a simple list</h1></header>
<p class="idea" style="max-width:2480px">Tony: the steps and lines are confusing to scroll and read quickly. A 28-person, four-generation family, true size. Each option drops the lines, gives every row the full width, and lets you fold parts away. The words on line 2 (“Achachen’s son”) already say whose child each person is.</p>
<h2>Today and L1: households you can fold</h2>
<p class="pc2"><b>L1</b> + each household has a name, rows are full width and even, and the page is the same at every text size. &nbsp; − a married child is in his parents’ household, and his own household comes further down (one tap on “Thomas’s family ↓”).</p>
<div class="row">${F.filter((f) => f.grp === 1).map(fig).join('')}</div>
<h2>L2 and L3, for comparison</h2>
<p class="pc2"><b>L2</b> + quick to scan by age − whose child rests on line 2 alone; no place for “Add a child of Joy”. &nbsp;&nbsp; <b>L3</b> + closest to today − every level you open adds a bar, so the steps come back.</p>
<div class="row">${F.filter((f) => f.grp === 2).map(fig).join('')}
<div class="note" style="flex:none;width:1000px;margin-top:150px"><b>Recommendation: L1</b> (now with the family path: see family-list-L1-path.png). It answers “whose rows am I looking at?” with a named header that stays on screen, gives every row the full width, and folds by the household, the unit people think in. Everyone appears once: under their parents, with “Thomas’s family ↓” pointing to his own household, which follows in eldest-first order. “Not linked yet” uses the same sections, so the page has one pattern.<br><br>
<b>Add rows:</b> last in each household, quiet, as today (“Add a child of Joy”); “Add Appachan’s father or mother” closes the first household.<br><br>
<b>Screen readers:</b> a header is a button: “Achachen and Peramachi, Appachan’s son, 4 children, expanded”. “Thomas’s family” reads “Go to Thomas’s family”. Rows read as today.<br><br>
<b>Rules:</b> a row still opens the person; folds are remembered on this phone; Search opens a folded household; a new child opens its household. “Fold all” is one quiet link. At 150% text and over the headers stop sticking.</div></div>
</body></html>`;
  const t = path.join(tmp, 'sheet.html'); fs.writeFileSync(t, html);
  const sp = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
  await sp.goto('file://' + t); await sp.evaluate(() => document.fonts.ready);
  await sp.waitForFunction(() => [...document.images].every((i) => i.complete));
  const out = path.join(pngDir, 'family-list-overview.png');
  await sp.locator('body').screenshot({ path: out });
  const [w, h] = pngSize(out);
  if (w > 3000 || h > 7500) { warnings++; console.log('WARN sheet is', w + 'x' + h); }
  console.log('family-list-overview.png', w + 'x' + h);
  {
    const html2 = `<!doctype html><html><head><meta charset="utf-8"><style>${sheetCss}
.row{gap:36px} figure .cap{min-height:96px} .note{max-width:2480px}</style></head><body>
<header>${logo}<h1>L1 with the family path: grandfather › father › son</h1></header>
<p class="idea" style="max-width:2480px">Tony: flat sections lose the hierarchy. Each household header now carries its line of descent. A 30-person family with a fourth generation (Tony and Neha), true size.</p>
<div class="row">${FP.map((f) => fig({ ...f, tag: 'rec', tagText: 'L1 · path' })).join('')}</div>
<p class="note"><b>Recommendation: L1 with the path.</b> The path puts the generations back in words (“Appachan › Achachen › Joy”) without steps or lines, stays on screen in the sticky header, and turns “Fold all” into an outline. The earlier names are links that scroll to and open that household, so going up needs no extra “↑” control; going down stays “Joy’s family ↓” on the child’s row. The count moves to the couple line, beside the chevron (“2 children ˄”), so the path keeps one line at 375 for four generations and wraps only after “›”; the eldest household has no path, just its couple line.<br><br>
<b>Screen readers:</b> the couple line is the fold button, “Joy and Mini, 2 children, expanded”. Then a short navigation, “Family line”: links “Appachan’s family”, “Achachen’s family”, then “Joy”. Plain names in order, no “grandson’s family” chains.<br><br>
<b>Targets:</b> the couple line is 48 tall; each path name has its own 48 hit area, the line itself is not a button. The eldest household has no path line.</p>
</body></html>`;
    const t2 = path.join(tmp, 'sheet2.html'); fs.writeFileSync(t2, html2);
    const sp2 = await (await b.newContext({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 })).newPage();
    await sp2.goto('file://' + t2); await sp2.evaluate(() => document.fonts.ready);
    await sp2.waitForFunction(() => [...document.images].every((i) => i.complete));
    const out2 = path.join(pngDir, 'family-list-L1-path.png');
    await sp2.locator('body').screenshot({ path: out2 });
    const [w2, h2] = pngSize(out2);
    if (w2 > 3000 || h2 > 7500) { warnings++; console.log('WARN sheet is', w2 + 'x' + h2); }
    console.log('family-list-L1-path.png', w2 + 'x' + h2);
  }
  await b.close();
  if (!process.env.KEEP) fs.rmSync(tmp, { recursive: true, force: true }); else console.log('kept', tmp);
  console.log(warnings ? `${warnings} with warnings` : 'no warnings');
})();

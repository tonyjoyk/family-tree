#!/usr/bin/env node
// Married-in flow approval wireframes. Writes one HTML file per screen into this folder,
// renders each to png/ at 2x, then builds png/flow-overview.png.
// Usage: node design/wireframes/beta-married-in/build.js
// Styles come from the Veedu comps (../../veedu/comps/veedu.css) plus wire.css.
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, pngDir = path.join(dir, 'png');
fs.mkdirSync(pngDir, { recursive: true });

const I = {
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  chev: '<path d="m9 5 7 7-7 7"/>', down: '<path d="m5 9 7 7 7-7"/>',
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  check: '<path d="m4.5 12.5 5 5L19.5 7"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
  link: '<path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1"/><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1"/>',
  next: '<path d="M4 12h15M13 6l6 6-6 6"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const mark = '<svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="6,27 24,11 42,27" stroke="#111" stroke-width="4"/><circle cx="24" cy="33" r="5.5" fill="#14B8A6"/></svg>';
const status = `<div class="status"><span>9:41</span><span class="sys">
<svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="#111"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="#111"/><rect x="10" y="3" width="3" height="9" rx="1" fill="#111"/><rect x="15" y="0" width="3" height="12" rx="1" fill="#111"/></svg>
<svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="#111" stroke-width="1.8" stroke-linecap="round"><path d="M1.5 4.5a9.5 9.5 0 0 1 13 0M4 7.3a6 6 0 0 1 8 0"/><circle cx="8" cy="10.2" r="1.2" fill="#111" stroke="none"/></svg>
<svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="#111" opacity=".4"/><rect x="2" y="2" width="19" height="8" rx="1.8" fill="#111"/><rect x="24" y="4" width="2" height="4" rx="1" fill="#111" opacity=".4"/></svg></span></div>`;
const topbar = (left = '', right = '') => `<div class="topbar"><div class="slot">${left ? ic(left) : ''}</div><div class="brand">${mark}<span>Veedu</span></div><div class="slot">${right ? ic(right) : ''}</div></div>`;
const tabs = (on = 'Families') => `<div class="tabs">${[['home', 'Families'], ['search', 'Search'], ['cal', 'Dates']].map(([i, l]) => `<div class="tab${l === on ? ' on' : ''}">${ic(i)}<span>${l}</span></div>`).join('')}</div><div class="home-ind abs"></div>`;
const ok = (t) => `<div class="statusline ok" role="status">${ic('check')}<span>${t}</span></div>`;
const av = (name, tint, cls = '') => `<div class="av ${tint} ${cls}">${name[0]}</div>`;
const NEW = '<span class="tag new">New</span>';
const prow = (name, rel, tint, o = {}) => `<div class="prow${o.spouse ? ' spouse' : ''}">${av(name, tint)}<div class="txt"><div class="nm">${name}${o.isNew ? NEW : ''}</div><div class="rel">${rel}</div></div>${ic('chev', 'chev')}</div>`;
const group = (t, sub = '') => `<div class="group">${t}${sub ? `<span>${sub}</span>` : ''}</div>`;
const sep = '<svg class="ic sep" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';
const trail = (fam, who) => `<nav class="trail" style="padding-top:12px"><a>${ic('home')}Families</a>${sep}<a>${fam}</a>${sep}<b>${who}</b></nav>`;
const field = (label, value, o = {}) => `<div class="field"${o.top ? ` style="margin-top:${o.top}px"` : ''}><label>${label}</label>${o.hint ? `<div class="hint">${o.hint}</div>` : ''}<div class="input${o.ph ? ' ph' : ''}${o.focus ? ' focus' : ''}">${value}${o.select ? ic('down') : ''}</div>${o.after || ''}</div>`;
const nameField = (v) => field('Name the family uses', v, { top: 20, hint: 'The name everyone calls them, like Joy or Annu.' });
const birthday = `<div class="field"><label>Birthday</label><div class="hint">Leave the year empty if you don’t know it.</div>
    <div class="row3"><div><small>Day</small><div class="input ph">Day</div></div><div><small>Month</small><div class="input ph">Month${ic('down')}</div></div><div><small>Year</small><div class="input ph">Year</div></div></div>
    <p style="margin-top:12px;font-size:16px"><a>Don’t know the birthday? Type a rough age.</a></p></div>`;
const gender = (on) => `<div class="field"><label>Man or woman</label><div class="choice2"><div class="choice${on === 'm' ? ' on' : ''}"><i></i>Man</div><div class="choice${on === 'f' ? ' on' : ''}"><i></i>Woman</div></div></div>`;
const save = '<div class="btn primary" style="margin-top:32px">Save</div>';
const illoEmpty = `<svg width="200" height="132" viewBox="0 0 200 132" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="An empty house">
<rect x="132" y="88" width="26" height="22" fill="#E2F6F3" stroke="#111" stroke-width="1.5"/>
<rect x="66" y="54" width="68" height="56" fill="#fff" stroke="#111" stroke-width="1.5"/>
<circle cx="100" cy="82" r="15" stroke="#111" stroke-width="1.5" stroke-dasharray="2 5"/>
<path d="M100 76v12M94 82h12" stroke="#14B8A6" stroke-width="3"/>
<path d="M56 58l44-34 44 34" stroke="#111" stroke-width="3"/>
<path d="M28 110h144" stroke="#111" stroke-width="1.5"/>
<path d="M40 44h8M44 40v8" stroke="#111" stroke-width="1.5"/><circle cx="164" cy="40" r="2.5" stroke="#111" stroke-width="1.5"/><path d="M36 84h7" stroke="#111" stroke-width="1.5"/>
</svg>`;
// A choice row on S4b: the live add-relative sheet row (title, second line, hairline).
const crow = (title, line, hi) => `<div class="crow${hi ? ' tap' : ''}"><div class="txt"><div class="t">${title}</div><div class="s">${line}</div></div></div>`;
// "Add her husband" on S4c: a standard person row with a plus avatar.
const addRow = (title, line) => `<div class="prow"><div class="av plus">${ic('plus')}</div><div class="txt"><div class="nm">${title}</div><div class="rel">${line}</div></div>${ic('chev', 'chev')}</div>`;
// Sheet header with a visible Close (RULES 8.4).
const shead = (t) => `<div class="shead"><div class="heading">${t}</div><div class="x" aria-label="Close">${ic('close')}</div></div>`;
const kidsRow = `<div class="kidsrow"><div class="txt"><div class="k1"><span>Children:</span> Bibin, Binu</div><div class="k2">Puthenpurakkal family</div></div>${ic('chev', 'chev')}</div>`;
const sheetRow = (t, s, hi) => `<div class="srow${hi ? ' tap' : ''}"><div class="t">${t}</div><div class="s">${s}</div></div>`;

const screens = [];
const page = (id, title, caption, cls, html) => {
  screens.push({ id, title, caption });
  fs.writeFileSync(path.join(dir, id + '.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Veedu · ${title}</title><link rel="stylesheet" href="../../veedu/comps/veedu.css"><link rel="stylesheet" href="wire.css"></head>
<body><main class="frame ${cls}">
${html}
</main></body></html>
`);
};

// ---------- main path ----------
page('01-s2-empty', 'S2 Kokkad, empty (unchanged)', 'Tony opens the empty Kokkad family and taps “Add the first person”.', '', `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Kokkad family</h1>
  <p class="meta" style="margin-top:4px">No one added yet · <a>Rename</a></p>
  <div style="display:flex;justify-content:center;padding:72px 0 20px">${illoEmpty}</div>
  <p class="p center" style="padding:0 16px">No one has been added to the Kokkad family yet.</p>
  <div class="btn primary tapme" style="margin-top:24px">Add the first person</div>
</div>${tabs()}`);

page('02-s4-filled', 'S4 Add form, Mini from Chempakamattom', 'He adds his mom, Mini, and picks her birth family. A new line says what happens next.', 'long', `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Add to the Kokkad family</h1>
  ${nameField('Mini')}
  ${field('Family they were born in', 'Chempakamattom family', { select: true, after: `<div class="note">${ic('next')}<span>After you save, we’ll ask how Mini is part of the Kokkad family.</span></div>` })}
  ${field('Full name (if you know it)', 'Full name', { ph: true })}
  ${gender('f')}
  ${birthday}
  <div class="btn primary tapme" style="margin-top:32px">Save</div>
</div><div class="home-ind"></div>`);

page('03-s4b-how', 'S4b How is Mini part of the Kokkad family? (new)', 'Mini is saved (“Added Mini.” shows here only). Three answers, then “Or” and the two ways out. Tony taps “She is someone’s wife”.', '', `${status}${topbar('back')}
${ok('Added Mini.')}
<div class="body">
  <h1 class="title" style="padding-top:20px">How is Mini part of the Kokkad family?</h1>
  <p class="p" style="margin-top:8px;color:var(--muted)">Mini is from the Chempakamattom family.</p>
  ${group('Link her to someone')}
  <div class="crows">
    ${crow('She is someone’s wife', 'Choose her husband', true)}
    ${crow('She is someone’s mother', 'Choose her son or daughter')}
    ${crow('She is someone’s daughter', 'Choose her father or mother')}
  </div>
  ${group('Or')}
  <div class="crows">
    ${crow('Not now', 'She stays in the Kokkad family. Link her later.')}
    ${crow('She is not in the Kokkad family', 'Keep her only in the Chempakamattom family')}
  </div>
</div><div class="home-ind abs"></div>`);

page('04-s4-husband', 'S4 Mini’s husband, family preset Kokkad', 'Kokkad is empty, so there is no one to choose: the form for her husband opens, family set to Kokkad.', 'long', `${status}${topbar('back')}
<div class="body">
  <p class="meta" style="padding-top:16px;font-weight:600">Add to the Kokkad family</p>
  <h1 class="title">Mini’s husband</h1>
  ${nameField('Joy')}
  ${field('His family', 'Kokkad family', { select: true, hint: 'Pick one, or add a new family. You can leave it for now.' })}
  ${field('Full name (if you know it)', 'Full name', { ph: true })}
  ${birthday}
  <div class="btn primary tapme" style="margin-top:32px">Save</div>
</div><div class="home-ind"></div>`);

page('05-s2-after', 'S2 Kokkad with Joy and Mini', 'Back on Kokkad: Joy, with Mini under him, “from the Chempakamattom family”.', '', `${status}${topbar('back')}
${ok('Added Joy as Mini’s husband.')}
<div class="body">
  <h1 class="title" style="padding-top:12px">Kokkad family</h1>
  <p class="meta" style="margin-top:4px">2 people · <a>Rename</a></p>
  <div class="seg" style="margin-top:16px"><div class="on">${ic('check')}By seniority</div><div>By age</div></div>
  ${group('Generation 1', 'the eldest')}
  <div class="rows">${prow('Joy', 'Kokkad family', 'mint', { isNew: true })}${prow('Mini', 'Joy’s wife · from the Chempakamattom family', 'blue', { spouse: true, isNew: true })}</div>
  <div class="btn primary" style="margin-top:20px">${ic('plus')}Add someone to this family</div>
</div>${tabs()}`);

page('06-s1-after', 'S1 Home, family counts', 'Home: Kokkad counts 2 people (Joy and Mini). Mini also counts in Chempakamattom.', '', `${status}${topbar('', 'share')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Kokkad family tree</h1>
  <div class="banner" style="margin-top:16px"><span class="tag">Beta</span><span>Anyone with the link can see and change this tree. Please share it only with family.</span></div>
  <div class="search" style="margin-top:16px">${ic('search')}Search for a person</div>
  ${group('Families', '2')}
  <div style="margin-top:10px"><div class="fcard"><div class="av mint sq">K</div><div class="txt"><div class="nm">Kokkad family</div><div class="meta">2 people</div></div>${ic('chev', 'chev')}</div><div class="fcard"><div class="av blue sq">C</div><div class="txt"><div class="nm">Chempakamattom family</div><div class="meta">1 person</div></div>${ic('chev', 'chev')}</div></div>
  <div class="btn secondary" style="margin-top:16px">${ic('plus')}Add a family</div>
</div>${tabs()}`);

page('05b-s2-children', 'S2 Kokkad, a daughter who married out', 'Later: Joy’s sister Annu married into Puthenpurakkal. Saji shows under her, then one 48px “Children” row that opens a sheet.', 'long', `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:12px">Kokkad family</h1>
  <p class="meta" style="margin-top:4px">4 people · <a>Rename</a></p>
  <div class="seg" style="margin-top:16px"><div class="on">${ic('check')}By seniority</div><div>By age</div></div>
  ${group('Generation 1', 'the eldest')}
  <div class="rows">${prow('Joy', 'Kokkad family', 'mint')}${prow('Mini', 'Joy’s wife · from the Chempakamattom family', 'blue', { spouse: true })}${prow('Annu', 'Kokkad family', 'mint')}${prow('Saji', 'Annu’s husband · from the Puthenpurakkal family', 'yellow', { spouse: true })}
    ${kidsRow}</div>
  <div class="btn primary" style="margin-top:20px">${ic('plus')}Add someone to this family</div>
  <div style="height:24px"></div>
</div>${tabs()}`);

page('05c-s2-children-sheet', 'S2 Annu’s children sheet', 'Tapping the row opens a small sheet: each child is a normal person row that opens their page.', '', `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:12px">Kokkad family</h1>
  <p class="meta" style="margin-top:4px">4 people · <a>Rename</a></p>
  <div class="seg" style="margin-top:16px"><div class="on">${ic('check')}By seniority</div><div>By age</div></div>
  ${group('Generation 1', 'the eldest')}
  <div class="rows">${prow('Joy', 'Kokkad family', 'mint')}${prow('Mini', 'Joy’s wife · from the Chempakamattom family', 'blue', { spouse: true })}${prow('Annu', 'Kokkad family', 'mint')}${prow('Saji', 'Annu’s husband · from the Puthenpurakkal family', 'yellow', { spouse: true })}</div>
</div>${tabs()}
<div class="scrim"></div>
<div class="sheet">
  <div class="handle"></div>
  ${shead('Annu’s children')}
  <div class="rows" style="margin-top:8px">${prow('Bibin', 'Annu’s son · Puthenpurakkal family', 'yellow')}${prow('Binu', 'Annu’s son · Puthenpurakkal family', 'yellow')}</div>
</div>`);

// ---------- branches ----------
page('07-s4c-picker', 'S4c Who is Mini’s husband? (new)', 'When the family already has people: tap her husband, or add him. Same rows as the family page.', '', `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Who is Mini’s husband?</h1>
  ${group('Kokkad family', 'men with no wife added')}
  <div class="rows">${prow('Ouseph', 'Kokkad family · about 88', 'mint')}${prow('Joy', 'Ouseph’s son · age 62', 'mint')}${addRow('Add her husband', 'He is not in the tree yet.')}</div>
</div><div class="home-ind abs"></div>`);

page('08-s2-not-linked', 'S2 “Not now”: Not linked yet, as plain rows', '“Not now”: Mini joins the plain rows under “Not linked yet”. Shown with 4 people to check it scales.', 'long', `${status}${topbar('back')}
${ok('Mini is in the Kokkad family. Not linked yet.')}
<div class="body">
  <h1 class="title" style="padding-top:12px">Kokkad family</h1>
  <p class="meta" style="margin-top:4px">6 people · <a>Rename</a></p>
  <div class="seg" style="margin-top:16px"><div class="on">${ic('check')}By seniority</div><div>By age</div></div>
  ${group('Generation 1', 'the eldest')}
  <div class="rows">${prow('Ouseph', 'Kokkad family · about 88', 'mint')}${prow('Mariakutty', 'Ouseph’s wife · about 84', 'slate', { spouse: true })}</div>
  ${group('Not linked yet', '4 people')}
  <p class="meta" style="margin-top:8px">Tap a person to link them to this family.</p>
  <div class="rows">${prow('Mini', 'from the Chempakamattom family', 'blue', { isNew: true })}${prow('Thomas', 'Kokkad family', 'mint')}${prow('Rosamma', 'No family yet', 'slate')}${prow('Sherly', 'from the Chiramel family', 'coral')}</div>
  <div class="btn primary" style="margin-top:20px">${ic('plus')}Add someone to this family</div>
  <div style="height:24px"></div>
</div>${tabs()}`);

// 09 follows the "Revised layout for 09" in _bmad-output/planning-artifacts/ux-audit-s3-not-linked-v2.md.
// big = the 200% text check: --k:2, trail collapsed as on design/veedu/comps/s3-person-200.html.
const miniPage = (big) => `${status}${topbar('back')}
<div class="body">
  ${big ? `<nav class="trail" style="padding-top:12px"><a>${ic('home')}Families</a>${sep}<a style="text-decoration:underline">1 more</a>${sep}<b>Mini</b></nav>` : trail('Kokkad family', 'Mini')}
  <div class="ident">${av('Mini', 'blue', 'lg')}
    <div class="who"><h1 class="display">Mini</h1>
      <p class="meta fl up"><a>Chempakamattom family</a></p><p class="meta fl down"><a>Also in the Kokkad family</a></p></div></div>
  <div class="lpanel" style="margin-top:24px">
    <p class="p">Mini is not linked to anyone in the Kokkad family yet.</p>
    <div class="btn secondary" style="margin-top:12px">${ic('link')}Link Mini to the Kokkad family</div>
  </div>
  <div class="btn secondary" style="margin-top:16px">${ic('edit')}Edit Mini’s details</div>
  <h2 class="group" style="margin-top:32px">Relatives</h2>
  <p class="meta">No relatives added yet.</p>
  <div class="btn primary" style="margin-top:16px">${ic('plus')}Add a relative</div>
  <div class="btn danger" style="margin-top:24px">Remove Mini from the tree</div>
</div>${tabs()}`;
page('09-s3-not-linked', 'S3 Mini’s page, not linked', 'Mini’s page: a grey panel says she is not linked yet, with an outlined Link button. “Add a relative” stays the black button.', 'long', miniPage(false));
page('09-s3-not-linked-200', 'S3 Mini’s page, not linked, 200% text', 'The same page at 200% text: the panel grows, everything wraps.', 'long" style="--k:2', miniPage(true));

page('10-s5-sheet', 'S5 Is Mini still part of the Kokkad family?', 'Later, someone changes Mini’s birth family away from Kokkad and nothing else ties her to it: ask first.', '', `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Edit Mini’s details</h1>
  ${gender('f')}
  ${field('Family they were born in', 'Chempakamattom family', { select: true })}
  ${save}
</div>
<div class="scrim"></div>
<div class="sheet">
  <div class="handle"></div>
  ${shead('Is Mini still part of the Kokkad family?')}
  <div class="stack" style="margin-top:16px"><div class="btn primary">Yes, keep Mini in the Kokkad family</div><div class="btn secondary">No, only the Chempakamattom family</div></div>
</div><div class="home-ind abs"></div>`);

page('11-repair-a', 'Repair 1: Mini’s page, Add a relative › Husband', 'Fix Tony’s saved record today: open Mini (Chempakamattom card or Search), tap “Add a relative”, then “Husband”.', '', `${status}${topbar('back')}
<div class="body">
  ${trail('Chempakamattom family', 'Mini')}
  <div style="display:flex;gap:16px;align-items:center">${av('Mini', 'blue', 'lg')}<div><h1 class="display">Mini</h1><p class="meta" style="margin-top:4px"><a>Chempakamattom family</a></p></div></div>
</div>
<div class="scrim"></div>
<div class="sheet tall">
  <div class="handle"></div>
  <div style="display:flex;align-items:center;justify-content:space-between;margin-top:16px;padding-bottom:16px;border-bottom:1px solid var(--hairline)"><div class="heading">Add to Mini’s family</div>${ic('close')}</div>
  ${sheetRow('Father', 'Mini’s father')}${sheetRow('Mother', 'Mini’s mother')}${sheetRow('Husband', 'Mini’s husband', true)}${sheetRow('Son', 'Mini’s son')}${sheetRow('Daughter', 'Mini’s daughter')}${sheetRow('Brother', 'Mini’s brother')}${sheetRow('Sister', 'Mini’s sister')}
</div><div class="home-ind abs"></div>`);

page('12-repair-b', 'Repair 2: Mini’s husband, pick Kokkad family', 'Type “Joy” and change “His family” from “Not sure yet” to Kokkad. Save. Mini now shows on Kokkad under Joy.', 'long', `${status}${topbar('back')}
<div class="body">
  <p class="meta" style="padding-top:8px;font-weight:600">Add to Mini’s family</p>
  <h1 class="title">Mini’s husband</h1>
  ${nameField('Joy')}
  ${field('His family', 'Kokkad family', { select: true, focus: true, hint: 'Pick one, or add a new family. You can leave it for now.' })}
  ${field('Full name (if you know it)', 'Full name', { ph: true })}
  ${birthday}
  <div class="btn primary tapme" style="margin-top:32px">Save</div>
</div><div class="home-ind"></div>`);

// ---------- render ----------
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const sizes = {};
  for (const s of screens) {
    await p.goto('file://' + path.join(dir, s.id + '.html')); await p.evaluate(() => document.fonts.ready);
    const issues = await p.evaluate(() => {
      const fr = document.querySelector('.frame'); const r = fr.getBoundingClientRect(); const out = [];
      for (const e of fr.querySelectorAll('*')) {
        const q = e.getBoundingClientRect();
        if (q.width && q.right > r.right + 0.5) out.push('wide: ' + e.className + ' ' + (e.textContent || '').trim().slice(0, 30));
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden' && !e.classList.contains('frame')) out.push('clipped: ' + e.className);
      }
      const body = fr.querySelector('.body'); const tb = fr.querySelector('.tabs');
      if (!fr.classList.contains('long') && body && tb && body.lastElementChild) {
        const last = body.lastElementChild.getBoundingClientRect();
        if (last.bottom > tb.getBoundingClientRect().top + 0.5 && getComputedStyle(tb).position === 'absolute') out.push('content under the tab bar');
      }
      if (!fr.classList.contains('long') && body && body.scrollHeight > body.clientHeight + 1) out.push('body taller than frame');
      return out;
    });
    if (issues.length) console.log('WARN', s.id, issues);
    const f = p.locator('.frame'); const box = await f.boundingBox();
    sizes[s.id] = [Math.round(box.width), Math.round(box.height)];
    await f.screenshot({ path: path.join(pngDir, s.id + '.png') });
    console.log(s.id, sizes[s.id].join('x'));
  }

  // Flow overview: main path on row 1, branches on row 2.
  const W = 440; // display width of each phone
  const img = (id) => { const s = screens.find((x) => x.id === id); return `<figure><div class="lbl">${s.title}</div><img src="${id}.png" style="width:${W}px"><figcaption>${s.caption}</figcaption></figure>`; };
  const arrow = (t = '') => `<div class="arrow"><svg width="88" height="40" viewBox="0 0 88 40" fill="none" stroke="#111" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h76M64 6l16 14-16 14"/></svg>${t ? `<div class="atxt">${t}</div>` : ''}</div>`;
  const branch = (title, inner) => `<section class="branch"><h3>${title}</h3><div class="flow">${inner}</div></section>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Hanken Grotesk";font-weight:500;src:url(../../../veedu/fonts/hanken-grotesk-latin-500-normal.woff2)}
@font-face{font-family:"Hanken Grotesk";font-weight:700;src:url(../../../veedu/fonts/hanken-grotesk-latin-700-normal.woff2)}
*{box-sizing:border-box;margin:0}
body{background:#E9EBEF;font-family:"Hanken Grotesk",system-ui,sans-serif;color:#111;width:3720px;padding:64px 72px 80px}
header{display:flex;align-items:center;gap:18px}
header h1{font-size:56px;letter-spacing:-1.5px}
header p{font-size:28px;font-weight:500;color:#4A4D55;margin-left:16px}
h2{font-size:38px;margin:56px 0 24px;letter-spacing:-.5px}
h2 span{font-weight:500;color:#4A4D55;font-size:28px;margin-left:12px}
.flow{display:flex;align-items:flex-start;gap:12px}
figure{width:${W}px;flex:none}
figure img{display:block;border-radius:30px;box-shadow:0 0 0 2px #D5D8DE,0 14px 36px rgba(17,17,17,.10);background:#fff}
.lbl{font-size:24px;font-weight:700;line-height:1.25;margin-bottom:14px;min-height:60px}
figcaption{font-size:24px;font-weight:500;line-height:1.35;color:#2A2D33;margin-top:18px}
.arrow{flex:none;width:96px;display:flex;flex-direction:column;align-items:center;margin-top:400px}
.atxt{font-size:22px;font-weight:700;text-align:center;margin-top:8px;line-height:1.2}
.row2{display:flex;flex-wrap:wrap;gap:40px;align-items:flex-start}
.branch{background:#fff;border-radius:28px;padding:28px 28px 32px;flex:none}
.branch h3{font-size:30px;margin-bottom:22px;letter-spacing:-.3px}
.branch h3 small{display:block;font-size:22px;font-weight:500;color:#4A4D55;margin-top:6px;letter-spacing:0}
.branch .arrow{margin-top:360px}
</style></head><body>
<header>${mark.replace('<svg', '<svg width="64" height="64"')}<h1>Veedu · people who married in</h1><p>Approval wireframes · Tony’s case: adding his mom Mini to the empty Kokkad family</p></header>
<h2>Main path<span>S2 empty → add Mini → how is she part of Kokkad? → add her husband → Kokkad shows both → home counts</span></h2>
<div class="flow">${img('01-s2-empty')}${arrow()}${img('02-s4-filled')}${arrow('Save')}${img('03-s4b-how')}${arrow('Wife')}${img('04-s4-husband')}${arrow('Save')}${img('05-s2-after')}${arrow('Home')}${img('06-s1-after')}</div>
<h2>Branches</h2>
<div class="row2">
${branch('Family already has people<small>S4b “wife” → pick him</small>', img('07-s4c-picker'))}
${branch('“Not now” on S4b<small>Plain rows; link from the person’s page</small>', img('08-s2-not-linked') + arrow('Tap Mini') + img('09-s3-not-linked'))}
${branch('Birth family edited later<small>On Save in S5</small>', img('10-s5-sheet'))}
${branch('A Kokkad daughter who married out<small>“Children” row under the couple opens a sheet</small>', img('05b-s2-children') + arrow('Tap') + img('05c-s2-children-sheet'))}
${branch('Fix Tony’s saved record<small>Works today, no new code</small>', img('11-repair-a') + arrow('Husband') + img('12-repair-b'))}
</div>
</body></html>`;
  const tmp = path.join(pngDir, '.overview.html'); fs.writeFileSync(tmp, html);
  const o = await (await b.newContext({ viewport: { width: 3720, height: 1200 }, deviceScaleFactor: 1 })).newPage();
  await o.goto('file://' + tmp); await o.evaluate(() => document.fonts.ready);
  const ow = await o.evaluate(() => document.documentElement.scrollWidth);
  if (ow > 3720) console.log('WARN overview wider than page:', ow);
  await o.screenshot({ path: path.join(pngDir, 'flow-overview.png'), fullPage: true }); fs.unlinkSync(tmp);
  await b.close(); console.log('flow-overview.png written');
})();

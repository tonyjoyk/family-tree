#!/usr/bin/env node
// Writes the Veedu comps (one HTML file per screen) into comps/. Usage: node design/veedu/build-comps.js
const fs = require('fs'), path = require('path');
const out = path.join(__dirname, 'comps');

const I = {
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>', close: '<path d="M6 6l12 12M18 6 6 18"/>',
  share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  chev: '<path d="m9 5 7 7-7 7"/>', down: '<path d="m5 9 7 7 7-7"/>',
  home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>',
  families: '<path d="M2.5 11 9 5.5l6.5 5.5"/><path d="M4.5 10v9h9v-9"/><path d="M15 9l2.5-2 4 3.5M17 19h3.5V10"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  check: '<path d="m4.5 12.5 5 5L19.5 7"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
  cake: '<path d="M4 20h16v-7a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7zM4 16c2 0 2-1.5 4-1.5s2 1.5 4 1.5 2-1.5 4-1.5 2 1.5 4 1.5M12 11V8M12 5.5v-1"/>',
  lamp: '<path d="M12 3c1.8 2 2.5 3.2 2.5 4.5a2.5 2.5 0 0 1-5 0C9.5 6.2 10.2 5 12 3zM4 13h16c0 3.5-3 6-8 6s-8-2.5-8-6zM9 21h6"/>',
  copy: '<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 5.5v-1a1.5 1.5 0 0 0-1.5-1.5H5.5A1.5 1.5 0 0 0 4 4.5V14a1.5 1.5 0 0 0 1.5 1.5h1"/>',
  people: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 5.2a3.5 3.5 0 0 1 0 6.600M18.5 14.8c1.8.8 2.8 2.600 3 5.2"/>',
};
const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
const mark = '<svg viewBox="0 0 48 48" fill="none" stroke-linecap="round" stroke-linejoin="round"><polyline points="6,27 24,11 42,27" stroke="#111" stroke-width="4"/><circle cx="24" cy="33" r="5.5" fill="#14B8A6"/></svg>';

const status = `<div class="status"><span>9:41</span><span class="sys">
<svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" fill="#111"/><rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="#111"/><rect x="10" y="3" width="3" height="9" rx="1" fill="#111"/><rect x="15" y="0" width="3" height="12" rx="1" fill="#111"/></svg>
<svg width="16" height="12" viewBox="0 0 16 12" fill="none" stroke="#111" stroke-width="1.8" stroke-linecap="round"><path d="M1.5 4.5a9.5 9.5 0 0 1 13 0M4 7.300a6 6 0 0 1 8 0"/><circle cx="8" cy="10.2" r="1.2" fill="#111" stroke="none"/></svg>
<svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3" fill="none" stroke="#111" opacity=".4"/><rect x="2" y="2" width="19" height="8" rx="1.8" fill="#111"/><rect x="24" y="4" width="2" height="4" rx="1" fill="#111" opacity=".4"/></svg></span></div>`;
const topbar = (left = '', right = '') => `<div class="topbar"><div class="slot">${left ? ic(left) : ''}</div><div class="brand">${mark}<span>Veedu</span></div><div class="slot">${right ? ic(right) : ''}</div></div>`;
const tabs = (on) => `<div class="tabs">${[['home', 'Families'], ['search', 'Search'], ['cal', 'Dates']].map(([i, l]) => `<div class="tab${l === on ? ' on' : ''}">${ic(i)}<span>${l}</span></div>`).join('')}</div><div class="home-ind abs"></div>`;
const av = (name, tint, cls = '') => `<div class="av ${tint} ${cls}">${name[0]}</div>`;
const parts = (t) => t.split(' · ').map((x) => `<span class="part">${x}</span>`).join(' · ');
const mem = `<span class="tag mem">${ic('lamp')}In memory</span>`;
const prow = (name, rel, tint, o = {}) => `<div class="prow${o.spouse ? ' spouse' : ''}">${av(name, tint)}<div class="txt"><div class="nm">${name}${o.mem ? mem : ''}${o.isNew ? '<span class="tag new">New</span>' : ''}</div><div class="rel">${rel}</div></div>${ic('chev', 'chev')}</div>`;
const group = (t, sub = '') => `<div class="group">${t}${sub ? `<span>${sub}</span>` : ''}</div>`;
const sep = '<svg class="ic sep" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg>';

// ---- spot illustrations (ours: roofs, a thread, circles) ----
const spark = (x, y) => `<path d="M${x - 4} ${y}h8M${x} ${y - 4}v8" stroke="#111" stroke-width="1.5"/>`;
const illoHero = `<svg width="260" height="168" viewBox="0 0 260 168" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Three houses joined by a thread">
<path d="M70 62C92 20 120 14 130 30M130 30C150 12 182 24 196 68" stroke="#111" stroke-width="1.5" stroke-dasharray="1 6"/>
<rect x="46" y="104" width="40" height="38" fill="#1F5AE0" stroke="#111" stroke-width="1.5"/>
<path d="M52 118c4-4 8 4 12 0s8 4 12 0 4-2 6-2M52 128c4-4 8 4 12 0s8 4 12 0 4-2 6-2" stroke="#fff" stroke-width="1.5"/>
<path d="M40 106 66 86l26 20" stroke="#111" stroke-width="2.5"/>
<rect x="176" y="110" width="38" height="32" fill="#FFD23F" stroke="#111" stroke-width="1.5"/>
<path d="M170 112l25-19 25 19" stroke="#111" stroke-width="2.5"/>
<rect x="96" y="82" width="68" height="60" fill="#fff" stroke="#111" stroke-width="1.5"/>
<path d="M118 142v-26a12 12 0 0 1 24 0v26" fill="#14B8A6" stroke="#111" stroke-width="1.5"/>
<path d="M86 86l44-34 44 34" stroke="#111" stroke-width="3"/>
<circle cx="130" cy="30" r="11" fill="#E2F6F3" stroke="#111" stroke-width="1.5"/><circle cx="130" cy="30" r="3.5" fill="#14B8A6"/>
<circle cx="66" cy="66" r="8" fill="#FF6B5E" stroke="#111" stroke-width="1.5"/>
<circle cx="196" cy="74" r="8" fill="#fff" stroke="#111" stroke-width="1.5"/><circle cx="196" cy="74" r="2.5" fill="#111"/>
<path d="M22 142h216" stroke="#111" stroke-width="1.5"/>
${spark(30, 84)}${spark(224, 40)}<circle cx="96" cy="40" r="2.5" stroke="#111" stroke-width="1.5"/><circle cx="232" cy="98" r="2.5" stroke="#111" stroke-width="1.5"/><path d="M168 96h7" stroke="#111" stroke-width="1.5"/>
</svg>`;
const illoSuccess = `<svg width="220" height="140" viewBox="0 0 220 140" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="A house with a tick">
<rect x="44" y="84" width="34" height="32" fill="#1F5AE0" stroke="#111" stroke-width="1.5"/>
<path d="M49 96c4-4 7 4 11 0s7 4 11 0l3-2M49 106c4-4 7 4 11 0s7 4 11 0l3-2" stroke="#fff" stroke-width="1.5"/>
<rect x="142" y="94" width="32" height="22" fill="#FFD23F" stroke="#111" stroke-width="1.5"/>
<rect x="78" y="58" width="64" height="58" fill="#fff" stroke="#111" stroke-width="1.5"/>
<path d="M95 88l11 11 20-23" stroke="#14B8A6" stroke-width="6"/>
<path d="M68 62l42-32 42 32" stroke="#111" stroke-width="3"/>
<path d="M24 116h172" stroke="#111" stroke-width="1.5"/>
${spark(52, 50)}${spark(178, 66)}<circle cx="160" cy="26" r="2.5" stroke="#111" stroke-width="1.5"/><circle cx="30" cy="84" r="2.5" stroke="#111" stroke-width="1.5"/><path d="M186 40h7" stroke="#111" stroke-width="1.5"/>
</svg>`;
const illoEmpty = `<svg width="200" height="132" viewBox="0 0 200 132" fill="none" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="An empty house">
<rect x="132" y="88" width="26" height="22" fill="#E2F6F3" stroke="#111" stroke-width="1.5"/>
<rect x="66" y="54" width="68" height="56" fill="#fff" stroke="#111" stroke-width="1.5"/>
<circle cx="100" cy="82" r="15" stroke="#111" stroke-width="1.5" stroke-dasharray="2 5"/>
<path d="M100 76v12M94 82h12" stroke="#14B8A6" stroke-width="3"/>
<path d="M56 58l44-34 44 34" stroke="#111" stroke-width="3"/>
<path d="M28 110h144" stroke="#111" stroke-width="1.5"/>
${spark(44, 44)}<circle cx="164" cy="40" r="2.5" stroke="#111" stroke-width="1.5"/><path d="M36 84h7" stroke="#111" stroke-width="1.5"/>
</svg>`;

const page = (file, title, cls, inner, k = 1) => fs.writeFileSync(path.join(out, file), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Veedu · ${title}</title><link rel="stylesheet" href="veedu.css"></head>
<body><main class="frame ${cls}"${k !== 1 ? ` style="--k:${k}"` : ''}>
${inner}
</main></body></html>
`);

// ---- S0 Start ----
page('s0-start.html', 'S0 Start', '', `${status}${topbar()}
<div class="body" style="display:flex;flex-direction:column">
  <div style="display:flex;justify-content:center;padding:20px 0 20px">${illoHero}</div>
  <h1 class="display center">Veedu</h1>
  <p class="p center" style="margin-top:8px;padding:0 8px">One family tree that your whole family builds together.</p>
  <div style="margin-top:32px;padding:0 4px">
    <div class="pt">${ic('check')}<div><b>One link for everyone</b><span>The whole family sees the same tree.</span></div></div>
    <div class="pt">${ic('check')}<div><b>Nothing to sign up for</b><span>Open the link and start adding people.</span></div></div>
  </div>
</div>
<div class="dock"><div class="btn primary">Start a family tree</div></div><div class="home-ind"></div>`);

// ---- S0c Ready (success) ----
page('s0c-ready.html', 'S0c Your family tree is ready', '', `${status}${topbar('', 'close')}
<div class="body" style="display:flex;flex-direction:column">
  <div style="display:flex;justify-content:center;padding:36px 0 16px">${illoSuccess}</div>
  <h1 class="title center">Your family tree is ready</h1>
  <p class="p center" style="margin-top:8px;color:var(--muted)">Send this link to your family so they can add the people they know.</p>
  <div class="linkbox" style="margin-top:24px"><span>veedu.example/t/9fK2xQ7LmT4cVb8nRw3ZyA</span></div>
  <p class="meta center" style="margin-top:12px;padding:0 12px">Anyone with this link can see and change this tree.</p>
</div>
<div class="dock stack"><div class="btn primary">${ic('copy')}Copy link</div><div class="btn secondary">Share on WhatsApp</div><div class="btn text">Open the tree</div></div><div class="home-ind"></div>`);

// ---- S1 Tree home ----
const fcard = (n, c, tint) => `<div class="fcard">${av(n, tint, 'sq')}<div class="txt"><div class="nm">${n} family</div><div class="meta">${c}</div></div>${ic('chev', 'chev')}</div>`;
page('s1-home.html', 'S1 Tree home', 'long', `${status}${topbar('', 'share')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Kokkad family tree</h1>
  <div class="banner" style="margin-top:16px"><span class="tag">Beta</span><span>Anyone with the link can see and change this tree. Please share it only with family.</span></div>
  <div class="search" style="margin-top:16px">${ic('search')}Search for a person</div>
  ${group('Families', '3')}
  <div style="margin-top:10px">${fcard('Kokkad', '7 people', 'mint')}${fcard('Chempakamattom', '4 people', 'blue')}${fcard('Vadakkel', 'No one added yet', 'yellow')}</div>
  <div class="btn secondary" style="margin-top:16px">${ic('plus')}Add a family</div>
</div>${tabs('Families')}`);

// ---- S2 Family page ----
const s2head = (on) => `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Kokkad family</h1>
  <p class="meta" style="margin-top:4px">7 people · <a>Rename</a></p>
  <div class="seg" style="margin-top:16px" role="tablist"><div class="${on === 0 ? 'on' : ''}">${on === 0 ? ic('check') : ''}By seniority</div><div class="${on === 1 ? 'on' : ''}">${on === 1 ? ic('check') : ''}By age</div></div>`;
page('s2-family-seniority.html', 'S2 Family, by seniority', 'long', `${s2head(0)}
  ${group('Generation 1', 'the eldest')}
  <div class="rows">${prow('Ouseph', 'Kokkad family · about 88', 'mint')}${prow('Mariakutty', 'Ouseph’s wife · about 84', 'slate', { spouse: 1 })}</div>
  ${group('Generation 2')}
  <div class="rows">${prow('Joy', 'Ouseph’s son · age 62', 'mint')}${prow('Mini', 'Joy’s wife · from the Chempakamattom family', 'blue', { spouse: 1 })}${prow('Lissy', 'Ouseph’s daughter', 'mint')}</div>
  ${group('Generation 3')}
  <div class="rows">${prow('Tony', 'Joy’s son · age 33', 'mint')}${prow('Tina', 'Joy’s daughter · age 29', 'mint', { isNew: 1 })}</div>
  <div class="btn primary" style="margin-top:20px">${ic('plus')}Add someone to this family</div>
</div>${tabs('Families')}`);
page('s2-family-age.html', 'S2 Family, by age', 'long', `${s2head(1)}
  ${group('Oldest first')}
  <div class="rows">${prow('Ouseph', 'Kokkad family · about 88', 'mint')}${prow('Mariakutty', 'Ouseph’s wife · about 84', 'slate')}${prow('Joy', 'Ouseph’s son · age 62', 'mint')}${prow('Mini', 'Joy’s wife · age 58', 'blue')}${prow('Tony', 'Joy’s son · age 33', 'mint')}${prow('Tina', 'Joy’s daughter · age 29', 'mint')}</div>
  ${group('Age not added')}
  <div class="rows">${prow('Lissy', 'Ouseph’s daughter', 'mint')}</div>
  <div class="btn primary" style="margin-top:20px">${ic('plus')}Add someone to this family</div>
</div>${tabs('Families')}`);
page('s2-family-empty.html', 'S2 Family, empty', '', `${status}${topbar('back')}
<div class="body">
  <h1 class="title" style="padding-top:8px">Vadakkel family</h1>
  <p class="meta" style="margin-top:4px">No one added yet · <a>Rename</a></p>
  <div style="display:flex;justify-content:center;padding:72px 0 20px">${illoEmpty}</div>
  <p class="p center" style="padding:0 16px">No one has been added to the Vadakkel family yet.</p>
  <div class="btn primary" style="margin-top:24px">Add the first person</div>
</div>${tabs('Families')}`);

// ---- S3 Person page ----
const s3 = (k) => `${status}${topbar('back')}
<div class="statusline ok" role="status">${ic('check')}Saved Joy’s details.</div>
<div class="body">
  <nav class="trail" style="padding-top:12px"><a>${ic('home')}Families</a>${sep}${k > 1 ? '<a style="text-decoration:underline">1 more</a>' : '<a>Kokkad family</a>'}${sep}<b>Joy</b></nav>
  <div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${av('Joy', 'mint', 'lg')}
    <div style="flex:1;min-width:180px"><h1 class="display">Joy</h1><p class="meta" style="margin-top:2px">Ouseph’s son · <a>Kokkad family</a></p></div></div>
  <div class="facts">
    <div class="fact">${ic('people')}<div><small>Full name</small>Joseph Ouseph Kokkad</div></div>
    <div class="fact">${ic('cake')}<div><small>Birthday</small>14 August 1964 · age 62</div></div>
  </div>
  <div class="btn secondary" style="margin-top:16px">${ic('edit')}Edit Joy’s details</div>
  ${group('Parents')}
  <div class="rows">${prow('Ouseph', 'Father · about 88', 'mint')}${prow('Mariakutty', 'Mother · about 84', 'slate')}</div>
  ${group('Wife')}
  <div class="rows">${prow('Mini', 'Wife · from the Chempakamattom family', 'blue')}</div>
  ${group('Children')}
  <div class="rows">${prow('Tony', 'Son · age 33', 'mint')}${prow('Tina', 'Daughter · age 29', 'mint')}</div>
  ${group('Brothers and sisters')}
  <div class="rows">${prow('Lissy', 'Sister', 'mint')}</div>
  <div class="btn primary" style="margin-top:20px">${ic('plus')}Add a relative</div>
  <div class="btn danger" style="margin-top:12px">Remove Joy from the tree</div>
</div>${tabs('Families')}`;
page('s3-person.html', 'S3 Person', 'long', s3(1));
page('s3-person-200.html', 'S3 Person at 200% text', 'long w360', s3(2), 2);

// ---- S4 Add a person, with the duplicate panel ----
page('s4-add-duplicate.html', 'S4 Add a person, duplicate panel', 'long', `${status}${topbar('back')}
<div class="body">
  <p class="meta" style="padding-top:8px;font-weight:600">Add to Joy’s family</p>
  <h1 class="title">Joy’s son</h1>
  <div class="field" style="margin-top:20px"><label>Name the family uses</label><div class="hint">The name everyone calls them, like Joy or Annu.</div>
    <div class="input">Tony</div>
    <div class="panel" role="alert">
      <div class="heading">Already in the tree?</div>
      <p class="meta" style="color:var(--ink);margin-top:2px">We found Tony, Joy’s son, Kokkad family.</p>
      <div class="who">${av('Tony', 'mint')}<div><div class="strong" style="font-size:18px">Tony</div><div class="meta">Joy’s son · age 33</div></div></div>
      <div class="stack"><div class="btn primary">Yes, it’s the same Tony</div><div class="btn secondary" style="background:transparent">No, add a new Tony</div></div>
    </div>
  </div>
  <div class="field"><label>Full name (if you know it)</label><div class="input ph">Full name</div></div>
  <div class="field"><label>Birthday</label><div class="hint">Leave the year empty if you don’t know it.</div>
    <div class="row3"><div><small>Day</small><div class="input">9</div></div><div><small>Month</small><div class="input">March${ic('down')}</div></div><div><small>Year</small><div class="input focus">1993</div></div></div>
    <div class="echo">${ic('check')}9 March 1993</div>
    <p style="margin-top:12px;font-size:16px"><a>Don’t know the birthday? Type a rough age.</a></p>
  </div>
  <div class="field"><label>Alive or in memory</label><div class="choice2" role="radiogroup"><div class="choice on"><i></i>With us</div><div class="choice"><i></i>In memory</div></div></div>
  <div class="field"><label>Family they were born in</label><div class="input">Kokkad family${ic('down')}</div></div>
  <div class="btn primary" style="margin-top:32px">Save</div>
</div><div class="home-ind"></div>`);

// ---- S6 Dates ----
const drow = (name, kind, line, tint, o = {}) => `<div class="prow">${av(name, tint)}<div class="txt"><div class="nm">${name}${o.mem ? mem : ''}</div><div class="rel"><span class="part strong">${kind}</span> · ${parts(line)}</div></div>${ic('chev', 'chev')}</div>`;
page('s6-dates.html', 'S6 Dates', 'long', `${status}${topbar()}
<div class="statusline" role="status">Updated just now.</div>
<div class="body">
  <h1 class="title" style="padding-top:16px">Dates</h1>
  <p class="meta" style="margin-top:4px">Birthdays and ormmas in the next 12 months.</p>
  <div class="group" style="margin-top:20px"><span class="tag new">Today</span></div>
  <div class="rows">${drow('Tina', 'Birthday', '26 December · turns 30', 'mint')}</div>
  ${group('January 2027')}
  <div class="rows">${drow('Mini', 'Birthday', '19 January · turns 59', 'blue')}</div>
  ${group('March 2027')}
  <div class="rows">${drow('Appachan', 'Ormma', '2 March · 12 years', 'slate', { mem: 1 })}${drow('Tony', 'Birthday', '9 March · turns 34', 'mint')}</div>
  ${group('August 2027')}
  <div class="rows">${drow('Joy', 'Birthday', '14 August · turns 63', 'mint')}</div>
</div>${tabs('Dates')}`);
console.log('comps written:', fs.readdirSync(out).filter((f) => f.endsWith('.html')).join(', '));

#!/usr/bin/env node
// Builds design/moodboards/index.html (the four-route comparison). Does not touch route pages.
// Usage: node design/moodboards/build-index.js
const fs = require('fs');
const path = require('path');
const root = __dirname;

const routes = [
  { dir: 'route-a-thread', x: 'a', brand: 'Kinline', adj: ['Clear', 'Connected', 'Bright'],
    idea: 'One unbroken line runs from you to every relative.',
    pal: ['ink', 'bg', 'surface', 'accent-1', 'accent-2', 'accent-3', 'accent-4'],
    ok: '<b>Chikku is added.</b> He is now linked to Annu Chechi.',
    risk: 'Closest to the references, so it may feel the least "ours".' },
  { dir: 'route-b-veedu', x: 'b', brand: 'Veedu', chosen: true, adj: ['Warm', 'Rooted', 'Dignified'],
    idea: 'Walk in. This is the family house.',
    pal: ['ink', 'bg', 'surface', 'accent-1', 'accent-2', 'accent-3', 'accent-4'],
    ok: '<b>Chikku is added.</b> Welcome home.',
    risk: 'Furthest from the references; warm paper and a serif can slide toward "heritage".' },
  { dir: 'route-c-circles', x: 'c', brand: 'circles', adj: ['Simple', 'Modern', 'Playful'],
    idea: 'You are the dot. Your family are the rings around you.',
    pal: ['ink', 'bg', 'surface', 'accent-1', 'accent-2', 'accent-3', 'accent-4'],
    ok: '<b>Chikku is in.</b> Your circle just grew.',
    risk: 'Most abstract; nothing in it says Kerala.' },
  { dir: 'route-d-canopy', x: 'd', brand: 'Canopy', adj: ['Gentle', 'Fresh', 'Alive'],
    idea: 'The family is the tree in the yard. You sit in its shade, and new leaves keep coming.',
    pal: ['ink', 'bg', 'surface', 'focus-bg', 'accent-1', 'accent-2', 'accent-3', 'accent-4'],
    ok: '<b>Chikku is added.</b> A new leaf on the family tree.',
    risk: 'Green is the expected family-tree colour, so it must stay distinct.' },
];
for (const r of routes) Object.assign(r, JSON.parse(fs.readFileSync(path.join(root, r.dir, 'route.json'), 'utf8')));

const rows = [
  ['Mark and name', (r) => `<div class="mn"><img src="${r.dir}/assets/mark.svg" alt=""><div><div class="brand">${r.brand}</div><div class="sub">who's who in your family</div></div></div>`],
  ['Idea and three adjectives', (r) => `<p class="idea">${r.idea}</p><ul class="adj">${r.adj.map((a) => `<li>${a}</li>`).join('')}</ul>`],
  ['Palette', (r) => `<div class="pal">${r.pal.map((t) => `<i style="background:var(--${t})"></i>`).join('')}</div>`],
  ['Type', (r) => `<div class="type"><div>Annu Chechi's family</div><div>കൊക്കാട് കുടുംബം</div></div>`],
  ['Home screen (A1)', (r) => `<img class="phone" src="png/screens/route-${r.x}-A1.png" alt="Home screen, route ${r.letter}">`],
  ['Annu Chechi screen (A5)', (r) => `<img class="phone" src="png/screens/route-${r.x}-A5.png" alt="Annu Chechi's family screen, route ${r.letter}">`],
  ['Ormma illustration', (r) => `<img class="illo" src="${r.dir}/assets/illo-4.svg" alt="">`],
  ['Birthday illustration', (r) => `<img class="illo" src="${r.dir}/assets/illo-5.svg" alt="">`],
  ['App icon', (r) => `<img class="icon" src="${r.dir}/assets/app-icon.svg" alt="">`],
  ['Success microcopy', (r) => `<p class="ok">${r.ok}</p>`],
  ['Risk', (r) => `<p class="risk">${r.risk}</p>`],
];

const css = `
* { box-sizing: border-box; }
html, body { margin: 0; background: #fff; }
.page { --b-ink:#16181D; --b-muted:#5A5F69; --b-line:#E4E6EA; --b-panel:#F6F7F9;
  width:1600px; margin:0 auto; padding:72px 60px 80px; color:var(--b-ink);
  font-family:"Hanken Grotesk","Noto Sans Malayalam",sans-serif; font-size:18px; line-height:1.45; }
h1 { margin:0 0 12px; font-size:40px; line-height:1.1; letter-spacing:-0.01em; }
.intro { margin:0 0 48px; max-width:760px; font-size:20px; color:var(--b-muted); }
.grid { display:grid; grid-template-columns:repeat(4, minmax(0,1fr)); column-gap:24px; }
.heads { padding-bottom:16px; border-bottom:1.5px solid var(--b-ink); }
.heads a { display:flex; align-items:baseline; gap:12px; color:var(--b-ink); text-decoration:none; font-size:26px; font-weight:700; }
.heads a span { font-size:16px; letter-spacing:.14em; color:var(--b-muted); }
.heads a:hover { text-decoration:underline; }
.heads .chosen { align-self:center; font-style:normal; font-size:15px; font-weight:700; padding:5px 14px; border:1.5px solid var(--b-ink); border-radius:999px; }
.row { padding:28px 0 32px; border-bottom:1px solid var(--b-line); }
.lab { margin-bottom:16px; text-align:left; font-size:13px; font-weight:700; letter-spacing:.14em; text-transform:uppercase; color:var(--b-muted); }
.cell { min-width:0; color:var(--ink); }
.mn { display:flex; align-items:center; gap:16px; }
.mn img { width:72px; height:72px; flex:none; }
.brand { font-family:var(--font-display, var(--font)); font-weight:var(--display-weight,700); font-size:30px; line-height:1.1; letter-spacing:-0.02em; }
.sub { font-size:16px; color:var(--b-muted); margin-top:4px; font-family:"Hanken Grotesk",sans-serif; }
.idea { margin:0; font-family:var(--font-display, var(--font)); font-weight:var(--display-weight,700); font-size:22px; line-height:1.25; min-height:3.75em; }
.adj { list-style:none; margin:16px 0 0; padding:0; display:flex; flex-wrap:wrap; gap:8px; }
.adj li { font-family:"Hanken Grotesk",sans-serif; font-size:15px; font-weight:700; padding:5px 14px; border:1.5px solid var(--b-ink); border-radius:999px; color:var(--b-ink); }
.pal { display:flex; gap:6px; }
.pal i { flex:1; height:56px; border-radius:10px; border:1px solid var(--b-line); }
.type { font-family:var(--font); }
.type div:first-child { font-family:var(--font-display, var(--font)); font-weight:var(--display-weight,700); font-size:28px; line-height:1.25; letter-spacing:var(--title-ls,0); }
.type div:last-child { font-family:var(--font-display, var(--font)); font-weight:var(--display-weight,700); font-size:26px; line-height:1.4; margin-top:4px; }
.phone { display:block; width:300px; max-width:100%; height:auto; border-radius:28px; box-shadow:0 0 0 1px var(--b-line), 0 8px 24px rgba(22,24,29,.08); }
.illo { display:block; width:100%; height:auto; border-radius:14px; background:var(--b-panel); }
.icon { display:block; width:120px; height:120px; }
.ok { margin:0; min-height:5.2em; font-family:var(--font); font-size:20px; line-height:1.35; padding:16px 18px; border-radius:14px; background:var(--b-panel); color:var(--b-ink); }
.risk { margin:0; font-family:"Hanken Grotesk",sans-serif; font-size:16px; color:var(--b-muted); min-height:2.9em; }
`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Family app: four brand routes</title>
<meta name="claude:search" content="A comparison page of four brand routes for a family-tree mobile app. Each route shows its mark, colours, type, illustrations and two sample app screens side by side; click a route to open its full mood board. Resembles a design agency brand-direction presentation.">
<meta name="viewport" content="width=1600">
<link rel="stylesheet" href="shared/fonts.css">
${routes.map((r) => `<link rel="stylesheet" href="${r.dir}/tokens.css">`).join('\n')}
<style>${css}</style></head>
<body><main class="page">
<h1>Family app: four brand routes</h1>
<p class="intro">Four brand routes for a family app anyone can use. Same screens, same layout; only the brand layer changes. Names are working names. Sample family: Kokkad (Dad's side) and Chempakamattom (Mom's side). Click a route for its full board.</p>
<div class="grid heads">${routes.map((r) => `<a href="${r.dir}/index.html"><span>${r.letter}</span>${r.name}${r.chosen ? '<em class="chosen">Chosen for the beta</em>' : ''}</a>`).join('')}</div>
${rows.map(([label, fn]) => `<section class="row"><div class="lab">${label}</div><div class="grid">${routes.map((r) => `<div class="cell ${r.class}">${fn(r)}</div>`).join('')}</div></section>`).join('\n')}
</main></body></html>
`;
fs.writeFileSync(path.join(root, 'index.html'), html);
console.log('wrote index.html');

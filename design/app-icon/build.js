#!/usr/bin/env node
// Writes the app-icon concept SVGs (svg/) and renders png/app-icon-concepts.png.
// Usage: node design/app-icon/build.js
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, svgDir = path.join(dir, 'svg'), pngDir = path.join(dir, 'png');
const INK = '#111111', WHITE = '#FFFFFF', TEAL = '#14B8A6';

// Every glyph is drawn on a 24-unit grid, 2-unit round strokes, inside the 4 to 20 safe zone.
// g(a, b): a = main colour, b = accent colour (same as a in the one-colour version).
const CONCEPTS = [
  {
    id: '1-roof-of-three', name: 'Roof of three',
    idea: 'The roof line becomes a family branch: one elder at the ridge, two descendants at the eaves.',
    why: 'Keeps today\'s roof. Three dots and one line, so it is simple and has even weight. Home and family tree in a single shape, with no tree drawn.',
    risk: 'Turned on its side it is the Android "share" symbol; some will read a network or a molecule before a roof. Dots are about 3 px at favicon size.',
    g: (a, b) => `<polyline points="6,16 12,8 18,16" stroke="${a}" stroke-width="2"/><circle cx="6" cy="16" r="2.4" fill="${a}"/><circle cx="18" cy="16" r="2.4" fill="${a}"/><circle cx="12" cy="8" r="2.6" fill="${b}"/>`,
  },
  {
    id: '2-nalukettu', name: 'Nalukettu courtyard',
    idea: 'A Kerala tharavadu seen from above: four roofs sloping in to the open courtyard where the family meets.',
    why: 'The most distinctive: no other family app uses a plan view. Pure geometry (square, square, four ridges), symmetric, strong negative space. Kerala without a boat, palm or elephant. The courtyard holds its place in one colour.',
    risk: 'Needs a one-line story the first time: without it, it can read as a picture frame or an "expand to full screen" symbol. Breaks from today\'s roof line. The ridges are 1 px at 16 px.',
    g: (a, b) => `<rect x="5" y="5" width="14" height="14" rx="1.6" stroke="${a}" stroke-width="2"/><path d="M5.6 5.6 L8.7 8.7 M18.4 5.6 L15.3 8.7 M5.6 18.4 L8.7 15.3 M18.4 18.4 L15.3 15.3" stroke="${a}" stroke-width="2"/><rect x="9.6" y="9.6" width="4.8" height="4.8" rx="0.9" fill="${b}"/>`,
  },
  {
    id: '3-doorway', name: 'Open doorway',
    idea: 'An arched front door standing open, with three generations inside: one elder above, two below.',
    why: 'Welcoming, and easy for an older person to name ("the door"). The arch is a strong, closed silhouette that holds at 48 px. The three dots repeat the family shape used in the tree.',
    risk: 'Drawn, it reads as a face or a little ghost before a door. The dots blur into one blob at 16 px. An arch can also read as a church or a tombstone. Many "home" and "login" icons are doors.',
    g: (a, b) => `<path d="M6 20 V11 a6 6 0 0 1 12 0 V20" stroke="${a}" stroke-width="2"/><circle cx="12" cy="10.6" r="2" fill="${b}"/><circle cx="9.7" cy="16.2" r="1.8" fill="${a}"/><circle cx="14.3" cy="16.2" r="1.8" fill="${a}"/>`,
  },
  {
    id: '4-two-roofs', name: 'Two roofs, one V',
    idea: 'Two family roofs meet; the valley between them is a teal V for Veedu: the thread that joins two families.',
    why: 'Keeps the roof and the teal thread, the two motifs the app already has. Four strokes of one weight, so it is the boldest at 16 px. Carries the initial, and the idea the app is built on: families joined by marriage.',
    risk: 'In one colour the V disappears and it is an M, or two hills. A zigzag is also a heartbeat or a chart line. Needs the teal to carry its meaning.',
    g: (a, b) => `<path d="M3.8 16 L8 8 M20.2 16 L16 8" stroke="${a}" stroke-width="2.2"/><polyline points="8,8 12,15.4 16,8" stroke="${b}" stroke-width="2.2"/>`,
  },
  {
    id: '5-lamp-at-home', name: 'Lamp at home',
    idea: 'Today\'s roof, with the dot lit: a nilavilakku flame on its stand, the lamp a Kerala home lights at dusk.',
    why: 'The warmest and the most Kerala of the five; the smallest change from today\'s mark (the dot becomes the flame). Flame and stand sit on the centre line, so it is balanced.',
    risk: 'In the app the lamp already means "In memory": the icon would say remembrance, not family. Three parts make it the busiest. A lamp is a ritual object for some families and not for others.',
    g: (a, b) => `<polyline points="4.8,11.4 12,4.6 19.2,11.4" stroke="${a}" stroke-width="2"/><path d="M12 8.4 C13.5 10.3 14.3 11.3 14.3 12.6 a2.3 2.3 0 0 1 -4.6 0 C9.7 11.3 10.5 10.3 12 8.4 Z" fill="${b}"/><path d="M8.6 16.6 H15.4 M12 16.6 V19.6 M9.6 19.6 H14.4" stroke="${a}" stroke-width="2"/>`,
  },
];

const wrap = (inner, bg, border) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
<rect width="24" height="24" rx="5.4" fill="${bg}"${border ? ` stroke="#E4E6EA" stroke-width="0.25"` : ''}/>
${inner}
</svg>
`;
const glyphOnly = (inner) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">
${inner}
</svg>
`;
fs.mkdirSync(svgDir, { recursive: true }); fs.mkdirSync(pngDir, { recursive: true });
for (const c of CONCEPTS) {
  fs.writeFileSync(path.join(svgDir, c.id + '.svg'), wrap(c.g(WHITE, TEAL), INK));           // app tile
  fs.writeFileSync(path.join(svgDir, c.id + '-mono.svg'), wrap(c.g(INK, INK), WHITE, true)); // one colour, ink on white
  fs.writeFileSync(path.join(svgDir, c.id + '-mono-reverse.svg'), wrap(c.g(WHITE, WHITE), INK)); // one colour, white on ink
  fs.writeFileSync(path.join(svgDir, c.id + '-glyph.svg'), glyphOnly(c.g(INK, TEAL)));       // no tile, for the top bar
}
// Today's icon on the same grid, for comparison only (source: design/veedu/assets/app-icon.svg).
const today = (a, b) => `<polyline points="5.25,13.1 12,7.1 18.75,13.1" stroke="${a}" stroke-width="1.7"/><circle cx="12" cy="15.75" r="2.25" fill="${b}"/>`;
fs.writeFileSync(path.join(svgDir, '0-today.svg'), wrap(today(WHITE, TEAL), INK));
fs.writeFileSync(path.join(svgDir, '0-today-mono.svg'), wrap(today(INK, INK), WHITE, true));
fs.writeFileSync(path.join(svgDir, '0-today-mono-reverse.svg'), wrap(today(WHITE, WHITE), INK));

const PICKS = { first: '4-two-roofs', second: '2-nalukettu' };
const others = (dark) => [
  ['#1F5AE0', `<rect x="6" y="8" width="12" height="9" rx="1.5" stroke="#fff" stroke-width="2"/><polyline points="6.5,9 12,13 17.5,9" stroke="#fff" stroke-width="2"/>`, 'Mail'],
  ['#FFD23F', `<circle cx="12" cy="12" r="4.5" stroke="#111" stroke-width="2"/><path d="M12 4.5v1.5M12 18v1.5M4.5 12H6M18 12h1.5" stroke="#111" stroke-width="2"/>`, 'Weather'],
  ['#FF6B5E', `<path d="M7 7h10v10H7z" stroke="#fff" stroke-width="2"/><path d="M7 11h10" stroke="#fff" stroke-width="2"/>`, 'Calendar'],
].map(([bg, g, label]) => `<div class="app"><svg viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect width="24" height="24" rx="5.4" fill="${bg}"/>${g}</svg><span>${label}</span></div>`).join('');
const phone = (file, dark) => `<div class="phone ${dark ? 'dark' : 'light'}"><div class="grid">${others(dark)}<div class="app"><img src="svg/${file}.svg"><span>Veedu</span></div></div><div class="cap">${dark ? 'Dark' : 'Light'} home screen · 60 px tiles at 2x</div></div>`;
const row = (c, i) => {
  const pick = c.id === PICKS.first ? '<span class="pick">First pick</span>' : c.id === PICKS.second ? '<span class="pick two">Second pick</span>' : '';
  return `<section class="row${c.today ? ' today' : ''}">
  <div class="text"><div class="num">${c.today ? 'Today' : 'Concept ' + (i + 1)} ${pick}</div><h2>${c.name}</h2><p class="idea">${c.idea}</p>
  ${c.why ? `<p><b>Why it works.</b> ${c.why}</p><p><b>Risks.</b> ${c.risk}</p>` : `<p>${c.note}</p>`}</div>
  <div class="master"><img src="svg/${c.id}.svg" width="400" height="400"><div class="cap">1024 px master, shown at 400</div></div>
  <div class="sizes">
    <div><img src="svg/${c.id}.svg" width="180" height="180"><div class="cap">180 px · iPhone</div></div>
    <div class="small"><div><img src="svg/${c.id}.svg" width="48" height="48"><div class="cap">48 px</div></div>
    <div><img src="svg/${c.id}.svg" width="16" height="16" style="margin-top:32px"><div class="cap">16 px</div></div>
    <div><canvas class="zoom" data-src="svg/${c.id}.svg" width="16" height="16"></canvas><div class="cap">16 px, enlarged 6 times</div></div></div>
  </div>
  ${phone(c.id, false)}${phone(c.id, true)}
  <div class="mono"><img src="svg/${c.id}-mono.svg" width="120" height="120"><img src="svg/${c.id}-mono-reverse.svg" width="120" height="120"><div class="cap">One colour</div></div>
</section>`;
};
const todayRow = { id: '0-today', name: 'Roof and dot', today: true, idea: 'A roof line with one teal dot under it: one person at home.', note: '<b>What to keep.</b> Calm, simple, already in the top bar. <b>What is weak.</b> A chevron over a dot is close to many "home" and "collapse" symbols, so it is not ours alone. It says home, but not family or connection. The thin roof (1.7 units) fades at 16 px, and the glyph fills only half the tile.' };
const first = CONCEPTS.find((c) => c.id === PICKS.first), second = CONCEPTS.find((c) => c.id === PICKS.second);
const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:"Hanken Grotesk";font-weight:400;src:url(../veedu/fonts/hanken-grotesk-latin-400-normal.woff2)}
@font-face{font-family:"Hanken Grotesk";font-weight:600;src:url(../veedu/fonts/hanken-grotesk-latin-600-normal.woff2)}
@font-face{font-family:"Hanken Grotesk";font-weight:700;src:url(../veedu/fonts/hanken-grotesk-latin-700-normal.woff2)}
*{box-sizing:border-box}body{margin:0;width:2400px;background:#F5F6F8;color:#111;font-family:"Hanken Grotesk",system-ui,sans-serif;font-size:22px;line-height:30px}
.page{padding:56px 60px 64px}h1{font-size:52px;line-height:60px;letter-spacing:-1.2px;margin:0}.sub{font-size:24px;color:#4A4D55;margin:8px 0 0;max-width:1700px}
.principles{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0 36px}.principles span{background:#fff;border:1px solid #E4E6EA;border-radius:999px;padding:6px 18px;font-size:20px;font-weight:600}
.row{display:flex;gap:36px;align-items:flex-start;background:#fff;border:1px solid #E4E6EA;border-radius:20px;padding:36px;margin-bottom:28px}
.row.today{background:#ECEEF2;border-color:#868A93;border-style:dashed}
.text{width:520px;flex:none}.num{font-size:18px;font-weight:700;letter-spacing:.8px;text-transform:uppercase;color:#4A4D55;display:flex;gap:12px;align-items:center;min-height:34px}
.pick{background:#14B8A6;color:#111;border-radius:999px;padding:2px 14px;letter-spacing:0;text-transform:none;font-size:18px}.pick.two{background:#E2F6F3;color:#085C55}
h2{font-size:38px;line-height:44px;letter-spacing:-.6px;margin:4px 0 10px}.idea{font-size:24px;line-height:32px;font-weight:600;margin:0 0 12px}.text p{margin:0 0 10px}
.cap{font-size:17px;line-height:22px;color:#4A4D55;margin-top:10px;text-align:center}
.master{flex:none;width:400px}.master img,.sizes img,.mono img{display:block}
.sizes{flex:none;width:300px;display:flex;flex-direction:column;align-items:center;gap:22px}.sizes .small{display:flex;gap:18px;align-items:flex-end}.sizes .small>div{display:flex;flex-direction:column;align-items:center;width:88px}
.zoom{width:96px;height:96px;image-rendering:pixelated;display:block}
.phone{flex:none;width:318px;border-radius:36px;padding:34px 30px 18px}.phone.light{background:#E8EFFF}.phone.dark{background:#2E3036}
.grid{display:grid;grid-template-columns:120px 120px;gap:26px 18px}.app{display:flex;flex-direction:column;align-items:center}.app svg,.app img{width:120px;height:120px;display:block}
.app span{font-size:19px;font-weight:600;margin-top:8px}.dark .app span{color:#fff}.dark .cap{color:#C9CCD2}
.mono{flex:none;width:120px;display:flex;flex-direction:column;gap:16px;align-items:center}
.rec{background:#111;color:#fff;border-radius:20px;padding:40px 44px;display:flex;gap:44px;align-items:center}.rec img{display:block;flex:none}
.rec h2{font-size:40px;margin:0 0 12px}.rec p{margin:0 0 10px;font-size:24px;line-height:33px}.rec b{color:#5FE0D1}.rec .next{color:#C9CCD2;font-size:21px;line-height:29px}
</style></head><body><div class="page">
<h1>Veedu app icon: five concepts</h1>
<p class="sub">Each drawn on a 24-unit grid with 2-unit round strokes, in our palette only (ink, white, teal). White on ink for the tile, as today. Every row shows the same checks.</p>
<div class="principles">${['Simple: 4 shapes or fewer', 'Reads at 16 px', 'Works in one colour', 'Not the usual house or tree', 'Means home + family + connection', 'Kerala, without stereotype', 'Balanced negative space', 'One stroke weight'].map((s) => `<span>${s}</span>`).join('')}</div>
${row(todayRow, -1)}
${CONCEPTS.map(row).join('\n')}
<div class="rec"><img src="svg/${first.id}.svg" width="220" height="220"><img src="svg/${second.id}.svg" width="220" height="220">
<div><h2>Recommendation</h2>
<p><b>First pick: ${first.name}.</b> It grows out of what Veedu already has: the roof and the teal thread. It is the boldest at 16 px, carries the V, and says the thing the app is about: families joined. Its one weakness is the one-colour version, which reads as an M; we would use the teal version everywhere and keep the one-colour mark for stamps only.</p>
<p><b>Second pick: ${second.name}.</b> The most ownable and the most Kerala, and it holds in one colour. Choose it if you want a fresh mark and are happy to tell its story once ("a tharavadu from above").</p>
<p class="next">Not recommended: Lamp at home (the lamp already means "In memory" in the app), Open doorway (reads as a face), Roof of three (too close to "share"). Next step: Tony picks one; we then refine its weights, test it with two or three older family members, and export the icon set.</p></div></div>
</div><script>
document.querySelectorAll('canvas.zoom').forEach((c) => { const i = new Image(); i.onload = () => { c.getContext('2d').drawImage(i, 0, 0, 16, 16); c.dataset.done = '1'; }; i.src = c.dataset.src; });
</script></body></html>`;

(async () => {
  const tmp = path.join(dir, '.overview.html'); fs.writeFileSync(tmp, html);
  const b = await pw.chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 2400, height: 1200 }, deviceScaleFactor: 1 })).newPage();
  await p.goto('file://' + tmp); await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => [...document.querySelectorAll('canvas.zoom')].every((c) => c.dataset.done));
  const h = await p.evaluate(() => document.documentElement.scrollHeight);
  await p.screenshot({ path: path.join(pngDir, 'app-icon-concepts.png'), fullPage: true });
  await b.close(); fs.unlinkSync(tmp);
  console.log('app-icon-concepts.png 2400 x ' + h + (h > 6000 ? '  TOO TALL' : ''));
})();

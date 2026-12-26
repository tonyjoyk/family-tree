#!/usr/bin/env node
// Renders comps/*.html to png/ at 2x and builds png/overview.png. Usage: node design/veedu/render.js
const fs = require('fs'), path = require('path');
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const dir = __dirname, comps = path.join(dir, 'comps'), png = path.join(dir, 'png');
const ORDER = ['s0-start', 's0c-ready', 's1-home', 's2-family-seniority', 's2-family-age', 's2-family-empty', 's3-person', 's4-add-duplicate', 's6-dates', 's3-person-200'];
(async () => {
  const b = await pw.chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  const titles = {};
  for (const n of ORDER) {
    await p.goto('file://' + path.join(comps, n + '.html')); await p.evaluate(() => document.fonts.ready);
    titles[n] = (await p.title()).replace('Veedu · ', '');
    const f = p.locator('.frame'); const box = await f.boundingBox();
    if (await p.evaluate(() => document.documentElement.scrollWidth > document.querySelector('.frame').offsetWidth + 1 && false)) console.log('sideways scroll:', n);
    const over = await p.evaluate(() => { const fr = document.querySelector('.frame'); const r = fr.getBoundingClientRect(); return [...fr.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > r.right + 0.5).length; });
    if (over) console.log('WARN', n, over, 'elements overflow the frame width');
    await f.screenshot({ path: path.join(png, n + '.png') });
    console.log(n, Math.round(box.width) + 'x' + Math.round(box.height));
  }
  const html = `<html><body style="margin:0;background:#E9EBEF;font-family:'Hanken Grotesk',system-ui,sans-serif"><style>@font-face{font-family:"Hanken Grotesk";font-weight:700;src:url(fonts/hanken-grotesk-latin-700-normal.woff2)}@font-face{font-family:"Hanken Grotesk";font-weight:500;src:url(fonts/hanken-grotesk-latin-500-normal.woff2)}</style>
  <div style="padding:56px 56px 64px"><div style="display:flex;align-items:center;gap:14px"><img src="assets/mark.svg" width="52"><div style="font-size:40px;font-weight:700;letter-spacing:-1px">Veedu</div><div style="font-size:20px;font-weight:500;color:#4A4D55;margin-left:12px">Beta screens · high fidelity · 375 × 812 at 2x</div>
  <div style="margin-left:auto;display:flex;gap:8px">${['#111111', '#FFFFFF', '#F5F6F8', '#E4E6EA', '#14B8A6', '#1F5AE0', '#FFD23F', '#FF6B5E'].map((c) => `<div style="width:36px;height:36px;border-radius:50%;background:${c};border:1px solid #D5D8DE"></div>`).join('')}</div></div>
  <div style="display:flex;gap:40px;align-items:flex-start;margin-top:40px">${ORDER.map((n) => `<div><div style="font-size:17px;font-weight:700;margin-bottom:12px">${titles[n]}</div><img src="png/${n}.png" style="width:${n.endsWith('200') ? 360 : 375}px;display:block;border-radius:28px;box-shadow:0 0 0 1px #D5D8DE,0 12px 32px rgba(17,17,17,.08)"></div>`).join('')}</div></div></body></html>`;
  const tmp = path.join(dir, '.overview.html'); fs.writeFileSync(tmp, html);
  const o = await (await b.newContext({ viewport: { width: 4400, height: 1000 }, deviceScaleFactor: 1 })).newPage();
  await o.goto('file://' + tmp); await o.evaluate(() => document.fonts.ready);
  await o.screenshot({ path: path.join(png, 'overview.png'), fullPage: true }); fs.unlinkSync(tmp);
  await b.close(); console.log('overview.png written');
})();

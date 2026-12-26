#!/usr/bin/env node
// Renders the mood boards to PNG (deviceScaleFactor 2).
//   <route>/index.html  ->  png/<route-folder>.png         (full page, 1600 px wide)
//   index.html (root)   ->  png/index.png                  (if it exists)
//   every .phone-box[data-export] on a route page -> png/screens/route-<letter>-<ID>.png (375x812 at 2x, unscaled)
// Usage: node design/moodboards/render-moodboards.js [filter]    e.g. "route-a", "index", "screens"
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = __dirname;
const out = path.join(root, 'png');
fs.mkdirSync(path.join(out, 'screens'), { recursive: true });
const filter = process.argv[2] || '';

(async () => {
  const browser = await chromium.launch();
  const targets = [];
  for (const d of fs.readdirSync(root).filter((d) => /^route-[a-z]-/.test(d)).sort()) {
    const f = path.join(root, d, 'index.html');
    if (fs.existsSync(f)) targets.push({ name: d, file: f, route: true, letter: d.split('-')[1] });
  }
  if (fs.existsSync(path.join(root, 'index.html'))) targets.push({ name: 'index', file: path.join(root, 'index.html'), route: false });

  for (const t of targets) {
    const wantBoard = !filter || t.name.includes(filter);
    const wantScreens = t.route && (!filter || t.name.includes(filter) || filter === 'screens');
    if (!wantBoard && !wantScreens) continue;
    const page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
    await page.goto('file://' + t.file, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(200);
    if (wantBoard && filter !== 'screens') {
      await page.screenshot({ path: path.join(out, t.name + '.png'), fullPage: true });
      const h = await page.evaluate(() => document.documentElement.scrollHeight);
      console.log(`board  png/${t.name}.png  1600 x ${h} (css px), 3200 x ${h * 2} px`);
    }
    if (wantScreens) {
      await page.addStyleTag({ content: '.phone-scale{transform:none!important}.phone{box-shadow:none!important;border-radius:0!important}' });
      const ids = await page.$$eval('.phone-box[data-export]', (els) => els.map((e) => e.dataset.export));
      for (const id of ids) {
        // Lift the one screen to the top-left of the page so nothing else overlaps it, then clip 375 x 812.
        await page.evaluate((i) => {
          window.scrollTo(0, 0);
          document.querySelectorAll('.lifted').forEach((e) => { e.classList.remove('lifted'); e.style.cssText = ''; });
          const el = document.querySelector(`.phone-box[data-export="${i}"] .screen`);
          el.classList.add('lifted');
          el.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;';
        }, id);
        await page.screenshot({ path: path.join(out, 'screens', `route-${t.letter}-${id}.png`), clip: { x: 0, y: 0, width: 375, height: 812 } });
      }
      console.log(`screens png/screens/route-${t.letter}-*.png  (${ids.join(', ')})`);
    }
    await page.close();
  }
  await browser.close();
})();

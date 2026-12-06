// Renders every wireframe HTML in design/wireframes/round2/html to PNG.
// Usage: node design/render.js [filter]
//   - raw screen   -> png/raw/<name>.png   (375x812 @2x)
//   - framed+label -> png/<name>.png       (phone bezel + caption, for Miro)
// Per-screen controls via <meta> tags in the HTML head:
//   <meta name="screen:title" content="F1.2 Appachan's family">
//   <meta name="screen:caption" content="Tap Achachan">   (optional, the action that leads onward)
//   <meta name="scroll-to" content="#target">              (scroll the .body so this element is visible)
//   <meta name="screen:height" content="1400">             (render a long screen; default 812)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, 'wireframes', 'round2');
const htmlDir = path.join(root, 'html');
const outDir = path.join(root, 'png');
fs.mkdirSync(path.join(outDir, 'raw'), { recursive: true });

const meta = (html, name) => {
  const m = html.match(new RegExp(`<meta name="${name}" content="([^"]*)"`));
  return m ? m[1] : null;
};

(async () => {
  const filter = process.argv[2] || '';
  const files = fs.readdirSync(htmlDir).filter(f => f.endsWith('.html') && f.includes(filter)).sort();
  const browser = await chromium.launch();
  for (const f of files) {
    const src = path.join(htmlDir, f);
    const html = fs.readFileSync(src, 'utf8');
    const base = f.replace(/\.html$/, '');
    const title = meta(html, 'screen:title') || base;
    const caption = meta(html, 'screen:caption') || '';
    const h = parseInt(meta(html, 'screen:height') || '812', 10);
    const page = await browser.newPage({ viewport: { width: 375, height: h }, deviceScaleFactor: 2 });
    await page.goto('file://' + src, { waitUntil: 'load', timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(250);
    const sel = meta(html, 'scroll-to');
    if (sel) {
      await page.evaluate((s) => {
        const el = document.querySelector(s);
        const sc = el && (el.closest('.body, .scroll') || document.scrollingElement);
        if (!el || !sc) return;
        const top = el.getBoundingClientRect().top - sc.getBoundingClientRect().top;
        sc.scrollTop = Math.max(0, top - 120);
      }, sel);
    }
    const raw = path.join(outDir, 'raw', base + '.png');
    await page.screenshot({ path: raw, clip: { x: 0, y: 0, width: 375, height: h } });
    await page.close();

    // Framed version with caption, for the Miro board.
    const img = fs.readFileSync(raw).toString('base64');
    const framed = `<html><head><style>
      body{margin:0;background:#fff;font-family:'Noto Sans',Arial,sans-serif;padding:24px 24px 20px;width:${375 + 20 + 48}px;box-sizing:border-box}
      .t{font-size:22px;font-weight:700;color:#111;margin:0 0 12px 4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
      .p{border:10px solid #111;border-radius:40px;overflow:hidden;width:375px;height:${h}px}
      .p img{display:block;width:375px;height:${h}px}
      .c{margin:14px 4px 0;font-size:19px;color:#111;min-height:28px}
      .c b{display:inline-block;background:#111;color:#fff;border-radius:6px;padding:2px 10px;margin-right:8px;font-size:15px}
    </style></head><body><div class="t">${title}</div><div class="p"><img src="data:image/png;base64,${img}"></div>
    <div class="c">${caption ? '<b>NEXT</b>' + caption : ''}</div></body></html>`;
    const fp = await browser.newPage({ viewport: { width: 443, height: h + 140 }, deviceScaleFactor: 2 });
    await fp.setContent(framed, { waitUntil: 'load' });
    await fp.screenshot({ path: path.join(outDir, base + '.png'), fullPage: true });
    await fp.close();
    console.log('rendered', base, '|', title);
  }
  await browser.close();
})();

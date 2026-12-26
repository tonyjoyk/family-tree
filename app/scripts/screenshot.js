#!/usr/bin/env node
/**
 * Serves the web export (dist/) and captures phone-size screenshots of the
 * main flows with Playwright: 375 x 812 at device scale factor 2.
 *
 *   EXPO_OFFLINE=1 EXPO_PUBLIC_TODAY=2026-12-06 npx expo export --platform web
 *   node scripts/screenshot.js      (writes screenshots/*.png)
 *
 * Uses the Playwright that is already installed; it does not download browsers.
 * Each run starts with empty storage, so the app shows the sample family.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  const globalRoot = require('child_process').execSync('npm root -g').toString().trim();
  ({ chromium } = require(path.join(globalRoot, 'playwright')));
}

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const outDir = path.join(root, 'screenshots');

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
};

/** Static server with single-page fallback to index.html (app.json sets web.output "single"). */
function serve(port) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    let file = path.join(dist, url);
    if (!file.startsWith(dist)) {
      res.writeHead(403);
      return res.end();
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

async function main() {
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    console.error('No dist/ found. Run: EXPO_OFFLINE=1 EXPO_PUBLIC_TODAY=2026-12-06 npx expo export --platform web');
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(outDir, f));

  const port = Number(process.env.PORT || 8089);
  const server = await serve(port);
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

  const shots = [];
  const shot = async (name, fullPage = false) => {
    await page.waitForTimeout(400);
    const file = path.join(outDir, `${name}.png`);
    await page.screenshot({ path: file, fullPage });
    shots.push(file);
    console.log('saved', path.relative(root, file));
  };
  // Screens lower in a stack stay in the DOM, so always take the last visible match.
  const visible = (locator) => locator.filter({ visible: true }).last();
  const tap = async (role, name) => {
    const el = visible(page.getByRole(role, { name }));
    await el.waitFor({ state: 'visible', timeout: 10000 });
    await el.click();
  };
  const tapText = async (text) => {
    const el = visible(page.getByText(text, { exact: true }));
    await el.waitFor({ state: 'visible', timeout: 10000 });
    await el.click();
  };
  const expectText = async (text) => {
    await visible(page.getByText(text, { exact: true })).waitFor({ state: 'visible', timeout: 10000 });
  };
  const scrollTo = async (text) => {
    await visible(page.getByText(text, { exact: true })).scrollIntoViewIfNeeded();
  };
  const home = async () => {
    await tap('tab', /^My family$/);
    await expectText('My household');
  };

  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    await expectText('My household');
    await shot('01-home');

    await scrollTo('Saved on this phone.');
    await shot('02-home-sides');
    await scrollTo('My household');

    // The deep path: Tony > Appachan > Achachan > Annu Chechi > her son
    await tap('button', /^Ittoop\. You call him Appachan/);
    await expectText("Appachan's family");
    await shot('03-appachan-family');

    await tap('button', /^Josekutty\. You call him Achachan/);
    await expectText("Achachan's family");
    await shot('04-achachan-family');

    await tap('button', /^Annu\. You call her Annu Chechi/);
    await expectText("Annu Chechi's family");
    await shot('05-annu-chechi-family');

    await tap('button', /^Kunjoottan\. You call him Kunjoottan/);
    await expectText("Kunjoottan's family");
    await shot('06-kunjoottan-family');

    // A8 "How you got here"
    await tap('button', /more\. How you got here$/);
    await expectText('How you got here');
    await shot('07-how-you-got-here');
    await tapText('Close');

    // A7 details (stub, with the "How you are related" chain)
    await tap('button', /^Open details for Kunjoottan/);
    await expectText('How you are related');
    await shot('08-kunjoottan-details', true);
    await page.goBack();
    await expectText("Kunjoottan's family");

    // The My family tab goes Home from four people deep
    await home();
    await shot('09-home-again');

    // C1 Valiyamma: married in, birth family collapsed
    await tap('button', /^Lissy\. You call her Valiyamma/);
    await expectText("Valiyamma's family");
    await shot('10-valiyamma-family');
    await home();

    // C4 Amma: "From the <house> family", never married in
    await tap('button', /^Mini\. You call her Amma/);
    await expectText("Amma's family");
    await shot('11-amma-family');
    await home();

    // F1 who is using, then switch to Mini (a married-in viewer)
    await tap('button', /^Using the app as Tony/);
    await expectText('Who is using the app?');
    await shot('12-who-is-using', true);
    await tap('button', /^Mini/);
    await expectText("Now showing Mini's family.");
    await shot('13-home-mini');

    // Back to Tony, with English words for relatives
    await tap('button', /^Using the app as Mini/);
    await expectText('Who is using the app?');
    await tap('radio', /^English/);
    await tap('button', /^Tony/);
    await expectText("Now showing Tony's family.");
    await shot('14-home-tony-english');
    await tap('button', /^Josekutty\. You call him Uncle Josekutty/);
    await expectText("Uncle Josekutty's family");
    await shot('15-uncle-josekutty-family-english');
  } finally {
    await browser.close();
    server.close();
  }
  if (errors.length) {
    console.error(`\n${errors.length} console error(s):\n${errors.join('\n')}`);
    process.exitCode = 1;
  }
  console.log(`\n${shots.length} screenshots in ${outDir}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

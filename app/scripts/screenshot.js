#!/usr/bin/env node
/**
 * Serves the web export (dist/) and captures phone-size screenshots of the
 * main flows with Playwright: 375 x 812 at device scale factor 2.
 *
 *   EXPO_OFFLINE=1 EXPO_PUBLIC_TODAY=2026-12-06 EXPO_PUBLIC_DEMO=1 npx expo export --platform web
 *   node scripts/screenshot.js      (writes screenshots/*.png)
 *
 * Uses the Playwright that is already installed; it does not download browsers.
 *
 * 1. onboarding-*.png: a fresh install (empty storage) walks the first run as
 *    Tony: Joy of the Kokkad family, Mini of the Chempakamattom family,
 *    "Appa and Amma", then Home on day one, the family words sheet, adding
 *    Joy's father from a prompt, and the first run at 200% text.
 * 2. 01-*.png to 15-*.png: the example family (opened with /demo, which needs
 *    EXPO_PUBLIC_DEMO=1 in the export) through the main flows.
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

function helpers(page, shots, prefix = '') {
  const shot = async (name, fullPage = false) => {
    await page.waitForTimeout(450);
    const file = path.join(outDir, `${prefix}${name}.png`);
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
    const loc = text instanceof RegExp ? page.getByText(text) : page.getByText(text, { exact: true });
    await visible(loc).waitFor({ state: 'visible', timeout: 10000 });
  };
  const scrollTo = async (text) => {
    await visible(page.getByText(text, { exact: true })).scrollIntoViewIfNeeded();
  };
  const type = async (label, value) => {
    const el = visible(page.getByLabel(label, { exact: true }));
    await el.waitFor({ state: 'visible', timeout: 10000 });
    await el.fill(value);
  };
  return { shot, visible, tap, tapText, expectText, scrollTo, type };
}

/** The first run on a fresh install, as Tony. */
async function onboarding(browser, port, shots, errors) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, locale: 'en-IN' });
  const page = await context.newPage();
  watch(page, errors);
  const { shot, tap, expectText, scrollTo, type } = helpers(page, shots, 'onboarding-');
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    // O1: no tab bar, no sample family.
    await expectText('Your family, by name');
    await shot('01-welcome');
    await tap('button', 'Start my family');

    // O2: Next with no name shows the error and saves nothing.
    await expectText('First, you');
    await tap('button', 'Next');
    await expectText('Type your name.');
    await shot('02-you-name-missing');
    await type('Name the family uses (needed)', 'Tony');
    await tap('radio', 'Son');
    await shot('03-you');
    await tap('button', 'Next');

    // O3, then O3b (in memory), then back to "with us".
    await expectText('Your father');
    await type('Name the family uses (needed)', 'Joy');
    await type('His family name (if you know it)', 'Kokkad');
    await shot('04-father');
    await tap('button', 'He is with us. Change');
    await expectText(/^The day he passed away/);
    await shot('05-father-in-memory');
    await tap('button', 'He is in our memory. Change');
    await tap('button', 'Next');

    // O4, with the same family name first to show O4b.
    await expectText('Your mother');
    await type('Name the family uses (needed)', 'Mini');
    await type('Her family name before she married (if you know it)', 'kokkad ');
    await tap('button', 'Next');
    await expectText('Is this the same family?');
    await shot('06-same-family-name');
    await tap('button', 'Close');
    await type('Her family name before she married (if you know it)', 'Chempakamattom');
    await shot('07-mother');
    await tap('button', 'Next');

    // O5: choose "Appa and Amma"; the preview uses his own parents.
    await expectText('What do you call them?');
    await shot('08-words-none-chosen');
    await tap('radio', /^Appa and Amma/);
    await expectText('Appa');
    await shot('09-words');
    await tap('button', 'Next');

    // O6: two sides, two families.
    await expectText('Your family has started');
    await shot('10-family-started');
    await tap('button', 'See my family');

    // O7: Home on day one.
    await expectText('Your family has started. Add people when you are ready.');
    await shot('11-home-day-one');
    await scrollTo('Saved on this phone only.');
    await shot('12-home-day-one-foot');

    // O9: the family words sheet from the foot line.
    await scrollTo('Saved on this phone only.');
    await tap('button', /^Family words: Malayalam, Kerala Christian/);
    await expectText('Family words');
    await shot('13-family-words-sheet');
    await tap('button', 'Close');

    // O8: "Add Joy's parents" > Father > "Joy's father", Family: Kokkad, Ittoop.
    await tap('button', "Add Joy's parents");
    await expectText('Who are you adding?');
    await shot('14-add-joys-parents');
    await tap('button', /^Father/);
    await expectText("Joy's father");
    await type('Name the family uses (needed)', 'Ittoop');
    await shot('15-add-joys-father');
    await tap('button', 'Save');
    await expectText('Ittoop added to the Kokkad family.');
    await scrollTo('Ittoop added to the Kokkad family.');
    await shot('16-home-after-first-add');
    await scrollTo('Grandparents');
    await shot('17-home-after-first-add-grandparents');
  } finally {
    await context.close();
  }
}

/**
 * Large text (O10, T17). `?textScale=2` doubles every text size at phone
 * width, as the phone's text-size setting does (kit `body.t200`). Walks O1 to
 * Home and checks nothing scrolls sideways. A 200% browser zoom (187.5 points
 * wide) is checked too, for sideways scrolling only.
 */
async function onboardingLargeText(browser, port, shots, errors) {
  await zoomCheck(browser, port, errors);
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, locale: 'en-IN' });
  const page = await context.newPage();
  watch(page, errors);
  const { shot, tap, expectText, type, scrollTo } = helpers(page, shots, 'onboarding-');
  const noSideScroll = async (where) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (wide) errors.push(`200% text: the page scrolls sideways on ${where}`);
  };
  try {
    await page.goto(`http://127.0.0.1:${port}/?textScale=2`, { waitUntil: 'networkidle' });
    await expectText('Your family, by name');
    await shot('18-welcome-200');
    await noSideScroll('O1');
    await tap('button', 'Start my family');
    await expectText('First, you');
    await type('Name the family uses (needed)', 'Tony');
    await tap('radio', 'Son');
    await shot('19-you-200');
    await noSideScroll('O2');
    await tap('button', 'Next');
    await expectText('Your father');
    await type('Name the family uses (needed)', 'Joy');
    await type('His family name (if you know it)', 'Kokkad');
    await scrollTo('Your father');
    await shot('20-father-200');
    await tap('button', 'He is with us. Change');
    await scrollTo('Year');
    await shot('21-father-in-memory-200');
    await noSideScroll('O3');
    await tap('button', 'He is in our memory. Change');
    await tap('button', 'Next');
    await expectText('Your mother');
    await type('Name the family uses (needed)', 'Mini');
    await type('Her family name before she married (if you know it)', 'Chempakamattom');
    await noSideScroll('O4');
    await tap('button', 'Next');
    await expectText('What do you call them?');
    await tap('radio', /^Appa and Amma/);
    await shot('22-words-200');
    await noSideScroll('O5');
    await tap('button', 'Next');
    await expectText('Your family has started');
    await shot('23-family-started-200');
    await noSideScroll('O6');
    await tap('button', 'See my family');
    await expectText('My household');
    await shot('24-home-day-one-200');
    await noSideScroll('O7');
  } catch (e) {
    await page.screenshot({ path: path.join(outDir, 'FAILED-large-text.png') });
    throw e;
  } finally {
    await context.close();
  }
}

/** 200% browser zoom: a 187.5-point wide page. Only checks that no step scrolls sideways. */
async function zoomCheck(browser, port, errors) {
  const context = await browser.newContext({ viewport: { width: 188, height: 406 }, deviceScaleFactor: 2, locale: 'en-IN' });
  const page = await context.newPage();
  watch(page, errors);
  const { tap, expectText, type } = helpers(page, [], 'zoom-');
  const check = async (where) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    if (wide) errors.push(`200% zoom: the page scrolls sideways on ${where}`);
  };
  try {
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'networkidle' });
    await expectText('Your family, by name');
    await check('O1');
    await tap('button', 'Start my family');
    await expectText('First, you');
    await type('Name the family uses (needed)', 'Tony');
    await check('O2');
    await tap('button', 'Next');
    await expectText('Your father');
    await type('Name the family uses (needed)', 'Joy');
    await check('O3');
    await tap('button', 'Next');
    await expectText('Your mother');
    await type('Name the family uses (needed)', 'Mini');
    await check('O4');
    await tap('button', 'Next');
    await expectText('What do you call them?');
    await tap('radio', /^Appa and Amma/);
    await check('O5');
    await tap('button', 'Next');
    await expectText('Your family has started');
    await check('O6');
    await tap('button', 'See my family');
    await expectText('My household');
    await check('O7');
  } catch (e) {
    await page.screenshot({ path: path.join(outDir, 'FAILED-zoom.png') });
    throw e;
  } finally {
    await context.close();
  }
}

function watch(page, errors) {
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
}

async function main() {
  if (!fs.existsSync(path.join(dist, 'index.html'))) {
    console.error('No dist/ found. Run: EXPO_OFFLINE=1 EXPO_PUBLIC_TODAY=2026-12-06 EXPO_PUBLIC_DEMO=1 npx expo export --platform web');
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) if (f.endsWith('.png')) fs.unlinkSync(path.join(outDir, f));

  const port = Number(process.env.PORT || 8089);
  const server = await serve(port);
  const browser = await chromium.launch();
  const errors = [];
  const shots = [];
  const only = process.env.ONLY; // 'onboarding' or 'demo', to run one part

  if (only !== 'demo') {
    await onboarding(browser, port, shots, errors);
    await onboardingLargeText(browser, port, shots, errors);
  }
  if (only === 'onboarding') {
    await browser.close();
    server.close();
    return finish(errors, shots);
  }

  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  watch(page, errors);
  const { shot, tap, tapText, expectText, scrollTo } = helpers(page, shots);
  const home = async () => {
    await tap('tab', /^My family$/);
    await expectText('My household');
  };

  try {
    // The example family (dev route), then the main flows.
    await page.goto(`http://127.0.0.1:${port}/demo`, { waitUntil: 'networkidle' });
    await expectText('My household');
    await shot('01-home');

    await scrollTo('Saved on this phone only.');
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

    // Back to Tony, then English words for Tony (words are per person using the phone)
    await tap('button', /^Using the app as Mini/);
    await expectText('Who is using the app?');
    await tap('button', /^Tony/);
    await expectText("Now showing Tony's family.");
    await tap('button', /^Using the app as Tony/);
    await expectText('Who is using the app?');
    await tap('radio', /^English/);
    await tapText('Close');
    await expectText('My household');
    await shot('14-home-tony-english');
    await tap('button', /^Josekutty\. You call him Uncle Josekutty/);
    await expectText("Uncle Josekutty's family");
    await shot('15-uncle-josekutty-family-english');
  } finally {
    await browser.close();
    server.close();
  }
  finish(errors, shots);
}

function finish(errors, shots) {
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

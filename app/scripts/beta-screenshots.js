#!/usr/bin/env node
/**
 * Walks the Veedu beta (S0 to S7) in a phone-size browser and saves
 * screenshots/beta-*.png (375 x 812 at 2x). Runs against the web export with
 * the in-page mock API, so no server is needed:
 *
 *   EXPO_PUBLIC_MOCK_API=1 EXPO_PUBLIC_TODAY=2026-12-26 npx expo export --platform web
 *   node scripts/beta-screenshots.js
 *
 * It also checks the flows as it goes (it exits non-zero on a failed check):
 * no page errors, no sideways scroll at 200% text, targets 48px or taller.
 * Uses the Playwright that is already installed; it downloads nothing.
 *
 * Against a real server instead (for example scripts/dev-server.js serving a
 * build made without EXPO_PUBLIC_MOCK_API):
 *
 *   BASE_URL=http://127.0.0.1:8787 SHOTS_DIR=/tmp/shots node scripts/beta-screenshots.js
 *
 * The photo screens (the p0 to p11 shots) need a real server: the mock has no file host, so they
 * are skipped there and the committed ones come from a BASE_URL run.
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
const outDir = process.env.SHOTS_DIR ? path.resolve(process.env.SHOTS_DIR) : path.join(root, 'screenshots');
const PORT = 8097;
const BASE = process.env.BASE_URL ? process.env.BASE_URL.replace(/\/$/, '') : `http://127.0.0.1:${PORT}`;

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.ttf': 'font/ttf', '.txt': 'text/plain' };

function serve() {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent((req.url || '/').split('?')[0]);
    let file = path.join(dist, url);
    if (!file.startsWith(dist)) return res.writeHead(403), res.end();
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(dist, 'index.html');
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((r) => server.listen(PORT, '127.0.0.1', () => r(server)));
}

const failures = [];
const check = (ok, what) => {
  if (!ok) {
    failures.push(what);
    console.log('  ✗', what);
  } else console.log('  ✓', what);
};

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) if (f.startsWith('beta-')) fs.unlinkSync(path.join(outDir, f));
  const server = process.env.BASE_URL ? { close() {} } : await serve();
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // A failed fetch while the test has the phone offline is expected, not a bug.
  page.on('console', (m) => m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED/.test(m.text()) && errors.push(m.text()));

  let n = 0;
  const shot = async (name, fullPage = false, p = page) => {
    await p.waitForTimeout(400);
    const file = path.join(outDir, `beta-${String(++n).padStart(2, '0')}-${name}.png`);
    if (fullPage) {
      // The app scrolls inside a ScrollView: grow the viewport to its content height for a full capture.
      const h = await p.evaluate(() => {
        const s = [...document.querySelectorAll('div')].filter((d) => d.scrollHeight > d.clientHeight + 4 && getComputedStyle(d).overflowY !== 'visible');
        return Math.max(812, ...s.map((d) => d.scrollHeight + (window.innerHeight - d.clientHeight)));
      });
      const vp = p.viewportSize();
      await p.setViewportSize({ width: vp.width, height: Math.min(h, 4000) });
      await p.waitForTimeout(300);
      await p.screenshot({ path: file });
      await p.setViewportSize(vp);
    } else await p.screenshot({ path: file });
    console.log('saved', path.relative(root, file));
  };
  const vis = (loc) => loc.filter({ visible: true }).last();
  const tap = async (name, role = 'button', p = page) => {
    const el = vis(p.getByRole(role, { name, exact: true }));
    await el.waitFor({ state: 'visible', timeout: 10000 });
    await el.click();
    await p.waitForTimeout(250);
  };
  /** A person row, by name (its label also holds NEW, In memory and the line). */
  const tapPerson = async (name, p = page) => {
    const el = vis(p.getByRole('button', { name: new RegExp(`^${name}(, (man|woman))?\\.`) }));
    await el.waitFor({ state: 'visible', timeout: 10000 });
    await el.click();
    await p.waitForTimeout(250);
  };
  const tapText = async (text, p = page) => {
    const el = vis(p.getByText(text, { exact: true }));
    await el.waitFor({ state: 'visible', timeout: 10000 });
    await el.click();
    await p.waitForTimeout(250);
  };
  const fill = async (label, value, p = page) => {
    const el = vis(p.getByLabel(label, { exact: true }));
    await el.waitFor({ state: 'visible', timeout: 10000 });
    await el.fill(value);
  };
  const see = async (text, p = page) => {
    try {
      await vis(p.getByText(text)).waitFor({ state: 'visible', timeout: 6000 });
      return true;
    } catch {
      return false;
    }
  };
  const chooseMonth = async (field, month) => {
    await vis(page.getByRole('button', { name: new RegExp(`^${field}: month`) })).click();
    await page.waitForTimeout(250);
    await tap(month);
  };
  const birthday = async (d, m, y, field = 'Birthday') => {
    if (d) await fill(`${field}: day`, d);
    if (m) await chooseMonth(field, m);
    if (y) await fill(`${field}: year`, y);
  };
  /** On the find screen (search first), "Add a new person"; nothing to do when the form opened straight away. */
  const throughFind = async () => {
    const add = vis(page.getByRole('button', { name: /^Add a new person as / }));
    const form = vis(page.getByLabel('Name the family uses', { exact: true }));
    await Promise.race([add.waitFor({ state: 'visible', timeout: 10000 }), form.waitFor({ state: 'visible', timeout: 10000 })]).catch(() => undefined);
    if (await add.isVisible().catch(() => false)) {
      await add.click();
      await form.waitFor({ state: 'visible', timeout: 10000 });
    }
    await page.waitForTimeout(250);
  };
  /**
   * Opens the add form for a relative (RULES.md 5.6): through the group's own quiet add row when
   * there is one, else through "Add a relative" (on every page, under the details) and its sheet.
   * Every add row opens the find screen first; "Add a new person" there opens the form.
   */
  const openRelative = async (person, rel) => {
    const r = rel.toLowerCase();
    const row = (label) => vis(page.getByRole('button', { name: new RegExp(`^${label}(\\.|$)`) }));
    await vis(page.getByRole('button', { name: `Add a relative of ${person}`, exact: true })).waitFor({ state: 'visible', timeout: 10000 });
    const direct = { wife: `Add ${person}'s wife`, husband: `Add ${person}'s husband`, father: `Add ${person}'s father`, mother: `Add ${person}'s mother` }[r];
    if (direct && (await row(direct).isVisible().catch(() => false))) {
      await row(direct).click();
      return throughFind();
    }
    const generic = r === 'son' || r === 'daughter' ? `Add a child of ${person}` : r === 'brother' || r === 'sister' ? `Add a brother or sister of ${person}` : `Add ${person}'s father or mother`;
    if (await row(generic).isVisible().catch(() => false)) {
      await row(generic).click();
      await throughFind();
      return tap(['son', 'brother', 'father'].includes(r) ? 'Man' : 'Woman', 'radio');
    }
    await tap(`Add a relative of ${person}`);
    await tap(`${rel}. ${person}'s ${r}`);
    return throughFind();
  };
  /** The thread lines on a family page: thin 2px bars in the line grey (RULES.md 5.5). */
  const threadLines = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('div')].filter((d) => {
        const r = d.getBoundingClientRect();
        return r.width === 2 && r.height > 0 && getComputedStyle(d).backgroundColor === 'rgb(134, 138, 147)';
      }).length,
    );
  /** Person rows on the page, by name, in reading order. */
  const rowNames = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[role=button][aria-label]')]
        .filter((e) => e.getBoundingClientRect().height > 0)
        .map((e) => e.getAttribute('aria-label').split('.')[0].replace(/, (man|woman)$/, '')),
    );
  const wideOrSideways = () =>
    page.evaluate(() => {
      const w = window.innerWidth;
      return [...document.querySelectorAll('body *')].some((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.right > w + 1 && getComputedStyle(e).position !== 'fixed';
      });
    });
  const smallTargets = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[role=button],[role=link],[role=tab],[role=radio],input')]
        .filter((e) => {
          const r = e.getBoundingClientRect();
          const inText = e.closest('[dir]') && e.tagName === 'SPAN';
          return r.width > 0 && r.height > 0 && r.height < 47.5 && !inText;
        })
        .map((e) => `${e.getAttribute('aria-label') || e.textContent}`.slice(0, 40)),
    );

  // ---- S0 Start ----
  console.log('S0 Start');
  await page.goto(`${BASE}/`);
  await see('One family tree that your whole family builds together.');
  await shot('s0a-start');
  await tap('Start a family tree');
  await tap('Start');
  check(await see('Please type the family name.'), 'S0b empty name shows "Please type the family name."');
  await shot('s0b-name-needed');
  await fill('What is your family called?', 'Kokkad');
  await tap('Start');
  check(await see('Your family tree is ready'), 'S0c reached in three taps plus typing (acceptance 1)');
  const treeUrl = page.url().replace(/\/share.*$/, '');
  const key = treeUrl.split('/t/')[1];
  check(key && key.length >= 22, `the link has 22 or more characters (${key && key.length})`);
  await tap('Copy link');
  check(await see('Link copied'), 'Copy link shows "Link copied"');
  await shot('s0c-ready');

  // ---- S2 empty, S4 first person ----
  console.log('S2 and S4');
  await tap('Open the tree');
  check(await see('No one has been added to the Kokkad family yet.'), 'Open the tree goes to S2 for the new family');
  await shot('s2-family-empty');
  await tap('Add the first person');
  await tap('Save');
  check(await see('Please enter the name the family uses.'), 'S4 needs a name');
  check(await see('Please choose one.'), 'S4 needs Man or Woman');
  await fill('Name the family uses', 'Joy');
  await tap('Man', 'radio');
  await birthday('14', 'August', '1964');
  check(await see('14 August 1964'), 'birthday echo line "14 August 1964"');
  await shot('s4-add-first-person');
  await tap('Save');
  check(await see('Added Joy.'), 'saved with "Added Joy."');
  await shot('s2-after-first-add');

  // ---- S3, adding relatives ----
  console.log('S3 and relatives');
  await tapPerson('Joy');
  check(await see('Kokkad family'), 'person page shows the family');
  await tap(`Add a relative of Joy`);
  await shot('s3-add-relative-sheet');
  await tap("Wife. Joy's wife");
  await throughFind();
  await fill('Name the family uses', 'Mini');
  await birthday('5', 'January', '1967');
  check(await see('Her family before she married'), 'adding a wife asks for her family before she married');
  await vis(page.getByRole('button', { name: /^Her family before she married/ })).click();
  await tap('A new family');
  await fill('What is this family called?', 'Chempakamattom');
  await tap('Add family');
  await shot('s4-add-wife');
  await tap('Save');
  check(await see("Added Mini as Joy's wife."), "\"Added Mini as Joy's wife.\"");
  await openRelative('Joy', 'Son');
  await fill('Name the family uses', 'Tony');
  await birthday('26', 'December', '1990');
  await tap('Save');
  await openRelative('Joy', 'Daughter');
  await fill('Name the family uses', 'Tina');
  await birthday('9', 'March', '1993');
  await tap('Save');
  await openRelative('Joy', 'Father');
  await fill('Name the family uses', 'Ouseph');
  await tapText("Don't know the birthday? Type a rough age.");
  await fill('Rough age in years', '88');
  await shot('s4-elder-rough-age');
  await tap('Save');
  await openRelative('Joy', 'Mother');
  await fill('Name the family uses', 'Mariakutty');
  await tapText("Don't know the birthday? Type a rough age.");
  await fill('Rough age in years', '84');
  await tap('In memory', 'radio');
  await birthday('2', 'March', '2015', 'Ormma day');
  await tap('Save');
  check(await see('Mother · about 84') || (await see('Mother')), 'mother shows under Parents');
  // Avatar v2 audit fix 2: with a real server, Ouseph has his photo from here on, so every later
  // screen (Joy's page, the family page, Search, Dates) shows the same avatar for him. No shot here.
  if (process.env.BASE_URL) {
    await tapPerson('Ouseph');
    await tap('Add a photo of Ouseph', 'link');
    await page.waitForTimeout(500);
    const [chooser0] = await Promise.all([page.waitForEvent('filechooser'), tap('Choose a photo of Ouseph')]);
    await chooser0.setFiles(path.join(root, 'e2e', 'fixtures', 'synthetic-portrait.jpg')); // a drawing, not a person
    const use0 = vis(page.getByRole('button', { name: 'Use this photo', exact: true }));
    await use0.waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(800);
    await use0.click();
    check(await see("Saved Ouseph's photo."), 'seed: Ouseph has his photo');
    await page.waitForTimeout(3000);
    await tap('Back');
    await page.waitForTimeout(1500);
  }
  // The approved person page (27 Dec 2026): Edit in the top bar, the birthday above PARENTS, no black button.
  const layout = await page.evaluate(() => {
    const vis = (e) => e.getBoundingClientRect().height > 0;
    const edit = [...document.querySelectorAll('[role=button]')].find((e) => vis(e) && e.getAttribute('aria-label') === "Edit Joy's details");
    const parents = [...document.querySelectorAll('[role=heading]')].find((e) => vis(e) && e.textContent === 'Parents');
    const bday = [...document.querySelectorAll('div[dir], span')].find((e) => vis(e) && e.textContent.replace(/\u00a0/g, ' ') === '14 August 1964 · age 62');
    const black = [...document.querySelectorAll('[role=button]')].filter((e) => vis(e) && getComputedStyle(e).backgroundColor === 'rgb(17, 17, 17)').length;
    const r = edit && edit.getBoundingClientRect();
    return { edit: !!r && r.height >= 47.5 && r.width >= 72 && r.top < 120, order: !!bday && !!parents && bday.getBoundingClientRect().top < parents.getBoundingClientRect().top, black };
  });
  check(layout.edit, 'person page: "Edit" is in the top bar, 48 high and 72 wide');
  check(layout.order, 'person page: the birthday sits under the name, above PARENTS');
  check(layout.black === 0, 'person page: no black button');
  check(!(await see('Remove Joy from the tree')), 'person page: Remove is not on the page (it is in Edit)');
  await shot('s3-person-joy', true);

  // ---- Duplicate ----
  console.log('Duplicate');
  await openRelative('Joy', 'Son');
  await fill('Name the family uses', 'Tonny');
  await page.keyboard.press('Tab');
  check(await see('Already in the tree?'), 'duplicate panel for one letter different (acceptance 10)');
  await shot('s4-duplicate');
  await tap("Yes, it's the same Tony");
  // Tony is Joy's son already: the form says so instead of "Linked…" (it now uses the find screen's link).
  check(await see("Tony is already Joy's son."), 'Yes on the person already in that place says so and adds no one');
  await page.waitForTimeout(3000); // a person's pace: the result line stays on its own page (UX audit m4)

  // ---- S2 thread lines, one fixed order (RULES.md 5.5) ----
  console.log('S2 thread lines');
  await tapPerson('Kokkad family');
  check(await see('Eldest first'), 'the family page has one order, eldest first');
  check(!(await page.getByRole('radio', { name: 'By age' }).count()), 'no sort switch');
  const order = (await rowNames()).filter((x) => ['Ouseph', 'Mariakutty', 'Joy', 'Mini', 'Tony', 'Tina'].includes(x));
  check(JSON.stringify(order) === JSON.stringify(['Ouseph', 'Mariakutty', 'Joy', 'Mini', 'Tony', 'Tina']), `eldest generation at the top, eldest first under each parent ${JSON.stringify(order)}`);
  check((await threadLines()) >= 2, 'thin lines join each parent to their children');
  check(await page.evaluate(() => [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).backgroundColor === 'rgb(134, 138, 147)' && d.getBoundingClientRect().width === 2).every((d) => d.closest('[aria-hidden=true]'))), 'the lines are hidden from screen readers');
  await shot('s2-thread-lines', true);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.waitForTimeout(300);
  check(!(await wideOrSideways()), 'family page at 320px: nothing scrolls sideways');
  await shot('s2-thread-lines-320', true);
  await page.setViewportSize({ width: 375, height: 812 });

  // ---- S5 Edit ----
  console.log('S5 Edit');
  await tapPerson('Joy');
  await tap("Edit Joy's details");
  await fill('Full name (if you know it)', 'Joseph Ouseph Kokkad');
  await shot('s5-edit');
  await tap('Save');
  check(await see("Saved Joy's details."), '"Saved Joy\'s details." (acceptance 11)');
  check(await see('Joseph Ouseph Kokkad'), 'full name shows on the person page');
  await shot('s3-after-edit');

  // ---- Leaving an edit with changes asks first (QA walkthrough issue 3) ----
  console.log('Discard prompt');
  await page.waitForTimeout(10500); // the "Saved" line expires
  await tap("Edit Joy's details");
  await fill('Full name (if you know it)', 'Joseph Changed');
  await tap('Back');
  check(await see('Discard your changes to Joy?'), 'Back with changes asks "Discard your changes to Joy?"');
  await shot('s5-discard-prompt');
  await tap('Keep editing');
  check((await vis(page.getByLabel('Full name (if you know it)', { exact: true })).inputValue()) === 'Joseph Changed', 'Keep editing keeps what was typed');
  await tap('Back');
  await tap('Discard');
  check(await see('Joseph Ouseph Kokkad'), 'Discard leaves the saved name');
  check(!(await see("Saved Joy's details.")), 'no stale "Saved" line after discarding');

  // ---- Remove, at the foot of Edit ----
  console.log('Remove');
  await tap("Edit Joy's details");
  await tap('Remove Joy from the tree');
  check(await see("Mini, Tony and Tina stay in the tree, not linked to the rest of the family. Removing Joy can't be undone."), 'remove names the wife and children that stay, once each, and says the family page splits (batch 1, item 3)');
  await shot('s5-remove-confirm');
  await tap('Keep Joy');
  await tap('Back');
  await tapPerson('Kokkad family');
  await tap('Add someone to this family');
  await fill('Name the family uses', 'Kunjamma');
  await tap('Woman', 'radio');
  await tap('Save');
  check(await see('Not linked yet'), 'an unlinked person shows under "Not linked yet" (acceptance 7)');
  await shot('s2-not-linked', true);
  await tapPerson('Kunjamma');
  await tap("Edit Kunjamma's details");
  await tap('Remove Kunjamma from the tree');
  await tap('Remove Kunjamma');
  check(await see('Removed Kunjamma from the tree.'), 'remove confirms and goes back');

  // ---- Search, Dates, Home ----
  console.log('Search, Dates, Home');
  await tap('Search', 'tab');
  await fill('Search for a person', 'to');
  check(await see("Joy's son · Kokkad family"), 'search row "Joy\'s son · Kokkad family"');
  await shot('s-search');
  await tap('Dates', 'tab');
  check(await see('Today'), 'Dates puts today first');
  await shot('s6-dates', true);
  await tap('Families', 'tab');
  check(await see('Anyone with the link can see and change this tree. Please share it only with family.'), 'S1 beta banner (acceptance 3)');
  check(await see('Chempakamattom family'), 'S1 shows the second family');
  check(await see('Share'), 'the home Share button has the word "Share"');
  await shot('s1-home');

  // ---- Text size, remembered on the phone (QA walkthrough issue 1) ----
  console.log('Text size');
  await tap('Text size', 'link');
  await shot('s1-text-size-sheet');
  await tap('Larger');
  const titleSize = async () => page.evaluate(() => parseFloat(getComputedStyle([...document.querySelectorAll('[role="heading"]')].find((h) => / tree$/.test(h.textContent))).fontSize));
  const big = await titleSize();
  check((await page.evaluate(() => localStorage.getItem('veedu/textScale'))) === '2', 'the text size choice is stored on the phone');
  await page.reload();
  await page.waitForTimeout(1500);
  check(Math.abs((await titleSize()) - big) < 1, 'the larger text is still on after a reload');
  await shot('s1-home-larger');
  await tap('Text size', 'link');
  await tap('Normal');
  await page.waitForTimeout(600);
  check((await titleSize()) < big, 'Normal makes the text smaller again');

  // ---- S7 offline ----
  console.log('S7 offline');
  await tapPerson('Kokkad family');
  await context.setOffline(true);
  await page.waitForTimeout(200);
  await tapPerson('Tina');
  await tap("Edit Tina's details");
  await fill('Full name (if you know it)', 'Tina Joy');
  await tap('Save');
  await page.waitForTimeout(1600);
  check(await see("You're offline. Your changes will be sent when you're back online."), 'offline line shows (acceptance 14)');
  check(await see('Tina Joy'), 'the change stays on screen while offline');
  await shot('s7-offline');
  await context.setOffline(false);
  await page.waitForTimeout(2500);
  await shot('s7-back-online');

  // ---- Second phone ----
  console.log('Second phone');
  const ctx2 = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const db = await page.evaluate(() => localStorage.getItem('veedu-mock-db'));
  await ctx2.addInitScript((d) => {
    if (!localStorage.getItem('veedu-mock-db')) localStorage.setItem('veedu-mock-db', d);
  }, db);
  const phone2 = await ctx2.newPage();
  phone2.on('pageerror', (e) => errors.push(e.message));
  await phone2.goto(treeUrl);
  check(await see('Kokkad family tree', phone2), 'the same link on a second phone shows the tree (acceptance 2)');
  check(!(await phone2.getByText(/Using as|Who is using/).count()), 'no screen asks who you are');
  await shot('s1-second-phone', false, phone2);
  await tapPerson('Kokkad family', phone2);
  await tapPerson('Tina', phone2);
  check(await see('Tina Joy', phone2), 'the change made offline reached the second phone');
  await phone2.goto(`${treeUrl}/person/does-not-exist`);
  check(await see('This person is no longer in the tree.', phone2), 'link to a removed person');
  await phone2.goto(`${BASE}/t/AAAAAAAAAAAAAAAAAAAAAAAAAAA`);
  check(await see("We couldn't find this family tree.", phone2), 'bad link message');
  check(await see('Ask the person who sent you the link to send it again.', phone2), 'bad link says to ask for the link again');
  await shot('s7-bad-link', false, phone2);

  // ---- 200% text on a 360px screen ----
  console.log('200% text');
  await page.setViewportSize({ width: 360, height: 780 });
  const joyUrl = await (async () => {
    await page.goto(`${treeUrl}?textScale=2`);
    await tapPerson('Kokkad family');
    await tapPerson('Joy');
    await tapPerson('Tony');
    return page.url();
  })();
  check(await see('2 more') || (await see('1 more')), 'the trail collapses at 200%');
  check(!(await wideOrSideways()), 'person page at 200%: nothing scrolls sideways');
  const small = await smallTargets();
  check(small.length === 0, `targets 48px or taller at 200% ${small.length ? JSON.stringify(small.slice(0, 5)) : ''}`);
  await shot('s3-person-200', true);
  await page.goto(`${treeUrl}?textScale=2`);
  await tapPerson('Kokkad family');
  check(!(await wideOrSideways()), 'family page at 200%: nothing scrolls sideways');
  check((await threadLines()) === 0, 'family page at 200%: no lines, one list in the same order (RULES.md 5.5)');
  await shot('s2-family-200', true);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.waitForTimeout(300);
  check(!(await wideOrSideways()), 'family page at 200% on 320px: nothing scrolls sideways');
  const small320 = await smallTargets();
  check(small320.length === 0, `family page at 200% on 320px: targets 48px or taller ${small320.length ? JSON.stringify(small320.slice(0, 5)) : ''}`);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(`${BASE}/?new=1&textScale=2`);
  await shot('s0-start-200');
  console.log('deep link reload', joyUrl);

  // ---- Married in (beta-married-in-flow.md): new shots go last so the numbers above stay ----
  console.log('Married in');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${treeUrl}?textScale=1`);
  await tapPerson('Kokkad family');
  await tap('Add someone to this family');
  await fill('Name the family uses', 'Rosamma');
  await tap('Woman', 'radio');
  await vis(page.getByRole('button', { name: /^Family they were born in/ })).click();
  await tap('Chempakamattom family');
  check(await see("After you save, we'll ask how Rosamma is part of the Kokkad family."), 'S4 says what happens after Save');
  await shot('s4-married-in-note');
  await tap('Save');
  check(await see('How is Rosamma part of the Kokkad family?'), 'Save from another family opens S4b');
  check(await see('Added Rosamma.'), '"Added Rosamma." shows on S4b');
  await shot('s4b-how');
  await tap("She is someone's wife. Choose her husband");
  check(await see("Who is Rosamma's husband?"), 'S4c lists who can be her husband');
  await shot('s4c-picker');
  await tap('Back');
  await tap('Not now. She stays in the Kokkad family. Link her later.');
  check(await see('Rosamma is in the Kokkad family. Not linked yet.'), '"Not now" keeps her on the Kokkad page');
  await shot('s2-not-linked-married-in', true);
  await tapPerson('Rosamma');
  check(await see('Rosamma is not linked to anyone in the Kokkad family yet.'), 'her page has the grey panel');
  await shot('s3-not-linked', true);
  await tap('Back');
  // A Kokkad daughter who married out: her son shows as a name in a Children row.
  await tapPerson('Tina');
  await openRelative('Tina', 'Husband');
  await fill('Name the family uses', 'Saji');
  await vis(page.getByRole('button', { name: /^His family/ })).click();
  await tap('A new family');
  await fill('What is this family called?', 'Puthenpurakkal');
  await tap('Add family');
  await tap('Save');
  await openRelative('Tina', 'Son');
  await fill('Name the family uses', 'Bibin');
  await tap('Save');
  await tapPerson('Kokkad family');
  check(await see('Children:'), 'a Children row under Tina and Saji');
  await shot('s2-children', true);
  await tap("Children: Bibin. Puthenpurakkal family. Opens Tina's children.");
  check(await see("Tina's children"), 'the Children row opens a sheet');
  await shot('s2-children-sheet');
  await tap('Close');

  // ---- Slots in place (RULES.md 5.6): a page with no relatives, and one with every group ----
  console.log('Slots in place');
  await tap('Add someone to this family');
  await fill('Name the family uses', 'Kuttan');
  await tap('Man', 'radio');
  await tap('Save');
  check(await see('Added Kuttan.'), '"Added Kuttan."');
  await page.waitForTimeout(3000); // a person's pace: the result line stays on its own page (UX audit m4)
  await tapPerson('Kuttan');
  check(await see("Add Kuttan's father or mother"), 'a page with no relatives shows one likely place (no age added: father or mother)');
  check(await see('Add a relative'), 'and "Add a relative" for the rest');
  check(!(await page.getByRole('heading', { name: 'Brothers and sisters', exact: true }).count()), 'no empty groups on a page with no relatives');
  await shot('s3-person-empty', true);
  await tap('Back');
  await tapPerson('Tony');
  check(await see('Add a child'), 'Children ends with its quiet add row');
  check(await see('Add a brother or sister'), 'Brothers and sisters ends with its quiet add row');
  check(await see('Add a relative'), '"Add a relative" is on a page with every group too (review M3)');
  await shot('s3-person-slots', true);

  // ---- Search first: the find screen, linking with Undo (plan-search-first-adding.md) ----
  console.log('Search first');
  const topOrder = await page.evaluate(() => {
    const vis = (e) => e.getBoundingClientRect().height > 0;
    const add = [...document.querySelectorAll('[role=button]')].find((e) => vis(e) && e.getAttribute('aria-label') === 'Add a relative of Tony');
    const parents = [...document.querySelectorAll('[role=heading]')].find((e) => vis(e) && e.textContent === 'Parents');
    return !!add && !!parents && add.getBoundingClientRect().top < parents.getBoundingClientRect().top;
  });
  check(topOrder, '"Add a relative" sits under the details, above PARENTS');
  await shot('s3-person-add-relative-top');
  await tap('Add a brother or sister of Tony');
  check(await see("Add to Tony's family"), 'find screen: overline "Add to Tony\'s family"');
  check(await see("Tony's brother or sister"), 'find screen: title names the place');
  check(await see('Is it one of these?'), 'find screen: guesses first');
  check(await page.getByRole('button', { name: "Kuttan, man, Kokkad family, not linked yet. Links Kuttan as Tony's brother.", exact: true }).count() > 0, 'Kuttan is guessed, with his reason');
  check((await smallTargets()).length === 0, `find screen: targets 48px or taller ${JSON.stringify(await smallTargets())}`);
  await shot('s8-find-guesses');
  await fill("Tony's brother or sister. Type a name", 'Kutan');
  check(await see('In the tree'), 'typing searches the whole tree');
  check(await page.getByRole('button', { name: /^Kuttan, / }).count() > 0, 'a close spelling finds Kuttan');
  check(await see('New person: "Kutan"'), 'the add row carries the typed name');
  await shot('s8-find-typed');
  await fill("Tony's brother or sister. Type a name", 'Joy');
  await vis(page.getByRole('button', { name: /^Joy, .*Can't be linked\.$/ })).click();
  await page.waitForTimeout(250);
  check(await see("Joy can't be Tony's brother"), 'someone who cannot be linked says why');
  await shot('s8-find-cant-link');
  await tap('Choose someone else');
  await fill("Tony's brother or sister. Type a name", 'Babu');
  check(await see('No one called "Babu" yet.'), 'nobody by that name: one sentence');
  await shot('s8-find-nobody');
  await fill("Tony's brother or sister. Type a name", '');
  await vis(page.getByRole('button', { name: /^Kuttan, / })).click();
  await page.waitForTimeout(400);
  check(await see("Linked Kuttan as Tony's brother."), 'a tap links at once and goes back');
  check(await page.getByRole('button', { name: "Undo linking Kuttan as Tony's brother", exact: true }).count() > 0, 'the line has Undo');
  await shot('s8-linked-undo');
  await tap("Undo linking Kuttan as Tony's brother");
  check(await see("Undone. Kuttan is not Tony's brother now."), 'Undo puts it back and says so');
  await page.waitForTimeout(3000); // a person's pace: the result line stays on its own page (UX audit m4)
  await shot('s8-undone');
  await tapPerson('Kokkad family');
  check((await page.getByText('Tap a person to add their relatives.').count()) === 0, "family page: no hint under ELDEST FIRST (removed at Tony's request)");
  check(await page.getByRole('button', { name: "Add Ouseph's father or mother", exact: true }).count() > 0, 'family page: a quiet row above the eldest');
  check(await page.getByRole('button', { name: 'Add someone to this family', exact: true }).count() > 0, 'family page: the quiet foot row');
  check(await page.evaluate(() => [...document.querySelectorAll('[role=button]')].filter((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).backgroundColor === 'rgb(17, 17, 17)').length) === 0, 'family page: no black button');
  await shot('s2-family-add-rows', true);
  // A second mother: Mariakutty is already Tony's grandmother, so she is never guessed, and found by
  // typing her line says the tie first (UX audit M1).
  await tapPerson('Tony');
  await tap('Add a relative of Tony');
  await tap("Mother. Tony's mother");
  check(await see("Tony's mother"), 'find screen for a second mother');
  check((await page.getByRole('button', { name: /^Mariakutty, / }).count()) === 0, 'a grandmother is never guessed as a mother');
  await fill("Tony's mother. Type a name", 'Mari');
  check(await page.getByRole('button', { name: /^Mariakutty, Tony's grandmother\./ }).count() > 0, 'found by typing, her line says "Tony\'s grandmother" first');
  await shot('s8-find-ancestor');

  // ---- Backlog batch 1: figures, households, same-family couples, the split (new shots last) ----
  console.log('Batch 1');
  /** Types a name; a name close to someone already here asks first (on leaving the field), and these are new people. */
  const nameNew = async (name) => {
    await fill('Name the family uses', name);
    await page.keyboard.press('Tab'); // the panel opens when the name field is left
    const no = vis(page.getByRole('button', { name: `No, add a new ${name}`, exact: true }));
    if (await no.waitFor({ state: 'visible', timeout: 2000 }).then(() => true, () => false)) {
      await no.click();
      await page.waitForTimeout(250);
    }
  };
  const toFamily = async () => {
    await page.goto(`${treeUrl}?textScale=1`);
    await tapPerson('Kokkad family');
    await page.waitForTimeout(400);
  };
  await toFamily();
  const label = (re) => page.evaluate((src) => [...document.querySelectorAll('[role=button][aria-label]')].map((e) => e.getAttribute('aria-label').replace(/\u00a0/g, ' ')).find((l) => new RegExp(src).test(l)) ?? null, re.source);
  check(/^Ouseph, man\. Kokkad family/.test((await label(/^Ouseph/)) ?? ''), `a row whose line names no relation says "man" (${await label(/^Ouseph/)})`);
  check(/^Tony\. Joy's son/.test((await label(/^Tony/)) ?? ''), `"Joy's son" adds nothing (${await label(/^Tony/)})`);
  check((await page.getByRole('img').count()) === 0, 'avatars are hidden from screen readers');
  const figures = await page.evaluate(() => [...document.querySelectorAll('img[data-figure]')].length);
  check(figures >= (process.env.BASE_URL ? 5 : 6), `people are drawn with figures (${figures})`);
  // A household not linked to the rest: Jojy, his wife Jaya and their son Kiran.
  await tap('Add someone to this family');
  await nameNew('Jojy');
  await tap('Man', 'radio');
  await birthday('1', 'February', '1962');
  await tap('Save');
  await page.waitForTimeout(3000); // the result line stays on its own page for a moment
  await tapPerson('Jojy');
  await openRelative('Jojy', 'Wife');
  await nameNew('Jaya');
  await tap('Save');
  await page.waitForTimeout(3000); // the result line stays on its own page for a moment
  await tap('Add a child of Jojy');
  await throughFind();
  await nameNew('Kiran');
  await tap('Man', 'radio');
  await birthday('5', 'May', '1992');
  await tap('Save');
  await page.waitForTimeout(3000); // the result line stays on its own page for a moment
  await toFamily();
  check(await see('Jojy, Jaya and Kiran'), 'the household label names Jojy, Jaya and Kiran');
  check(await see('Tap a person to link them.'), 'the shorter hint');
  check((await page.getByRole('group', { name: 'Jojy, Jaya and Kiran. Not linked to the rest of the family yet.', exact: true }).count()) === 1, 'the household is one group for screen readers');
  check(/^Kiran\. Jojy's son/.test((await label(/^Kiran/)) ?? ''), `"Jojy's son" adds nothing to the label (${await label(/^Kiran/)})`);
  await shot('b1-family-households', true);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`${page.url().split('?')[0]}?textScale=2`);
  await page.waitForTimeout(800);
  check(!(await wideOrSideways()), 'households at 200% on 320px: nothing scrolls sideways');
  await shot('b1-family-households-200-320', true);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${page.url().split('?')[0]}?textScale=1`);
  await page.waitForTimeout(800);
  // Same-family couple, case A: Thomas, Ouseph's son, marries Annie, born a Kokkad too.
  await tapPerson('Ouseph');
  await openRelative('Ouseph', 'Son');
  await nameNew('Thomas');
  await birthday('1', 'June', '1967');
  await tap('Save');
  await page.waitForTimeout(3000); // the result line stays on its own page for a moment
  await tapPerson('Thomas');
  await openRelative('Thomas', 'Wife');
  await nameNew('Annie');
  await birthday('1', 'May', '1971');
  await vis(page.getByRole('button', { name: /^Her family before she married/ })).click();
  await tap('Kokkad family');
  await tap('Save');
  await page.waitForTimeout(3000); // the result line stays on its own page for a moment
  await toFamily();
  check(/^Annie\. Thomas's wife$/.test((await label(/^Annie/)) ?? ''), `case A: "Thomas's wife" (${await label(/^Annie/)})`);
  await shot('b1-couple-case-a', true);
  // Case B: Annie's father Mathew is added; each stays in their parents' line, two lines each.
  await tapPerson('Annie');
  await openRelative('Annie', 'Father');
  await nameNew('Mathew');
  await tap('Save');
  await page.waitForTimeout(3000); // the result line stays on its own page for a moment
  await toFamily();
  check(/Annie's husband$/.test((await label(/^Thomas/)) ?? ''), `case B: Thomas's row adds "Annie's husband" (${await label(/^Thomas/)})`);
  check(/Thomas's wife$/.test((await label(/^Annie/)) ?? ''), `case B: Annie's row adds "Thomas's wife" (${await label(/^Annie/)})`);
  await shot('b1-couple-case-b', true);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`${page.url().split('?')[0]}?textScale=2`);
  await page.waitForTimeout(800);
  check(!(await wideOrSideways()), 'case B at 200% on 320px: nothing scrolls sideways');
  await shot('b1-couple-case-b-200-320', true);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${page.url().split('?')[0]}?textScale=1`);
  await page.waitForTimeout(800);
  // The person heading at 72 with the figure, and "Joy, man" on the name.
  await tapPerson('Joy');
  check((await page.getByRole('heading', { name: 'Joy, man', exact: true }).count()) > 0, 'the heading says "Joy, man" once');
  await shot('b1-person-heading');
  // The split: removing Joy leaves Ouseph and Mariakutty on top; Mini, Tony and Tina a household.
  await tap("Edit Joy's details");
  await tap('Remove Joy from the tree');
  check(await see("Mini, Tony and Tina stay in the tree, not linked to the rest of the family. Removing Joy can't be undone."), 'the Remove sheet says the family splits');
  await shot('b1-remove-sheet');
  await tap('Remove Joy');
  await page.waitForTimeout(800);
  check(await see('Removed Joy from the tree.'), 'Joy removed');
  const after = await rowNames();
  check(after.indexOf('Ouseph') >= 0 && after.indexOf('Ouseph') < after.indexOf('Mini'), `the family's eldest stays on top (${JSON.stringify(after)})`);
  check(await see('Mini, Tony and 2 more'), 'Mini, Tony, Tina and Saji are a household under "Not linked yet"');
  await shot('b1-after-remove-joy', true);
  // "Name not added" (UX audit m1): a brother of Ouseph added with no father's name; the unnamed
  // father heads their line with the dashed ring and the faint figure.
  await tapPerson('Ouseph');
  await openRelative('Ouseph', 'Brother');
  await nameNew('Varghese');
  await tap('Save');
  await page.waitForTimeout(3000); // the result line stays on its own page for a moment
  await toFamily();
  const unnamed = await label(/^Name not added\./);
  check(/^Name not added\. Father of (Ouseph and Varghese|Varghese and Ouseph)\. Add his name\.$/.test(unnamed ?? ''), `the unnamed father heads the brothers' line (${unnamed})`);
  await shot('b1-name-not-added');

  // ---- Profile photos (photos-architecture.md). The in-page mock has no file host, so photos
  // are off there: these screens need a real server (BASE_URL, scripts/dev-server.js).
  console.log('Photos');
  // On Thomas: Ouseph already has his photo (seeded above with a real server).
  if (!process.env.BASE_URL) {
    console.log('  - skipped: photos need a real server; run with BASE_URL (see the top of this file)');
  } else {
    // A second drawing (not a person) for Thomas, so he and Ouseph never look like one man twice.
    const fixture = path.join(root, 'e2e', 'fixtures', 'synthetic-portrait-2.jpg');
    const sheetButtons = () => page.evaluate(() => [...document.querySelectorAll('[role=dialog] [role=button]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getAttribute('aria-label') || e.textContent).filter((l) => l && l !== 'Close'));
    const pickFromSheet = async (opener, row) => {
      await tap(opener, 'link');
      await page.waitForTimeout(500);
      const [c] = await Promise.all([page.waitForEvent('filechooser'), tap(row)]);
      return c;
    };
    await tapPerson('Thomas');
    check((await page.getByTestId('avatar-camera-badge').filter({ visible: true }).count()) === 1, 'person page: a camera badge on the avatar with no photo');
    await shot('p0-person-no-photo');
    await tap('Add a photo of Thomas', 'link');
    await page.waitForTimeout(500);
    check(JSON.stringify(await sheetButtons()) === JSON.stringify(['Take a photo of Thomas', 'Choose a photo of Thomas']), `photo sheet with no photo: Take, Choose (${JSON.stringify(await sheetButtons())})`);
    await shot('p1-photo-sheet-no-photo');
    await tap('Close');
    await page.waitForTimeout(300);
    const chooser = await pickFromSheet('Add a photo of Thomas', 'Choose a photo of Thomas');
    await chooser.setFiles(fixture);
    const use = vis(page.getByRole('button', { name: 'Use this photo', exact: true }));
    await use.waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(800);
    check(await see("Thomas's photo"), 'photo crop: titled with the name');
    check(await see("Move the photo until Thomas's face is in the circle."), 'photo crop: the plain hint');
    await shot('p2-photo-crop');
    await use.click();
    check(await see("Saved Thomas's photo."), `photo: "Saved Thomas's photo."`);
    await page.waitForTimeout(1500);
    const photoLayout = await page.evaluate(() => {
      const vis = (e) => e.getBoundingClientRect().height > 0;
      const imgs = [...document.querySelectorAll('[data-testid="avatar-photo"] img')].filter(vis);
      const black = [...document.querySelectorAll('[role=button],[role=link]')].filter((e) => vis(e) && getComputedStyle(e).backgroundColor === 'rgb(17, 17, 17)').length;
      return { loaded: imgs.some((i) => i.complete && i.naturalWidth > 0), black };
    });
    check(photoLayout.loaded, 'person page: the photo shows in the heading');
    check(photoLayout.black === 0, 'person page: photo actions are not the black button');
    check((await see('Edit photo')) && !(await see('Delete photo')), 'person page: one link, "Edit photo"; Delete is in its sheet');
    await shot('p3-person-photo');
    await tap("Edit Thomas's photo", 'link');
    await page.waitForTimeout(600);
    check(JSON.stringify(await sheetButtons()) === JSON.stringify(['Take a photo of Thomas', 'Choose a photo of Thomas', "Delete Thomas's photo"]), `photo sheet: Take, Choose, then Delete last (${JSON.stringify(await sheetButtons())})`);
    await shot('p4-photo-sheet');
    await tap("Delete Thomas's photo");
    await page.waitForTimeout(500);
    const sheet = await page.evaluate(() => [...document.querySelectorAll("[role=dialog] [role=button]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.textContent).filter(Boolean));
    check(sheet.indexOf("Keep Thomas's photo") === 0, `delete photo: the safe choice comes first (${JSON.stringify(sheet)})`);
    await shot('p5-delete-photo-sheet');
    await tap("Keep Thomas's photo");
    await page.waitForTimeout(400);
    await tap("Enlarge Thomas's photo");
    await page.waitForTimeout(1200);
    check((await page.getByRole('dialog', { name: "Thomas's photo, enlarged" }).count()) === 1, 'tapping the photo enlarges it');
    await shot('p6-photo-viewer');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    await toFamily();
    await page.waitForTimeout(1000);
    await shot('p7-family-photo-row', true);
    await page.setViewportSize({ width: 320, height: 720 });
    await tapPerson('Thomas');
    await page.goto(`${page.url().split('?')[0]}?textScale=2`);
    await page.waitForTimeout(1200);
    check(!(await wideOrSideways()), 'person page with a photo at 200% on 320px: nothing scrolls sideways');
    const smallP = await smallTargets();
    check(smallP.length === 0, `person page with a photo at 200% on 320px: targets 48px or taller ${JSON.stringify(smallP)}`);
    await shot('p8-person-photo-200-320', true);
    await tap("Edit Thomas's photo", 'link');
    await page.waitForTimeout(600);
    check(!(await wideOrSideways()), 'photo sheet at 200% on 320px: nothing scrolls sideways');
    const smallS = await smallTargets();
    check(smallS.length === 0, `photo sheet at 200% on 320px: targets 48px or taller ${JSON.stringify(smallS)}`);
    await shot('p9-photo-sheet-200-320');
    await tap('Close');
    await page.waitForTimeout(300);
    await tap("Enlarge Thomas's photo");
    await page.waitForTimeout(1200);
    check(!(await wideOrSideways()), 'enlarged photo at 200% on 320px: nothing scrolls sideways');
    await shot('p10-photo-viewer-200-320');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);
    // The cropper at 320 with 200% text.
    await page.setViewportSize({ width: 320, height: 568 });
    const chooser2 = await pickFromSheet("Edit Thomas's photo", 'Choose a photo of Thomas');
    await chooser2.setFiles(fixture);
    await vis(page.getByRole('button', { name: 'Use this photo', exact: true })).waitFor({ state: 'attached', timeout: 20000 });
    await page.waitForTimeout(800);
    check(!(await wideOrSideways()), 'cropper at 200% on 320px: nothing scrolls sideways');
    const smallC = await smallTargets();
    check(smallC.length === 0, `cropper at 200% on 320px: targets 48px or taller ${JSON.stringify(smallC)}`);
    await shot('p11-photo-crop-200-320');
    await tap('Cancel');
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`${page.url().split('?')[0]}?textScale=1`);
    await page.waitForTimeout(800);
  }

  // ---- Avatar v2, option B2 (avatar-v2-spec.md; wireframe audit fixes 2 and 3). Last, so the
  // numbers of the shots above do not move. Search and Dates with a man, a woman, a no-gender letter
  // and (with a real server) Ouseph's photo; the family page in colour and in greyscale.
  console.log('Avatar v2');
  await page.setViewportSize({ width: 375, height: 812 });
  // The form always asks Man or Woman now, so a person with no gender (older data) is added through
  // the API, with a real server: Achu, a Kokkad, born 28 December 2015.
  if (process.env.BASE_URL) {
    const key = new URL(treeUrl).pathname.split('/')[2];
    const added = await page.evaluate(async (key) => {
      const tree = await (await fetch(`/api/trees/${key}`)).json();
      const familyId = tree.families.find((f) => f.name === 'Kokkad').id;
      const person = { id: crypto.randomUUID(), familyId, calledName: 'Achu', gender: null, inMemory: false, spouseIds: [], birthDate: '2015-12-28' };
      const r = await fetch(`/api/trees/${key}/edits`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ baseVersion: null, edits: [{ op: 'putPerson', person }] }) });
      return r.status;
    }, key);
    check(added === 200, `seed: Achu, no gender (${added})`);
  }
  await toFamily();
  await page.reload();
  await page.waitForTimeout(1500);
  await tapPerson('Ouseph');
  await tap("Edit Ouseph's details");
  await tapText('Type the birthday instead');
  await birthday('3', 'January', '1938');
  await tap('Save');
  await page.waitForTimeout(3000);
  const paints = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('[aria-hidden=true]')]
        .filter((e) => e.getBoundingClientRect().width === 48 && e.getBoundingClientRect().height === 48)
        .map((e) => {
          const fig = e.querySelector('img[data-figure]');
          const photo = e.querySelector('[data-testid="avatar-photo"]');
          return photo ? 'photo' : fig ? `${fig.getAttribute('data-figure')} ${getComputedStyle(e).backgroundColor}` : `letter ${getComputedStyle(e).backgroundColor}`;
        }),
    );
  const B2 = { man: 'man rgb(238, 243, 255)', woman: 'woman rgb(255, 240, 245)', none: 'letter rgb(236, 239, 245)' };
  const checkPaints = async (where) => {
    const got = await paints();
    const letter = !process.env.BASE_URL || got.includes(B2.none);
    check(got.includes(B2.man) && got.includes(B2.woman) && letter, `${where}: a man (blue), a woman (pink) and a no-gender letter (slate) ${JSON.stringify([...new Set(got)])}`);
    // "Name not added": white ground, the figure in its own ink.
    const ok = [...Object.values(B2), 'photo', 'man rgb(255, 255, 255)', 'woman rgb(255, 255, 255)', 'letter rgb(255, 255, 255)'];
    check(got.every((x) => ok.includes(x)), `${where}: no person avatar in a family tint`);
    if (process.env.BASE_URL) check(got.includes('photo'), `${where}: Ouseph's photo`);
  };
  await tap('Search', 'tab');
  check(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) === 'Search for a person', 'Search tab: the cursor is in the field on arrival');
  await page.keyboard.type('Kokkad');
  await page.waitForTimeout(600);
  await checkPaints('Search');
  await shot('av2-search', true);
  await tap('Dates', 'tab');
  await page.waitForTimeout(600);
  await checkPaints('Dates');
  await shot('av2-dates', true);
  await toFamily();
  await checkPaints('family page');
  await shot('av2-family', true);
  await page.addStyleTag({ content: 'html { filter: grayscale(1); }' });
  await page.waitForTimeout(300);
  await shot('av2-family-grey', true);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`${page.url().split('?')[0]}?textScale=1`);
  await page.waitForTimeout(800);
  check(!(await wideOrSideways()), 'avatar v2 family page at 320px: nothing scrolls sideways');
  await shot('av2-family-320', true);
  await page.goto(`${page.url().split('?')[0]}?textScale=2`);
  await page.waitForTimeout(800);
  check(!(await wideOrSideways()), 'avatar v2 family page at 200% on 320px: nothing scrolls sideways');
  await shot('av2-family-200-320', true);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${page.url().split('?')[0]}?textScale=1`);
  await page.waitForTimeout(800);

  // ---- The family's Edit sheet (R2, Tony 27 Dec 2026): rename, or remove an empty family ----
  console.log('Family Edit sheet');
  await toFamily();
  check((await page.getByRole('link', { name: 'Rename the Kokkad family', exact: true }).count()) === 0, 'family page: no Rename link');
  await tap('Edit the Kokkad family');
  check(await see('You can remove the Kokkad family once no one is in it.'), 'Edit sheet with people: the plain line in place of Remove');
  check(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')) !== 'What is this family called?', 'Edit sheet: the field is not focused on opening');
  await shot('r2-edit-sheet');
  await tap('Close');
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`${page.url().split('?')[0]}?textScale=2`);
  await page.waitForTimeout(800);
  await tap('Edit the Kokkad family');
  await page.waitForTimeout(400);
  check(!(await wideOrSideways()), 'Edit sheet at 200% on 320px: nothing scrolls sideways');
  const smallR = await smallTargets();
  check(smallR.length === 0, `Edit sheet at 200% on 320px: targets 48px or taller ${JSON.stringify(smallR)}`);
  await shot('r2-edit-sheet-200-320');
  await tap('Close');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${page.url().split('?')[0]}?textScale=1`);
  await page.waitForTimeout(800);
  // An empty family: Remove is the red link, last; then the safe-first confirm.
  await page.goto(`${treeUrl}?textScale=1`);
  await tap('Add a family');
  await fill('What is this family called?', 'Chiramel');
  await tap('Add family');
  await tapPerson('Chiramel family');
  check((await page.getByRole('button', { name: 'Remove the Chiramel family', exact: true }).filter({ visible: true }).count()) === 0, 'the empty page has no Remove button of its own');
  await tap('Edit the Chiramel family');
  await shot('r2-edit-sheet-empty');
  await tap('Remove the Chiramel family');
  check(await see("No one is in it. Removing it can't be undone."), 'the remove confirm says why it is safe');
  await shot('r2-remove-confirm');
  await tap('Remove the Chiramel family');
  check(await see('Removed the Chiramel family.'), '"Removed the Chiramel family."');
  // The only family (a new tree on a fresh phone): nothing under Save, neither the red link nor the line.
  const ctx3 = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const phone3 = await ctx3.newPage();
  phone3.on('pageerror', (e) => errors.push(e.message));
  await phone3.goto(`${BASE}/`);
  await tap('Start a family tree', 'button', phone3);
  await fill('What is your family called?', 'Chiramel', phone3);
  await tap('Start', 'button', phone3);
  await tap('Open the tree', 'button', phone3);
  check(await see('No one has been added to the Chiramel family yet.', phone3), 'a new tree opens on its only family');
  await tap('Edit the Chiramel family', 'button', phone3);
  check((await phone3.getByText(/remove/i).filter({ visible: true }).count()) === 0, 'the only family: no Remove link and no line');
  await shot('r2-edit-sheet-only-family', false, phone3);
  await ctx3.close();

  check(errors.length === 0, `no page errors ${errors.length ? JSON.stringify(errors.slice(0, 5)) : ''}`);
  await browser.close();
  server.close();
  console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nAll checks passed');
  process.exit(failures.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(2);
});

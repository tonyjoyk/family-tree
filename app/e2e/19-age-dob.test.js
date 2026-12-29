'use strict';
/**
 * Suite 19: Age or date of birth, option A (design/wireframes/age-dob/, Tony 28 Dec 2026; RULES.md
 * 8.7). Two boxes side by side, "Age" | or | "Date of birth"; the date opens "Annie's date of birth"
 * (Day, Month, "Year (if known)", Done). No hint line under the pair. A year fills the age in; an age
 * and a day and month are kept together. Seeded through the API; sample names only (Parambil).
 * Screenshots: artifacts/local-age-dob-*.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const editUrl = (id, extra = '') => `${h.BASE}/t/${tree.key}/edit/${id}${extra}`;
const personUrl = (id, extra = '') => `${h.BASE}/t/${tree.key}/person/${id}${extra}`;
const byId = (snap, id) => snap.people.find((p) => p.id === id);
const settle = async () => {
  await page.waitForTimeout(350);
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)))).catch(() => undefined);
};
const shot = async (name) => {
  await settle();
  return u.shot(`age-dob-${name}`);
};
const ageBox = () => u.vis(page.getByLabel('Age in years', { exact: true }));
const dateBox = () => u.vis(page.getByRole('button', { name: /^Date of birth: (?!day|month|year)/ }));
const sheetGone = () => page.getByRole('button', { name: 'Done', exact: true }).filter({ visible: true }).first().waitFor({ state: 'hidden', timeout: 10_000 });
/** True when nothing on the page is wider than the window (no sideways scroll, RULES.md 8.3). */
const noSideways = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

before(async () => {
  tree = await h.createTree('Parambil', '19-age-dob');
  const P = tree.familyId;
  await h.seed(tree.key, [
    h.put(
      h.person({
        id: 'paul',
        calledName: 'Paul Parambil',
        gender: 'm',
        familyId: P,
        birthDate: '1932-03-02',
        spouseIds: ['lucy'],
      }),
    ),
    h.put(
      h.person({
        id: 'lucy',
        calledName: 'Lucy Paul',
        gender: 'f',
        familyId: P,
        ageRecorded: 88,
        ageRecordedOn: '2026-01-01',
        spouseIds: ['paul'],
      }),
    ),
    h.put(
      h.person({
        id: 'annie',
        calledName: 'Annie',
        legalName: 'Annie Paul',
        gender: 'f',
        familyId: P,
        fatherId: 'paul',
        motherId: 'lucy',
      }),
    ),
    h.put(
      h.person({
        id: 'clara',
        calledName: 'Clara',
        gender: 'f',
        familyId: P,
        birthDate: '--08-14',
        fatherId: 'paul',
        motherId: 'lucy',
      }),
    ),
  ]);
  browser = await h.launch();
  context = await h.phone(browser);
  page = await context.newPage();
  errors = h.watch(page);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test(
  'Empty: "Age" | or | "Date of birth" side by side, no hint line, no rough-age link',
  T,
  h.guard(
    () => page,
    'age-dob-empty',
    async () => {
      await page.goto(editUrl('annie', '?textScale=1'));
      await u.expectText("Edit Annie's details");
      assert.equal(await ageBox().inputValue(), '');
      assert.equal(await ageBox().getAttribute('placeholder'), 'Years');
      assert.equal(await ageBox().getAttribute('inputmode'), 'numeric', 'the age box opens the number keypad');
      assert.equal(await dateBox().getAttribute('aria-label'), 'Date of birth: not added. Add');
      await u.expectText('Day, month');
      const a = await ageBox().boundingBox();
      const b = await dateBox().boundingBox();
      assert.ok(Math.abs(a.y - b.y) < 2 && Math.abs(a.width - b.width) < 2, `two equal boxes side by side: ${JSON.stringify([a, b])}`);
      assert.ok(a.height >= 48 && b.height >= 48, 'targets 48 or taller');
      for (const gone of ['A rough age is fine', 'The year can stay empty', "Don't know the birthday", 'Leave the year empty']) await u.expectNoText(gone);
      await shot('1-empty');
    },
  ),
);

test(
  'Age only saves a rough age; the person page says "About 70 years old"',
  T,
  h.guard(
    () => page,
    'age-dob-age',
    async () => {
      await page.goto(editUrl('annie'));
      await u.fill('Age in years', '70');
      await u.expectText('years');
      await shot('2-age');
      await u.tap('Save');
      await u.expectText("Saved Annie's details.");
      const snap = await h.getTree(tree.key, (s) => byId(s, 'annie').ageRecorded === 70);
      assert.equal(byId(snap, 'annie').birthDate ?? null, null);
      await page.goto(personUrl('annie'));
      await u.expectText('About 70 years old');
    },
  ),
);

test(
  'The sheet: Day, Month, "Year (if known)", "Birthday 14 August", Done; the age stays beside it',
  T,
  h.guard(
    () => page,
    'age-dob-sheet',
    async () => {
      await page.goto(editUrl('annie'));
      assert.equal(await ageBox().inputValue(), '70', 'the saved rough age is in the Age box');
      await u.openBirthSheet();
      await u.expectText("Annie's date of birth");
      await u.expectText('Year (if known)');
      for (const l of ['Date of birth: day', 'Date of birth: year (if known)']) {
        assert.equal(await u.vis(page.getByLabel(l, { exact: true })).getAttribute('inputmode'), 'numeric', `${l}: number keypad`);
      }
      await u.fill('Date of birth: day', '14');
      await u.chooseMonth('Date of birth', 'August');
      await u.expectText('Birthday 14 August');
      await shot('3-sheet');
      await u.tap('Done');
      await sheetGone();
      assert.equal(await dateBox().getAttribute('aria-label'), 'Date of birth: 14 August. Change');
      await u.expectText('14 Aug');
      assert.equal(await ageBox().inputValue(), '70', 'a day and month keep the age');
      await u.tap('Save');
      await u.expectText("Saved Annie's details.");
      const snap = await h.getTree(tree.key, (s) => byId(s, 'annie').birthDate === '--08-14');
      assert.equal(byId(snap, 'annie').ageRecorded, 70, 'both kept');
      await page.goto(personUrl('annie'));
      await u.expectText('14 August · about 70');
      await shot('5-person');
    },
  ),
);

test(
  'Close leaves the date as it was',
  T,
  h.guard(
    () => page,
    'age-dob-close',
    async () => {
      await page.goto(editUrl('annie'));
      await u.openBirthSheet();
      await u.fill('Date of birth: day', '20');
      await u.tap('Close');
      await sheetGone();
      assert.equal(await dateBox().getAttribute('aria-label'), 'Date of birth: 14 August. Change');
    },
  ),
);

test(
  'A year fills the age in; a different age clears the year on leaving the box and keeps the day and month; the same age keeps it',
  T,
  h.guard(
    () => page,
    'age-dob-full',
    async () => {
      await page.goto(editUrl('annie'));
      await u.birthday(null, null, '1956', 'Date of birth', { done: false });
      await u.expectText(/Birthday 14 August 1956 · age \d+/);
      await u.tap('Done');
      await sheetGone();
      const age = String(new Date().getFullYear() - 1956 - (new Date() < new Date(new Date().getFullYear(), 7, 14) ? 1 : 0));
      assert.equal(await ageBox().inputValue(), age, 'the year fills the age in');
      await u.expectText('14 Aug 1956');
      await shot('4-full');
      await u.tap('Save');
      await u.expectText("Saved Annie's details.");
      let snap = await h.getTree(tree.key, (s) => byId(s, 'annie').birthDate === '1956-08-14');
      assert.equal(byId(snap, 'annie').ageRecorded ?? null, null, 'the age is worked out from the year, not kept');
      await page.goto(personUrl('annie'));
      await u.expectText(`14 August 1956 · age ${age}`);
      // Changing the age clears the year; the day and month stay.
      await page.goto(editUrl('annie'));
      // The same age typed back keeps the year (code review M1).
      await u.fill('Age in years', age);
      await ageBox().blur();
      assert.equal(await dateBox().getAttribute('aria-label'), 'Date of birth: 14 August 1956. Change');
      await u.fill('Age in years', '72');
      await ageBox().blur();
      assert.equal(await dateBox().getAttribute('aria-label'), 'Date of birth: 14 August. Change');
      await u.tap('Save');
      await u.expectText("Saved Annie's details.");
      snap = await h.getTree(tree.key, (s) => byId(s, 'annie').ageRecorded === 72);
      assert.equal(byId(snap, 'annie').birthDate, '--08-14');
    },
  ),
);

test(
  'Old data opens in the right box: a full date, a rough age, a day and month',
  T,
  h.guard(
    () => page,
    'age-dob-old',
    async () => {
      await page.goto(editUrl('paul'));
      await u.expectText("Edit Paul Parambil's details");
      assert.equal(await dateBox().getAttribute('aria-label'), 'Date of birth: 2 March 1932. Change');
      assert.ok(Number(await ageBox().inputValue()) >= 94, 'the age from the year');
      await page.goto(editUrl('lucy'));
      assert.ok(Number(await ageBox().inputValue()) >= 88, 'the rough age, counted up');
      assert.equal(await dateBox().getAttribute('aria-label'), 'Date of birth: not added. Add');
      await page.goto(editUrl('clara'));
      assert.equal(await ageBox().inputValue(), '');
      assert.equal(await dateBox().getAttribute('aria-label'), 'Date of birth: 14 August. Change');
      // Nothing changed: leaving asks nothing.
      await page.goBack();
      assert.deepEqual(errors, []);
    },
  ),
);

test(
  '200% text: Age, or, Date of birth stack; the sheet stacks and Done stays in view',
  T,
  h.guard(
    () => page,
    'age-dob-200',
    async () => {
      await page.goto(editUrl('annie', '?textScale=2'));
      await u.expectText("Edit Annie's details");
      const a = await ageBox().boundingBox();
      const b = await dateBox().boundingBox();
      assert.ok(b.y > a.y + a.height, 'the date box is under the age box');
      assert.ok(await noSideways(), 'no sideways scroll');
      await ageBox().scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, -120));
      await shot('6-text200');
      await u.openBirthSheet();
      const day = await u.vis(page.getByLabel('Date of birth: day', { exact: true })).boundingBox();
      const year = await u.vis(page.getByLabel('Date of birth: year (if known)', { exact: true })).boundingBox();
      assert.ok(year.y > day.y + day.height, 'Day, Month, Year stack');
      // UX audit F2: the Month box is as tall as Day and Year at every text size.
      const month = await u.vis(page.getByRole('button', { name: /^Date of birth: month/ })).boundingBox();
      assert.ok(Math.abs(month.height - day.height) <= 2, `Month ${month.height} high, Day ${day.height}`);
      await u.vis(page.getByRole('button', { name: 'Done', exact: true })).scrollIntoViewIfNeeded();
      await shot('7-sheet-text200');
      await u.tap('Close');
      await page.goto(editUrl('annie', '?textScale=1'));
      await u.expectText("Edit Annie's details");
    },
  ),
);

test(
  '320 wide: nothing cut, no sideways scroll',
  T,
  h.guard(
    () => page,
    'age-dob-320',
    async () => {
      const narrow = await h.phone(browser, {
        viewport: { width: 320, height: 640 },
      });
      const p = await narrow.newPage();
      const n = h.ui(p);
      try {
        await p.goto(editUrl('annie', '?textScale=1'));
        await n.expectText("Edit Annie's details");
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'form: no sideways scroll');
        await n
          .vis(
            p.getByRole('button', {
              name: /^Date of birth: (?!day|month|year)/,
            }),
          )
          .click();
        await n.expectText('Year (if known)');
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sheet: no sideways scroll');
        await p.waitForTimeout(400);
        await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)))).catch(() => undefined);
        await p.screenshot({
          path: require('node:path').join(__dirname, 'artifacts', 'local-age-dob-8-sheet-320.png'),
        });
      } finally {
        await narrow.close();
      }
    },
  ),
);

'use strict';
/**
 * Suite 26: "In memory" adds a date she can see (edit-and-sticky "mem" option B, Tony 28 Dec 2026;
 * RULES.md 8.11). Tapping "In memory" reveals one box, "Ormma day (the day they passed)", right under
 * the choice, and the page brings it into view; it opens the same sheet as Date of birth ("Annie's
 * Ormma day": Day, Month, "Year (if known)", Done) and then reads "1 Oct 2019". Focus stays on the
 * tile. Sample names only (Parambil). Screenshots: artifacts/local-mem-*.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const inView = async (loc) => {
  const b = await loc.boundingBox();
  const vh = await page.evaluate(() => window.innerHeight);
  return !!b && b.y >= 0 && b.y + b.height <= vh;
};
const box = () => u.vis(page.getByRole('button', { name: /^Ormma day: (?!day|month|year)/ }));
const dialog = (name) => page.getByRole('dialog', { name }).filter({ visible: true });
/** A closed sheet is fully gone (not fading over the next one) about 500 ms after it closes (UX audit M1). */
const sheetGone = async (name) => {
  await dialog(name).first().waitFor({ state: 'hidden', timeout: 10_000 });
  await page.waitForTimeout(500);
  assert.equal(await dialog(name).count(), 0, `"${name}" is gone`);
  const left = await page.evaluate((n) => [...document.querySelectorAll('[role="dialog"]')].filter((d) => d.getAttribute('aria-label') === n).map((d) => Number(getComputedStyle(d.closest('[style*="opacity"]') ?? d).opacity)), name);
  assert.ok(left.every((o) => o === 0), `no ghost of "${name}" (${left.join(', ')})`);
};

before(async () => {
  tree = await h.createTree('Parambil', '26-in-memory-date');
  const P = tree.familyId;
  await h.seed(tree.key, [h.put(h.person({ id: 'annie', calledName: 'Annie', legalName: 'Annie Paul', gender: 'f', familyId: P, birthDate: '1950' }))]);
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

test('"In memory" reveals the Ormma day box under the choice, in view; the sheet; the box reads the date', T, h.guard(() => page, 'mem', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/edit/annie?textScale=1`);
  await u.expectText("Edit Annie's details");
  assert.equal(await page.getByRole('button', { name: /^Ormma day/ }).filter({ visible: true }).count(), 0, 'no box while With us');
  const tile = u.vis(page.getByRole('radio', { name: 'In memory', exact: true }));
  await tile.click();
  await box().waitFor();
  assert.equal(await box().getAttribute('aria-label'), 'Ormma day: not added. Add');
  await page.waitForTimeout(600); // the glide
  assert.ok(await inView(box()), 'the box is scrolled into view');
  const t = await tile.boundingBox();
  const b = await box().boundingBox();
  assert.ok(b.y > t.y + t.height && b.y - (t.y + t.height) < 80, 'right under the choice');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'In memory', 'focus stays on the tile');
  await u.shot('mem-after');
  await box().click();
  await page.getByRole('dialog', { name: "Annie's Ormma day" }).filter({ visible: true }).waitFor();
  await u.fill('Ormma day: day', '1');
  await u.chooseMonth('Ormma day', 'October');
  await sheetGone('Choose the month');
  await u.fill('Ormma day: year (if known)', '2019');
  await u.expectText('Ormma day 1 October 2019');
  await u.shot('mem-sheet');
  await u.tap('Done');
  await sheetGone("Annie's Ormma day");
  await u.expectText('1 Oct 2019');
  assert.equal(await box().getAttribute('aria-label'), 'Ormma day: 1 October 2019. Change');
  await u.shot('mem-done');
  await u.tap('Save');
  await u.expectText("Saved Annie's details.");
  const snap = await h.getTree(tree.key, (s) => s.people.find((p) => p.id === 'annie')?.deathDate === '2019-10-01');
  assert.equal(snap.people.find((p) => p.id === 'annie').inMemory, true);
  assert.deepEqual(errors, []);
}));

test('200% text: the box under the choice, the sheet stacks with Done in view', T, h.guard(() => page, 'mem-200', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/edit/annie?textScale=2`);
  await u.expectText("Edit Annie's details");
  await box().scrollIntoViewIfNeeded();
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll');
  await u.shot('mem-200');
  await box().click();
  await u.vis(page.getByRole('button', { name: 'Done', exact: true })).scrollIntoViewIfNeeded();
  assert.ok(await inView(u.vis(page.getByRole('button', { name: 'Done', exact: true }))));
  await u.tap('Close');
  assert.deepEqual(errors, []);
}));

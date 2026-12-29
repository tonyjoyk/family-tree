'use strict';
/**
 * Suite 21: one way to add a new person after a search (RULES.md 5.8, Tony 28 Dec 2026), on the
 * Search tab: nothing before typing; matches end with the quiet "Add a new person"; a name that finds
 * nobody gets "No one called "Jojy" yet." and the outlined "Add Jojy as a new person" (the find
 * screen's component), which opens the form with the name filled in. Name fields capitalise each word
 * with the keyboard (autocapitalize="words"). Sample names only (Parambil). Screenshots:
 * artifacts/local-search-addnew-*.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };

before(async () => {
  tree = await h.createTree('Parambil', '21-search-addnew');
  const P = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'paul', calledName: 'Paul Parambil', gender: 'm', familyId: P, birthDate: '1932' })),
    h.put(h.person({ id: 'annie', calledName: 'Annie', legalName: 'Annie Paul', gender: 'f', familyId: P, birthDate: '1967', fatherId: 'paul' })),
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

test('Search: matches end with "Add a new person"; nobody: "Add Jojy as a new person", the name filled in', T, h.guard(() => page, 'search-addnew', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/search?textScale=1`);
  const field = u.vis(page.getByLabel('Search for a person', { exact: true }));
  assert.equal(await field.getAttribute('autocapitalize'), 'words');
  await u.expectText('Type a name or a family name.');
  assert.equal(await page.getByRole('button', { name: /new person/ }).filter({ visible: true }).count(), 0, 'nothing before typing');
  await u.fill('Search for a person', 'Annie');
  await u.vis(page.getByRole('button', { name: /^Annie\./ })).waitFor();
  await u.vis(page.getByRole('button', { name: 'Add a new person', exact: true })).waitFor();
  await u.shot('search-addnew-matches');
  await u.fill('Search for a person', 'Jojy');
  await u.expectText('No one called "Jojy" yet.');
  const add = u.vis(page.getByRole('button', { name: 'Add Jojy as a new person', exact: true }));
  assert.ok((await add.boundingBox()).height >= 56);
  await u.shot('search-addnew-nobody');
  await add.click();
  assert.equal(await u.vis(page.getByLabel('Name', { exact: true })).inputValue(), 'Jojy');
  assert.deepEqual(errors, []);
}));

test('Search: "Add a new person" after matches carries the typed name too (code review L8)', T, h.guard(() => page, 'search-addnew-row', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/search?textScale=1`);
  await u.fill('Search for a person', 'Anni');
  await u.vis(page.getByRole('button', { name: /^Annie\./ })).waitFor();
  await u.tap('Add a new person');
  assert.equal(await u.vis(page.getByLabel('Name', { exact: true })).inputValue(), 'Anni');
  assert.deepEqual(errors, []);
}));

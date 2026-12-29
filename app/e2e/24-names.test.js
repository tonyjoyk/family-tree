'use strict';
/**
 * Suite 24: names, the hybrid (RULES.md 8.9; design/wireframes/names/README.md, Tony 28 Dec 2026).
 * One "Name" box, "Which name is this?" (Called name / Full name) right under it, then the other box
 * named for the other name. A name carried from a search sets the tile once; typing never changes it;
 * the same name twice is saved once. Sample names only (Parambil). Screenshots:
 * artifacts/local-names-*.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const checked = async (name) => (await u.vis(page.getByRole('radio', { name, exact: true })).getAttribute('aria-checked')) === 'true';

before(async () => {
  tree = await h.createTree('Parambil', '24-names');
  const P = tree.familyId;
  await h.seed(tree.key, [h.put(h.person({ id: 'paul', calledName: 'Paul Parambil', gender: 'm', familyId: P, birthDate: '1932' }))]);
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

test('From a search: one word opens as Called name, two words as Full name', T, h.guard(() => page, 'names-search', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/search?textScale=1`);
  await u.fill('Search for a person', 'Molly');
  await u.tap('Add Molly as a new person');
  await u.vis(page.getByLabel('Full name (if you know it)', { exact: true })).waitFor();
  assert.ok(await checked('Called name'));
  await u.shot('names-opens-called');
  await page.goto(`${h.BASE}/t/${tree.key}/search?textScale=1`);
  await u.fill('Search for a person', 'Thomas Paul');
  await u.tap('Add Thomas Paul as a new person');
  await u.vis(page.getByLabel('Called name (if different)', { exact: true })).waitFor();
  assert.ok(await checked('Full name'));
  await u.shot('names-opens-full');
  assert.deepEqual(errors, []);
}));

test('Opened directly: typing a full name never changes the tile; one tap does', T, h.guard(() => page, 'names-direct', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/add?textScale=1`);
  await u.fill('Name', 'Mary Paul');
  assert.ok(await checked('Called name'), 'typing never changes the tile');
  await page.getByRole('radio', { name: 'Full name', exact: true }).filter({ visible: true }).click();
  await u.fill('Called name (if different)', 'mary paul');
  await u.expectText('Same as above. Saved once.');
  await u.shot('names-same');
  await u.fill('Called name (if different)', 'Molly');
  await page.getByRole('radio', { name: 'Woman', exact: true }).filter({ visible: true }).click();
  await u.tap('Save');
  await u.expectText('Added Mary Paul.');
  await page.goto(`${h.BASE}/t/${tree.key}/search?textScale=1`);
  await u.fill('Search for a person', 'Molly');
  await u.tapPerson('Mary Paul');
  await u.expectText('Called name');
  await u.expectText('Molly');
  await u.shot('names-person');
  assert.deepEqual(errors, []);
}));

test('Editing shows what was saved and never guesses', T, h.guard(() => page, 'names-edit', async () => {
  const url = page.url();
  const id = (url.match(/\/person\/([^/?#]+)/) || [])[1];
  assert.ok(id, `on a person page: ${url}`);
  await page.goto(`${h.BASE}/t/${tree.key}/edit/${id}?textScale=1`);
  await u.vis(page.getByLabel('Called name (if different)', { exact: true })).waitFor();
  assert.ok(await checked('Full name'));
  assert.equal(await u.vis(page.getByLabel('Name', { exact: true })).inputValue(), 'Mary Paul');
  assert.deepEqual(errors, []);
}));

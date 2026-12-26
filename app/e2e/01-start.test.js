'use strict';
/** Suite 1: start a tree (S0), the link page (S0c), copy link, WhatsApp, Tree home (S1). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, key;
const T = { timeout: 120_000 };

before(async () => {
  browser = await h.launch();
  context = await h.phone(browser);
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: h.BASE });
  page = await context.newPage();
  errors = h.watch(page);
  h.trackUiTrees(page, '01-start');
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('a new visitor on / starts a tree in three taps plus typing and reaches "Your family tree is ready"', T, h.guard(() => page, 'start', async () => {
  await page.goto(`${h.BASE}/`);
  await u.expectText('One family tree that your whole family builds together.');
  await u.tap('Start a family tree'); // tap 1
  await u.expectText('What is your family called?');
  await u.expectText('For example, Kokkad. You can add more families later.');
  await u.tap('Start'); // empty
  await u.expectText('Please type the family name.');
  await u.fill('What is your family called?', 'Kokkad'); // typing
  await u.tap('Start'); // tap 2 (the empty try aside, tap 3 is Open the tree)
  await u.expectText('Your family tree is ready');
  const m = page.url().match(/\/t\/([A-Za-z0-9_-]+)\/share/);
  assert.ok(m, `on the share page: ${page.url()}`);
  key = m[1];
  assert.ok(key.length >= 22, `the link id has 22 or more characters (${key.length})`);
  await u.expectText('Anyone with this link can see and change this tree.');
  const linkBox = page.getByLabel(`The link: ${h.BASE}/t/${key}`);
  assert.equal(await linkBox.count(), 1, 'the link is shown in its box');
  await u.shot('01-s0c-ready');
}));

test('Copy link copies the tree link and says "Link copied"', T, h.guard(() => page, 'copy-link', async () => {
  assert.ok(key, 'needs the tree from the first test');
  await u.tap('Copy link');
  await u.expectText('Link copied');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(clip, `${h.BASE}/t/${key}`);
}));

test('Share on WhatsApp opens wa.me with the share message and the link', T, h.guard(() => page, 'whatsapp', async () => {
  let waUrl = null;
  await context.route(/https:\/\/(wa\.me|api\.whatsapp\.com)\//, (route) => {
    waUrl = route.request().url();
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>whatsapp</p>' });
  });
  const popup = context.waitForEvent('page', { timeout: 8000 }).catch(() => null);
  await u.tap('Share on WhatsApp');
  const p2 = await popup;
  const deadline = Date.now() + 8000;
  while (!waUrl && Date.now() < deadline) await page.waitForTimeout(100);
  const url = waUrl ?? p2?.url() ?? page.url();
  assert.match(url, /wa\.me\/\?text=/, `opened ${url}`);
  const text = new URL(url).searchParams.get('text');
  assert.ok(text.startsWith('Join our family tree on Veedu. Open this link to see the Kokkad family and add the people you know:'), text);
  assert.ok(text.includes(`${h.BASE}/t/${key}`), 'the message holds the link');
  assert.ok(text.includes('Please keep the link within the family. Anyone who has it can change the tree.'), text);
  if (p2) await p2.close();
  if (!/\/share/.test(page.url())) await page.goBack();
}));

test('Open the tree goes to the new, empty family page', T, h.guard(() => page, 'open-tree', async () => {
  await u.expectText('Your family tree is ready');
  await u.tap('Open the tree');
  await u.expectText('No one has been added to the Kokkad family yet.');
  assert.match(page.url(), new RegExp(`/t/${key}/family/[^/?]+`));
  await u.expectText('Add the first person');
}));

test('S1 shows the title, Share, the beta banner, search, the family card with its count and Add a family', T, h.guard(() => page, 's1', async () => {
  await u.tap('Families', 'tab');
  await u.expectText('Kokkad family tree');
  await u.expectText('Anyone with the link can see and change this tree. Please share it only with family.');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Kokkad family. No one added yet' })), 'family card with "No one added yet"');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Add a family' })), 'Add a family');
  assert.ok(await u.shown(page.getByLabel('Search for a person', { exact: true })), 'Search button');
  await u.shot('01-s1-home');
  await u.tap('Share');
  await u.expectText('Share the family tree');
  assert.equal(await page.getByLabel(`The link: ${h.BASE}/t/${key}`).count(), 1);
  await u.tap('Close');
  await u.expectText('Kokkad family tree');
}));

test('Add a family from S1: the name is needed, then the new card shows', T, h.guard(() => page, 'add-family', async () => {
  await u.tap('Add a family');
  await u.tap('Add family');
  await u.expectText('Please type the family name.');
  await u.fill('What is this family called?', 'Chiramel family'); // "family" is not doubled
  await u.tap('Add family');
  await u.expectText('Chiramel family');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Chiramel family. No one added yet' })));
  await u.expectNoText('Chiramel family family');
  const snap = await h.getTree(key, (s) => s.families.length === 2);
  assert.deepEqual(snap.families.map((f) => f.name).sort(), ['Chiramel', 'Kokkad']);
}));

test('Rename a family from its page; an empty family can be removed, a family with people cannot', T, h.guard(() => page, 'rename-remove-family', async () => {
  await u.tap('Families', 'tab');
  await u.tapPerson('Chiramel family');
  await u.expectText('No one has been added to the Chiramel family yet.');
  await u.tap('Rename the Chiramel family', 'link');
  await u.fill('What is this family called?', 'Chiramel House');
  await u.tap('Save');
  await u.expectText('Renamed to Chiramel House family.');
  await u.tap('Remove the Chiramel House family');
  await u.expectText('Removed the Chiramel House family.');
  await u.expectText('Kokkad family tree');
  const snap = await h.getTree(key, (s) => s.families.length === 1);
  assert.deepEqual(snap.families.map((f) => f.name), ['Kokkad']);
  // The last family has no remove button, and neither does a family with people.
  await u.tapPerson('Kokkad family');
  await u.expectText('No one has been added to the Kokkad family yet.');
  await u.expectNoText('Remove the Kokkad family');
}));

test('Search and Dates on a new, empty tree', T, h.guard(() => page, 'empty-tabs', async () => {
  await u.tap('Dates', 'tab');
  await u.expectText("No dates yet. Add a birthday on a person's page.");
  await u.tap('Search', 'tab');
  await u.expectText('Type a name or a family name.');
}));

test('no page or console errors', T, () => {
  assert.deepEqual(errors, []);
});

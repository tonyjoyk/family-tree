'use strict';
/**
 * Suite 28: one Edit (RULES.md 8.12; design/wireframes/edit-and-sticky/, round 2, version 2). On the
 * person page "✎ Edit" follows the name and there is none at the top right; tapping the name or a fact
 * row opens the Edit form focused on that field; once scrolled, Edit sits in the top bar beside the
 * name. Screen readers hear one "Edit Clara's details". Sample names only (Parambil). Screenshots:
 * artifacts/local-edit-v2-*.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const personUrl = (q = '?textScale=1') => `${h.BASE}/t/${tree.key}/person/clara${q}`;
const edit = () => page.getByRole('button', { name: "Edit Clara's details", exact: true }).filter({ visible: true });
const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
const scrollBody = (y) =>
  page.evaluate((to) => {
    for (const d of document.querySelectorAll('div')) if (d.scrollHeight > d.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(d).overflowY)) d.scrollTop = to;
  }, y);

before(async () => {
  tree = await h.createTree('Parambil', '28-edit-v2');
  const P = tree.familyId;
  const kids = ['Annie', 'Ben', 'Davis', 'Elsa', 'Felix', 'Gracy'].map((n, i) => h.put(h.person({ id: n.toLowerCase(), calledName: n, gender: i % 2 ? 'm' : 'f', familyId: P, motherId: 'clara' })));
  await h.seed(tree.key, [h.put(h.person({ id: 'clara', calledName: 'Clara', legalName: 'Clara Paul', gender: 'f', familyId: P, birthDate: '1961-08-14' })), ...kids]);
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

test('One "✎ Edit" right after the name; none at the top right', T, h.guard(() => page, 'edit-v2-top', async () => {
  await page.goto(personUrl());
  await u.personPage('Clara');
  assert.equal(await edit().count(), 1, 'one Edit for screen readers');
  const e = await edit().boundingBox();
  const name = await u.vis(page.getByRole('heading', { name: /^Clara, woman/ })).boundingBox();
  assert.ok(e.x >= name.x + 40 && e.y < name.y + name.height, 'after the name, on its line');
  assert.ok(e.y > 100, 'not in the top bar');
  assert.ok(e.height >= 48);
  await u.shot('edit-v2-top');
}));

test('The name opens the form at Name; Birthday at Age; Full name at the second name box', T, h.guard(() => page, 'edit-v2-fields', async () => {
  await page.goto(personUrl());
  await u.personPage('Clara');
  await u.vis(page.getByRole('heading', { name: /^Clara, woman/ })).click();
  await u.expectText("Edit Clara's details");
  await page.waitForTimeout(400);
  assert.equal(await focused(), 'Name');
  await page.goto(personUrl());
  await u.personPage('Clara');
  await u.vis(page.getByRole('button', { name: /^Birthday, 14 August 1961.*\. Change$/ })).click();
  await u.expectText("Edit Clara's details");
  await page.waitForTimeout(400);
  assert.equal(await focused(), 'Age in years');
  await page.goto(personUrl());
  await u.personPage('Clara');
  const full = u.vis(page.getByRole('button', { name: 'Full name, Clara Paul. Change', exact: true }));
  assert.ok((await full.boundingBox()).height >= 48, 'a 48 px row');
  await full.click();
  await u.expectText("Edit Clara's details");
  await page.waitForTimeout(400);
  assert.equal(await focused(), 'Full name (if you know it)');
  assert.deepEqual(errors, []);
}));

test('Scrolled: Edit sits in the top bar beside the name; still one Edit', T, h.guard(() => page, 'edit-v2-scrolled', async () => {
  await page.goto(personUrl());
  await u.personPage('Clara');
  await scrollBody(500);
  await page.getByTestId('bar-title').filter({ visible: true }).waitFor();
  assert.equal(await edit().count(), 1);
  const e = await edit().boundingBox();
  assert.ok(e.y < 60, 'in the top bar');
  await u.shot('edit-v2-scrolled');
  await edit().click();
  await u.expectText("Edit Clara's details");
  assert.deepEqual(errors, []);
}));

test('200% text: Edit wraps under the name when it does not fit; nothing cut', T, h.guard(() => page, 'edit-v2-200', async () => {
  await page.goto(personUrl('?textScale=2'));
  await u.personPage('Clara');
  assert.equal(await edit().count(), 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll');
  await u.shot('edit-v2-200');
  assert.deepEqual(errors, []);
}));

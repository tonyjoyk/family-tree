'use strict';
/**
 * Suite 25: the name stays in view (RULES.md 8.10; design/wireframes/edit-and-sticky/, sticky A).
 * On the person page and the family page, once the big name has scrolled under the top bar it takes
 * the mark's place there (hidden from screen readers; the document title names the page); scrolling
 * back up brings the mark back. At 200% it sits after Back and wraps, never cut. Sample names only
 * (Parambil). Screenshots: artifacts/local-sticky-*.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const barTitle = () => page.getByTestId('bar-title').filter({ visible: true });
const scrollBody = (y) =>
  page.evaluate((to) => {
    const els = [...document.querySelectorAll('div')].filter((d) => d.scrollHeight > d.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(d).overflowY));
    els.forEach((d) => {
      d.scrollTop = to;
    });
  }, y);

before(async () => {
  tree = await h.createTree('Parambil', '25-sticky-name');
  const P = tree.familyId;
  const kids = ['Annie', 'Ben', 'Clara', 'Davis', 'Elsa', 'Felix', 'Gracy', 'Hanna', 'Isaac'].map((n, i) =>
    h.put(h.person({ id: n.toLowerCase(), calledName: n, gender: i % 2 ? 'm' : 'f', familyId: P, birthDate: String(1960 + i), fatherId: 'paul', motherId: 'mary' })),
  );
  await h.seed(tree.key, [
    h.put(h.person({ id: 'paul', calledName: 'Paul Parambil', gender: 'm', familyId: P, birthDate: '1932', spouseIds: ['mary'] })),
    h.put(h.person({ id: 'mary', calledName: 'Mary', gender: 'f', familyId: P, birthDate: '1936', spouseIds: ['paul'] })),
    ...kids,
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

test('Person page: on arrival the mark; scrolled, the name in the bar; back up, the mark again', T, h.guard(() => page, 'sticky-person', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/paul?textScale=1`);
  await u.personPage('Paul Parambil');
  assert.equal(await barTitle().count(), 0, 'nothing changes on arrival');
  assert.match(await page.title(), /^Paul Parambil · Parambil family$/);
  await scrollBody(400);
  await barTitle().waitFor();
  assert.equal(await barTitle().textContent(), 'Paul Parambil');
  assert.equal(await barTitle().getAttribute('aria-hidden'), 'true', 'hidden from screen readers: the H1 is still on the page');
  await u.shot('sticky-person-scrolled');
  await scrollBody(0);
  await barTitle().waitFor({ state: 'detached' }).catch(() => {});
  assert.equal(await barTitle().count(), 0, 'the mark comes back');
  assert.deepEqual(errors, []);
}));

test('Family page: scrolled, "Parambil family" in the bar', T, h.guard(() => page, 'sticky-family', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}?textScale=1`);
  await u.expectText('Parambil family');
  assert.equal(await barTitle().count(), 0);
  await scrollBody(600);
  await barTitle().waitFor();
  assert.match(await barTitle().textContent(), /Parambil family/);
  await u.shot('sticky-family-scrolled');
  assert.deepEqual(errors, []);
}));

test('200% text: the bar title sits after Back and wraps, never cut', T, h.guard(() => page, 'sticky-200', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/paul?textScale=2`);
  await u.personPage('Paul Parambil');
  await scrollBody(900);
  await barTitle().waitFor();
  const back = await u.vis(page.getByRole('button', { name: /^Back/ })).first().boundingBox();
  const title = await barTitle().boundingBox();
  assert.ok(title.x >= back.x + back.width - 1, 'after Back');
  const cut = await barTitle().evaluate((el) => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
  assert.equal(cut, false, 'never cut');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'no sideways scroll');
  await u.shot('sticky-200');
  assert.deepEqual(errors, []);
}));

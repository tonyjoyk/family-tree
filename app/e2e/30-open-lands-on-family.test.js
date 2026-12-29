'use strict';
/**
 * Suite 30: opening a tree lands on a family page (your-families-step1.md, story B; routing rules
 * 2 and 6). Home is not painted first; Back and the browser's Back reach Home and stay there; a
 * reload of Home stays on Home; a new tab and `/` open the family page again; a deep link opens its
 * own page; with "who you are" set, her last family; a tree with no family stays on Home.
 * Sample names only (Parambil, Gomez). Screenshots: artifacts/local-yf-b-*.png.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };

/** Notes in the page whether Home ("Add a family") was ever drawn, from the first paint on. */
const watchHome = (ctx) =>
  ctx.addInitScript(() => {
    window.__homePainted = false;
    // Drawn and on show (a Home kept under the family page, hidden, does not count). Checked on every change and every frame.
    const look = () => {
      if (window.__homePainted) return;
      window.__homePainted = [...document.querySelectorAll('[role=button]')].some((b) => b.textContent === 'Add a family' && b.checkVisibility?.({ checkOpacity: true, checkVisibilityCSS: true }) && b.getBoundingClientRect().height > 0);
    };
    new MutationObserver(look).observe(document, { childList: true, subtree: true, attributes: true });
    const frame = () => {
      look();
      if (performance.now() < 8000) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
const homePainted = (p = page) => p.evaluate(() => window.__homePainted);
const onFamily = (id) => new RegExp(`/t/${tree.key}/family/${id}(\\?|$)`);
const onHome = () => new RegExp(`/t/${tree.key}/?(\\?[^/]*)?$`);
const familyTitle = (name, p = page) => p.getByRole('heading', { name, exact: true }).filter({ visible: true });

before(async () => {
  tree = await h.yourFamiliesTree('30-open-lands-on-family');
  browser = await h.launch();
  context = await h.phone(browser);
  // A phone that uses the tree today and was asked already ("Not now"): rule 6, the home family page.
  await h.seedMe(context, tree.key, { asked: true });
  await watchHome(context);
  page = await context.newPage();
  errors = h.watch(page);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('opening /t/<key> shows the home family page first; Home is never painted', T, h.guard(() => page, 'open-family', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}`);
  await page.waitForURL(onFamily(tree.P));
  await familyTitle('Parambil family').waitFor();
  assert.equal(await homePainted(), false, 'Home was not painted before the family page');
  await u.shot('yf-b-family-first');
  assert.deepEqual(await h.sideways(page), []);
}));

test('Back in the top bar reaches Home, and Home stays', T, h.guard(() => page, 'back-home', async () => {
  await u.tap('Back');
  await page.waitForURL(onHome());
  await u.expectText('Parambil family tree');
  await page.waitForTimeout(1500);
  assert.match(page.url(), onHome(), 'no bounce back to the family page');
  await u.shot('yf-b-home-after-back');
}));

test('a reload of Home stays on Home', T, h.guard(() => page, 'reload-home', async () => {
  await page.reload();
  await u.expectText('Parambil family tree');
  await page.waitForTimeout(1500);
  assert.match(page.url(), onHome());
}));

test("the browser's Back reaches Home too, and the Families tab shows Home", T, h.guard(() => page, 'browser-back', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}`);
  await page.waitForURL(onFamily(tree.P));
  await familyTitle('Parambil family').waitFor();
  await page.goBack();
  await page.waitForURL(onHome());
  await u.expectText('Parambil family tree');
  await page.waitForTimeout(1200);
  assert.match(page.url(), onHome());
  // The Families tab from a family page: Home, as today.
  await u.tapPerson('Gomez family');
  await familyTitle('Gomez family').waitFor();
  await u.tap('Families', 'tab');
  await u.expectText('Parambil family tree');
  await page.waitForTimeout(1200);
  assert.match(page.url(), onHome());
}));

test('a new tab opens the family page again; `/` reopening the last tree does too', T, h.guard(() => page, 'new-tab', async () => {
  const tab = await context.newPage();
  const tabErrors = h.watch(tab);
  await tab.goto(`${h.BASE}/t/${tree.key}`);
  await tab.waitForURL(onFamily(tree.P));
  await familyTitle('Parambil family', tab).waitFor();
  await tab.goto(`${h.BASE}/`);
  await tab.waitForURL(onFamily(tree.P));
  await familyTitle('Parambil family', tab).waitFor();
  assert.equal(await homePainted(tab), false);
  await tab.close();
  assert.deepEqual(tabErrors, []);
}));

test('a deep link opens its own page: no move to a family page', T, h.guard(() => page, 'deep-link', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/tom`);
  await u.personPage('Tom');
  await page.waitForTimeout(1200);
  assert.match(page.url(), new RegExp(`/t/${tree.key}/person/tom`));
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.G}`);
  await familyTitle('Gomez family').waitFor();
  await page.waitForTimeout(800);
  assert.match(page.url(), onFamily(tree.G));
  // From the deep link, the Families tab shows Home and stays.
  await u.tap('Families', 'tab');
  await u.expectText('Parambil family tree');
  await page.waitForTimeout(1200);
  assert.match(page.url(), onHome());
}));

test('with who she is set, she lands on her family; visiting her other family makes it the one she lands on', T, h.guard(() => page, 'me-last', async () => {
  const ctx = await h.phone(browser);
  await h.seedMe(ctx, tree.key, { id: 'elsa', asked: true });
  const p = await ctx.newPage();
  const pErrors = h.watch(p);
  const pu = h.ui(p);
  await p.goto(`${h.BASE}/t/${tree.key}`);
  // Elsa: born Gomez, married into Parambil, the tree's family: Parambil first.
  await p.waitForURL(onFamily(tree.P));
  await familyTitle('Parambil family', p).waitFor();
  await pu.tap('Back');
  await pu.tapPerson('Gomez family');
  await familyTitle('Gomez family', p).waitFor();
  assert.equal((await h.readMe(p, tree.key)).last, tree.G, 'the family she looked at last');
  await p.goto(`${h.BASE}/t/${tree.key}`);
  await p.waitForURL(onFamily(tree.G));
  await familyTitle('Gomez family', p).waitFor();
  await ctx.close();
  assert.deepEqual(pErrors, []);
}));

test('a tree with no family stays on Home', T, h.guard(() => page, 'no-family', async () => {
  const bare = await h.createTree('Thomas', '30-open-lands-on-family');
  await h.seed(bare.key, [{ op: 'deleteFamily', id: bare.familyId }]);
  const ctx = await h.phone(browser);
  await h.seedMe(ctx, bare.key, { asked: true });
  const p = await ctx.newPage();
  await p.goto(`${h.BASE}/t/${bare.key}`);
  await h.ui(p).expectText('Thomas family tree');
  await p.waitForTimeout(1500);
  assert.match(p.url(), new RegExp(`/t/${bare.key}/?$`));
  await ctx.close();
}));

test('at 320 wide and at 200% text: the family page is the first screen, nothing sideways', T, h.guard(() => page, 'sizes', async () => {
  for (const [w, q, name] of [
    [320, '?textScale=1', 'yf-b-family-first-320'],
    [375, '?textScale=2', 'yf-b-family-first-200'],
  ]) {
    await page.setViewportSize({ width: w, height: w === 320 ? 640 : 812 });
    await page.goto(`${h.BASE}/t/${tree.key}${q}`);
    await page.waitForURL(onFamily(tree.P));
    await familyTitle('Parambil family').waitFor();
    assert.equal(await homePainted(), false);
    assert.deepEqual(await h.sideways(page), []);
    await u.shot(name);
    await u.tap('Back');
    await u.expectText('Parambil family tree');
    assert.deepEqual(await h.sideways(page), []);
    await u.shot(`${name.replace('family-first', 'home-after-back')}`);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  assert.deepEqual(errors, []);
}));

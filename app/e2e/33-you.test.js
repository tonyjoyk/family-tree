'use strict';
/**
 * Suite 33: "You", and "I'm not Rosa" (your-families-step1.md, story E; 5.7, 5.10). Her row carries
 * the "You" tag wherever a person row is drawn (family page, Search, a person page's relatives,
 * "Which one is you?") and her own page carries it beside her name; screen readers hear "Elsa,
 * you."; her folded household opens the first time, then her own Hide wins; her page ends with
 * "I'm not Elsa"; another pick moves the tag; "Not now" removes it and Home shows "Which one is
 * you?". Also every way back after a wrong choice (built UX audit, must-fix 1). Sample names only
 * (Parambil, Gomez, Thomas). Screenshots: artifacts/local-yf-e-*.png.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree;
const T = { timeout: 120_000 };
const WHO = 'Which one is you?';

async function newPhone(opts = {}) {
  const context = await h.phone(browser, opts);
  const page = await context.newPage();
  return { context, page, u: h.ui(page), errors: h.watch(page) };
}
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).filter({ visible: true });
/** A person row, by what screen readers hear first: "Elsa, you." or "Elsa." / "Elsa,". */
const youRow = (page, name) => page.getByRole('button', { name: new RegExp(`^${name}, you\\.`) }).filter({ visible: true });
const youTags = (page) => page.getByText('You', { exact: true }).filter({ visible: true });
const link = (page, name) => page.getByRole('link', { name, exact: true }).filter({ visible: true });
/** A phone that has the tree (opened before by a deep link), so opening it asks "Which one is you?" (rule 5). */
async function phoneWithTree(opts) {
  const p = await newPhone(opts);
  await p.page.goto(`${h.BASE}/t/${tree.key}/person/tom`);
  await p.u.personPage('Tom');
  return p;
}
const scrollToEnd = (page) =>
  page.evaluate(() => {
    for (const d of document.querySelectorAll('div')) if (d.scrollHeight > d.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(d).overflowY)) d.scrollTop = d.scrollHeight;
  });

before(async () => {
  tree = await h.yourFamiliesTree('33-you');
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('the control: with nobody chosen, Joseph\'s line (his wife Elsa and Tom) starts folded', T, async () => {
  const { context, page, u } = await newPhone();
  await h.seedMe(context, tree.key, { id: null, asked: true });
  await h.guard(() => page, 'you-control', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.P}`);
    await heading(page, 'Parambil family').waitFor();
    assert.ok(await u.shown(page.getByRole('button', { name: /^Show wife and 1 child\. Joseph's: / }).filter({ visible: true })), 'folded: "Show" row');
    assert.equal(await page.getByRole('button', { name: /^Elsa[,.]/ }).filter({ visible: true }).count(), 0, 'no Elsa row while folded');
    assert.equal(await youTags(page).count(), 0);
  })();
  await context.close();
});

test('the tag on the family page, Search, a relative row and her own page; heard as "Elsa, you."; her household opens once, then her Hide wins', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.seedMe(context, tree.key, { id: 'elsa', asked: true });
  await h.guard(() => page, 'you-tag', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await heading(page, 'Parambil family').waitFor();
    // Joseph's line (his wife and children) starts folded on every page; hers opens the first time.
    const row = youRow(page, 'Elsa');
    assert.ok(await u.shown(row), 'her row is on show, heard as "Elsa, you."');
    assert.equal(await youTags(page).count(), 1, 'one "You" on the page, on her row');
    const tag = await youTags(page).first().boundingBox();
    const box = await row.boundingBox();
    assert.ok(tag.y >= box.y && tag.y + tag.height <= box.y + box.height, 'the tag is inside her row');
    assert.equal(await page.getByRole('button', { name: /^Rosa, you\./ }).count(), 0);
    assert.deepEqual(await h.smallTargets(page), []);
    await u.shot('yf-e-family');
    // After that, her own choice wins: Hide stays hidden on the next visit.
    await u.tap("Hide wife and 1 child. Joseph's: Elsa and Tom.");
    await page.waitForTimeout(300);
    assert.equal(await youRow(page, 'Elsa').count(), 0, 'folded by her');
    await page.reload();
    await heading(page, 'Parambil family').waitFor();
    await page.waitForTimeout(500);
    assert.equal(await youRow(page, 'Elsa').count(), 0, 'still folded after a reload');
    // Search.
    await page.goto(`${h.BASE}/t/${tree.key}/search`);
    await u.fill('Search for a person', 'Elsa');
    assert.ok(await u.shown(youRow(page, 'Elsa')), 'Search: "Elsa, you."');
    assert.equal(await youTags(page).count(), 1);
    // A relative row on her son's page.
    await page.goto(`${h.BASE}/t/${tree.key}/person/tom`);
    await u.personPage('Tom');
    assert.ok(await u.shown(youRow(page, 'Elsa')), "Tom's page: his mother's row carries You");
    assert.equal(await link(page, "I'm not Tom").count(), 0, 'only her own page ends with "I\'m not …"');
    // Her own page: the tag beside her name, the heading heard with "you", and "I'm not Elsa" at the end.
    await page.goto(`${h.BASE}/t/${tree.key}/person/elsa`);
    await u.personPage('Elsa');
    assert.equal(await heading(page, 'Elsa, you, woman').count(), 1, 'the heading is heard with "you"');
    const name = await heading(page, 'Elsa, you, woman').boundingBox();
    const own = await youTags(page).first().boundingBox();
    assert.ok(own.x > name.x + name.width - 2 || own.y >= name.y + name.height - 4, 'the tag follows her name');
    const notMe = link(page, "I'm not Elsa");
    await scrollToEnd(page);
    assert.ok(await u.shown(notMe));
    assert.ok((await notMe.boundingBox()).height >= 47.5, '48 target');
    const families = await page.getByRole('heading', { name: 'Families' }).filter({ visible: true }).last().boundingBox();
    assert.ok((await notMe.boundingBox()).y > families.y, 'after FAMILIES');
    assert.deepEqual(await h.smallTargets(page), []);
    await u.shot('yf-e-her-page-end');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('"I\'m not Elsa" opens the question with her row marked; another pick moves the tag; "Not now" removes it and Home shows "Which one is you?"', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.seedMe(context, tree.key, { id: 'elsa', asked: true });
  await h.guard(() => page, 'you-not-me', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}/person/elsa`);
    await u.personPage('Elsa');
    await u.tap("I'm not Elsa", 'link');
    await heading(page, WHO).waitFor();
    assert.ok(await u.shown(youRow(page, 'Elsa')), 'on the question her row carries You');
    assert.equal((await h.readMe(page, tree.key)).id, 'elsa', 'nothing changes until she picks someone else');
    await u.tapPerson('Rosa');
    await heading(page, 'Parambil family').waitFor();
    assert.equal((await h.readMe(page, tree.key)).id, 'rosa');
    assert.ok(await u.shown(youRow(page, 'Rosa')), 'the tag moved to Rosa');
    assert.equal(await youRow(page, 'Elsa').count(), 0);
    // From Rosa's own page, "I'm not Rosa", then "Not now": nobody is chosen.
    await u.tapPerson('Rosa');
    await u.personPage('Rosa');
    await scrollToEnd(page);
    await u.tap("I'm not Rosa", 'link');
    await heading(page, WHO).waitFor();
    await u.tap('Not now');
    await heading(page, 'Parambil family').waitFor();
    assert.deepEqual(await h.readMe(page, tree.key), { id: null, asked: true, last: null });
    assert.equal(await youTags(page).count(), 0, 'no "You" anywhere');
    await u.tap('Families', 'tab');
    await u.expectHome();
    const again = link(page, WHO);
    assert.ok(await u.shown(again), 'Home shows "Which one is you?"');
    assert.ok((await again.boundingBox()).height >= 47.5);
    const other = await link(page, 'Other family trees').boundingBox();
    assert.ok(Math.abs((await again.boundingBox()).y - other.y) < 120, 'beside "Other family trees"');
    await u.shot('yf-e-home-link');
    await again.click();
    await heading(page, WHO).waitFor();
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('Home has no "Which one is you?" while she is known, or before the question was asked', T, async () => {
  for (const me of [{ id: 'elsa', asked: true }, null]) {
    const { context, page, u } = await newPhone();
    if (me) await h.seedMe(context, tree.key, me);
    await h.guard(() => page, `you-home-${me ? 'known' : 'new'}`, async () => {
      // A deep link, then the Families tab: Home with no opening.
      await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.G}`);
      await heading(page, 'Gomez family').waitFor();
      await u.tap('Families', 'tab');
      await u.expectHome();
      assert.equal(await link(page, WHO).count(), 0);
    })();
    await context.close();
  }
});

test('every way back after a wrong choice (UX audit must-fix 1): a mis-tapped row, a forwarded link, "Not now" and Back', T, async () => {
  // 1. She taps the wrong row: the tree then opens as Rosa; Rosa's page ends with "I'm not Rosa".
  const a = await phoneWithTree();
  await h.guard(() => a.page, 'you-wrong-row', async () => {
    await a.page.goto(`${h.BASE}/t/${tree.key}`);
    await heading(a.page, WHO).waitFor();
    await a.u.tapPerson('Rosa');
    await heading(a.page, 'Parambil family').waitFor();
    // Later: a new opening, the greeting long gone.
    await a.page.goto(`${h.BASE}/t/${tree.key}`);
    await heading(a.page, 'Parambil family').waitFor();
    await youRow(a.page, 'Rosa').click();
    await a.u.personPage('Rosa');
    await scrollToEnd(a.page);
    await a.u.tap("I'm not Rosa", 'link');
    await heading(a.page, WHO).waitFor();
    await a.u.tapPerson('Elsa');
    await heading(a.page, 'Parambil family').waitFor();
    assert.equal((await h.readMe(a.page, tree.key)).id, 'elsa');
  })();
  await a.context.close();

  // 2. A link for Rosa was forwarded to Elsa: no greeting line, but Rosa's page ends with "I'm not Rosa".
  const b = await newPhone();
  await h.guard(() => b.page, 'you-forwarded', async () => {
    await b.page.goto(`${h.BASE}/t/${tree.key}#p=rosa`);
    await b.u.tap('Open the Parambil tree');
    await heading(b.page, 'Parambil family').waitFor();
    assert.equal((await h.readMe(b.page, tree.key)).id, 'rosa');
    await youRow(b.page, 'Rosa').click();
    await b.u.personPage('Rosa');
    await scrollToEnd(b.page);
    await b.u.tap("I'm not Rosa", 'link');
    await heading(b.page, WHO).waitFor();
    await b.u.tapPerson('Elsa');
    await heading(b.page, 'Parambil family').waitFor();
    assert.equal((await h.readMe(b.page, tree.key)).id, 'elsa');
  })();
  await b.context.close();

  // 3. "Not now", and Back, by habit: Home asks again.
  for (const how of ['Not now', 'Back']) {
    const c = await phoneWithTree();
    await h.guard(() => c.page, `you-${how === 'Back' ? 'back' : 'not-now'}`, async () => {
      await c.page.goto(`${h.BASE}/t/${tree.key}`);
      await heading(c.page, WHO).waitFor();
      await c.u.tap(how);
      await heading(c.page, 'Parambil family').waitFor();
      await c.u.tap('Back');
      await c.u.expectHome();
      await c.u.tap(WHO, 'link');
      await heading(c.page, WHO).waitFor();
      await c.u.tapPerson('Elsa');
      await heading(c.page, 'Parambil family').waitFor();
      assert.equal((await h.readMe(c.page, tree.key)).id, 'elsa');
      // Known now: Home no longer asks.
      await c.u.tap('Back');
      await c.u.expectHome();
      assert.equal(await link(c.page, WHO).count(), 0);
    })();
    await c.context.close();
  }
});

test('at 320 wide and at 200% text: her row, the end of her page and Home\'s link wrap, nothing cut or sideways', T, async () => {
  for (const [w, q, suffix] of [
    [320, '?textScale=1', '320'],
    [375, '?textScale=2', '200'],
  ]) {
    const { context, page, u } = await newPhone({ viewport: { width: w, height: w === 320 ? 640 : 812 } });
    await h.seedMe(context, tree.key, { id: 'elsa', asked: true });
    await h.guard(() => page, `you-${suffix}`, async () => {
      await page.goto(`${h.BASE}/t/${tree.key}${q}`);
      await heading(page, 'Parambil family').waitFor();
      await youRow(page, 'Elsa').scrollIntoViewIfNeeded();
      assert.deepEqual(await h.sideways(page), []);
      assert.deepEqual(await h.smallTargets(page), []);
      await u.shot(`yf-e-family-${suffix}`);
      await page.goto(`${h.BASE}/t/${tree.key}/person/elsa${q}`);
      await u.personPage('Elsa');
      await scrollToEnd(page);
      await link(page, "I'm not Elsa").waitFor();
      assert.deepEqual(await h.sideways(page), []);
      assert.deepEqual(await h.smallTargets(page), []);
      await u.shot(`yf-e-her-page-end-${suffix}`);
      // Nobody chosen: Home's link.
      await u.tap("I'm not Elsa", 'link');
      await heading(page, WHO).waitFor();
      await u.tap('Not now');
      await heading(page, 'Parambil family').waitFor();
      await u.tap('Families', 'tab');
      await u.expectHome();
      await scrollToEnd(page);
      await link(page, WHO).waitFor();
      assert.deepEqual(await h.sideways(page), []);
      assert.deepEqual(await h.smallTargets(page), []);
      await u.shot(`yf-e-home-link-${suffix}`);
    })();
    await context.close();
  }
});

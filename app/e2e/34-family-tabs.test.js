'use strict';
/**
 * Suite 34: her two families as tabs (your-families-step1.md, story F; 5.5, 5.6; owner's decisions
 * v2 and v3). On a family page that is one of her two families the tabs take the title's place,
 * each with its count pill; Share and Edit are in the top bar on every family page; "Eldest first"
 * is gone; a page without tabs shows the count as a pill beside the title; switching tabs replaces
 * the history entry and Back goes where the first tab was opened from (Home, a person's page), as
 * the phone's Back does; the sticky name on scroll; from 150% text the tabs stack;
 * a long name wraps and is never cut. Sample names only (Parambil, Gomez, Thomas, Puthenpurackal).
 * Screenshots: artifacts/local-f-*.png.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree, long;
const T = { timeout: 120_000 };

async function newPhone(opts = {}) {
  const context = await h.phone(browser, opts);
  const page = await context.newPage();
  return { context, page, u: h.ui(page), errors: h.watch(page) };
}
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).filter({ visible: true });
const nav = (page) => page.getByRole('navigation', { name: 'Your families', exact: true }).filter({ visible: true });
const tabLinks = (page) => nav(page).getByRole('link');
const current = (page) => page.locator('nav[aria-label="Your families"] [aria-current="page"]');
const button = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
/** Elsa (born a Gomez, married a Parambil) on this phone. */
async function asElsa(opts = {}, key = tree.key) {
  const p = await newPhone(opts);
  await h.seedMe(p.context, key, { id: 'elsa', asked: true });
  return p;
}
const scrollBy = (page, y) =>
  page.evaluate((dy) => {
    for (const d of document.querySelectorAll('div')) if (d.scrollHeight > d.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(d).overflowY)) d.scrollTop = dy;
  }, y);

before(async () => {
  // A third family, nobody's here, for "another family's page".
  const thomas = h.uid();
  tree = await h.yourFamiliesTree('34-family-tabs', () => [{ op: 'putFamily', family: { id: thomas, name: 'Thomas' } }, h.put(h.person({ id: 'tess', calledName: 'Tess', gender: 'f', familyId: thomas, birthDate: '1980' }))]);
  tree.thomas = thomas;
  // The same tree with Elsa born in a family with a long name.
  long = await h.yourFamiliesTree('34-family-tabs', ({ G }) => [{ op: 'putFamily', family: { id: G, name: 'Puthenpurackal' } }]);
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('Elsa sees both families as tabs, each with its count pill; Share and Edit in the top bar; no "Eldest first"; the H1 stays for screen readers', T, async () => {
  const { context, page, u, errors } = await asElsa();
  await h.guard(() => page, 'f-tabs', async () => {
    // Normal text: the tabs side by side (the 200% test below checks them stacked).
    await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.P}?textScale=1`);
    await nav(page).waitFor();
    const labels = await tabLinks(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    assert.deepEqual(labels, ['Parambil family, 7 people', 'Gomez family, 3 people'], 'the tree\'s family first; heard with the count');
    assert.equal(await current(page).getAttribute('aria-label'), 'Parambil family, 7 people', 'aria-current on the one on show');
    assert.equal(await current(page).count(), 1);
    // The nav element itself (a `nav` landmark).
    assert.equal(await page.locator('nav[aria-label="Your families"]').count(), 1);
    // The pills.
    const pills = await page.getByTestId('count-pill').filter({ visible: true }).allTextContents();
    assert.deepEqual(pills, ['7', '3']);
    // The title's place: one H1, hidden from view; no visible "Parambil family" title, no "7 people" line, no "Eldest first".
    assert.equal(await page.getByRole('heading', { level: 1, name: 'Parambil family', exact: true }).count(), 1);
    await u.expectNoText('Eldest first');
    assert.equal(await page.getByText('7 people', { exact: true }).count(), 0, 'no "7 people" line');
    // Share and Edit in the top bar, one tap each, 48 high.
    const share = button(page, 'Share the Parambil tree');
    const edit = button(page, "Edit Parambil family's details");
    const sb = await share.boundingBox();
    const eb = await edit.boundingBox();
    assert.ok(sb.y < 80 && eb.y < 80 && sb.x < eb.x, 'Share then Edit, at the top');
    assert.ok(sb.height >= 47.5 && eb.height >= 47.5);
    // Equal width, edge to edge, one height.
    const [a, b] = await Promise.all([tabLinks(page).nth(0).boundingBox(), tabLinks(page).nth(1).boundingBox()]);
    assert.ok(Math.abs(a.width - b.width) < 1.5 && Math.abs(a.height - b.height) < 1 && a.height >= 55.5, JSON.stringify([a, b]));
    assert.ok(a.x <= 0.5 && b.x + b.width >= 374.5, 'edge to edge');
    assert.deepEqual(await h.smallTargets(page), []);
    assert.deepEqual(await h.sideways(page), []);
    await u.shot('f-tabs');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('switching tabs shows the other family at once and replaces the history entry; Back goes to Home from either', T, async () => {
  const { context, page, u } = await asElsa();
  await h.guard(() => page, 'f-switch', async () => {
    // Opening the tree lands on her family page, over Home.
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await nav(page).waitFor();
    assert.match(await current(page).getAttribute('aria-label'), /^Parambil family/);
    const before = await page.evaluate(() => history.length);
    await tabLinks(page).nth(1).click();
    await page.waitForFunction(() => /^Gomez family/.test(document.querySelector('nav[aria-label="Your families"] [aria-current="page"]')?.getAttribute('aria-label') ?? ''));
    assert.ok(page.url().includes(tree.G), page.url());
    assert.equal(await page.getByRole('heading', { level: 1, name: 'Gomez family', exact: true }).count(), 1);
    assert.equal(await page.evaluate(() => history.length), before, 'replaced, not pushed');
    await u.shot('f-tabs-gomez');
    // Back from the Gomez tab: Home.
    await u.tap('Back');
    await u.expectHome();
    // And from the Parambil tab, after switching twice.
    await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.G}`);
    await nav(page).waitFor();
    await tabLinks(page).nth(0).click();
    await page.waitForFunction(() => /^Parambil family/.test(document.querySelector('nav[aria-label="Your families"] [aria-current="page"]')?.getAttribute('aria-label') ?? ''));
    await u.tap('Back');
    await u.expectHome();
  })();
  await context.close();
});

test('Back from a tabbed page opened from a person\'s page returns to that page, after a tab switch too (as the phone\'s Back)', T, async () => {
  const { context, page, u, errors } = await asElsa();
  await h.guard(() => page, 'f-back-person', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}/person/elsa?textScale=1`);
    const onElsa = h.personMarker('Elsa')(page).filter({ visible: true });
    await onElsa.waitFor();
    // Her family link, under FAMILIES on her page.
    await page.getByRole('button', { name: /^Gomez family\b/ }).filter({ visible: true }).last().click();
    await nav(page).waitFor();
    assert.match(await current(page).getAttribute('aria-label'), /^Gomez family/);
    await u.tap('Back');
    await onElsa.waitFor();
    assert.equal(await nav(page).count(), 0);
    // Again, switching to the Parambil tab first: Back still reaches her page, not Home.
    await page.getByRole('button', { name: /^Gomez family\b/ }).filter({ visible: true }).last().click();
    await nav(page).waitFor();
    await tabLinks(page).nth(0).click();
    await page.waitForFunction(() => /^Parambil family/.test(document.querySelector('nav[aria-label="Your families"] [aria-current="page"]')?.getAttribute('aria-label') ?? ''));
    await u.tap('Back');
    await onElsa.waitFor();
    assert.equal(await page.getByRole('button', { name: 'Add a family', exact: true }).filter({ visible: true }).count(), 0, 'not Home');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('a person added on the Gomez tab is in the Gomez family', T, async () => {
  const { context, page, u } = await asElsa();
  await h.guard(() => page, 'f-add', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.G}`);
    await nav(page).waitFor();
    await u.tap('Add someone to this family');
    await u.fill('Name', 'Lucia');
    await u.tap('Woman', 'radio');
    await u.tap('Save');
    await u.expectText('Added Lucia.');
    await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.G}`);
    await nav(page).waitFor();
    assert.equal(await current(page).getAttribute('aria-label'), 'Gomez family, 4 people');
    await u.personRow('Lucia').waitFor();
    const person = (await h.getTree(tree.key)).people.find((p) => p.calledName === 'Lucia');
    assert.equal(person.familyId, tree.G);
  })();
  await context.close();
});

test('no tabs on another family\'s page, for someone born in the family, or with nobody chosen: the title with its count pill, Share and Edit in the top bar', T, async () => {
  for (const [who, fam, name, shot] of [
    ['elsa', 'thomas', 'Thomas family', 'f-plain-other'],
    ['tom', 'P', 'Parambil family', 'f-plain-born'],
    [null, 'P', 'Parambil family', null],
  ]) {
    const { context, page, u } = await newPhone();
    await h.seedMe(context, tree.key, { id: who, asked: true });
    await h.guard(() => page, `f-none-${who}`, async () => {
      await page.goto(`${h.BASE}/t/${tree.key}/family/${tree[fam]}`);
      const title = heading(page, name);
      await title.waitFor();
      assert.equal(await nav(page).count(), 0, 'no tabs');
      const pill = title.getByTestId('count-pill');
      assert.equal((await pill.textContent()).trim(), fam === 'P' ? '7' : '1');
      // The pill sits beside the name, on its line.
      const tb = await title.boundingBox();
      const pb = await pill.boundingBox();
      assert.ok(pb.y >= tb.y && pb.y + pb.height <= tb.y + tb.height + 1, 'inside the title');
      await u.expectNoText('Eldest first');
      assert.ok(await u.shown(button(page, 'Share the Parambil tree')));
      assert.ok(await u.shown(button(page, `Edit ${name}'s details`)));
      assert.ok((await button(page, 'Share the Parambil tree').boundingBox()).y < 80, 'Share in the top bar');
      if (shot) await u.shot(shot);
    })();
    await context.close();
  }
});

test('the sticky name: once the tabs have gone under the bar, the family\'s name takes the mark\'s place', T, async () => {
  const { context, page, u } = await asElsa({ viewport: { width: 375, height: 420 } });
  await h.guard(() => page, 'f-sticky', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.P}`);
    await nav(page).waitFor();
    const bar = page.getByTestId('bar-title').filter({ visible: true });
    assert.equal(await bar.count(), 0);
    await scrollBy(page, 400);
    await bar.waitFor();
    assert.equal((await bar.textContent()).trim(), 'Parambil family');
    // Share and Edit stay in the bar.
    assert.ok(await u.shown(button(page, 'Share the Parambil tree')));
    assert.ok(await u.shown(button(page, "Edit Parambil family's details")));
    await u.shot('f-scrolled');
    await scrollBy(page, 0);
    await bar.waitFor({ state: 'hidden' });
  })();
  await context.close();
});

test('at 320 the logo is its mark alone; a long name wraps inside its tab, never cut, both tabs one height (375 and 320)', T, async () => {
  for (const [w, shot] of [
    [320, 'f-320'],
    [375, 'f-long-375'],
    [320, 'f-long-320'],
  ]) {
    const key = shot === 'f-320' ? tree.key : long.key;
    const { context, page, u } = await asElsa({ viewport: { width: w, height: 700 } }, key);
    await h.guard(() => page, shot, async () => {
      await page.goto(`${h.BASE}/t/${key}/family/${(shot === 'f-320' ? tree : long).P}`);
      await nav(page).waitFor();
      const brand = page.getByRole('heading', { name: 'Veedu', exact: true }).filter({ visible: true });
      if (w === 320) assert.ok((await brand.boundingBox()).width <= 40, 'the mark alone at 320');
      const [a, b] = await Promise.all([tabLinks(page).nth(0).boundingBox(), tabLinks(page).nth(1).boundingBox()]);
      assert.ok(Math.abs(a.height - b.height) < 1, 'one height');
      const cut = await nav(page).evaluate((n) => [...n.querySelectorAll('*')].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow !== 'visible').length);
      assert.equal(cut, 0, 'nothing cut');
      assert.deepEqual(await h.sideways(page), []);
      assert.deepEqual(await h.smallTargets(page), []);
      await u.shot(shot);
    })();
    await context.close();
  }
});

test('at 200% text the tabs stack, full width: the bar at the left of the one on show, a chevron on the other; Share and Edit stay in the bar with the mark', T, async () => {
  const { context, page, u } = await asElsa({}, long.key);
  await h.guard(() => page, 'f-200', async () => {
    await page.goto(`${h.BASE}/t/${long.key}/family/${long.P}?textScale=2`);
    await nav(page).waitFor();
    const [a, b] = await Promise.all([tabLinks(page).nth(0).boundingBox(), tabLinks(page).nth(1).boundingBox()]);
    assert.ok(b.y >= a.y + a.height - 1, 'stacked');
    assert.ok(a.width > 300 && Math.abs(a.width - b.width) < 1, 'full width');
    assert.ok(await u.shown(button(page, 'Share the Parambil tree')));
    assert.ok(await u.shown(button(page, "Edit Parambil family's details")));
    const brand = page.getByRole('heading', { name: 'Veedu', exact: true }).filter({ visible: true });
    assert.ok((await brand.boundingBox()).width <= 40, 'the mark alone');
    assert.deepEqual(await h.sideways(page), []);
    assert.deepEqual(await h.smallTargets(page), []);
    await u.shot('f-200');
  })();
  await context.close();
});

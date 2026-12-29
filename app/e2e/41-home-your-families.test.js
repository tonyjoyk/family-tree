'use strict';
/**
 * Suite 41: Home, "Your families" first (owner, 29 Dec 2026; frames j2-home, j2-related). When the
 * phone knows who she is, Home shows her own families (born into and married into) as the big cards
 * under "Your families", and every other family under one quiet row "Related families", which opens
 * a page of them; Back returns to Home. With nobody chosen, Home lists every family as before. Search,
 * the beta notice, "Add a family" and "Which one is you?" stay where they are. "No family yet" is not
 * a family: it is not named or counted in the row, and comes last on the page under its own line. A
 * family added from Home opens its own page. Sample names only (Parambil, Gomez, Thomas, Chiramel,
 * Mathew, Rivera). Screenshots: artifacts/local-home-yours-*.png, at normal text (`?textScale=1`, so
 * an E2E_TEXT_SCALE run never draws them at another size).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree;
const T = { timeout: 120_000 };

async function newPhone(opts = {}) {
  const context = await h.phone(browser, opts);
  const page = await context.newPage();
  return { context, page, u: h.ui(page), errors: h.watch(page) };
}
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).filter({ visible: true });
const button = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
/** The family cards on show, in order, by their spoken names ("Parambil family. 7 people"). */
const cards = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role=button][aria-label]')]
      .filter((e) => e.getBoundingClientRect().height > 0)
      .map((e) => e.getAttribute('aria-label'))
      .filter((l) => /^.+ family\. |^No family yet\. /.test(l))
      .map((l) => l.split('. ')[0]),
  );
const RELATED = /^Related families: /;

before(async () => {
  const fams = [h.uid(), h.uid(), h.uid()];
  tree = await h.yourFamiliesTree('41-home-your-families', () => [
    { op: 'putFamily', family: { id: fams[0], name: 'Thomas' } },
    { op: 'putFamily', family: { id: fams[1], name: 'Chiramel' } },
    { op: 'putFamily', family: { id: fams[2], name: 'Mathew' } },
    h.put(h.person({ id: 'tess', calledName: 'Tess', gender: 'f', familyId: fams[0], birthDate: '1980' })),
    h.put(h.person({ id: 'tina', calledName: 'Tina', gender: 'f', familyId: fams[0], birthDate: '1982' })),
    h.put(h.person({ id: 'cyril', calledName: 'Cyril', gender: 'm', familyId: fams[1], birthDate: '1950' })),
    h.put(h.person({ id: 'mona', calledName: 'Mona', gender: 'f', familyId: fams[2], birthDate: '1975' })),
  ]);
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('Elsa: "Your families" first, her two families as the big cards; one quiet row "Related families · Thomas, Chiramel and 1 more"; the rest of Home as before', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.seedMe(context, tree.key, { id: 'elsa', asked: true });
  await h.guard(() => page, 'home-yours', async () => {
    await h.openHome(page, tree.key, '?textScale=1');
    await heading(page, 'Your families').waitFor();
    assert.deepEqual(await cards(page), ['Parambil family', 'Gomez family'], 'only her families, the tree\'s family first');
    const row = page.getByRole('button', { name: RELATED }).filter({ visible: true });
    // Rosa's "No family yet" is behind the row too, but it is not a family: not named, not counted.
    assert.equal(await row.getAttribute('aria-label'), 'Related families: Thomas, Chiramel and 1 more');
    await u.expectText('Related families');
    await u.expectText('Thomas, Chiramel and 1 more');
    // Under her cards, a 48 target or more.
    const rb = await row.boundingBox();
    const last = await button(page, 'Gomez family. 3 people').boundingBox();
    assert.ok(rb.y > last.y + last.height && rb.height >= 47.5);
    // Search, the beta notice and "Add a family" are where they were.
    assert.ok(await u.shown(button(page, 'Search for a person')));
    await u.expectText('Anyone with the link');
    assert.ok(await u.shown(button(page, 'Add a family')));
    assert.equal(await heading(page, 'Families').count(), 0, 'no "Families" header with her families');
    assert.deepEqual(await h.smallTargets(page), []);
    assert.deepEqual(await h.sideways(page), []);
    await u.shot('home-yours-375');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('"Related families" opens a page of the other families, with one line, and "No family yet" last under its own line; a card opens its family; Back returns to Home', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.seedMe(context, tree.key, { id: 'elsa', asked: true });
  await h.guard(() => page, 'home-related', async () => {
    await h.openHome(page, tree.key, '?textScale=1');
    await page.getByRole('button', { name: RELATED }).filter({ visible: true }).click();
    await heading(page, 'Related families').waitFor();
    await u.expectText('Families added to this tree by your relatives.');
    assert.deepEqual(await cards(page), ['Thomas family', 'Chiramel family', 'Mathew family', 'No family yet'], 'Rosa has no family yet: that card is here too, last');
    // "No family yet" under its own line, below the families' line and the last family.
    const line = page.getByText('People not in a family yet.', { exact: true }).filter({ visible: true });
    const families = page.getByText('Families added to this tree by your relatives.', { exact: true }).filter({ visible: true });
    const lb = await line.boundingBox();
    assert.ok(lb.y > (await button(page, 'Mathew family. 1 person').boundingBox()).y, 'its line comes after the families');
    assert.ok(lb.y < (await page.getByRole('button', { name: /^No family yet\. / }).filter({ visible: true }).boundingBox()).y, 'and right above its card');
    assert.ok((await families.boundingBox()).y < lb.y);
    assert.equal(await page.title(), 'Related families');
    assert.deepEqual(await h.smallTargets(page), []);
    await u.shot('home-yours-related');
    // A card opens its family page; Back comes back here, and Back again is Home.
    await button(page, 'Thomas family. 2 people').click();
    await heading(page, 'Thomas family').waitFor();
    await u.tap('Back');
    await heading(page, 'Related families').waitFor();
    await u.tap('Back');
    await u.expectHome();
    await heading(page, 'Your families').waitFor();
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('Tom, born in one family: one card under "Your families", every other family related', T, async () => {
  const { context, page } = await newPhone();
  await h.seedMe(context, tree.key, { id: 'tom', asked: true });
  await h.guard(() => page, 'home-yours-tom', async () => {
    await h.openHome(page, tree.key);
    await heading(page, 'Your families').waitFor();
    assert.deepEqual(await cards(page), ['Parambil family']);
    assert.equal(await page.getByRole('button', { name: RELATED }).filter({ visible: true }).getAttribute('aria-label'), 'Related families: Gomez, Thomas and 2 more');
  })();
  await context.close();
});

test('nobody chosen ("Not now"): Home lists every family as before, with "Which one is you?"; no related row', T, async () => {
  const { context, page, u } = await newPhone();
  await h.seedMe(context, tree.key, { id: null, asked: true });
  await h.guard(() => page, 'home-yours-none', async () => {
    await h.openHome(page, tree.key, '?textScale=1');
    await u.expectText('Families');
    assert.deepEqual(await cards(page), ['Parambil family', 'Gomez family', 'Thomas family', 'Chiramel family', 'Mathew family', 'No family yet']);
    assert.equal(await page.getByRole('button', { name: RELATED }).count(), 0);
    assert.equal(await heading(page, 'Your families').count(), 0);
    assert.ok(await u.shown(page.getByRole('link', { name: 'Which one is you?', exact: true }).or(button(page, 'Which one is you?')).first()));
    await u.shot('home-yours-nobody');
  })();
  await context.close();
});

test('at 320 wide and at 200% text: Home and "Related families" wrap, nothing cut or sideways', T, async () => {
  for (const [w, q, name] of [
    [320, '?textScale=1', '320'],
    [375, '?textScale=2', '200'],
  ]) {
    const { context, page, u } = await newPhone({ viewport: { width: w, height: w === 320 ? 640 : 812 } });
    await h.seedMe(context, tree.key, { id: 'elsa', asked: true });
    await h.guard(() => page, `home-yours-${name}`, async () => {
      await h.openHome(page, tree.key, q);
      await heading(page, 'Your families').waitFor();
      const row = page.getByRole('button', { name: RELATED }).filter({ visible: true });
      await row.scrollIntoViewIfNeeded();
      assert.deepEqual(await h.sideways(page), []);
      assert.deepEqual(await h.smallTargets(page), []);
      await u.shot(`home-yours-${name}`);
      await row.click();
      await heading(page, 'Related families').waitFor();
      assert.deepEqual(await h.sideways(page), []);
      assert.deepEqual(await h.smallTargets(page), []);
      await u.shot(`home-yours-related-${name}`);
    })();
    await context.close();
  }
});

test('"Related families" with nobody chosen: Home instead, never a list of every family under the wrong line', T, async () => {
  const { context, page, u } = await newPhone();
  await h.seedMe(context, tree.key, { id: null, asked: true });
  await h.guard(() => page, 'home-related-nobody', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}/related`);
    await u.expectHome();
    await u.expectText('Families');
    assert.equal(await heading(page, 'Related families').count(), 0);
    await u.expectNoText('Families added to this tree by your relatives.');
  })();
  await context.close();
});

// Last: it adds a family to the shared tree.
test('a family added from Home opens its own page, with "Add the first person"; it is not lost behind "Related families"', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.seedMe(context, tree.key, { id: 'elsa', asked: true });
  await h.guard(() => page, 'home-add-family', async () => {
    await h.openHome(page, tree.key, '?textScale=1');
    await heading(page, 'Your families').waitFor();
    await u.tap('Add a family');
    await u.fill('What is this family called?', 'Rivera');
    await u.tap('Add family');
    await heading(page, 'Rivera family').waitFor();
    // The sheet fades out over the new page, and is gone.
    await page.getByLabel('What is this family called?', { exact: true }).filter({ visible: true }).first().waitFor({ state: 'detached', timeout: 3000 });
    await u.expectText('Added the Rivera family.');
    assert.ok(await u.shown(button(page, 'Add the first person')));
    await u.shot('home-add-family-opens');
    // Back is Home, where the new family waits behind "Related families".
    await u.tap('Back');
    await u.expectHome();
    assert.deepEqual(await cards(page), ['Parambil family', 'Gomez family']);
    assert.match(await page.getByRole('button', { name: RELATED }).filter({ visible: true }).getAttribute('aria-label'), /and 2 more$/);
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

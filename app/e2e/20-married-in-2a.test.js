'use strict';
/**
 * Suite 20: married-in partners on the family page, option 2A (design/wireframes/married-in-partner/,
 * "Round 2"; Tony 28 Dec 2026; RULES.md 5.5). A married son or daughter's row says "Married to Elsa";
 * their husband or wife and their children fold together under one full-width text row right under them
 * ("Show wife and 2 children", "Hide wife and 2 children"; owner, 29 Dec 2026). Every such line starts folded, on every page;
 * the phone remembers a choice; opening someone inside a fold opens it. Seeded through the API; sample
 * names only (Parambil, Gomez). Screenshots: artifacts/local-family-2a-*.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const familyUrl = (extra = '') => `${h.BASE}/t/${tree.key}/family/${tree.familyId}${extra}`;
const visibleRow = async (name) => (await page.getByRole('button', { name: new RegExp(`^${name}(, [^.]+)?\\.`) }).filter({ visible: true }).count()) > 0;
const thomasFold = () => page.getByRole('button', { name: "Show wife and 2 children. Thomas's: Elsa, Jose and Mary.", exact: true }).filter({ visible: true });
const thomasHide = () => page.getByRole('button', { name: "Hide wife and 2 children. Thomas's: Elsa, Jose and Mary.", exact: true }).filter({ visible: true });
const settle = async () => {
  await page.waitForTimeout(400);
  await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
};
const noSideways = () => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

before(async () => {
  tree = await h.createTree('Parambil', '20-married-in-2a');
  const P = tree.familyId;
  const G = 'gomez';
  const N = (id, over) => h.put(h.person({ id, calledName: id[0].toUpperCase() + id.slice(1), familyId: P, ...over }));
  await h.seed(tree.key, [
    { op: 'putFamily', family: { id: G, name: 'Gomez' } },
    N('paul', { calledName: 'Paul Parambil', gender: 'm', birthDate: '1932', inMemory: true, spouseIds: ['lucy'] }),
    N('lucy', { calledName: 'Lucy Paul', gender: 'f', familyId: G, birthDate: '1936', inMemory: true, spouseIds: ['paul'] }),
    N('thomas', { gender: 'm', birthDate: '1964', fatherId: 'paul', motherId: 'lucy', spouseIds: ['elsa'] }),
    N('elsa', { gender: 'f', familyId: G, birthDate: '1966', spouseIds: ['thomas'] }),
    N('jose', { gender: 'm', birthDate: '1992', fatherId: 'thomas', motherId: 'elsa' }),
    N('mary', { gender: 'f', birthDate: '1995', fatherId: 'thomas', motherId: 'elsa' }),
    N('annie', { gender: 'f', birthDate: '1967', fatherId: 'paul', motherId: 'lucy', spouseIds: ['george'] }),
    N('george', { gender: 'm', familyId: null, birthDate: '1965', spouseIds: ['annie'] }),
    N('rosy', { gender: 'f', birthDate: '1996', fatherId: 'george', motherId: 'annie' }),
    N('ben', { gender: 'm', birthDate: '1971', fatherId: 'paul', motherId: 'lucy' }),
    N('david', { gender: 'm', birthDate: '1976', fatherId: 'paul', motherId: 'lucy' }),
  ]);
  await h.getTree(tree.key, (s) => s.people.length >= 11);
  browser = await h.launch();
  context = await h.phone(browser);
  page = await context.newPage();
  errors = h.watch(page, [/Failed to load resource/]);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('On arrival (11 people): the family\'s own children; "Married to Elsa"; partner and children folded in one row under Thomas', T, h.guard(() => page, '2a-folded', async () => {
  await page.goto(familyUrl('?textScale=1'));
  await u.expectText('11 people');
  await thomasFold().waitFor({ state: 'visible' });
  for (const name of ['Paul Parambil', 'Lucy Paul', 'Thomas', 'Annie', 'Ben', 'David']) assert.ok(await visibleRow(name), `${name} shows`);
  for (const name of ['Elsa', 'George', 'Jose', 'Mary', 'Rosy']) assert.equal(await visibleRow(name), false, `${name} is folded away`);
  // Thomas's row says who he married; screen readers hear it too.
  await u.vis(page.getByRole('button', { name: /^Thomas\. .*Married to Elsa/ })).waitFor();
  assert.equal((await thomasFold().textContent()).trim(), 'Show wife and 2 children');
  assert.equal(await thomasFold().getAttribute('aria-expanded'), 'false');
  // One full-width row: one line at 375, a 48 target.
  const fold = await thomasFold().boundingBox();
  const thomas = await u.personRow('Thomas').boundingBox();
  assert.ok(fold.height >= 48 && fold.height < 64, `one line, 48 target: ${fold.height}`);
  assert.ok(fold.y >= thomas.y + thomas.height - 1 && fold.y < thomas.y + thomas.height + 2, 'right under Thomas');
  assert.ok(Math.abs(fold.x - thomas.x) < 1 && Math.abs(fold.width - thomas.width) < 1, 'full width, at his step');
  // The top couple: Lucy under Paul, then the top fold as a text row; no round button.
  assert.equal(await page.getByRole('button', { name: /^Hide 4 children\. Paul Parambil's: /, exact: false }).filter({ visible: true }).count(), 1);
  assert.equal(await page.getByTestId('fold-button').count(), 0);
  await page.getByRole('button', { name: "Show husband and 1 child. Annie's: George and Rosy.", exact: true }).filter({ visible: true }).waitFor();
  await settle();
  await u.shot('family-2a-folded');
}));

test('Open: "Hide wife and 2 children", then Elsa (the couple thread), then Jose and Mary; the phone remembers; Hide folds again', T, h.guard(() => page, '2a-open', async () => {
  await page.goto(familyUrl('?textScale=1'));
  await thomasFold().click();
  await thomasHide().waitFor({ state: 'visible' });
  assert.equal(await thomasHide().getAttribute('aria-expanded'), 'true');
  assert.equal((await thomasHide().textContent()).trim(), 'Hide wife and 2 children');
  for (const name of ['Elsa', 'Jose', 'Mary']) assert.ok(await visibleRow(name), `${name} shows`);
  // Page order: Thomas, the Hide row, Elsa, Jose, Mary, then Annie.
  const ys = [];
  for (const loc of [u.personRow('Thomas'), thomasHide(), u.personRow('Elsa'), u.personRow('Jose'), u.personRow('Mary'), u.personRow('Annie')]) ys.push((await loc.boundingBox()).y);
  assert.deepEqual([...ys].sort((a, b) => a - b), ys, `in order: ${ys}`);
  await settle();
  await u.shot('family-2a-open');
  // Kept on this phone.
  await page.reload();
  await thomasHide().waitFor({ state: 'visible' });
  await thomasHide().click();
  await thomasFold().waitFor({ state: 'visible' });
  assert.equal(await visibleRow('Elsa'), false);
}));

test('Opening someone inside a fold (Elsa\'s page) opens Thomas\'s line on the way back', T, h.guard(() => page, '2a-reveal', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/elsa`);
  await u.personPage('Elsa');
  await page.goto(familyUrl('?textScale=1'));
  await thomasHide().waitFor({ state: 'visible' });
  assert.ok(await visibleRow('Elsa'));
  await thomasHide().click();
  await thomasFold().waitFor({ state: 'visible' });
}));

test('200% text: the flat list keeps the fold row, between hairlines; nothing sideways', T, h.guard(() => page, '2a-200', async () => {
  await page.goto(familyUrl('?textScale=2'));
  await thomasFold().waitFor({ state: 'visible' });
  assert.ok(await noSideways(), 'no sideways scroll');
  const fold = await thomasFold().boundingBox();
  const thomas = await u.personRow('Thomas').boundingBox();
  assert.ok(fold.y >= thomas.y + thomas.height - 1, 'under Thomas');
  await u.personRow('Thomas').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, -60));
  await settle();
  await u.shot('family-2a-200');
  await page.goto(familyUrl('?textScale=1'));
  await thomasFold().waitFor({ state: 'visible' });
  assert.deepEqual(errors, []);
}));

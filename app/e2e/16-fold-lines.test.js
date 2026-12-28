'use strict';
/**
 * Suite 16: folding a line on the family page (F1, Tony 28 Dec 2026; design/wireframes/fold-line;
 * _bmad-output/planning-artifacts/fold-lines-check.md). On a page of more than 12 people the third
 * generation starts folded: a summary row "Children: Tony, Tina and Anu" with a down chevron, and a
 * round button on the line. The choice is kept on this phone; opening someone from Search, or adding
 * a child, opens their line; a single child with no children folds too (Tony, 28 Dec 2026). At 150% text
 * and over the button is a full-width row. Married-in partner 2A (Tony 28 Dec 2026): a married son's or
 * daughter's line folds with their husband or wife, in one row under them, and starts folded on every
 * page; only the top line (Achachen's) keeps the round button on the line. Seeded through the API.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const familyUrl = (extra = '') => `${h.BASE}/t/${tree.key}/family/${tree.familyId}${extra}`;
const row = (name) => u.personRow(name);
const visibleRow = async (name) => (await page.getByRole('button', { name: new RegExp(`^${name}(, [^.]+)?\\.`) }).filter({ visible: true }).count()) > 0;
const summary = () => page.getByRole('button', { name: "Memachan's wife and children: Kunju, Tony and 2 more. Show all 4.", exact: true }).filter({ visible: true });
const hide = () => page.getByRole('button', { name: "Hide Memachan's wife and children", exact: true }).filter({ visible: true });
const settle = async () => {
  await page.waitForTimeout(400);
  await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
};

before(async () => {
  tree = await h.createTree('Kokkad', '16-fold-lines');
  const K = tree.familyId;
  const P = (id, over) => h.put(h.person({ id, calledName: id[0].toUpperCase() + id.slice(1), familyId: K, ...over }));
  await h.seed(tree.key, [
    P('achachen', { gender: 'm', birthDate: '1942', spouseIds: ['peramachi'] }),
    P('peramachi', { gender: 'f', familyId: null, legalName: 'Monamma Varkey', birthDate: '1946', spouseIds: ['achachen'] }),
    P('memachan', { gender: 'm', legalName: 'James Varkey', birthDate: '1968', fatherId: 'achachen', motherId: 'peramachi', spouseIds: ['kunju'] }),
    P('kunju', { gender: 'f', familyId: null, birthDate: '1971', spouseIds: ['memachan'] }),
    P('tony', { gender: 'm', birthDate: '1996', fatherId: 'memachan', motherId: 'kunju' }),
    P('tina', { gender: 'f', birthDate: '1999', fatherId: 'memachan', motherId: 'kunju' }),
    P('anu', { gender: 'f', birthDate: '2002', fatherId: 'memachan', motherId: 'kunju' }),
    P('baby', { gender: 'f', birthDate: '1970', fatherId: 'achachen', motherId: 'peramachi', spouseIds: ['thankachan'] }),
    P('thankachan', { gender: 'm', familyId: null, birthDate: '1968', spouseIds: ['baby'] }),
    P('joy', { gender: 'm', birthDate: '1974', fatherId: 'achachen', motherId: 'peramachi', spouseIds: ['mini'] }),
    P('mini', { gender: 'f', familyId: null, birthDate: '1976', spouseIds: ['joy'] }),
    P('rosy', { gender: 'f', birthDate: '2000', fatherId: 'joy', motherId: 'mini' }),
    P('jojy', { gender: 'm', birthDate: '1978', fatherId: 'achachen', motherId: 'peramachi' }),
  ]);
  await h.getTree(tree.key, (s) => s.people.length >= 13);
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

test('13 people: the third generation starts folded; one summary row and a round button with a chevron; the count stays 13', T, h.guard(() => page, 'fold-default', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(familyUrl('?textScale=1'));
  await u.expectText('13 people');
  await summary().waitFor({ state: 'visible' });
  for (const name of ['Achachen', 'Peramachi', 'Memachan', 'Baby', 'Joy']) assert.ok(await visibleRow(name), `${name} shows`);
  // 2A: the married-in partners fold with the children.
  for (const name of ['Kunju', 'Thankachan', 'Mini', 'Tony', 'Tina', 'Anu', 'Rosy']) assert.equal(await visibleRow(name), false, `${name} is folded away`);
  // Achachen's line is open: its round button is named. The married children's lines are fold rows, not buttons on the line.
  assert.equal(await hide().count(), 0);
  assert.equal(await page.getByRole('button', { name: "Hide Achachen's children", exact: true }).filter({ visible: true }).count(), 1);
  assert.equal(await page.getByTestId('fold-button').filter({ visible: true }).count(), 1, 'one round button on a line: Achachen\'s');
  assert.equal(await page.getByTestId('partner-fold').filter({ visible: true }).count(), 3, 'one fold row under each married child: Memachan, Baby and Joy');
  // Joy has one child with no children: folded all the same, "Children: Rosy" (Tony, 28 Dec 2026); Baby has none, "Husband: Thankachan".
  const rosy = page.getByRole('button', { name: "Joy's wife and children: Mini and Rosy. Show all 2.", exact: true }).filter({ visible: true });
  assert.match(await rosy.textContent(), /^Children: Rosy$/);
  // Stepped rows break long names between syllables (soft hyphens, and a plain copy for screen readers): read the start.
  const baby = (await page.getByRole('button', { name: "Baby's husband: Thankachan. Show Thankachan.", exact: true }).filter({ visible: true }).textContent()).replace(/\u00ad/g, '');
  assert.match(baby, /^Husband: Thankachan/);
  await rosy.click();
  await u.personRow('Rosy').waitFor({ state: 'visible' });
  await u.personRow('Mini').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: "Hide Joy's wife and children", exact: true }).filter({ visible: true }).click();
  await rosy.waitFor({ state: 'visible' });
  // The fold row: "Children: " then the names, never a plus; its round button sits in Memachan's avatar column.
  assert.match(await summary().textContent(), /^Children: Tony, Tina and Anu$/);
  const circle = await summary().locator('[aria-hidden=true]').first().boundingBox();
  const memAv = await row('Memachan').locator('img').first().boundingBox();
  assert.ok(Math.abs(circle.x + circle.width / 2 - (memAv.x + memAv.width / 2)) <= 1, 'the circle is centred under Memachan\'s avatar');
  assert.equal(await page.getByText('−', { exact: true }).count(), 0);
  // The button's target ends where the children's avatars start, so a tap on a photo opens the person.
  const btn = await page.getByRole('button', { name: "Hide Achachen's children", exact: true }).boundingBox();
  const memAvatar = await row('Memachan').locator('img').first().boundingBox();
  assert.ok(btn.x + btn.width <= memAvatar.x + 0.5, `button ${JSON.stringify(btn)} ends before the avatar ${JSON.stringify(memAvatar)}`);
  assert.ok(btn.width >= 48 && btn.height >= 48, 'a 48 target');
  assert.deepEqual(await h.smallTargets(page), []);
  await settle();
  await u.shot('16-fold-default-375');
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto(familyUrl('?textScale=1'));
  await summary().waitFor({ state: 'visible' });
  await settle();
  assert.deepEqual(await h.sideways(page), []);
  await u.shot('16-fold-default-320');
  await page.setViewportSize({ width: 375, height: 812 });
  assert.deepEqual(errors, []);
}));

test('The fold row opens the line and folds it again, focus stays with the control; the choice is kept after a reload', T, h.guard(() => page, 'fold-toggle', async () => {
  await page.goto(familyUrl('?textScale=1'));
  await summary().click();
  for (const name of ['Tony', 'Tina', 'Anu']) await row(name).waitFor({ state: 'visible' });
  await hide().waitFor({ state: 'visible' });
  assert.equal(await hide().getAttribute('aria-expanded'), 'true');
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), "Hide Memachan's wife and children", 'focus stays on the row that folds it');
  await settle();
  await u.shot('16-fold-open-375');
  // A row still opens the person.
  await row('Tina').click();
  await u.personPage('Tina');
  await page.goBack();
  await hide().waitFor({ state: 'visible' });
  await page.reload();
  await hide().waitFor({ state: 'visible' });
  assert.ok(await visibleRow('Tina'), 'kept open after a reload');
  await hide().click();
  await summary().waitFor({ state: 'visible' });
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), "Memachan's wife and children: Kunju, Tony and 2 more. Show all 4.", 'focus on the fold row');
  await page.reload();
  await summary().waitFor({ state: 'visible' });
  assert.equal(await visibleRow('Tina'), false, 'kept folded after a reload');
  assert.deepEqual(errors, []);
}));

test('Opening someone from Search opens their folded line on the family page', T, h.guard(() => page, 'fold-search', async () => {
  await page.goto(familyUrl('?textScale=1'));
  await summary().waitFor({ state: 'visible' });
  await page.goto(`${h.BASE}/t/${tree.key}/search`);
  await u.fill('Search for a person', 'Anu');
  await row('Anu').click();
  await u.personPage('Anu');
  await page.goto(familyUrl('?textScale=1'));
  await row('Anu').waitFor({ state: 'visible' });
  await hide().waitFor({ state: 'visible' });
  // Fold it again for the next test.
  await hide().click();
  await summary().waitFor({ state: 'visible' });
  assert.deepEqual(errors, []);
}));

test('A child added to a folded line opens it', T, h.guard(() => page, 'fold-new-child', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/memachan`);
  await u.personPage('Memachan');
  await u.openRelative('Memachan', 'Daughter');
  await u.fill('Name the family uses', 'Lissy');
  await u.birthday('', '', '2005');
  await u.tap('Save');
  await u.expectText("Added Lissy as Memachan's daughter.");
  // In the app (a reload would forget the status line that names Lissy).
  await u.tap('Families', 'tab');
  await u.vis(page.getByRole('button', { name: /^Kokkad family\. / })).click();
  await row('Lissy').waitFor({ state: 'visible' });
  assert.ok(await visibleRow('Tony'), 'the whole line is open');
  assert.deepEqual(errors, []);
}));

test('200% text: no lines, so the fold is a full-width row: "Children: …" folded, "Hide Memachan\'s children" open', T, h.guard(() => page, 'fold-200', async () => {
  // Fold Memachan's line again, then look at it at 200%.
  await page.goto(familyUrl('?textScale=1'));
  await hide().click();
  const sum = page.getByRole('button', { name: /^Memachan's wife and children: Kunju, Tony and 3 more\. Show all 5\.$/ }).filter({ visible: true });
  await sum.waitFor({ state: 'visible' });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(familyUrl('?textScale=2'));
  await sum.waitFor({ state: 'visible' });
  assert.equal(await page.getByTestId('fold-button').filter({ visible: true }).count(), 0, 'no round buttons at 200%');
  assert.equal(await sum.locator('img').count(), 1, 'the fold row keeps its one round arrow, in the avatar column');
  assert.deepEqual(await h.sideways(page), []);
  assert.deepEqual(await h.smallTargets(page), []);
  await sum.scrollIntoViewIfNeeded();
  await settle();
  await u.shot('16-fold-200');
  await sum.click();
  await hide().waitFor({ state: 'visible' });
  await row('Tony').waitFor({ state: 'visible' });
  await page.getByRole('button', { name: "Hide Achachen's children", exact: true }).filter({ visible: true }).waitFor();
  await hide().scrollIntoViewIfNeeded();
  await settle();
  await u.shot('16-fold-200-open');
  await page.goto(familyUrl('?textScale=1'));
  assert.deepEqual(errors, []);
}));

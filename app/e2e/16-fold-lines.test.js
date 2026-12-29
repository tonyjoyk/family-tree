'use strict';
/**
 * Suite 16: folding a line on the family page (F1, Tony 28 Dec 2026; design/wireframes/fold-line;
 * _bmad-output/planning-artifacts/fold-lines-check.md). On a page of more than 12 people the third
 * generation starts folded. Every fold is a full-width text row right under its person (owner, 29 Dec
 * 2026; RULES 5.5): "Show wife and 3 children" / "Hide wife and 3 children", and for the top line
 * "Hide 4 children", ink words and a muted chevron at the right; one button with aria-expanded, which
 * does not move when tapped and keeps the focus. The choice is kept on this phone; opening someone
 * from Search, or adding a child, opens their line; a single child with no children folds too. At 200%
 * the row wraps with the chevron on its first line. Married-in partner 2A: a married son's or
 * daughter's line folds with their husband or wife and starts folded on every page. Seeded through the API.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const familyUrl = (extra = '') => `${h.BASE}/t/${tree.key}/family/${tree.familyId}${extra}`;
const row = (name) => u.personRow(name);
const visibleRow = async (name) => (await page.getByRole('button', { name: new RegExp(`^${name}(, [^.]+)?\\.`) }).filter({ visible: true }).count()) > 0;
/** A fold row by its line's key (the parent's id): one button, its state in aria-expanded. */
const foldRow = (key) => page.locator(`[id="fold-row-${key}"]`).filter({ visible: true });
const summary = () => page.getByRole('button', { name: "Show wife and 3 children. Memachan's: Kunju, Tony and 2 more.", exact: true }).filter({ visible: true });
const hide = () => page.getByRole('button', { name: "Hide wife and 3 children. Memachan's: Kunju, Tony and 2 more.", exact: true }).filter({ visible: true });
const words = async (loc) => (await loc.textContent()).replace(/\u00ad/g, '').trim();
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

test('13 people: the third generation starts folded; every fold a text row under its person, no round buttons; the count stays 13', T, h.guard(() => page, 'fold-default', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(familyUrl('?textScale=1'));
  await u.expectText('13 people');
  await summary().waitFor({ state: 'visible' });
  for (const name of ['Achachen', 'Peramachi', 'Memachan', 'Baby', 'Joy']) assert.ok(await visibleRow(name), `${name} shows`);
  for (const name of ['Kunju', 'Thankachan', 'Mini', 'Tony', 'Tina', 'Anu', 'Rosy']) assert.equal(await visibleRow(name), false, `${name} is folded away`);
  // No round buttons; four fold rows: Achachen's (open, the top fold), Memachan's, Baby's and Joy's.
  assert.equal(await page.getByTestId('fold-button').count(), 0, 'no round fold button');
  assert.equal(await page.getByTestId('fold-row').filter({ visible: true }).count(), 4);
  assert.equal(await words(foldRow('achachen')), 'Hide 4 children');
  assert.equal(await foldRow('achachen').getAttribute('aria-label'), "Hide 4 children. Achachen's: Memachan, Baby and 2 more.");
  assert.equal(await foldRow('achachen').getAttribute('aria-expanded'), 'true');
  assert.equal(await words(summary()), 'Show wife and 3 children');
  assert.equal(await summary().getAttribute('aria-expanded'), 'false');
  assert.equal(await words(foldRow('joy')), 'Show wife and 1 child');
  assert.equal(await words(foldRow('baby')), 'Show husband');
  // Right under its person, full width, the words in the person's name column, in ink; the chevron muted at the right.
  const mem = await row('Memachan').boundingBox();
  const fr = await summary().boundingBox();
  assert.ok(Math.abs(fr.y - (mem.y + mem.height)) <= 1, `right under Memachan: ${JSON.stringify({ mem, fr })}`);
  assert.ok(fr.x <= 0.5 && fr.x + fr.width >= 374.5 && fr.height >= 47.5, 'full width, 48 high');
  const color = await summary().evaluate((e) => getComputedStyle([...e.querySelectorAll('div')].find((d) => d.textContent.replace(/\u00ad/g, '') === 'Show wife and 3 children')).color);
  assert.equal(color, 'rgb(17, 17, 17)', 'ink');
  const nameX = (await row('Memachan').getByText('Memachan', { exact: true }).first().boundingBox()).x;
  const wordsX = await summary().evaluate((e) => [...e.querySelectorAll('div')].find((d) => d.textContent.replace(/\u00ad/g, '') === 'Show wife and 3 children').getBoundingClientRect().x);
  assert.ok(Math.abs(nameX - wordsX) <= 1, `the words in Memachan's name column: ${nameX} ${wordsX}`);
  assert.deepEqual(await h.smallTargets(page), []);
  await settle();
  await u.shot('16-fold-default-375');
  await u.shot('fold-text-375');
  await page.setViewportSize({ width: 320, height: 812 });
  await page.goto(familyUrl('?textScale=1'));
  await summary().waitFor({ state: 'visible' });
  await settle();
  assert.deepEqual(await h.sideways(page), []);
  await u.shot('16-fold-default-320');
  await u.shot('fold-text-320');
  await page.setViewportSize({ width: 375, height: 812 });
  assert.deepEqual(errors, []);
}));

test('The fold row opens the line and folds it again; it does not move and keeps the focus; the choice is kept after a reload', T, h.guard(() => page, 'fold-toggle', async () => {
  await page.goto(familyUrl('?textScale=1'));
  await summary().waitFor({ state: 'visible' });
  const before = await summary().boundingBox();
  await summary().click();
  for (const name of ['Kunju', 'Tony', 'Tina', 'Anu']) await row(name).waitFor({ state: 'visible' });
  await hide().waitFor({ state: 'visible' });
  const after = await hide().boundingBox();
  assert.ok(Math.abs(before.y - after.y) <= 1, `the tapped row does not move: ${before.y} ${after.y}`);
  assert.equal(await hide().getAttribute('aria-expanded'), 'true');
  assert.equal(await words(hide()), 'Hide wife and 3 children');
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'fold-row-memachan', 'focus stays on the row');
  // The open household keeps its indent: Kunju at Memachan's step, the children one step in.
  const ax = async (name) => (await row(name).locator('img').first().boundingBox()).x;
  const kx = await ax('Kunju');
  const tx = await ax('Tony');
  const mx = await ax('Memachan');
  assert.ok(Math.abs(kx - mx) <= 1 && tx > kx, 'indent kept');
  // No WIFE or CHILDREN headers.
  assert.equal(await page.getByRole('heading', { name: /^(Wife|Children)$/i }).count(), 0);
  await settle();
  await u.shot('16-fold-open-375');
  await u.shot('fold-text-open-375');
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
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'fold-row-memachan', 'focus on the fold row');
  await page.reload();
  await summary().waitFor({ state: 'visible' });
  assert.equal(await visibleRow('Tina'), false, 'kept folded after a reload');
  // The top fold hides every child, and brings them back.
  await foldRow('achachen').click();
  await page.getByRole('button', { name: "Show 4 children. Achachen's: Memachan, Baby and 2 more.", exact: true }).filter({ visible: true }).waitFor();
  assert.equal(await visibleRow('Memachan'), false);
  await foldRow('achachen').click();
  await row('Memachan').waitFor({ state: 'visible' });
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
  await u.fill('Name', 'Lissy');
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

test('200% text: no lines; the same text rows, wrapping with the chevron on the first line', T, h.guard(() => page, 'fold-200', async () => {
  await page.goto(familyUrl('?textScale=1'));
  await foldRow('memachan').click();
  const sum = page.getByRole('button', { name: "Show wife and 4 children. Memachan's: Kunju, Tony and 3 more.", exact: true }).filter({ visible: true });
  await sum.waitFor({ state: 'visible' });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(familyUrl('?textScale=2'));
  await sum.waitFor({ state: 'visible' });
  assert.equal(await page.getByTestId('fold-button').count(), 0, 'no round buttons');
  assert.equal(await sum.getAttribute('aria-expanded'), 'false');
  // The words wrap; the chevron sits by the first line.
  const box = await sum.boundingBox();
  const text = await sum.evaluate((e) => {
    const d = [...e.querySelectorAll('div')].find((x) => x.textContent.replace(/\u00ad/g, '') === 'Show wife and 4 children');
    const r = d.getBoundingClientRect();
    return { top: r.top, height: r.height, line: parseFloat(getComputedStyle(d).lineHeight) };
  });
  const chev = await sum.locator('img').last().boundingBox();
  assert.ok(text.height > text.line * 1.5, `the row wraps: ${JSON.stringify(text)}`);
  assert.ok(chev.y + chev.height / 2 <= text.top + text.line + 1, `the chevron is on the first line: ${JSON.stringify({ chev, text })}`);
  assert.ok(box.height >= 47.5);
  assert.deepEqual(await h.sideways(page), []);
  assert.deepEqual(await h.smallTargets(page), []);
  await sum.scrollIntoViewIfNeeded();
  await settle();
  await u.shot('16-fold-200');
  await u.shot('fold-text-200');
  await sum.click();
  await page.getByRole('button', { name: "Hide wife and 4 children. Memachan's: Kunju, Tony and 3 more.", exact: true }).filter({ visible: true }).waitFor();
  await row('Tony').waitFor({ state: 'visible' });
  await settle();
  await u.shot('16-fold-200-open');
  await page.goto(familyUrl('?textScale=1'));
  assert.deepEqual(errors, []);
}));

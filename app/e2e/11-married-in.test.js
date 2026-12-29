'use strict';
/**
 * Suite 11: people who married in (beta-married-in-flow.md, wireframes 02 to 10).
 * Tony's case on an empty family, "Not now" and the person page panel, the S4c picker, a mother
 * with no husband link, the S5 sheet, the "Children" row and sheet, the duplicate panel from a
 * family page, and the Remove and Discard sheets (RULES.md 2.4, 8.4).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, page, u, errors;
const T = { timeout: 150_000 };
const byName = (snap, name) => snap.people.find((p) => p.calledName === name);

before(async () => {
  browser = await h.launch();
  const context = await h.phone(browser);
  page = await context.newPage();
  errors = h.watch(page);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

/** A Kokkad tree with a Chempakamattom family (and Puthenpurakkal), seeded with `people`. */
async function kokkad(people = []) {
  const tree = await h.createTree('Kokkad', '11-married-in');
  const che = h.uid();
  const put = h.uid();
  const K = tree.familyId;
  await h.seed(tree.key, [
    { op: 'putFamily', family: { id: che, name: 'Chempakamattom' } },
    { op: 'putFamily', family: { id: put, name: 'Puthenpurakkal' } },
    ...people({ K, che, put }).map((f) => h.put(h.person(f))),
  ]);
  return { ...tree, che, put, url: `${h.BASE}/t/${tree.key}/family/${K}` };
}

/** Headings and row labels of the family page, after the top bar. */
async function rows() {
  return (await u.outline()).filter((x) => x.h || (x.p && !/^(Back|Families|Search|Dates|Edit [^.]+ family's details|Add )/.test(x.p)));
}

/** The background colour of the visible button with this label. */
async function bg(label) {
  return u.vis(page.getByRole('button', { name: label, exact: true })).evaluate((e) => getComputedStyle(e).backgroundColor);
}
const BLACK = 'rgb(17, 17, 17)';

async function chooseFamily(question, name) {
  await u.vis(page.getByRole('button', { name: new RegExp(`^${question}`) })).click();
  await u.tap(name);
}

test("Tony's case: empty Kokkad, add Mini of Chempakamattom, she is someone's wife, add Joy; Kokkad shows both and counts 2", T, h.guard(() => page, 'married-in-tony', async () => {
  const tree = await kokkad(() => []);
  await page.goto(tree.url);
  await u.tap('Add the first person');
  await u.fill('Name', 'Mini');
  await u.tap('Woman', 'radio');
  await chooseFamily('Family they were born in', 'Chempakamattom family');
  await u.expectText("After you save, we'll ask how Mini is part of the Kokkad family.");
  await u.shot('11-s4-note');
  await u.tap('Save');

  await u.expectText('How is Mini part of the Kokkad family?');
  await u.expectText('Mini is from the Chempakamattom family.');
  await u.waitStatus(/^Added Mini\.$/);
  await u.shot('11-s4b-how');
  // The answers are rows, not black buttons (RULES.md 1.1).
  for (const label of ["She is someone's wife. Choose her husband", "She is someone's mother. Choose her son or daughter", "She is someone's daughter. Choose her father or mother", 'Not now. She stays in the Kokkad family. Link her later.', 'She is not in the Kokkad family. Keep her only in the Chempakamattom family']) {
    assert.notEqual(await bg(label), BLACK, `${label} is a row`);
  }
  let snap = await h.getTree(tree.key, (s) => !!byName(s, 'Mini'));
  assert.equal(byName(snap, 'Mini').joinedFamilyId, tree.familyId, 'Mini is saved first, added from Kokkad');
  assert.equal(byName(snap, 'Mini').familyId, tree.che, 'her birth family stays Chempakamattom');

  // Kokkad is empty, so there is no one to pick: the husband form opens with Kokkad preset.
  await u.tap("She is someone's wife. Choose her husband");
  await u.expectText("Mini's husband");
  await u.expectText('Add to the Kokkad family');
  assert.ok(await u.shown(page.getByRole('button', { name: 'His family: Kokkad family. Change' })), 'His family is preset to Kokkad');
  assert.equal(await u.status(), '', 'no status line on the husband form (RULES.md 6.4)');
  await u.fill('Name', 'Joy');
  await u.tap('Save');

  await u.waitStatus(/Added Joy as Mini's husband\./);
  await u.expectText('2 people');
  const r = await rows();
  assert.ok(r.some((x) => x.p === "Joy, man. Kokkad family."), JSON.stringify(r));
  assert.ok(r.some((x) => x.p === "Mini. Joy's wife."), JSON.stringify(r));
  await u.shot('11-s2-joy-mini');
  snap = await h.getTree(tree.key, (s) => !!byName(s, 'Joy'));
  const mini = byName(snap, 'Mini');
  const joy = byName(snap, 'Joy');
  assert.deepEqual(mini.spouseIds, [joy.id]);
  assert.equal(joy.familyId, tree.familyId);
  assert.ok(!mini.joinedFamilyId, 'the link cleared joinedFamilyId');

  await h.openHome(page, tree.key);
  assert.ok(await u.shown(page.getByRole('button', { name: 'Kokkad family. 2 people', exact: true })), 'home card: Kokkad 2 people');
}));

test('"Not now" puts her under "Not linked yet"; her page has the grey panel; Link opens S4b and S4c links her', T, h.guard(() => page, 'married-in-not-now', async () => {
  const tree = await kokkad(({ K }) => [{ id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1938' }]);
  await page.goto(tree.url);
  await u.tap('Add someone to this family');
  await u.fill('Name', 'Rosa');
  await u.tap('Woman', 'radio');
  await chooseFamily('Family they were born in', 'Chempakamattom family');
  await u.tap('Save');
  await u.expectText('How is Rosa part of the Kokkad family?');
  await u.tap('Not now. She stays in the Kokkad family. Link her later.');

  await u.waitStatus(/Rosa is in the Kokkad family\. Not linked yet\./);
  await u.expectText('2 people');
  await u.expectText('Tap a person to link them.');
  const r = await rows();
  const at = r.findIndex((x) => x.h === 'Not linked yet');
  assert.ok(at >= 0, JSON.stringify(r));
  assert.equal(r[at + 1].p, 'Rosa, woman. from the Chempakamattom family.');
  assert.equal(await page.getByRole('button', { name: /^Link Rosa/ }).count(), 0, 'no button on the row (RULES.md 5.2)');
  await u.shot('11-s2-not-linked');

  // Search by the family she was added from.
  await page.goto(`${h.BASE}/t/${tree.key}/search`);
  await u.fill('Search for a person', 'kokkad');
  assert.ok(await u.shown(page.getByRole('button', { name: /^Rosa, woman\. Chempakamattom family, also in the Kokkad family\.$/ })), 'search line for someone not linked');

  await page.goto(tree.url);
  await u.tapPerson('Rosa');
  await u.expectText('Rosa is not linked to anyone in the Kokkad family yet.');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Kokkad family. Not linked yet.', exact: true })), 'the second family is a row in Families');
  assert.equal(await bg('Link Rosa to the Kokkad family'), 'rgb(255, 255, 255)', 'Link is outlined (RULES.md 1.2)');
  // The outlined Link is the only button on her page: Add a relative is a row, Edit is in the top bar (RULES.md 1.1, 1.2).
  assert.equal(await bg('Add a relative of Rosa'), 'rgba(0, 0, 0, 0)', '"Add a relative" is a row, not a black button');
  const boxed = await page.evaluate(() =>
    [...document.querySelectorAll('[role=button]')]
      .filter((e) => e.getBoundingClientRect().height > 0)
      .filter((e) => { const s = getComputedStyle(e); return s.backgroundColor === 'rgb(17, 17, 17)' || parseFloat(s.borderTopWidth) >= 1; })
      .map((e) => e.getAttribute('aria-label')),
  );
  assert.deepEqual(boxed, ['Link Rosa to the Kokkad family'], 'the only black or outlined button is Link');
  await u.shot('11-s3-not-linked');
  await u.tap('Link Rosa to the Kokkad family');
  await u.expectText('How is Rosa part of the Kokkad family?');
  await u.tap("She is someone's wife. Choose her husband");

  await u.expectText("Who is Rosa's husband?");
  await u.expectText('men with no wife added');
  // The quiet add row, as on every page (code review minor 10): last, one line, no second line.
  assert.ok(await u.shown(page.getByRole('button', { name: 'Add her husband', exact: true })), 'the add row is there');
  assert.ok(
    await page.evaluate(() => {
      const rows = [...document.querySelectorAll('[role=button][aria-label]')].filter((e) => e.getBoundingClientRect().height > 0);
      const add = rows.find((e) => e.getAttribute('aria-label') === 'Add her husband');
      const ouseph = rows.find((e) => /^Ouseph[,.]/.test(e.getAttribute('aria-label')));
      return !!add && !!ouseph && ouseph.getBoundingClientRect().top < add.getBoundingClientRect().top;
    }),
    'the add row is last, under the people',
  );
  await u.shot('11-s4c-picker');
  await u.tapPerson('Ouseph');

  await u.waitStatus(/Linked Rosa as Ouseph's wife\. She is in the Kokkad family now\./);
  await u.personPage('Rosa');
  await u.expectNoText('Rosa is not linked to anyone in the Kokkad family yet.');
  const snap = await h.getTree(tree.key, (s) => byName(s, 'Rosa')?.spouseIds.length === 1);
  assert.deepEqual(byName(snap, 'Rosa').spouseIds, ['ouseph']);
  assert.ok(!byName(snap, 'Rosa').joinedFamilyId);
}));

test('S4c for a mother: pick her son; she shows one generation up as "Thomas\'s mother"', T, h.guard(() => page, 'married-in-mother', async () => {
  const tree = await kokkad(({ K }) => [
    { id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1930' },
    { id: 'thomas', calledName: 'Thomas', gender: 'm', familyId: K, birthDate: '1960', fatherId: 'ouseph' },
    { id: 'kunju', calledName: 'Kunju', gender: 'f', familyId: K, birthDate: '1934', spouseIds: ['ouseph'] },
  ]);
  // Ouseph's wife is set, so Thomas has a father and no mother.
  await page.goto(tree.url);
  await u.tap('Add someone to this family');
  await u.fill('Name', 'Leela');
  await u.tap('Woman', 'radio');
  await chooseFamily('Family they were born in', 'Chempakamattom family');
  await u.tap('Save');
  await u.tap("She is someone's mother. Choose her son or daughter");
  await u.expectText("Who is Leela's son or daughter?");
  await u.tapPerson('Thomas');
  await u.waitStatus(/Linked Leela as Thomas's mother\./);
  await u.expectText('4 people');
  const r = await rows();
  assert.ok(r.some((x) => x.p === "Leela. Thomas's mother, from the Chempakamattom family."), JSON.stringify(r));
}));

test('S5: changing the birth family away from Kokkad asks first; "Yes, keep" opens S4b', T, h.guard(() => page, 'married-in-s5', async () => {
  const tree = await kokkad(({ K }) => [{ id: 'anna', calledName: 'Anna', gender: 'f', familyId: K }]);
  await page.goto(tree.url);
  await u.tapPerson('Anna');
  await u.tap("Edit Anna's details");
  await chooseFamily('Family they were born in', 'Chempakamattom family');
  await u.tap('Save');
  await u.expectText('Is Anna still part of the Kokkad family?');
  assert.equal(await bg('Yes, keep Anna in the Kokkad family'), BLACK, 'the choice that loses nothing is black');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Close', exact: true })), 'a visible Close (RULES.md 8.4)');
  await u.shot('11-s5-sheet');
  await u.tap('Yes, keep Anna in the Kokkad family');
  await u.expectText('How is Anna part of the Kokkad family?');
  await u.waitStatus(/Saved Anna's details\./);
  await u.tap('Not now. She stays in the Kokkad family. Link her later.');
  await u.personPage('Anna');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Kokkad family. Not linked yet.', exact: true })));
  const snap = await h.getTree(tree.key, (s) => byName(s, 'Anna')?.familyId === tree.che);
  assert.equal(byName(snap, 'Anna').joinedFamilyId, tree.familyId);
}));

test('A daughter who married out: one "Children" row under the couple opens a sheet; not counted', T, h.guard(() => page, 'married-in-children', async () => {
  const tree = await kokkad(({ K, put }) => [
    { id: 'annu', calledName: 'Annu', gender: 'f', familyId: K, birthDate: '1963', spouseIds: ['saji'] },
    { id: 'saji', calledName: 'Saji', gender: 'm', familyId: put, spouseIds: ['annu'] },
    { id: 'bibin', calledName: 'Bibin', gender: 'm', familyId: put, birthDate: '1990', fatherId: 'saji', motherId: 'annu' },
    { id: 'binu', calledName: 'Binu', gender: 'm', familyId: put, birthDate: '1993', fatherId: 'saji', motherId: 'annu' },
  ]);
  await page.goto(tree.url);
  await u.expectText('2 people');
  const label = "Children: Bibin and Binu. Puthenpurakkal family. Opens Annu's children.";
  const r = (await rows()).map((x) => x.p ?? `#${x.h}`);
  assert.ok(r.indexOf(label) === r.findIndex((x) => x.startsWith('Saji.')) + 1, `Children row under the couple: ${JSON.stringify(r)}`);
  await u.shot('11-s2-children');
  await u.tap(label);
  await u.expectText("Annu's children");
  assert.ok(await u.shown(page.getByRole('button', { name: 'Close', exact: true })));
  await u.shot('11-s2-children-sheet');
  await u.tapPerson('Bibin');
  await u.personPage('Bibin');
}));

test('A real father or mother is never replaced: no daughter row with both; with one, the form adds only the other', T, h.guard(() => page, 'married-in-real-parents', async () => {
  const tree = await kokkad(({ K, che }) => [
    { id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1938' },
    { id: 'appan', calledName: 'Appan', gender: 'm', familyId: che, spouseIds: ['amma'] },
    { id: 'amma', calledName: 'Amma', gender: 'f', familyId: che, spouseIds: ['appan'] },
    { id: 'mini', calledName: 'Mini', gender: 'f', familyId: che, fatherId: 'appan', motherId: 'amma', joinedFamilyId: K },
    { id: 'lissy', calledName: 'Lissy', gender: 'f', familyId: che, fatherId: 'appan', joinedFamilyId: K },
  ]);
  await page.goto(tree.url);
  await u.tapPerson('Mini');
  await u.tap('Link Mini to the Kokkad family');
  await u.expectText('How is Mini part of the Kokkad family?');
  assert.ok(await u.shown(page.getByRole('button', { name: "She is someone's wife. Choose her husband", exact: true })));
  assert.equal(await page.getByRole('button', { name: /^She is someone's daughter/ }).count(), 0, 'no daughter row: her father and mother are real people');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Back. Not now, link her later', exact: true })), 'Back says it means "Not now"');

  // Lissy has a real father and no mother; Kokkad has no woman to choose, so the form opens at once.
  await page.goto(tree.url);
  await u.tapPerson('Lissy');
  await u.tap('Link Lissy to the Kokkad family');
  await u.tap("She is someone's daughter. Choose her mother");
  await u.expectText("Lissy's mother");
  await u.expectText("Lissy's father is already in the tree, so you are adding her mother.");
  assert.equal(await page.getByRole('radio', { name: 'Man' }).count(), 0, 'no Man or Woman choice');
  await u.fill('Name', 'Leela');
  await u.tap('Save');
  await u.waitStatus(/Added Leela as Lissy's mother\./);
  const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Leela'));
  assert.equal(byName(snap, 'Lissy').fatherId, 'appan', 'her father is kept');
  assert.equal(byName(snap, 'Lissy').motherId, byName(snap, 'Leela').id);
  assert.equal(byName(snap, 'Mini').fatherId, 'appan');
  assert.equal(byName(snap, 'Mini').motherId, 'amma');
}));

test('The duplicate panel from a family page: "Yes, it\'s the same Mini" adds no one and opens S4b', T, h.guard(() => page, 'married-in-duplicate', async () => {
  const tree = await kokkad(({ che }) => [{ id: 'mini', calledName: 'Mini', gender: 'f', familyId: che }]);
  await page.goto(tree.url);
  await u.tap('Add the first person');
  await u.fill('Name', 'Mini');
  await u.tap('Woman', 'radio');
  await u.tap('Save');
  await u.expectText('Already in the tree?');
  await u.tap("Yes, it's the same Mini");
  await u.expectText('How is Mini part of the Kokkad family?');
  await u.tap('Not now. She stays in the Kokkad family. Link her later.');
  await u.waitStatus(/Mini is in the Kokkad family\. Not linked yet\./);
  await u.expectText('1 person');
  const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Mini')?.joinedFamilyId);
  assert.equal(snap.people.filter((p) => p.calledName === 'Mini').length, 1, 'no second Mini');
}));

test('Remove: "Keep Joy" is black, "Remove Joy" is a red link last, a visible Close; his wife, born a Chempakamattom, stays in the tree and leaves the Kokkad page (joined-family bug)', T, h.guard(() => page, 'married-in-remove', async () => {
  const tree = await kokkad(({ K, che }) => [
    { id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, spouseIds: ['mini'] },
    { id: 'mini', calledName: 'Mini', gender: 'f', familyId: che, spouseIds: ['joy'] },
  ]);
  await page.goto(tree.url);
  await u.tapPerson('Joy');
  await u.openRemove('Joy');
  // Mini, born a Chempakamattom, simply stays in the tree (QA of batch 1); the save agrees: she is not kept on the Kokkad page (joined-family bug, 29 Dec 2026).
  await u.expectText("Mini stays in the tree. Removing Joy can't be undone.");
  assert.equal(await bg('Keep Joy'), BLACK, 'Keep is the black button');
  const order = await page.evaluate(() => {
    const dialog = [...document.querySelectorAll('[role=dialog]')].pop();
    return [...dialog.querySelectorAll('[role=button]')].map((b) => b.getAttribute('aria-label'));
  });
  assert.deepEqual(order, ['Close', 'Keep Joy', 'Remove Joy'], 'Close in the header, Keep, then Remove last');
  const removeColor = await u.vis(page.getByRole('button', { name: 'Remove Joy', exact: true })).evaluate((e) => [getComputedStyle(e).backgroundColor, getComputedStyle(e.querySelector('div[dir]') ?? e).textDecorationLine]);
  assert.notEqual(removeColor[0], 'rgb(147, 28, 23)', 'Remove is not a filled red button');
  await u.shot('11-remove-sheet');
  await u.tap('Close');
  await u.expectText("Edit Joy's details"); // still on the form
  await u.tap('Remove Joy from the tree');
  await u.tap('Remove Joy');
  await u.waitStatus(/Removed Joy from the tree\./);
  const r = await rows();
  assert.equal(r.findIndex((x) => x.h === 'Not linked yet'), -1, JSON.stringify(r));
  assert.ok(!r.some((x) => /^Mini\b/.test(x.p ?? '')), JSON.stringify(r));
}));

test('A family with only people added from it (not born in it) can be removed; they stay in the tree (joined-family bug)', T, h.guard(() => page, 'married-in-remove-family', async () => {
  const tree = await kokkad(({ K, che }) => [
    { id: 'joy', calledName: 'Joy', gender: 'm', familyId: K },
    { id: 'rita', calledName: 'Rita', gender: 'f', familyId: null, joinedFamilyId: che },
  ]);
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.che}`);
  await u.personRow('Rita').waitFor(); // on the page, under "Not linked yet"
  await u.tap("Edit Chempakamattom family's details");
  await u.expectNoText('You can remove the Chempakamattom family once no one is in it.');
  await u.tap('Remove the Chempakamattom family');
  await u.expectText("No one was born in it. The person not linked yet stays in the tree. Removing it can't be undone.");
  await u.tap('Remove the Chempakamattom family');
  await u.waitStatus(/Removed the Chempakamattom family\./);
  await page.goto(`${h.BASE}/t/${tree.key}/person/rita`);
  await u.personPage('Rita');
}));

test('Discard: "Keep editing" is black, "Discard" is a red link last, with a visible Close', T, h.guard(() => page, 'married-in-discard', async () => {
  const tree = await kokkad(({ K }) => [{ id: 'joy', calledName: 'Joy', gender: 'm', familyId: K }]);
  await page.goto(tree.url);
  await u.tapPerson('Joy');
  await u.tap("Edit Joy's details");
  await u.fill('Full name (if you know it)', 'Joseph');
  await u.tap('Back');
  await u.expectText('Discard your changes to Joy?');
  assert.equal(await bg('Keep editing'), BLACK);
  const order = await page.evaluate(() => {
    const dialog = [...document.querySelectorAll('[role=dialog]')].pop();
    return [...dialog.querySelectorAll('[role=button]')].map((b) => b.getAttribute('aria-label'));
  });
  assert.deepEqual(order, ['Close', 'Keep editing', 'Discard']);
  await u.tap('Discard');
  await u.personPage('Joy');
  await u.expectNoText('Joseph');
}));

test('no page or console errors', T, () => {
  assert.deepEqual(errors, []);
});

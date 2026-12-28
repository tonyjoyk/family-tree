'use strict';
/**
 * Suite 18: "Same person as…" (design/wireframes/merge-person, round 2) and the fixes from the QA of
 * a real tree (28 Dec 2026): a wife can't be linked as her husband's mother, a sister as her
 * brother's wife (A); the Remove sheet says what children lose (B); a brother's wife is not guessed as
 * a mother (C); a reopened Edit form shows no old "Saved" line (D). Seeded through the API; sample
 * names only (Parambil, Gomez). Screenshots: artifacts/local-merge-*.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const KIDS = ['Annie', 'Ben', 'Clara', 'David', 'Elsa', 'Fred', 'Gina', 'Hari'];
const personUrl = (id, extra = '') => `${h.BASE}/t/${tree.key}/person/${id}${extra}`;
const byId = (snap, id) => snap.people.find((p) => p.id === id);
const byName = (snap, name) => snap.people.filter((p) => p.calledName === name);
const dialog = () => page.getByRole('dialog').last();
const settle = async () => {
  await page.waitForTimeout(350);
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)))).catch(() => undefined);
};
const shot = async (name) => {
  await settle();
  return u.shot(`merge-${name}`);
};
/** Everything in the visible status area, as one string. */
const statusText = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role=status]')]
      .filter((e) => e.getBoundingClientRect().height > 0)
      .map((e) => e.textContent.replace(/\u00a0/g, ' ').trim())
      .join(' | '),
  );
const waitStatus = async (re) => {
  const end = Date.now() + 15_000;
  let last = '';
  while (Date.now() < end) {
    last = await statusText();
    if (re.test(last)) return last;
    await page.waitForTimeout(100);
  }
  assert.fail(`status never matched ${re}; last "${last}"`);
};
const saved = (pred) => h.getTree(tree.key, pred, 20_000);

before(async () => {
  tree = await h.createTree('Parambil', '18-merge-person');
  const P = tree.familyId;
  const G = 'gomez';
  await h.seed(tree.key, [
    { op: 'putFamily', family: { id: G, name: 'Gomez' } },
    // Paul Parambil and Lucy Paul; their daughter Rosa chechi (added later) and son Joseph Parambil.
    h.put(h.person({ id: 'paul', calledName: 'Paul Parambil', gender: 'm', familyId: P, birthDate: '1932', spouseIds: ['lucy'] })),
    h.put(h.person({ id: 'lucy', calledName: 'Lucy Paul', gender: 'f', familyId: G, birthDate: '1936', spouseIds: ['paul'] })),
    h.put(h.person({ id: 'chechi', calledName: 'Rosa chechi', gender: 'f', familyId: P, fatherId: 'paul', motherId: 'lucy' })),
    h.put(h.person({ id: 'joseph', calledName: 'Joseph Parambil', gender: 'm', familyId: P, birthDate: '1950', fatherId: 'paul', motherId: 'lucy', spouseIds: ['mary'] })),
    h.put(h.person({ id: 'mary', calledName: 'Mary Joseph', gender: 'f', familyId: G, birthDate: '1954', spouseIds: ['joseph'] })),
    // Case (a): Joseph's 8 children are linked to a "Name not added" mother from an import.
    h.put(h.person({ id: 'ph', calledName: null, gender: 'f', familyId: G, isPlaceholder: true })),
    ...KIDS.map((n, i) => h.put(h.person({ id: n.toLowerCase(), calledName: n, gender: i % 2 ? 'm' : 'f', familyId: P, birthDate: String(1976 + i), fatherId: 'joseph', motherId: 'ph' }))),
    // Ben's wife (for C) and a brother's sister (for A).
    h.put(h.person({ id: 'nina', calledName: 'Nina Ben', gender: 'f', familyId: G, birthDate: '1979', spouseIds: ['ben'] })),
    // Case (b): Rosa, imported with her husband Thomas Gomez and 3 children.
    h.put(h.person({ id: 'rosa', calledName: 'Rosa', legalName: 'Rosamma Paul', gender: 'f', familyId: G, birthDate: '1960-04-02', spouseIds: ['thomas'] })),
    h.put(h.person({ id: 'thomas', calledName: 'Thomas Gomez', gender: 'm', familyId: G, birthDate: '1958', spouseIds: ['rosa'] })),
    ...['Appu', 'Sanu', 'Sapna'].map((n, i) => h.put(h.person({ id: n.toLowerCase(), calledName: n, gender: i === 2 ? 'f' : 'm', familyId: G, birthDate: String(1985 + i), fatherId: 'thomas', motherId: 'rosa' }))),
    // Refused: Rosy, daughter of another named father.
    h.put(h.person({ id: 'peter', calledName: 'Peter Gomez', gender: 'm', familyId: G, birthDate: '1930' })),
    h.put(h.person({ id: 'rosy', calledName: 'Rosy', gender: 'f', familyId: G, birthDate: '1962', fatherId: 'peter' })),
    // Two more copies of Appu, for the Remove sheet's "Same person as someone else".
    h.put(h.person({ id: 'appu2', calledName: 'Appu', gender: 'm', familyId: G })),
    h.put(h.person({ id: 'apu', calledName: 'Apu', gender: 'm', familyId: G })),
    // An unnamed (not a placeholder) wife of Kuttan Gomez, mother of Binu; his named wife is Leela.
    h.put(h.person({ id: 'kuttan', calledName: 'Kuttan Gomez', gender: 'm', familyId: G, birthDate: '1940', spouseIds: ['leela', 'nw'] })),
    h.put(h.person({ id: 'leela', calledName: 'Leela', gender: 'f', familyId: P, birthDate: '1944', spouseIds: ['kuttan'] })),
    h.put(h.person({ id: 'nw', calledName: '', gender: 'f', familyId: G, spouseIds: ['kuttan'] })),
    h.put(h.person({ id: 'binu', calledName: 'Binu', gender: 'm', familyId: G, birthDate: '1970', fatherId: 'kuttan', motherId: 'nw' })),
  ]);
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

test('A: a wife typed as her husband\'s mother can\'t be picked; the sheet says why', T, h.guard(() => page, 'merge-A-wife', async () => {
  await page.goto(personUrl('joseph'));
  await u.personPage('Joseph Parambil');
  // His mother is in the tree; a second mother comes from "Add a relative".
  await u.tap('Add a relative of Joseph Parambil');
  await u.tap("Mother. Joseph Parambil's mother");
  await u.fill("Joseph Parambil's mother. Type a name", 'Mary');
  const row = u.vis(page.getByRole('button', { name: /^Mary Joseph, Joseph Parambil's wife\. Can't be linked\.$/ }));
  await row.waitFor({ timeout: 15_000 });
  await row.click();
  await u.expectText("Mary Joseph can't be Joseph Parambil's mother");
  await u.expectText("Mary Joseph is Joseph Parambil's wife.");
  await shot('refused-wife-as-mother');
  await u.tap('Choose someone else');
  const snap = await saved();
  assert.deepEqual(byId(snap, 'joseph').extraMotherIds ?? [], []);
}));

test('A: a sister typed as her brother\'s wife can\'t be picked', T, h.guard(() => page, 'merge-A-sister', async () => {
  await page.goto(personUrl('clara'));
  await u.personPage('Clara');
  await u.tap("Add Clara's husband");
  await u.fill("Clara's husband. Type a name", 'David');
  await u.vis(page.getByRole('button', { name: /^David, Clara's brother\. Can't be linked\.$/ })).click();
  await u.expectText("David is Clara's brother.");
  await shot('refused-sister-as-wife');
  await u.tap('Choose someone else');
}));

test('C: for a mother, a brother\'s wife is never a guess', T, h.guard(() => page, 'merge-C', async () => {
  await page.goto(personUrl('annie'));
  await u.personPage('Annie');
  await u.tap("Add Annie's mother");
  await u.expectText('Is it one of these?');
  assert.ok(await u.shown(u.personRow('Mary Joseph')), 'her father\'s wife is the guess');
  assert.equal(await page.getByRole('button', { name: /^Nina Ben/ }).filter({ visible: true }).count(), 0, "Ben's wife is not a guess");
  await page.goBack();
}));

test('B: the Remove sheet says what the children lose', T, h.guard(() => page, 'merge-B', async () => {
  await page.goto(personUrl('thomas'));
  await u.personPage('Thomas Gomez');
  await u.openRemove('Thomas Gomez');
  await u.expectText("Appu and 2 others will have no father. Removing Thomas Gomez can't be undone.");
  await shot('remove-says-what-children-lose');
  await u.tap('Keep Thomas Gomez');
}));

test('D: a reopened Edit form shows no old "Saved" line', T, h.guard(() => page, 'merge-D', async () => {
  await page.goto(personUrl('hari'));
  await u.personPage('Hari');
  await u.tap("Edit Hari's details");
  await u.fill('Full name (if you know it)', 'Hari Joseph');
  await u.tap('Save');
  await u.personPage('Hari');
  await waitStatus(/Saved Hari's details\./);
  await u.tap("Edit Hari's details");
  await u.expectText("Edit Hari's details");
  assert.doesNotMatch(await statusText(), /Saved/);
  await page.goBack();
}));

test('case (a): the "Name not added" wife shows on his page; "Yes, she is Mary Joseph" fills it for all 8, with one Undo', T, h.guard(() => page, 'merge-a', async () => {
  await page.goto(personUrl('joseph'));
  await u.personPage('Joseph Parambil');
  // Let the last test's "Saved" line run out, so the picture shows this page only.
  for (let i = 0; i < 60 && (await statusText()); i++) await page.waitForTimeout(250);
  const row = u.vis(page.getByRole('button', { name: 'Name not added. Mother of Annie and 7 others. Add her name.' }));
  await row.scrollIntoViewIfNeeded();
  await shot('a-name-not-added-row');
  await row.click();
  await u.expectText('Already in the tree?');
  await u.expectText("Annie's mother");
  await shot('a-add-the-name-panel');
  await u.tap('Yes, she is Mary Joseph');
  await u.personPage('Joseph Parambil');
  await waitStatus(/Mary Joseph is now mother to Annie and 7 others\./);
  assert.equal(await page.getByRole('button', { name: /^Name not added\./ }).filter({ visible: true }).count(), 0, 'the unnamed row is gone');
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('a-result');
  let snap = await saved((s) => !byId(s, 'ph'));
  for (const n of KIDS) assert.equal(byId(snap, n.toLowerCase()).motherId, 'mary', n);
  await u.tap('Undo making Mary Joseph mother to Annie and 7 others');
  await waitStatus(/Undone\. Mary Joseph is not mother to Annie and 7 others now\./);
  snap = await saved((s) => byId(s, 'annie').motherId !== 'mary');
  const mothers = new Set(KIDS.map((n) => byId(snap, n.toLowerCase()).motherId));
  assert.equal(mothers.size, 1, 'one "Name not added" mother again');
  assert.equal(snap.people.find((p) => p.id === [...mothers][0]).isPlaceholder, true);
}));

test('case (b): Edit form row, pick screen, confirm, result with Undo', T, h.guard(() => page, 'merge-b', async () => {
  await page.goto(personUrl('chechi'));
  await u.personPage('Rosa chechi');
  await u.tap("Edit Rosa chechi's details");
  const row = u.vis(page.getByRole('button', { name: 'Rosa chechi is the same person as someone else in the tree. Choose who.' }));
  await row.scrollIntoViewIfNeeded();
  await u.expectText('In the tree twice?');
  await shot('b-edit-form-row');
  await row.click();
  await u.expectText('Same person as Rosa chechi');
  await u.expectText('Is it one of these?');
  // Rosy has a different named father: never a guess.
  assert.equal(await page.getByRole('button', { name: /^Rosy/ }).filter({ visible: true }).count(), 0);
  await shot('b-pick');
  await u.tapPerson('Rosa');
  await u.expectText('Make Rosa chechi and Rosa one person?');
  await u.expectText("Rosa's husband and 3 children move to Rosa chechi.");
  await shot('b-confirm');
  // Close (or "Keep both") changes nothing.
  await u.tap('Keep Rosa chechi and Rosa as two people');
  await u.tapPerson('Rosa');
  await u.tap('Make one person: keep Rosa chechi, remove Rosa');
  await u.personPage('Rosa chechi');
  await waitStatus(/Rosa chechi and Rosa are one person now\./);
  await shot('b-result');
  let snap = await saved((s) => !byId(s, 'rosa'));
  for (const id of ['appu', 'sanu', 'sapna']) assert.equal(byId(snap, id).motherId, 'chechi', id);
  assert.deepEqual(byId(snap, 'thomas').spouseIds, ['chechi']);
  assert.equal(byId(snap, 'chechi').legalName, 'Rosamma Paul', 'empty details are filled from the copy');
  assert.equal(byId(snap, 'chechi').calledName, 'Rosa chechi', 'never overwritten');
  await u.tap('Undo making Rosa chechi and Rosa one person');
  await waitStatus(/Undone\. Rosa chechi and Rosa are two people again\./);
  await shot('b-undone');
  snap = await saved((s) => byName(s, 'Rosa').length === 1);
  const rosa = byName(snap, 'Rosa')[0];
  for (const id of ['appu', 'sanu', 'sapna']) assert.equal(byId(snap, id).motherId, rosa.id, id);
  assert.equal(byId(snap, 'chechi').legalName ?? null, null);
}));

test('case (b) at 200% text: the confirm sheet rows lose their avatars and the sheet scrolls', T, h.guard(() => page, 'merge-200', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/find?anchor=chechi&relation=same&textScale=2`);
  await u.expectText('Is it one of these?');
  await u.tapPerson('Rosa');
  await u.expectText('Keep both');
  const avatars = await dialog().locator('[aria-hidden]').evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width >= 40).length);
  assert.equal(avatars, 0, 'no avatars in the sheet at 200%');
  assert.deepEqual(await h.sideways(page), []);
  await shot('b-confirm-200');
  await u.tap('Keep Rosa chechi and Rosa as two people');
  await page.goto(personUrl('chechi', '?textScale=1'));
  await u.personPage('Rosa chechi');
}));

test('refused: typed, a loop and different fathers open the refused sheet', T, h.guard(() => page, 'merge-refused', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/find?anchor=chechi&relation=same`);
  await u.fill('Same person as Rosa chechi. Type a name', 'Lu');
  await u.expectText("Rosa chechi's mother");
  await shot('refused-row');
  await u.tapPerson('Lucy Paul');
  await u.expectText("Lucy Paul and Rosa chechi can't be one person");
  await u.expectText("Lucy Paul is Rosa chechi's mother.");
  assert.ok(await u.shown(u.vis(page.getByRole('button', { name: "Open Lucy Paul's page", exact: true }))));
  await shot('refused-loop');
  await u.tap('Choose someone else');
  await u.fill('Same person as Rosa chechi. Type a name', 'Rosy');
  await u.tapPerson('Rosy');
  await u.expectText('They have different fathers.');
  assert.ok(await u.shown(u.vis(page.getByRole('button', { name: "Edit Rosy's details", exact: true }))));
  await shot('refused-fathers');
  await u.tap('Choose someone else');
}));

test('Remove sheet, one guess: "Same person as Rosa chechi" first; it lands on Rosa chechi with Undo', T, h.guard(() => page, 'merge-remove-one', async () => {
  // Only one likely copy now: Rosy (another Rosa, with no father in common) leaves the tree.
  await h.seed(tree.key, [{ op: 'deletePerson', id: 'rosy' }]);
  const snap0 = await saved((s) => !byId(s, 'rosy'));
  const rosaId = byName(snap0, 'Rosa')[0].id;
  await page.goto(personUrl(rosaId));
  await u.personPage('Rosa');
  await u.openRemove('Rosa');
  await u.expectText('Remove Rosa from the tree?');
  const order = await dialog().getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.textContent.trim()));
  assert.deepEqual(order.filter((x) => x !== 'Close'), ['Same person as Rosa chechi', 'Keep Rosa', 'Remove Rosa']);
  await shot('remove-one-guess');
  await u.tap('Same person as Rosa chechi');
  await u.expectText('Make Rosa chechi and Rosa one person?');
  await u.tap('Make one person: keep Rosa chechi, remove Rosa');
  await u.personPage('Rosa chechi');
  await waitStatus(/Rosa chechi and Rosa are one person now\./);
  const snap = await saved((s) => !byId(s, rosaId));
  assert.equal(byId(snap, 'appu').motherId, 'chechi');
  // Back goes to where the flow started from, never to the removed Rosa's page.
  await page.goBack();
  await page.waitForTimeout(500);
  assert.doesNotMatch(page.url(), new RegExp(rosaId));
}));

test('Remove sheet, several guesses: "Same person as someone else" opens the pick screen, the picked one kept', T, h.guard(() => page, 'merge-remove-several', async () => {
  await page.goto(personUrl('appu2'));
  await u.personPage('Appu');
  await u.openRemove('Appu');
  await u.expectText('Same person as someone else');
  await shot('remove-several');
  await u.tap('Same person as someone else');
  await u.expectText('Same person as Appu');
  await shot('remove-several-pick');
  await page.getByRole('button', { name: /^Appu, .*Thomas Gomez's son/ }).filter({ visible: true }).first().click();
  await u.expectText('Make Appu and Appu one person?');
  await u.tap('Make one person: keep Appu, remove Appu');
  await waitStatus(/Appu and Appu are one person now\./);
  const snap = await saved((s) => !byId(s, 'appu2'));
  assert.ok(byId(snap, 'appu'), 'the picked Appu is kept');
}));

test('Remove sheet, unnamed wife with one likely person: "She is Leela" acts at once, with Undo', T, h.guard(() => page, 'merge-remove-unnamed', async () => {
  await page.goto(personUrl('nw'));
  await u.tap("Edit this person's details");
  await u.tap('Remove this person from the tree');
  await u.expectText('She is Leela');
  // UX audit B1: the sheet says what the children lose, even with no name.
  await u.expectText("Binu will have no mother. This can't be undone.");
  await shot('remove-unnamed');
  await u.tap('She is Leela');
  await u.personPage('Leela');
  await waitStatus(/Leela is now Binu's mother\./);
  const snap = await saved((s) => !byId(s, 'nw'));
  assert.equal(byId(snap, 'binu').motherId, 'leela');
  assert.deepEqual(byId(snap, 'kuttan').spouseIds, ['leela']);
  assert.deepEqual(errors, []);
}));

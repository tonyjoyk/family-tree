'use strict';
/**
 * Suite 14: remove a wrong link without removing the person (design/wireframes/remove-link, option
 * A). The Edit form lists the person's links under "Linked to"; "Remove link" opens one safe-first
 * sheet; a father is removed from every child who has him in one save; the form stays open with the
 * result line and Undo; one Undo takes it all back. Seeded through the API; sample names only.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const byId = (snap, id) => snap.people.find((p) => p.id === id);
const button = (name) => u.vis(page.getByRole('button', { name, exact: true }));
const personUrl = (id, extra = '') => `${h.BASE}/t/${tree.key}/person/${id}${extra}`;
const KIDS = ['tony', 'tina', 'biju', 'anu', 'rosy'];
/** The visible status area, as one string. */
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
/** Open someone's Edit form from their page. */
async function openEdit(id, name, extra = '') {
  await page.goto(personUrl(id, extra));
  await u.personPage(name);
  await u.tap(`Edit ${name}'s details`);
  await u.expectText('Linked to');
}
/** The "Linked to" section in view (Save sticks to the foot while the form scrolls). */
const toSection = () => page.getByText('Linked to', { exact: true }).last().scrollIntoViewIfNeeded();
const dialog = () => page.getByRole('dialog').last();
/** Let a sheet finish fading in or out before a screenshot. */
const settle = async (p = page) => {
  await p.waitForTimeout(350);
  await p.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)))).catch(() => undefined);
};
/** No sheet left on screen. */
const sheetGone = (p = page) => p.waitForFunction(() => ![...document.querySelectorAll('[role=dialog]')].some((e) => e.getBoundingClientRect().height > 0));

before(async () => {
  tree = await h.createTree('Kokkad', '14-remove-link');
  const K = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'paulose', calledName: 'Paulose', gender: 'm', familyId: K, birthDate: '1938' })),
    h.put(h.person({ id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1964', fatherId: 'paulose' })),
    h.put(h.person({ id: 'mini', calledName: 'Mini', gender: 'f', familyId: K, birthDate: '1967', spouseIds: ['joy'] })),
    ...KIDS.map((id, i) => h.put(h.person({ id, calledName: id[0].toUpperCase() + id.slice(1), gender: i % 2 ? 'f' : 'm', familyId: K, birthDate: String(1988 + 2 * i), fatherId: 'joy', motherId: 'mini' }))),
    h.put(h.person({ id: 'rosamma', calledName: 'Rosamma', gender: 'f', familyId: null, birthDate: '1990', spouseIds: ['tony'] })),
    // A brother through a father whose name is not added.
    h.put(h.person({ id: 'ph', calledName: null, gender: 'm', familyId: K, isPlaceholder: true })),
    h.put(h.person({ id: 'varghese', calledName: 'Varghese', gender: 'm', familyId: K, birthDate: '1970', fatherId: 'ph' })),
    h.put(h.person({ id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1972', fatherId: 'ph' })),
    // A father of one, for the unsaved-changes test.
    h.put(h.person({ id: 'sam', calledName: 'Sam', gender: 'm', familyId: K, birthDate: '1950' })),
    h.put(h.person({ id: 'lissy', calledName: 'Lissy', gender: 'f', familyId: K, birthDate: '1975', fatherId: 'sam' })),
  ]);
  await h.getTree(tree.key, (s) => s.people.length >= 14);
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

test("Joy's form: Linked to lists father, wife and the children as one row; the person page gets no new controls", T, h.guard(() => page, 'rl-section', async () => {
  await page.goto(personUrl('joy'));
  await u.personPage('Joy');
  assert.equal(await page.getByText('Remove link', { exact: true }).count(), 0, 'nothing new on the person page');
  await u.tap("Edit Joy's details");
  await toSection();
  for (const label of ["Remove Paulose as Joy's father", "Remove Mini as Joy's wife", 'Remove Joy as father of Tony, Tina and 3 more']) {
    assert.ok(await u.shown(button(label)), label);
  }
  await u.expectText('Tony, Tina and 3 more');
  await u.expectText('Children · 5');
  // Joy has no brothers or sisters: no hint.
  await u.expectNoText('Wrong brother or sister? Remove the father or mother they share.');
  // Linked to sits between Save and the red Remove, in reading order too.
  const order = await page.evaluate(() => {
    const all = [...document.querySelectorAll('[role=button],[role=heading],div[dir]')].filter((e) => e.getBoundingClientRect().height > 0);
    const at = (re) => all.findIndex((e) => re.test(e.getAttribute('aria-label') || e.textContent));
    return [at(/^Save$/), at(/^Linked to$/), at(/^Remove Joy from the tree$/)];
  });
  assert.ok(order[0] >= 0 && order[0] < order[1] && order[1] < order[2], JSON.stringify(order));
  assert.deepEqual(await h.smallTargets(page), []);
  await u.shot('14-linked-to');
  assert.deepEqual(errors, []);
}));

test('Father of five: one sheet, one save, every child; the form stays open with Undo; one Undo puts all five back', T, h.guard(() => page, 'rl-five', async () => {
  await openEdit('joy', 'Joy');
  await toSection();
  await button('Remove Joy as father of Tony, Tina and 3 more').click();
  const d = dialog();
  await d.getByText('Remove Joy as father?').waitFor();
  await d.getByText("He'll be removed from Tony and 4 others. No one is deleted.").waitFor();
  // Keep first in black, the red remove last.
  const labels = await d.getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  assert.deepEqual(labels.slice(-2), ['Keep Joy', 'Remove as father']);
  await settle();
  await u.shot('14-sheet-father-of-five');
  await d.getByRole('button', { name: 'Remove as father', exact: true }).click();
  await waitStatus(/Joy is no longer father to Tony and 4 others\.\s*Undo/);
  // Still on the form; the children row left the list; Mini stays his wife (audit S4).
  await u.expectText("Edit Joy's details");
  assert.equal(await button('Remove Joy as father of Tony, Tina and 3 more').count(), 0);
  assert.ok(await u.shown(button("Remove Mini as Joy's wife")));
  await sheetGone();
  await toSection();
  await settle();
  await u.shot('14-after-father-of-five');
  let snap = await h.getTree(tree.key, (s) => KIDS.every((id) => !byId(s, id).fatherId));
  for (const id of KIDS) assert.equal(byId(snap, id).fatherId ?? null, null, `${id} has no father`);
  assert.equal(snap.people.length, 14, 'no one is deleted');
  assert.deepEqual(byId(snap, 'mini').spouseIds, ['joy']);

  await button('Undo removing Joy as father to Tony and 4 others').click();
  await waitStatus(/Undone\. Joy is father to Tony and 4 others again\./);
  await settle();
  await u.shot('14-after-undo');
  snap = await h.getTree(tree.key, (s) => KIDS.every((id) => byId(s, id).fatherId === 'joy'));
  for (const id of KIDS) assert.equal(byId(snap, id).fatherId, 'joy', `${id} has Joy back`);
  assert.ok(await u.shown(button('Remove Joy as father of Tony, Tina and 3 more')), 'the row is back');
  assert.deepEqual(errors, []);
}));

test("From a child's form: the same sheet, with this child first; Keep changes nothing; the hint shows", T, h.guard(() => page, 'rl-child', async () => {
  await openEdit('tina', 'Tina');
  await toSection();
  await u.expectText('Wrong brother or sister? Remove the father or mother they share.');
  await button("Remove Joy as Tina's father").click();
  const d = dialog();
  await d.getByText('Remove Joy as father?').waitFor();
  await d.getByText("He'll be removed from Tina and 4 others. No one is deleted.").waitFor();
  await d.getByRole('button', { name: 'Keep Joy', exact: true }).click();
  await page.waitForTimeout(300);
  assert.ok(await u.shown(button("Remove Joy as Tina's father")), 'still linked');
  assert.doesNotMatch(await statusText(), /no longer/);
  const snap = await h.getTree(tree.key);
  assert.equal(byId(snap, 'tina').fatherId, 'joy');
  assert.deepEqual(errors, []);
}));

test('Wife: removed on both; children keep both parents; she stays in the tree', T, h.guard(() => page, 'rl-wife', async () => {
  await openEdit('tony', 'Tony');
  await toSection();
  await button("Remove Rosamma as Tony's wife").click();
  const d = dialog();
  await d.getByText("Remove Rosamma as Tony's wife?").waitFor();
  await d.getByText('No one is deleted.').waitFor();
  await settle();
  await u.shot('14-sheet-wife');
  await d.getByRole('button', { name: 'Remove as wife', exact: true }).click();
  await waitStatus(/Rosamma is no longer Tony's wife\.\s*Undo/);
  await sheetGone();
  await settle();
  await u.shot('14-after-wife');
  const snap = await h.getTree(tree.key, (s) => byId(s, 'tony').spouseIds.length === 0);
  assert.deepEqual(byId(snap, 'tony').spouseIds, []);
  assert.deepEqual(byId(snap, 'rosamma').spouseIds, []);
  assert.ok(byId(snap, 'rosamma'), 'Rosamma stays in the tree');
  assert.equal(byId(snap, 'tony').fatherId, 'joy');
  assert.equal(byId(snap, 'tony').motherId, 'mini');
  assert.deepEqual(errors, []);
}));

test('Brother through a father with no name: only this person\'s link goes; the unnamed father stays for Ouseph', T, h.guard(() => page, 'rl-unnamed', async () => {
  await openEdit('varghese', 'Varghese');
  await toSection();
  await u.expectText("Brother · father's name not added");
  await settle();
  await u.shot('14-row-unnamed-father');
  await button("Remove Varghese as Ouseph's brother").click();
  const d = dialog();
  await d.getByText("Remove Varghese as Ouseph's brother?").waitFor();
  await d.getByText('No one is deleted.').waitFor();
  const labels = await d.getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
  assert.deepEqual(labels.slice(-2), ['Keep as brother', 'Remove as brother']);
  await settle();
  await u.shot('14-sheet-unnamed-father');
  await d.getByRole('button', { name: 'Remove as brother', exact: true }).click();
  await waitStatus(/Varghese is no longer Ouseph's brother\.\s*Undo/);
  // No links left: the section goes.
  await sheetGone();
  await u.expectNoText('Linked to');
  await settle();
  await u.shot('14-after-unnamed-father');
  const snap = await h.getTree(tree.key, (s) => !byId(s, 'varghese').fatherId);
  assert.equal(byId(snap, 'varghese').fatherId ?? null, null);
  assert.equal(byId(snap, 'ouseph').fatherId, 'ph');
  assert.ok(byId(snap, 'ph'), 'the unnamed father stays');
  assert.deepEqual(errors, []);
}));

test('Unsaved changes: the removal saves on its own, the typed field stays, and Save later never puts the link back', T, h.guard(() => page, 'rl-unsaved', async () => {
  await openEdit('lissy', 'Lissy');
  await u.fill('Full name (if you know it)', 'Lissy Kokkad');
  await toSection();
  await button("Remove Sam as Lissy's father").click();
  const d = dialog();
  await d.getByText("Remove Sam as Lissy's father?").waitFor();
  await d.getByText('No one is deleted.').waitFor();
  await d.getByRole('button', { name: 'Remove as father', exact: true }).click();
  await waitStatus(/Sam is no longer Lissy's father\.\s*Undo/);
  const full = u.vis(page.getByLabel('Full name (if you know it)', { exact: true }));
  assert.equal(await full.inputValue(), 'Lissy Kokkad', 'the typed name stays');
  await sheetGone();
  await full.scrollIntoViewIfNeeded();
  await settle();
  await u.shot('14-unsaved-after-remove');
  let snap = await h.getTree(tree.key, (s) => !byId(s, 'lissy').fatherId);
  assert.equal(byId(snap, 'lissy').fatherId ?? null, null);
  assert.equal(byId(snap, 'lissy').legalName ?? null, null, 'the typed field was not saved with the removal');
  await u.tap('Save');
  await u.personPage('Lissy');
  await waitStatus(/Saved Lissy's details\./);
  snap = await h.getTree(tree.key, (s) => byId(s, 'lissy').legalName === 'Lissy Kokkad');
  assert.equal(byId(snap, 'lissy').legalName, 'Lissy Kokkad');
  assert.equal(byId(snap, 'lissy').fatherId ?? null, null, 'Save did not put Sam back');
  assert.deepEqual(errors, []);
}));

test('320 wide at 200% text: rows wrap, "Remove link" stays 48 tall, nothing sideways; the sheet scrolls with Keep first', T, h.guard(() => page, 'rl-small', async () => {
  const small = await h.phone(browser, { viewport: { width: 320, height: 640 } });
  const p = await small.newPage();
  const errs = h.watch(p, [/Failed to load resource/]);
  const v = h.ui(p);
  try {
    await p.goto(personUrl('joy', '?textScale=2'));
    await v.personPage('Joy');
    await v.tap("Edit Joy's details");
    await p.getByText('Linked to', { exact: true }).last().scrollIntoViewIfNeeded();
    assert.deepEqual(await h.sideways(p), []);
    assert.deepEqual(await h.smallTargets(p), []);
    // "Remove link" drops under the name: below the name's top, not beside it.
    const wrapped = await p.evaluate(() => {
      const b = [...document.querySelectorAll('[role=button]')].find((e) => e.getAttribute('aria-label') === "Remove Mini as Joy's wife");
      const row = b.parentElement;
      const name = [...row.querySelectorAll('div[dir]')].find((e) => e.textContent === 'Mini');
      return b.getBoundingClientRect().top >= name.getBoundingClientRect().bottom - 1;
    });
    assert.ok(wrapped, '"Remove link" sits under the name');
    await p.screenshot({ path: require('node:path').join(__dirname, 'artifacts', 'local-14-section-320-200.png') });
    // The long children row wraps; its "Remove link" stays whole under it.
    await v.vis(p.getByRole('button', { name: 'Remove Joy as father of Tony, Tina and 3 more', exact: true })).scrollIntoViewIfNeeded();
    assert.deepEqual(await h.sideways(p), []);
    await p.screenshot({ path: require('node:path').join(__dirname, 'artifacts', 'local-14-children-row-320-200.png') });
    await v.vis(p.getByRole('button', { name: 'Remove Joy as father of Tony, Tina and 3 more', exact: true })).click();
    const d = p.getByRole('dialog').last();
    await d.getByText('Remove Joy as father?').waitFor();
    assert.deepEqual(await h.sideways(p), []);
    const labels = await d.getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    assert.deepEqual(labels.slice(-2), ['Keep Joy', 'Remove as father']);
    await settle(p);
    await p.screenshot({ path: require('node:path').join(__dirname, 'artifacts', 'local-14-sheet-320-200.png') });
    await d.getByRole('button', { name: 'Keep Joy', exact: true }).click();
    assert.deepEqual(errs, []);
  } finally {
    await small.close();
  }
}));

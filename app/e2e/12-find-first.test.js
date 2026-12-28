'use strict';
/**
 * Suite 12: search first when adding a relative (plan-search-first-adding.md). Every add row opens
 * the find screen: guesses with a reason, the whole tree as you type (close spellings too), people
 * who can't be linked say why, a tap links at once and goes back with Undo on the status line, and
 * "Add a new person" carries the typed name to the form. Seeded through the API; sample names only.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const byId = (snap, id) => snap.people.find((p) => p.id === id);
const byName = (snap, name) => snap.people.find((p) => p.calledName === name);
const button = (name) => u.vis(page.getByRole('button', { name, exact: true }));
const personUrl = (id, extra = '') => `${h.BASE}/t/${tree.key}/person/${id}${extra}`;
const familyUrl = () => `${h.BASE}/t/${tree.key}/family/${tree.familyId}`;
/** The visible status area, as one string (the Undo line, then any warning under it). */
const statusText = () =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role=status]')]
      .filter((e) => e.getBoundingClientRect().height > 0)
      .map((e) => e.textContent.replace(/\u00a0/g, ' ').trim())
      .join(' | '),
  );

before(async () => {
  tree = await h.createTree('Kokkad', '12-find-first');
  const K = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1938' })),
    h.put(h.person({ id: 'mariakutty', calledName: 'Mariakutty', gender: 'f', familyId: K, birthDate: '1942', spouseIds: ['ouseph'] })),
    h.put(h.person({ id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1964', fatherId: 'ouseph', motherId: 'mariakutty' })),
    h.put(h.person({ id: 'mini', calledName: 'Mini', gender: 'f', familyId: K, birthDate: '1967', spouseIds: ['joy'] })),
    h.put(h.person({ id: 'thomas', calledName: 'Thomas', gender: 'm', familyId: K, birthDate: '1990', fatherId: 'joy', motherId: 'mini' })),
    h.put(h.person({ id: 'tina', calledName: 'Tina', gender: 'f', familyId: K, birthDate: '1993', fatherId: 'joy', motherId: 'mini' })),
    h.put(h.person({ id: 'jojy', calledName: 'Jojy', gender: 'm', familyId: K, birthDate: '1966' })),
    h.put(h.person({ id: 'kiran', calledName: 'Kiran', gender: 'm', familyId: K, birthDate: '1999' })),
    h.put(h.person({ id: 'annie', calledName: 'Annie', gender: 'f', familyId: K, birthDate: '1968' })),
  ]);
  await h.getTree(tree.key, (s) => s.people.length >= 9);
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

test('From a person page: guesses with a reason, a close spelling, an unlinkable person explained, then a tap links Jojy with Undo', T, h.guard(() => page, 'find-person', async () => {
  await page.goto(personUrl('joy'));
  await u.personPage('Joy');
  // "Add a relative" sits under the details, before the first group (audit B-req 28).
  const order = (await u.outline()).map((x) => x.h ?? x.p.split(/[.,]/)[0]);
  assert.ok(order.indexOf('Add a relative of Joy') >= 0 && order.indexOf('Add a relative of Joy') < order.indexOf('Parents'), JSON.stringify(order));
  await u.tap('Add a brother or sister of Joy');
  await u.expectText("Add to Joy's family");
  await u.expectText("Joy's brother or sister");
  await u.expectText('Is it one of these?');
  const jojy = "Jojy, man, Kokkad family, not linked yet. Links Jojy as Joy's brother.";
  assert.ok(await u.shown(page.getByRole('button', { name: jojy, exact: true })), 'Jojy is guessed, with his reason');
  // The field has focus at normal text size, so typing needs no tap.
  const field = u.vis(page.getByLabel("Joy's brother or sister. Type a name", { exact: true }));
  // A name gets a capital at the start of each word from the keyboard's own Shift; nothing typed is rewritten.
  assert.equal(await field.getAttribute('autocapitalize'), 'words');
  assert.ok(await field.evaluate((e) => document.activeElement === e), 'the name field has focus');
  // One announcement when the list settles.
  await page.waitForFunction(() => [...document.querySelectorAll('[aria-live=polite]')].some((e) => /2 people it could be\. Jojy first\./.test(e.textContent)), null, { timeout: 5000 });
  await u.shot('12-find-guesses');

  // Close spelling: "Joji" finds Jojy in the whole tree.
  await field.fill('Joji');
  await u.expectText('In the tree');
  assert.ok(await u.shown(page.getByRole('button', { name: jojy, exact: true })), '"Joji" finds Jojy');
  assert.ok(await u.shown(button('Add a new person as Joy\'s brother or sister')), 'the add row is there');
  await u.expectText('New person: "Joji"');

  // Thomas is Joy's son: shown, no chevron, and a tap explains instead of linking.
  await field.fill('Thomas');
  const thomas = page.getByRole('button', { name: /^Thomas, .*Can't be linked\.$/ });
  assert.ok(await u.shown(thomas), 'Thomas is listed as someone who cannot be linked');
  await u.vis(thomas).click();
  await u.expectText("Thomas can't be Joy's brother");
  await u.expectText("Thomas is Joy's son.");
  assert.ok(await u.shown(button("Open Thomas's page")), 'the sheet offers his page');
  await u.shot('12-find-cant-link');
  await u.tap('Choose someone else');
  await u.expectText("Joy's brother or sister");

  // Nobody by that name: one sentence and an outlined button.
  await field.fill('Saji');
  await u.expectText('No one called "Saji" yet.');
  assert.ok(await u.shown(button("Add Saji as a new person, as Joy's brother or sister")));

  // Pick the guess.
  await field.fill('');
  await u.vis(page.getByRole('button', { name: jojy, exact: true })).click();
  await u.personPage('Joy');
  await u.expectText("Linked Jojy as Joy's brother.");
  const undo = button("Undo linking Jojy as Joy's brother");
  const box = await undo.boundingBox();
  assert.ok(box.height >= 47.5 && box.width >= 47.5, `Undo is a 48px target: ${JSON.stringify(box)}`);
  assert.ok(await u.shown(page.getByRole('button', { name: /^Jojy\. / })), "Jojy is on Joy's page");
  await u.shot('12-linked-undo');
  const snap = await h.getTree(tree.key, (s) => byId(s, 'jojy').fatherId === 'ouseph');
  assert.equal(byId(snap, 'jojy').motherId, 'mariakutty', 'Jojy gets both of Joy\'s parents');
}));

test('Undo puts it back and says so; the line has no timer', T, h.guard(() => page, 'find-undo', async () => {
  await page.waitForTimeout(6000); // longer than a plain result line stays
  assert.ok(await u.shown(button("Undo linking Jojy as Joy's brother"), 1000), 'Undo is still there');
  await u.tap("Undo linking Jojy as Joy's brother");
  await u.expectText("Undone. Jojy is not Joy's brother now.");
  assert.equal(await page.getByRole('button', { name: /^Undo linking/ }).filter({ visible: true }).count(), 0, 'Undo is gone after use');
  const snap = await h.getTree(tree.key, (s) => !byId(s, 'jojy').fatherId);
  assert.equal(byId(snap, 'jojy').motherId ?? null, null);
  assert.equal(await page.getByRole('button', { name: /^Jojy\. / }).filter({ visible: true }).count(), 0, "Jojy is off Joy's page");
}));

test('From the family page: no hint under ELDEST FIRST, quiet rows for the top line, and a tap links Jojy as Ouseph\'s son; leaving the page clears Undo', T, h.guard(() => page, 'find-family', async () => {
  await page.goto(familyUrl());
  await u.expectText('Eldest first');
  await u.expectNoText('Tap a person to add their relatives.');
  const o = (await u.outline()).filter((x) => x.p).map((x) => x.p.split(/[.,]/)[0]);
  assert.ok(o.indexOf("Add Ouseph's father or mother") >= 0 && o.indexOf("Add Ouseph's father or mother") < o.indexOf('Ouseph'), JSON.stringify(o));
  assert.ok(o.indexOf('Add a child of Ouseph') > o.indexOf('Tina'), JSON.stringify(o));
  assert.ok(o.includes('Add someone to this family'), JSON.stringify(o));
  // No black button on the family page any more (RULES.md 1.1).
  const black = await page.evaluate(() =>
    [...document.querySelectorAll('[role=button]')].filter((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).backgroundColor === 'rgb(17, 17, 17)').map((e) => e.getAttribute('aria-label')),
  );
  assert.deepEqual(black, [], 'no black button');
  await u.shot('12-family-rows');
  await u.tap('Add a child of Ouseph');
  await u.expectText("Ouseph's son or daughter");
  await u.vis(page.getByRole('button', { name: /^Jojy, .*Links Jojy as Ouseph's son\.$/ })).click();
  await u.expectText('Eldest first');
  await u.expectText("Linked Jojy as Ouseph's son.");
  assert.ok(await u.shown(button("Undo linking Jojy as Ouseph's son")));
  const snap = await h.getTree(tree.key, (s) => byId(s, 'jojy').fatherId === 'ouseph');
  assert.equal(byId(snap, 'jojy').motherId, 'mariakutty', "his mother is Ouseph's wife");
  // Leaving the page clears its Undo line.
  await u.tapPerson('Joy');
  await u.personPage('Joy');
  await page.goBack();
  await u.expectText('Eldest first');
  assert.equal(await page.getByRole('button', { name: /^Undo linking/ }).filter({ visible: true }).count(), 0, 'Undo cleared on leaving');
}));

test('"Add a new person" carries the typed name; the form says what they will be and skips the duplicate panel for that name', T, h.guard(() => page, 'find-new', async () => {
  await page.goto(personUrl('joy'));
  await u.personPage('Joy');
  await u.tap('Add a brother or sister of Joy');
  const field = u.vis(page.getByLabel("Joy's brother or sister. Type a name", { exact: true }));
  await field.waitFor({ state: 'visible' });
  await field.fill('Kiran');
  // Kiran is in the tree (too young to be guessed); this is a different Kiran.
  assert.ok(await u.shown(page.getByRole('button', { name: /^Kiran, / })), 'Kiran shows under In the tree');
  await u.expectText('New person: "Kiran"');
  await u.tap("Add a new person as Joy's brother or sister");
  const name = u.vis(page.getByLabel('Name the family uses', { exact: true }));
  await name.waitFor({ state: 'visible' });
  assert.equal(await name.inputValue(), 'Kiran', 'the name is carried');
  await u.expectText("Kiran will be Joy's brother or sister.");
  await u.tap('Man', 'radio');
  await u.expectText("Kiran will be Joy's brother.");
  await u.shot('12-form-carried');
  await u.tap('Save');
  await u.expectText("Added Kiran as Joy's brother.");
  await u.expectNoText('Already in the tree?');
  await u.personPage('Joy');
  const snap = await h.getTree(tree.key, (s) => s.people.filter((p) => p.calledName === 'Kiran').length === 2);
  const added = snap.people.find((p) => p.calledName === 'Kiran' && p.id !== 'kiran');
  assert.equal(added.fatherId, 'ouseph');
  assert.equal(byId(snap, 'kiran').fatherId ?? null, null, 'the other Kiran is untouched');
  // A new person is not undone from the line (Undo is only for links to existing people).
  assert.equal(await page.getByRole('button', { name: /^Undo/ }).filter({ visible: true }).count(), 0);
}));

test('A second mother: Annie is linked beside Mini, who stays', T, h.guard(() => page, 'find-second-mother', async () => {
  await page.goto(personUrl('tina'));
  await u.personPage('Tina');
  await u.tap('Add a relative of Tina');
  await u.tap("Mother. Tina's mother");
  await u.expectText("Tina's mother");
  await u.fill("Tina's mother. Type a name", 'Annie');
  await u.vis(page.getByRole('button', { name: /^Annie, .*Links Annie as Tina's mother\.$/ })).click();
  await u.personPage('Tina');
  await u.expectText("Linked Annie as Tina's mother.");
  assert.ok(await u.shown(page.getByRole('button', { name: /^Annie\. / })), 'Annie is on her page');
  assert.ok(await u.shown(page.getByRole('button', { name: /^Mini\. / })), 'Mini stays');
  const snap = await h.getTree(tree.key, (s) => (byId(s, 'tina').extraMotherIds ?? []).includes('annie'));
  assert.equal(byId(snap, 'tina').motherId, 'mini', 'Mini is still her mother');
}));

test('Offline: a link shows at once with Undo and the offline line under it; Undo takes it back before it is sent', T, h.guard(() => page, 'find-offline', async () => {
  await page.goto(personUrl('mini'));
  await u.personPage('Mini');
  // Load the find screen once online, so its code is in the page.
  await u.tap('Add a relative of Mini');
  await u.tap("Sister. Mini's sister");
  await u.expectText("Mini's sister");
  await page.goBack();
  await u.personPage('Mini');
  await context.setOffline(true);
  try {
    await u.tap('Add a relative of Mini');
    await u.tap("Sister. Mini's sister");
    await u.fill("Mini's sister. Type a name", 'Annie');
    await u.vis(page.getByRole('button', { name: /^Annie, .*Links Annie as Mini's sister\.$/ })).click();
    await u.personPage('Mini');
    await u.expectText("Linked Annie as Mini's sister.");
    await u.expectText("You're offline. Your changes will be sent when you're back online.");
    const s = await statusText();
    assert.ok(s.indexOf('Linked Annie') >= 0 && s.indexOf('Linked Annie') < s.indexOf("You're offline"), `the offline line is under the result line: ${s}`);
    await u.shot('12-offline-undo');
    await u.tap("Undo linking Annie as Mini's sister");
    await u.expectText("Undone. Annie is not Mini's sister now.");
  } finally {
    await context.setOffline(false);
  }
  await page.waitForTimeout(3000);
  const snap = await h.getTree(tree.key);
  assert.deepEqual(byId(snap, 'annie').extraFatherIds ?? [], []);
  assert.equal(byId(snap, 'annie').fatherId ?? null, null, 'nothing reached the server');
  assert.equal(byId(snap, 'mini').fatherId ?? null, null);
}));

test('At 200% text on 360 and at 320 wide: no sideways scroll, every target 48px, and with guesses the keyboard waits', T, h.guard(() => page, 'find-sizes', async () => {
  const c2 = await h.phone(browser, { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 });
  const p2 = await c2.newPage();
  try {
    await p2.goto(`${h.BASE}/t/${tree.key}/find?anchor=annie&relation=sibling&textScale=2`);
    const u2 = h.ui(p2);
    await u2.expectText("Annie's brother or sister");
    await p2.waitForTimeout(400);
    const field = u2.vis(p2.getByLabel("Annie's brother or sister. Type a name", { exact: true }));
    const guesses = await p2.getByText('Is it one of these?').filter({ visible: true }).count();
    if (guesses) assert.ok(!(await field.evaluate((e) => document.activeElement === e)), 'at 200% with guesses the field waits for a tap');
    assert.deepEqual(await h.sideways(p2), [], 'no sideways scroll at 200%');
    assert.deepEqual(await h.smallTargets(p2), [], 'targets at 200%');
    await field.fill('Jojy');
    await p2.waitForTimeout(300);
    assert.deepEqual(await h.sideways(p2), [], 'no sideways scroll at 200% with results');
    assert.deepEqual(await h.smallTargets(p2), [], 'targets at 200% with results');
    await p2.screenshot({ path: h.shotPath('12-find-200') });
    await p2.setViewportSize({ width: 320, height: 640 });
    await p2.goto(`${h.BASE}/t/${tree.key}/find?anchor=joy&relation=child&textScale=1`);
    await u2.expectText("Joy's son or daughter");
    await p2.waitForTimeout(300);
    assert.deepEqual(await h.sideways(p2), [], 'no sideways scroll at 320');
    assert.deepEqual(await h.smallTargets(p2), [], 'targets at 320');
    await u2.fill("Joy's son or daughter. Type a name", 'Babu');
    await u2.expectText('No one called "Babu" yet.');
    assert.deepEqual(await h.sideways(p2), [], 'no sideways scroll at 320, nobody found');
    await p2.screenshot({ path: h.shotPath('12-find-320') });
  } finally {
    await c2.close();
  }
}));

test('The find screen shows warnings only (no "Saved" from the page before); a grandmother is never guessed as a mother, and found by typing she says the tie first', T, h.guard(() => page, 'find-quiet', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/edit/thomas`);
  await u.fill('Full name (if you know it)', 'Thomas J Kokkad');
  await u.tap('Save');
  await u.personPage('Thomas');
  await u.waitStatus(/^Saved/, 10_000);
  await u.tap('Add a relative of Thomas');
  await u.tap("Mother. Thomas's mother");
  await u.expectText("Thomas's mother");
  await page.waitForTimeout(500);
  const s = await statusText();
  assert.ok(!/Saved|Saving|Updated/.test(s), `no "Saved" on the find screen: "${s}"`);
  assert.equal(await page.getByRole('button', { name: /^Mariakutty, / }).filter({ visible: true }).count(), 0, 'his grandmother is not guessed');
  await u.fill("Thomas's mother. Type a name", 'Mari');
  assert.ok(await u.shown(page.getByRole('button', { name: /^Mariakutty, Thomas's grandmother\. / })), 'her line says "Thomas\'s grandmother" first');
  await u.shot('12-find-grandmother');
  // A typed name is not lost to the browser's Back without asking (RULES 8.8).
  await page.goBack();
  await u.expectText('Discard the name you typed?');
  await u.tap('Discard');
  await u.personPage('Thomas');
}));

test('no page or console errors', () => {
  assert.deepEqual(errors, []);
});

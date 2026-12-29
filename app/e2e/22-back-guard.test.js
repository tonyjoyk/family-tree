'use strict';
/**
 * Suite 22: the phone's Back and the browser's Back never lose what was typed (QA, 28 Dec 2026: an
 * elder pressed the Android Back mid-way through adding a relative). On the web they are a history
 * pop: with unsaved changes the form shows the same "Discard your changes to Annie?" sheet as its own
 * Back ("Keep editing" black and first, "Discard" last); with nothing typed it leaves at once. The
 * find screen and the date sheet ask too. Sample names only (Parambil). Screenshot:
 * artifacts/local-back-guard.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const personUrl = (id) => `${h.BASE}/t/${tree.key}/person/${id}`;
const sheet = (title) => page.getByRole('dialog', { name: title }).filter({ visible: true });

before(async () => {
  tree = await h.createTree('Parambil', '22-back-guard');
  const P = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'paul', calledName: 'Paul Parambil', gender: 'm', familyId: P, birthDate: '1932' })),
    h.put(h.person({ id: 'annie', calledName: 'Annie', gender: 'f', familyId: P, birthDate: '1967', fatherId: 'paul' })),
  ]);
  browser = await h.launch();
  context = await h.phone(browser);
  page = await context.newPage();
  errors = h.watch(page);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

const openEdit = async () => {
  await page.goto(personUrl('annie'));
  await u.personPage('Annie');
  await u.tap("Edit Annie's details");
  await u.expectText("Edit Annie's details");
};

test('Browser Back on a changed form asks; "Keep editing" keeps what was typed; "Discard" leaves', T, h.guard(() => page, 'back-dirty', async () => {
  await openEdit();
  await u.fill('Full name (if you know it)', 'Annie Paul');
  await page.goBack();
  await sheet('Discard your changes to Annie?').waitFor();
  assert.match(page.url(), /\/edit\/annie/, 'still on the form');
  await page.waitForTimeout(300);
  await u.shot('back-guard');
  await u.tap('Keep editing');
  assert.equal(await u.vis(page.getByLabel('Full name (if you know it)', { exact: true })).inputValue(), 'Annie Paul', 'what was typed is kept');
  // Again, and this time leave.
  await page.goBack();
  await sheet('Discard your changes to Annie?').waitFor();
  await u.tap('Discard');
  await u.personPage('Annie');
  assert.match(page.url(), /\/person\/annie/);
  const snap = await h.getTree(tree.key);
  assert.equal(snap.people.find((p) => p.id === 'annie').legalName ?? null, null, 'nothing saved');
}));

test('Browser Back on an unchanged form leaves at once', T, h.guard(() => page, 'back-clean', async () => {
  await openEdit();
  await page.goBack();
  await u.personPage('Annie');
  assert.equal(await page.getByRole('dialog').filter({ visible: true }).count(), 0);
}));

test('A date typed in the date sheet, not yet kept with Done, counts as typed', T, h.guard(() => page, 'back-date', async () => {
  await openEdit();
  await u.birthday('14', 'August', null, 'Date of birth', { done: false });
  await page.goBack();
  await sheet('Discard your changes to Annie?').waitFor();
  await u.tap('Keep editing');
  await u.tap('Done');
  assert.equal(await u.vis(page.getByRole('button', { name: /^Date of birth: (?!day|month|year)/ })).getAttribute('aria-label'), 'Date of birth: 14 August 1967. Change', 'the typed day and month were kept, with her year');
  await u.tap('Save');
  await u.expectText("Saved Annie's details.");
}));

test('The find screen with a typed name asks too', T, h.guard(() => page, 'back-find', async () => {
  await page.goto(personUrl('paul'));
  await u.personPage('Paul Parambil');
  await u.tap('Add a child of Paul Parambil');
  await u.fill("Paul Parambil's son or daughter. Type a name", 'Jojy');
  await page.goBack();
  await sheet('Discard the name you typed?').waitFor();
  await u.tap('Discard');
  await u.personPage('Paul Parambil');
  assert.deepEqual(errors, []);
}));

// Code review M2: the web keeps earlier screens mounted, so a guard must ask only while its screen is in front.
test('A page opened from the find screen: Back there does not ask about the name typed underneath', T, h.guard(() => page, 'back-find-under', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/find?anchor=annie&relation=sibling`);
  await u.fill("Annie's brother or sister. Type a name", 'Paul');
  await u.tapPerson('Paul Parambil');
  await u.tap("Open Paul Parambil's page");
  await u.personPage('Paul Parambil');
  await page.goBack();
  await page.waitForTimeout(500);
  assert.equal(await sheet('Discard the name you typed?').count(), 0, 'no sheet on the page in front');
  assert.match(page.url(), /\/find/, 'Back went back to the find screen');
}));

test('A page opened from a changed form: Back there does not ask; the form still guards its changes', T, h.guard(() => page, 'back-form-under', async () => {
  await openEdit();
  await u.fill('Full name (if you know it)', 'Annie Paul');
  await u.tap('Annie is the same person as someone else in the tree. Choose who.');
  await page.waitForURL(/relation=same/);
  await page.goBack();
  await page.waitForTimeout(500);
  assert.equal(await sheet('Discard your changes to Annie?').count(), 0, 'no sheet on the page in front');
  await page.waitForURL(/\/edit\/annie/);
  await page.goBack();
  await sheet('Discard your changes to Annie?').waitFor();
  await u.tap('Discard');
  assert.deepEqual(errors, []);
}));

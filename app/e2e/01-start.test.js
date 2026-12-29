'use strict';
/** Suite 1: start a tree (S0), the link page (S0c), copy link, WhatsApp, Tree home (S1). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, key;
const T = { timeout: 120_000 };

before(async () => {
  browser = await h.launch();
  context = await h.phone(browser);
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: h.BASE });
  page = await context.newPage();
  errors = h.watch(page);
  h.trackUiTrees(page, '01-start');
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('a new visitor on / starts a tree: name, then a family code, and reaches "Your family tree is ready"', T, h.guard(() => page, 'start', async () => {
  await page.goto(`${h.BASE}/`);
  await u.expectText('One family tree that your whole family builds together.');
  await u.tap('Start a family tree'); // tap 1
  await u.expectText('What is your family called?');
  await u.expectText('For example, Rivera. You can add more families later.');
  await u.expectText('Step 1 of 2');
  await u.tap('Choose a code'); // empty
  await u.expectText('Please type the family name.');
  // Family names get a capital at the start of each word from the keyboard (autocapitalize="words").
  assert.equal(await u.vis(page.getByLabel('What is your family called?', { exact: true })).getAttribute('autocapitalize'), 'words');
  await u.fill('What is your family called?', 'Kokkad'); // typing
  await u.tap('Choose a code'); // tap 2
  await u.expectText('Choose a family code');
  await u.expectText('Anyone who finds Kokkad and types this code can open and change the tree.');
  await u.fill('Family code', '48291');
  await u.tap('Start the tree'); // tap 3 (the empty try aside, tap 4 is Open the tree)
  await u.expectText('Your family tree is ready');
  const m = page.url().match(/\/t\/([A-Za-z0-9_-]+)\/share/);
  assert.ok(m, `on the share page: ${page.url()}`);
  key = m[1];
  assert.ok(key.length >= 22, `the link id has 22 or more characters (${key.length})`);
  await u.expectText('Anyone with the link, or the name and code, can change this tree.');
  await u.expectText('Send the link to your family. Or tell them to find Kokkad and type the code.');
  // Screen readers get a hidden "Family code: 4 8 2 9 1"; the shown code is hidden from them.
  assert.equal(await page.getByText('Family code: 4 8 2 9 1', { exact: true }).count(), 1, 'the code is read one number at a time');
  const linkBox = page.getByLabel(`The link: ${h.BASE}/t/${key}`);
  assert.equal(await linkBox.count(), 1, 'the link is shown in its box');
  await u.shot('01-s0c-ready');
}));

test('Copy link copies the tree link and says "Link copied"', T, h.guard(() => page, 'copy-link', async () => {
  assert.ok(key, 'needs the tree from the first test');
  await u.tap('Copy link');
  await u.expectText('Link copied');
  const clip = await page.evaluate(() => navigator.clipboard.readText());
  assert.equal(clip, `${h.BASE}/t/${key}`);
}));

test('Share on WhatsApp opens wa.me with the share message and the link', T, h.guard(() => page, 'whatsapp', async () => {
  let waUrl = null;
  await context.route(/https:\/\/(wa\.me|api\.whatsapp\.com)\//, (route) => {
    waUrl = route.request().url();
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>whatsapp</p>' });
  });
  const popup = context.waitForEvent('page', { timeout: 8000 }).catch(() => null);
  await u.tap('Share on WhatsApp');
  const p2 = await popup;
  const deadline = Date.now() + 8000;
  while (!waUrl && Date.now() < deadline) await page.waitForTimeout(100);
  const url = waUrl ?? p2?.url() ?? page.url();
  assert.match(url, /wa\.me\/\?text=/, `opened ${url}`);
  const text = new URL(url).searchParams.get('text');
  // The sharing v3 message (spec 3.1), the same as the Share sheet's.
  assert.equal(
    text,
    [
      `This is our Kokkad family tree on Veedu. Open it and add the people you know: ${h.BASE}/t/${key}`,
      `If the link doesn't open, go to ${new URL(h.BASE).host}, tap Join a family tree, find Kokkad and type the code 48291.`,
      'Please share it only with family.',
    ].join('\n\n'),
  );
  if (p2) await p2.close();
  if (!/\/share/.test(page.url())) await page.goBack();
}));

test('Open the tree goes to the new, empty family page', T, h.guard(() => page, 'open-tree', async () => {
  await u.expectText('Your family tree is ready');
  await u.tap('Open the tree');
  await u.expectText('No one has been added to the Kokkad family yet.');
  assert.match(page.url(), new RegExp(`/t/${key}/family/[^/?]+`));
  await u.expectText('Add the first person');
}));

test('S1 shows the title, Share, the beta banner, search, the family card with its count and Add a family', T, h.guard(() => page, 's1', async () => {
  await u.tap('Families', 'tab');
  await u.expectText('Kokkad family tree');
  await u.expectText('Anyone with the link, or the name and code, can see and change this tree. Please share it only with family.');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Kokkad family. No one added yet' })), 'family card with "No one added yet"');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Add a family' })), 'Add a family');
  assert.ok(await u.shown(page.getByLabel('Search for a person', { exact: true })), 'Search button');
  await u.shot('01-s1-home');
  await u.tap('Share');
  // The Share sheet (sharing v3 story 1; suite 29 covers it in full).
  const sheet = page.getByRole('dialog', { name: 'Share the Kokkad tree' });
  await sheet.waitFor();
  assert.equal(await sheet.getByText('Family code: 4 8 2 9 1', { exact: true }).count(), 1);
  await sheet.getByRole('button', { name: 'Close', exact: true }).click();
  await u.expectText('Kokkad family tree');
}));

test('The beta notice closes with its ×, stays closed while moving around, and comes back on every reload', T, h.guard(() => page, 's1-banner', async () => {
  const notice = 'Anyone with the link, or the name and code, can see and change this tree. Please share it only with family.';
  await u.tap('Families', 'tab');
  await u.expectText(notice);
  const close = u.vis(page.getByRole('button', { name: 'Close this notice', exact: true }));
  const box = await close.boundingBox();
  assert.ok(box.width >= 47.5 && box.height >= 47.5, `a 48 target: ${JSON.stringify(box)}`);
  await close.click();
  await u.expectNoText(notice);
  // Still closed after going somewhere and back.
  await u.tap('Kokkad family. No one added yet');
  await u.expectText('Add the first person');
  await page.goBack();
  await u.expectText('Kokkad family tree');
  await u.expectNoText(notice);
  // Not remembered: a reload shows it again.
  await page.reload();
  await u.expectText(notice);
  assert.equal(await page.evaluate(() => Object.keys(localStorage).filter((k) => /banner|notice/i.test(k)).length), 0, 'nothing stored');
}));

test('Add a family from S1: the name is needed, then the new card shows', T, h.guard(() => page, 'add-family', async () => {
  await u.tap('Add a family');
  await u.tap('Add family');
  await u.expectText('Please type the family name.');
  assert.equal(await u.vis(page.getByLabel('What is this family called?', { exact: true })).getAttribute('autocapitalize'), 'words');
  await u.fill('What is this family called?', 'Chiramel family'); // "family" is not doubled
  await u.tap('Add family');
  await u.expectText('Chiramel family');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Chiramel family. No one added yet' })));
  await u.expectNoText('Chiramel family family');
  const snap = await h.getTree(key, (s) => s.families.length === 2);
  assert.deepEqual(snap.families.map((f) => f.name).sort(), ['Chiramel', 'Kokkad']);
}));

/** The open sheet's title, its buttons and links in order, and the focused element's label (R2). */
const sheetState = () =>
  page.evaluate(() => {
    const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getBoundingClientRect().height > 0).pop();
    if (!d) return null;
    const controls = [...d.querySelectorAll('[role=button],[role=link],input')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getAttribute('aria-label') || e.textContent).filter((l) => l && l !== 'Close');
    return { title: d.getAttribute('aria-label'), controls, text: d.textContent, focused: document.activeElement?.getAttribute('aria-label') ?? null };
  });

test('"Edit" on the family page opens one sheet: rename, then remove an empty family (safe-first); the only family offers neither (R2)', T, h.guard(() => page, 'edit-family', async () => {
  await u.tap('Families', 'tab');
  await u.tapPerson('Chiramel family');
  await u.expectText('No one has been added to the Chiramel family yet.');
  // The page: "Edit" in the top bar, the count alone under the name, no Rename link, no red Remove button.
  await u.expectText('No one added yet');
  await u.expectNoText('Rename');
  assert.equal(await page.getByRole('button', { name: 'Remove the Chiramel family', exact: true }).filter({ visible: true }).count(), 0, 'the empty page has no Remove button of its own');
  await u.tap("Edit Chiramel family's details");
  let sheet = await sheetState();
  assert.equal(sheet.title, 'Edit the Chiramel family');
  assert.deepEqual(sheet.controls, ['What is this family called?', 'Save', 'Remove the Chiramel family'], 'name, Save, then Remove last');
  assert.notEqual(sheet.focused, 'What is this family called?', 'the field is not focused on opening');
  assert.equal(await page.getByLabel('What is this family called?', { exact: true }).filter({ visible: true }).inputValue(), 'Chiramel', 'the name is filled in');
  await u.fill('What is this family called?', 'Chiramel House');
  await u.tap('Save');
  await u.expectText('Renamed to Chiramel House family.');
  // A blank name is refused; the error is gone when the sheet opens again, and saving the same name
  // changes nothing (no edit sent).
  await u.tap("Edit Chiramel House family's details");
  await u.fill('What is this family called?', '');
  await u.tap('Save');
  await u.expectText('Please type the family name.');
  await u.tap('Close');
  await page.waitForTimeout(400);
  await u.tap("Edit Chiramel House family's details");
  await page.waitForTimeout(300);
  assert.ok(!(await sheetState()).text.includes('Please type the family name.'), 'the error is gone on reopening');
  assert.equal(await page.getByLabel('What is this family called?', { exact: true }).filter({ visible: true }).inputValue(), 'Chiramel House');
  const version = (await h.getTree(key, (t) => t.families.some((f) => f.name === 'Chiramel House'))).version; // the rename has landed
  await u.tap('Save');
  await page.waitForTimeout(2500);
  assert.equal(await sheetState(), null, 'Save with the same name closes the sheet');
  assert.equal((await h.getTree(key)).version, version, 'the same name sends no edit');
  await u.tap("Edit Chiramel House family's details");
  await u.tap('Remove the Chiramel House family');
  sheet = await sheetState();
  assert.equal(sheet.title, 'Remove the Chiramel House family?');
  assert.deepEqual(sheet.controls, ['Keep the Chiramel House family', 'Remove the Chiramel House family'], 'Keep first, Remove last');
  assert.ok(sheet.text.includes("No one is in it. Removing it can't be undone."), sheet.text);
  await u.tap('Keep the Chiramel House family');
  await page.waitForTimeout(800); // the sheet fades out
  assert.equal(await sheetState(), null, 'Keep closes the sheet');
  await u.tap("Edit Chiramel House family's details");
  await u.tap('Remove the Chiramel House family');
  await u.tap('Remove the Chiramel House family');
  await u.expectText('Removed the Chiramel House family.');
  await u.expectText('Kokkad family tree');
  const snap = await h.getTree(key, (s) => s.families.length === 1);
  assert.deepEqual(snap.families.map((f) => f.name), ['Kokkad']);
  // The only family: no Remove link and no line, empty or not.
  await u.tapPerson('Kokkad family');
  await u.expectText('No one has been added to the Kokkad family yet.');
  await u.tap("Edit Kokkad family's details");
  sheet = await sheetState();
  assert.deepEqual(sheet.controls, ['What is this family called?', 'Save'], 'the only family: name and Save only');
  assert.ok(!/remove/i.test(sheet.text), 'no remove line either');
  await u.tap('Close');
}));

test('Search and Dates on a new, empty tree', T, h.guard(() => page, 'empty-tabs', async () => {
  await u.tap('Dates', 'tab');
  await u.expectText("No dates yet. Add a birthday on a person's page.");
  await u.tap('Search', 'tab');
  await u.expectText('Type a name or a family name.');
}));

test('A family with people: a plain grey line says when it can be removed; it is not a control (R2)', T, h.guard(() => page, 'edit-family-people', async () => {
  const snap = await h.getTree(key);
  const kokkad = snap.families.find((f) => f.name === 'Kokkad').id;
  const joyId = h.uid();
  await h.seed(key, [{ op: 'putFamily', family: { id: h.uid(), name: 'Chiramel' } }, h.put(h.person({ id: joyId, calledName: 'Joy', gender: 'm', familyId: kokkad }))]);
  // Production reads can lag about a minute: wait until the server has Joy, then until the page shows him.
  await h.getTree(key, (s) => s.people.some((p) => p.id === joyId) && s.families.length === 2);
  for (const end = Date.now() + 90_000; ; ) {
    await page.goto(`${h.BASE}/t/${key}/family/${kokkad}`);
    if (await u.shown(page.getByText('1 person', { exact: true }), 5_000)) break;
    if (Date.now() > end) assert.fail('Joy never reached the family page');
  }
  await u.tap("Edit Kokkad family's details");
  const sheet = await sheetState();
  assert.deepEqual(sheet.controls, ['What is this family called?', 'Save'], 'no Remove control while people are in it');
  assert.ok(sheet.text.includes('You can remove the Kokkad family once no one is in it.'), sheet.text);
  await u.tap('Close');
  // 320 px with 200% text, typing: the field and Save stay in view (built audit fix 5).
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`${h.BASE}/t/${key}/family/${kokkad}?textScale=2`);
  await u.tap("Edit Kokkad family's details");
  const field = u.vis(page.getByLabel('What is this family called?', { exact: true }));
  await field.click();
  await page.keyboard.type(' House');
  await page.waitForTimeout(400);
  const inView = await page.evaluate(() => {
    const vis = (e) => e && e.getBoundingClientRect().height > 0;
    const d = [...document.querySelectorAll('[role=dialog]')].filter(vis).pop();
    const f = [...d.querySelectorAll('input')].find(vis);
    const save = [...d.querySelectorAll('[role=button]')].find((e) => vis(e) && e.textContent === 'Save');
    const box = (e) => e.getBoundingClientRect();
    const sideways = [...document.querySelectorAll('body *')].some((e) => box(e).width > 0 && box(e).right > window.innerWidth + 1 && getComputedStyle(e).position !== 'fixed');
    return { field: box(f).top >= 0 && box(f).bottom <= window.innerHeight, save: box(save).top >= 0 && box(save).bottom <= window.innerHeight, value: f.value, sideways };
  });
  assert.deepEqual(inView, { field: true, save: true, value: 'Kokkad House', sideways: false }, 'typing at 320 and 200%: field and Save in view, nothing sideways');
  await u.shot('01-edit-family-typing-320-200');
  await u.tap('Close');
  await page.setViewportSize({ width: 375, height: 812 });
}));

test('no page or console errors', T, () => {
  assert.deepEqual(errors, []);
});

'use strict';
/**
 * Suite 7: saving and offline (S7). Edit while offline, come back online, the edit is sent.
 * The status line states: Opening, Saving…, Saved, You're offline…, Couldn't save… with
 * Try again, and changes kept across a reload until the server takes them.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 180_000 };
const joy = (s) => s.people.find((p) => p.id === 'joy');
const EDITS = /\/api\/trees\/[^/]+\/edits$/;

before(async () => {
  tree = await h.createTree('Kokkad', '07-offline');
  await h.seed(tree.key, [h.put(h.person({ id: 'joy', calledName: 'Joy', gender: 'm', familyId: tree.familyId }))]);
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

test('First load says "Opening the family tree…"', T, h.guard(() => page, 'opening', async () => {
  await page.route(/\/api\/trees\/[^/]+$/, async (route) => {
    await new Promise((r) => setTimeout(r, 2000));
    await route.continue().catch(() => undefined);
  });
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.expectText('Opening the family tree…', 5000);
  await page.unroute(/\/api\/trees\/[^/]+$/);
  await u.expectText("Edit Joy's details");
}));

test('Edit while offline: the change shows at once, the line says "You\'re offline…", and it is sent when back online', T, h.guard(() => page, 'offline', async () => {
  // Open the edit form once while online, so its code is loaded (see the next test for why).
  await page.goto(`${h.BASE}/t/${tree.key}/edit/joy`);
  await u.expectText('Full name (if you know it)');
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.expectText("Edit Joy's details");
  await u.tap("Edit Joy's details");
  await u.expectText('Full name (if you know it)');
  await page.goBack();
  await u.expectText("Edit Joy's details");
  await context.setOffline(true);
  await u.waitStatus(/You're offline\. Your changes will be sent when you're back online\./, 5000);
  await u.tap("Edit Joy's details");
  await u.fill('Full name (if you know it)', 'Joseph Offline');
  await u.tap('Save');
  await u.expectText('Joseph Offline');
  await page.waitForTimeout(1500);
  assert.match(await u.status(), /You're offline\. Your changes will be sent when you're back online\./);
  await u.shot('07-offline');
  const before = await h.getTree(tree.key);
  assert.notEqual(joy(before).legalName, 'Joseph Offline', 'not on the server yet');
  await context.setOffline(false);
  const snap = await h.getTree(tree.key, (s) => joy(s).legalName === 'Joseph Offline', 30_000);
  assert.equal(joy(snap).legalName, 'Joseph Offline', 'sent once back online');
  await u.waitStatus(/^(Saved|Saved Joy's details\.)$/, 15_000);
  assert.doesNotMatch(await u.status(), /offline/);
}));

// BUG-1 (blank screen) reproduced on 111f79d and is fixed in b8a8799; kept as a regression test.
test('Opening the edit form for the first time while offline shows the form (BUG-1)', T, h.guard(() => page, 'offline-first-edit', async () => {
  const p2 = await context.newPage();
  const errs = h.watch(p2);
  try {
    const u2 = h.ui(p2);
    await p2.goto(`${h.BASE}/t/${tree.key}/person/joy`);
    await u2.expectText("Edit Joy's details");
    await context.setOffline(true);
    await u2.tap("Edit Joy's details");
    const ok = await u2.see('Full name (if you know it)', 5000);
    if (!ok) await p2.screenshot({ path: h.shotPath('BUG-1-offline-edit-blank') });
    await context.setOffline(false);
    const recovered = ok || (await u2.see('Full name (if you know it)', 5000));
    assert.ok(ok, `the edit form did not open offline (page errors: ${JSON.stringify(errs)}; recovered after reconnecting: ${recovered})`);
  } finally {
    await context.setOffline(false);
    await p2.close();
  }
}));

test('"Saving…" shows after a second of waiting, then "Saved"', T, h.guard(() => page, 'saving', async () => {
  await page.route(EDITS, async (route) => {
    await new Promise((r) => setTimeout(r, 4000));
    await route.continue().catch(() => undefined);
  });
  await page.goto(`${h.BASE}/t/${tree.key}/edit/joy`);
  await u.fill('Full name (if you know it)', 'Joseph Slow');
  await u.tap('Save');
  await u.waitStatus(/^Saving…$/, 6000);
  await page.unroute(EDITS);
  await u.waitStatus(/^Saved/, 15_000);
  await h.getTree(tree.key, (s) => joy(s).legalName === 'Joseph Slow');
}));

test('When the server cannot be reached: "Couldn\'t save. We\'ll try again." with Try again; the change survives a reload and is sent', T, h.guard(() => page, 'failed', async () => {
  await page.route(EDITS, (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{"error":"busy"}' }));
  await page.goto(`${h.BASE}/t/${tree.key}/edit/joy`);
  await u.fill('Full name (if you know it)', 'Joseph Retry');
  await u.tap('Save');
  await u.waitStatus(/Couldn't save\. We'll try again\./, 10_000);
  assert.ok(await u.shown(page.getByRole('button', { name: 'Try again' })), 'Try again button');
  await u.expectText('Joseph Retry'); // the change stays on screen
  await u.shot('07-failed');
  await page.reload();
  await u.expectText('Joseph Retry'); // kept on the phone across a reload
  await page.unroute(EDITS);
  if (await u.shown(page.getByRole('button', { name: 'Try again' }), 3000)) await u.tap('Try again');
  const snap = await h.getTree(tree.key, (s) => joy(s).legalName === 'Joseph Retry', 30_000);
  assert.equal(joy(snap).legalName, 'Joseph Retry');
  await u.waitStatus(/^Saved/, 15_000);
}));

test('no page errors (failed requests while offline are expected)', T, () => {
  assert.deepEqual(errors, []);
});

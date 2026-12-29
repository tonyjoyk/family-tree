'use strict';
/**
 * Suite 6: two phones on one tree. Both edit different people at the same moment and both
 * edits survive; the other phone sees a change after a reload and, without one, after a poll.
 * Also: no screen asks who you are, and editing the same person shows the "Someone else
 * changed…" line.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, A, B, ua, ub, errorsA, errorsB, tree;
const T = { timeout: h.SYNC_TIMEOUT + 120_000 };
const find = (snap, id) => snap.people.find((p) => p.id === id);

before(async () => {
  tree = await h.createTree('Kokkad', '06-two-phones');
  const K = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1964-08-14' })),
    h.put(h.person({ id: 'mini', calledName: 'Mini', gender: 'f', familyId: K, spouseIds: ['joy'] })),
  ]);
  browser = await h.launch();
  A = await (await h.phone(browser)).newPage();
  B = await (await h.phone(browser)).newPage();
  errorsA = h.watch(A);
  errorsB = h.watch(B);
  ua = h.ui(A);
  ub = h.ui(B);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('The same link on a second phone shows the same families and people; nothing but "Which one is you?" (passed) asks who you are', T, h.guard(() => B, 'second-phone', async () => {
  // Opening the tree asks "Which one is you?" once, then lands on a family page (your-families step 1): pass it, then Home.
  await h.openHome(A, tree.key);
  await h.openHome(B, tree.key);
  for (const [p, u] of [[A, ua], [B, ub]]) {
    await u.expectText('Kokkad family tree');
    await u.vis(p.getByRole('button', { name: 'Kokkad family. 2 people' })).waitFor();
    assert.equal(await p.getByText(/Using as|Who is using|Who are you|You call/i).count(), 0);
  }
  await ub.tapPerson('Kokkad family');
  await ub.vis(B.getByRole('button', { name: /^Joy[,.]/ })).waitFor();
  await ub.vis(B.getByRole('button', { name: /^Mini\./ })).waitFor();
}));

test('Both phones edit different people at the same moment and both edits survive', T, h.guard(() => A, 'parallel-edits', async () => {
  await A.goto(`${h.BASE}/t/${tree.key}/edit/joy`);
  await B.goto(`${h.BASE}/t/${tree.key}/edit/mini`);
  await ua.fill('Full name (if you know it)', 'Joseph Kokkad');
  await ub.fill('Full name (if you know it)', 'Mini Joseph');
  await Promise.all([ua.tap('Save'), ub.tap('Save')]);
  await Promise.all([ua.expectText("Saved Joy's details."), ub.expectText("Saved Mini's details.")]);
  await Promise.all([ua.waitStatus(/^Saved/, 30_000), ub.waitStatus(/^Saved/, 30_000)]).catch(async (e) => {
    // The flash line can sit over "Saved" for 20 s; the server state below is the real check.
    if (!/never matched/.test(String(e))) throw e;
  });
  const snap = await h.getTree(tree.key, (s) => find(s, 'joy').legalName && find(s, 'mini').legalName);
  assert.equal(find(snap, 'joy').legalName, 'Joseph Kokkad');
  assert.equal(find(snap, 'mini').legalName, 'Mini Joseph');
}));

test('After a reload each phone sees the other phone\'s change', T, h.guard(() => A, 'reload-sees', async () => {
  await A.goto(`${h.BASE}/t/${tree.key}/person/mini`);
  await ua.expectText('Mini Joseph', h.SYNC_TIMEOUT);
  await B.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await ub.expectText('Joseph Kokkad', h.SYNC_TIMEOUT);
}));

test('Without a reload, the other phone picks up a change on its next poll and says "Updated just now."', T, h.guard(() => B, 'poll-sees', async () => {
  // B stays on Joy's page. A changes Joy's birthday.
  await ub.expectText('Joseph Kokkad');
  await A.goto(`${h.BASE}/t/${tree.key}/edit/joy`);
  await ua.birthday('15');
  await ua.tap('Save');
  await ua.expectText("Saved Joy's details.");
  await h.getTree(tree.key, (s) => find(s, 'joy').birthDate === '1964-08-15');
  const started = Date.now();
  let sawFresh = false;
  let seen = false;
  while (Date.now() - started < h.SYNC_TIMEOUT) {
    await B.mouse.wheel(0, 10); // someone is using the page (polls stop after 5 idle minutes)
    if ((await ub.status()).includes('Updated just now.')) sawFresh = true;
    if (await B.getByText('15 August 1964', { exact: false }).filter({ visible: true }).count()) {
      seen = true;
      if ((await ub.status()).includes('Updated just now.')) sawFresh = true;
      break;
    }
    await B.waitForTimeout(1000);
  }
  const secs = Math.round((Date.now() - started) / 1000);
  console.log(`# poll picked up the change after ${secs}s`);
  assert.ok(seen, `B never showed the new birthday within ${h.SYNC_TIMEOUT / 1000}s`);
  assert.ok(sawFresh, 'the status line said "Updated just now."');
}));

test('Editing the same person on two phones: the later save wins and says "Someone else changed Joy…"', T, h.guard(() => A, 'same-person', async () => {
  await A.goto(`${h.BASE}/t/${tree.key}/edit/joy`);
  await ua.expectText("Edit Joy's details");
  // B changes Joy while A's form is open.
  await B.goto(`${h.BASE}/t/${tree.key}/edit/joy`);
  await ub.fill('Full name (if you know it)', 'Joseph B Kokkad');
  await ub.tap('Save');
  await ub.expectText("Saved Joy's details.");
  await h.getTree(tree.key, (s) => find(s, 'joy').legalName === 'Joseph B Kokkad');
  // A saves its own change.
  await ua.birthday('16');
  await ua.tap('Save');
  // Copy since b8a8799: "Someone else (also) changed Joy while you were editing. … yours was saved."
  await ua.expectText(/Someone else (also )?changed Joy while you were editing\./, 20_000);
  const snap = await h.getTree(tree.key, (s) => find(s, 'joy').birthDate === '1964-08-16');
  assert.equal(find(snap, 'joy').birthDate, '1964-08-16', "A's change landed");
  console.log(`# after both saves Joy's full name is "${find(snap, 'joy').legalName}"`);
}));

test('Removed on the other phone while the Edit form is open: the form says "This person is no longer in the tree."', T, h.guard(() => A, 'removed-elsewhere', async () => {
  await h.seed(tree.key, [h.put(h.person({ id: 'kunju', calledName: 'Kunju', gender: 'm', familyId: tree.familyId }))]);
  // On production a read can be up to a minute stale: wait until it includes Kunju.
  await h.getTree(tree.key, (s) => !!find(s, 'kunju'));
  await A.goto(`${h.BASE}/t/${tree.key}/edit/kunju`);
  await ua.expectText("Edit Kunju's details");
  await ua.fill('Full name (if you know it)', 'Kunju Kokkad');
  // B removes Kunju from his Edit form.
  await B.goto(`${h.BASE}/t/${tree.key}/person/kunju`);
  await ub.personPage('Kunju');
  await ub.tap("Edit Kunju's details");
  await ub.tap('Remove Kunju from the tree');
  await ub.tap('Remove Kunju');
  await ub.waitStatus(/^Removed Kunju from the tree\./);
  await h.getTree(tree.key, (s) => !find(s, 'kunju'));
  // A picks the change up on its next refresh (focus refetches; polls every 60 s).
  await A.evaluate(() => window.dispatchEvent(new Event('focus')));
  await ua.expectText('This person is no longer in the tree.', h.SYNC_TIMEOUT);
  assert.equal(await A.getByRole('button', { name: 'Save', exact: true }).filter({ visible: true }).count(), 0, 'the form is gone, nothing to save');
}));

test('no page or console errors on either phone', T, () => {
  assert.deepEqual([...errorsA, ...errorsB], []);
});

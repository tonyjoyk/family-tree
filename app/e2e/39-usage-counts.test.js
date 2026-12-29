'use strict';
/**
 * Suite 39: usage counts (success-metrics.md sections 4 and 7). Local only: a full "add a family
 * member" flow sends the expected counts to POST /api/m, the server takes each body (204), and no
 * body holds a name, anything typed, a person id or a code; the tree key goes only in the body of
 * the weekly "tree opened", never in an address. Sample names only (Kokkad).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree;
const T = { timeout: 120_000 };

before(async () => {
  tree = await h.createTree('Kokkad', '39-usage-counts');
  const K = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1938' })),
    h.put(h.person({ id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1964', fatherId: 'ouseph' })),
    h.put(h.person({ id: 'jojy', calledName: 'Jojy', gender: 'm', familyId: K, birthDate: '1966' })),
  ]);
  await h.getTree(tree.key, (s) => s.people.length >= 3);
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

/**
 * Every call to /api/m. A beacon's body is not shown to the test browser's request events, so the
 * page's sendBeacon is wrapped to note each body (and still sends it); answers are noted separately.
 */
async function capture(context, page) {
  await context.addInitScript(() => {
    const send = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, data) => {
      data.text().then((t) => (window.__counts ||= []).push({ url: String(url), body: JSON.parse(t) }));
      return send(url, data);
    };
  });
  const answers = [];
  page.on('response', (r) => {
    if (new URL(r.url()).pathname === '/api/m') answers.push(r.status());
  });
  return { answers, read: () => page.evaluate(() => window.__counts ?? []) };
}
const totals = (calls) => {
  const c = {};
  for (const x of calls) for (const [k, n] of Object.entries(x.body?.c ?? {})) c[k] = (c[k] ?? 0) + n;
  return c;
};
/** The page hides: what is waiting is sent. */
const hide = (page) => page.evaluate(() => window.dispatchEvent(new Event('pagehide')));

test('a full add-a-person flow sends its counts, the weekly notes, and nothing personal', { skip: h.LIVE && 'local only', ...T }, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const errors = h.watch(page, [/Failed to load resource/]);
  const u = h.ui(page);
  const cap = await capture(context, page);
  await h.guard(() => page, 'usage-counts', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}/person/joy?textScale=1`);
    await u.personPage('Joy');
    // Add a new person through Find and the form.
    await u.tap('Add a brother or sister of Joy');
    const field = u.vis(page.getByLabel("Joy's brother or sister. Type a name", { exact: true }));
    await field.waitFor({ state: 'visible' });
    await field.fill('Saji');
    await u.tap("Add Saji as a new person, as Joy's brother or sister");
    await u.vis(page.getByLabel('Name', { exact: true })).waitFor();
    await u.tap('Man', 'radio');
    await u.tap('Save');
    await u.expectText("Added Saji as Joy's brother.");
    await h.getTree(tree.key, (s) => s.people.some((p) => p.calledName === 'Saji'));
    // Link someone already in the tree from Find.
    await u.personPage('Joy');
    await u.tap('Add a brother or sister of Joy');
    await u.tap("Jojy, man, Kokkad family, not linked yet. Links Jojy as Joy's brother.");
    await u.expectText("Linked Jojy as Joy's brother.");
    // The confirmed save is counted after the server answers; then the page hides.
    await page.waitForTimeout(2500);
    await hide(page);
    await page.waitForTimeout(800);
    const calls = await cap.read();
    assert.ok(calls.length >= 1, 'counts were sent');
    const c = totals(calls);
    assert.equal(c.add_find_open, 2, JSON.stringify(c));
    assert.equal(c.add_form_open, 1, JSON.stringify(c));
    assert.equal(c.add_saved, 1, JSON.stringify(c));
    assert.equal(c.add_linked, 1, JSON.stringify(c));
    assert.equal(c.add_failed ?? 0, 0);
    assert.equal(c.save_failed ?? 0, 0);
    // The weekly notes: this phone is new this week; this tree was opened, once.
    assert.deepEqual(calls.filter((x) => x.body.phone).map((x) => x.body.phone), [{ back: false }]);
    assert.deepEqual(calls.filter((x) => x.body.opened).map((x) => x.body.opened), [tree.key]);
    // The tree goes in a call of its own: nothing ties it to what this visit did.
    for (const x of calls.filter((y) => y.body.opened)) assert.deepEqual(Object.keys(x.body), ['opened']);
    // Nothing personal: fixed fields only, no name or anything typed, the key only in a body.
    for (const x of calls) {
      assert.deepEqual(Object.keys(x.body).filter((k) => !['c', 'phone', 'opened'].includes(k)), []);
      assert.equal(new URL(x.url, h.BASE).search, '', 'nothing in the address');
      const text = JSON.stringify({ ...x.body, opened: undefined });
      for (const never of ['Saji', 'Joy', 'Jojy', 'Kokkad', 'ouseph', tree.key]) assert.ok(!text.includes(never), `"${never}" not sent`);
    }
    // The server took each one (or today's local cap is full, after many local runs).
    assert.equal(cap.answers.length, calls.length);
    for (const s of cap.answers) assert.ok([204, 429].includes(s), `answer ${s}`);
    // Opening again this week says nothing new about the phone or the tree.
    await page.goto(`${h.BASE}/t/${tree.key}/person/joy?textScale=1`);
    await u.personPage('Joy');
    await hide(page);
    await page.waitForTimeout(800);
    assert.deepEqual((await cap.read()).filter((x) => x.body.phone || x.body.opened), []);
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('the server refuses anything that is not a known count', { skip: h.LIVE && 'local only', ...T }, async () => {
  for (const body of [{ c: { add_saved: 1 }, name: 'Saji' }, { c: { typed_text: 1 } }, { c: { add_saved: 1.5 } }, { opened: 'not-a-key' }, { c: { add_saved: 1 }, opened: tree.key }]) {
    const res = await h.api('POST', '/api/m', body);
    assert.equal(res.status, 400, JSON.stringify(body));
  }
  // The numbers page needs its key in the header.
  assert.equal((await h.api('GET', '/api/stats')).status, 401);
  assert.equal((await h.api('GET', '/api/stats?token=anything-at-all-anything-at-all-x')).status, 401);
});

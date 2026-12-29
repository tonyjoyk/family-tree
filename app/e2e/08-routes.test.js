'use strict';
/**
 * Suite 8: every route works as a deep link and on reload; the trail lives in the address;
 * `/` reopens the remembered tree; bad, forged and stale links show the friendly messages.
 * Also checks the copy rule: no screen talks about "your cousin", "You call", "My family", "Using as".
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree;
const T = { timeout: 180_000 };
// Spec copy was "…Check the link, or ask the person who sent it."; b8a8799 split it into a heading and a line.
const BAD = "We couldn't find this family tree.";
const FORBIDDEN = /your cousin|you call|my family|using as|who is using/i;

before(async () => {
  tree = await h.createTree('Kokkad', '08-routes');
  const K = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'mathew', calledName: 'Mathew', gender: 'm', familyId: K, birthDate: '1935' })),
    h.put(h.person({ id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1964-08-14', fatherId: 'mathew' })),
    h.put(h.person({ id: 'appu', calledName: 'Appu', gender: 'm', familyId: K, birthDate: '1990-06-26', fatherId: 'joy' })),
    h.put(h.person({ id: 'loner', calledName: 'Loner', gender: 'm', familyId: null })),
    // Removed by the tests below, one each.
    h.put(h.person({ id: 'kuttan', calledName: 'Kuttan', gender: 'm', familyId: K, fatherId: 'mathew' })),
    h.put(h.person({ id: 'chacko', calledName: 'Chacko', gender: 'm', familyId: K, fatherId: 'mathew' })),
    h.put(h.person({ id: 'thomas', calledName: 'Thomas', gender: 'm', familyId: K, fatherId: 'mathew' })),
    h.put(h.person({ id: 'drifter', calledName: 'Drifter', gender: 'm', familyId: null })),
  ]);
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

const routes = () => {
  const k = tree.key;
  const f = tree.familyId;
  return [
    // A fresh browser opening the tree sees the welcome; a reload is not an opening, so Home (marked by
    // "Add a family", which the welcome page with the same title lacks).
    ['S1 tree home', `/t/${k}`, [h.welcomeMarker('Kokkad'), h.homeMarker]],
    ['Which one is you?', `/t/${k}/who`, 'Which one is you?'],
    ['Privacy note', '/privacy', 'Your family tree is for your family'],
    ['S0c share', `/t/${k}/share`, 'Share the family tree'],
    ['S2 family', `/t/${k}/family/${f}`, 'Eldest first'],
    ['S2 no family yet', `/t/${k}/family/none`, 'Loner'],
    ['S3 person', `/t/${k}/person/joy`, h.personMarker('Joy')],
    ['S3 person with trail', `/t/${k}/person/appu?trail=f:${f},p:mathew,p:joy`, h.personMarker('Appu')],
    ['S4 add to a family', `/t/${k}/add?family=${f}`, 'Add to the Kokkad family'],
    ['S4 add a relative', `/t/${k}/add?anchor=joy&relation=son`, "Joy's son"],
    ['S4 add from search', `/t/${k}/add`, 'Add a person'],
    ['S5 edit', `/t/${k}/edit/joy`, "Edit Joy's details"],
    ['Search', `/t/${k}/search`, 'Type a name or a family name.'],
    ['Dates', `/t/${k}/dates`, 'Birthdays and ormmas in the next 12 months.'],
  ];
};

test('Every route opens from a deep link in a fresh browser and again after a reload, with no forbidden copy', T, async () => {
  const problems = [];
  for (const [name, path, marker] of routes()) {
    // One marker, or [on first open, after the reload].
    const [text, again] = Array.isArray(marker) ? marker : [marker, marker];
    const context = await h.phone(browser);
    const page = await context.newPage();
    const errors = h.watch(page);
    const u = h.ui(page);
    try {
      await page.goto(`${h.BASE}${path}`);
      if (!(await u.seeMarker(text, 15_000))) problems.push(`${name}: "${text}" not shown on first open`);
      await page.reload();
      if (!(await u.seeMarker(again, 15_000))) problems.push(`${name}: "${again}" not shown after reload`);
      const body = await page.evaluate(() => document.body.innerText);
      if (FORBIDDEN.test(body)) problems.push(`${name}: forbidden copy "${body.match(FORBIDDEN)[0]}"`);
      if (errors.length) problems.push(`${name}: ${errors.join(' | ')}`);
    } catch (e) {
      problems.push(`${name}: ${e.message.split('\n')[0]}`);
    } finally {
      if (problems.some((p) => p.startsWith(name))) await page.screenshot({ path: h.shotPath(`FAIL-route-${name}`) }).catch(() => undefined);
      await context.close();
    }
  }
  assert.deepEqual(problems, []);
});

test('A shared deep link keeps the trail: "Families › 2 more › Appu", and "2 more" lists how you got here', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/appu?trail=f:${tree.familyId},p:joy`);
    await u.personPage('Appu');
    const trail = page.getByRole('navigation', { name: 'How you got here' }).filter({ visible: true }).last();
    assert.match((await trail.textContent()).replace(/\s+/g, ' '), /Families\s*2 more\s*Appu/);
    await u.tap('2 more. How you got here', 'link');
    for (const row of ['Families', 'Kokkad family', 'Joy']) assert.ok(await u.shown(page.getByRole('button', { name: row, exact: true })), `"How you got here" lists ${row}`);
    await u.tap('Joy');
    await u.personPage('Joy');
    assert.match(decodeURIComponent(page.url()), new RegExp(`/person/joy\\?trail=f:${tree.familyId}$`));
    // Back goes one step back in the trail, even after a reload.
    await page.reload();
    await u.personPage('Joy');
    await u.tap('Back');
    await u.expectText('Eldest first');
  } finally {
    await context.close();
  }
});

test('Opening / again reopens the tree this browser opened last; /?new=1 always starts a new one', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
    await u.personPage('Joy');
    await page.goto(`${h.BASE}/`);
    // Reopening the tree is opening it (your-families step 1): the phone has it and was not asked yet, so "Which one is you?".
    await u.expectText('Which one is you?');
    assert.match(page.url(), new RegExp(`/t/${tree.key}/who`));
    await page.goto(`${h.BASE}/?new=1`);
    // Start, with this phone's trees listed above the two doors (many family trees).
    await u.expectText('Your family trees');
    await u.expectText('Join a family tree');
    // An unknown address goes to Start, which reopens the remembered tree.
    await page.goto(`${h.BASE}/no/such/page`);
    await u.expectText('Which one is you?');
    assert.match(page.url(), new RegExp(`/t/${tree.key}/who`));
  } finally {
    await context.close();
  }
});

test('A bad, forged or malformed tree link shows the friendly message and "Start a family tree"', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  const k = tree.key;
  const forged = k.slice(0, -1) + (k.endsWith('A') ? 'B' : 'A'); // valid shape, wrong signature
  try {
    for (const bad of [forged, 'AAAAAAAAAAAAAAAAAAAAAAAAAAA', 'short', `${k}x`]) {
      await page.goto(`${h.BASE}/t/${bad}`);
      assert.ok(await u.see(BAD, 15_000), `friendly message for /t/${bad}`);
      await page.goto(`${h.BASE}/t/${bad}/person/joy`);
      assert.ok(await u.see(BAD, 15_000), `friendly message for a deep link into /t/${bad}`);
    }
    await u.expectText('Ask the person who sent you the link to send it again.');
    await u.shot('08-bad-link');
    await u.tap('Start a new family tree');
    await u.expectText('One family tree that your whole family builds together.');
    // A bad link must not become the remembered tree.
    await page.goto(`${h.BASE}/`);
    await u.expectText('Start a family tree');
  } finally {
    await context.close();
  }
});

test('A link to a removed person or family says so, with a way back', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/no-such-person`);
    await u.expectText('This person is no longer in the tree.');
    await u.tap('Go to Families');
    await u.expectHome();
    await page.goto(`${h.BASE}/t/${tree.key}/family/no-such-family`);
    await u.expectText('This family is no longer in the tree.');
    await page.goto(`${h.BASE}/t/${tree.key}/edit/no-such-person`);
    await u.expectText('This person is no longer in the tree.');
  } finally {
    await context.close();
  }
});

/*
 * Remove (S5) leaves every screen about the removed person in one navigation: back to where their
 * page was opened from, or, with nothing under it, to their family page alone. Back must not show
 * their page again; where the web cannot avoid it (an entry from before a reload) the page says
 * "This person is no longer in the tree." with a way out.
 */
const removeFromForm = async (u, name) => {
  await u.tap(`Edit ${name}'s details`);
  await u.tap(`Remove ${name} from the tree`);
  await u.tap(`Remove ${name}`);
  await u.waitStatus(new RegExp(`^Removed ${name} from the tree\\.`));
};
const path = (page) => new URL(page.url()).pathname;
const familyPath = () => `/t/${tree.key}/family/${tree.familyId}`;
/**
 * Waits for the address to reach `want` after a Remove: the status line can show before the router
 * has replaced the page, and production is slower (both tests failed once there, still on /edit/...).
 */
async function waitPath(page, want, message) {
  try {
    await page.waitForURL((url) => url.pathname === want, { timeout: h.LIVE ? 30_000 : 10_000, waitUntil: 'commit' });
  } catch {
    /* the assertion below says where it is */
  }
  assert.equal(path(page), want, message);
}

test('Remove from a person page opened by a link lands on their family page; Back does not reach their page', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const errors = h.watch(page);
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/kuttan`);
    await u.personPage('Kuttan');
    await removeFromForm(u, 'Kuttan');
    await waitPath(page, familyPath(), 'on the Kokkad family page');
    await u.expectText('Eldest first');
    assert.ok(!(await u.personRow('Kuttan').isVisible()), 'Kuttan is gone from the family page');
    // Their page and the form were both replaced: Back leaves the app instead of showing them.
    await page.goBack();
    await page.waitForTimeout(800);
    assert.ok(!/\/(person|edit)\/kuttan/.test(page.url()), `Back went to ${page.url()}`);
    assert.equal(await page.getByText('This person is no longer in the tree.').count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('Remove after a reload on the Edit form lands on their family page; Back shows "no longer in the tree" with a way out', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const errors = h.watch(page);
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/chacko`);
    await u.personPage('Chacko');
    await u.tap("Edit Chacko's details");
    await u.expectText("Edit Chacko's details");
    await page.reload();
    await u.tap('Remove Chacko from the tree');
    await u.tap('Remove Chacko');
    await u.waitStatus(/^Removed Chacko from the tree\./);
    await waitPath(page, familyPath(), 'on the Kokkad family page');
    await u.expectText('Eldest first');
    // The browser keeps the entry for his page from before the reload: it says so and offers a way out.
    await page.goBack();
    await u.expectText('This person is no longer in the tree.');
    await u.tap('Go to Families');
    await u.expectHome();
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('Families › family › person › Edit, change a field, Remove: no Discard question, back on the family page, Back goes home', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const errors = h.watch(page);
  const u = h.ui(page);
  try {
    await h.openHome(page, tree.key);
    await u.tapPerson('Kokkad family');
    await u.tapPerson('Thomas');
    await u.personPage('Thomas');
    await u.tap("Edit Thomas's details");
    await u.fill('Full name (if you know it)', 'Thomas Mathew Kokkad');
    await u.tap('Remove Thomas from the tree');
    await u.tap('Remove Thomas');
    await u.waitStatus(/^Removed Thomas from the tree\./);
    // A change typed before Remove is not "lost work": no Discard sheet.
    await u.expectNoText("What you typed here hasn't been saved.");
    await u.expectNoText('Discard your changes to Thomas?');
    await waitPath(page, familyPath(), 'back on the Kokkad family page');
    await u.expectText('Eldest first');
    await page.goBack();
    await u.expectHome();
    await waitPath(page, `/t/${tree.key}`, 'Back goes to Families, not to Thomas');
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('Remove someone with no family from a link lands on Families', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/drifter`);
    await u.personPage('Drifter');
    await removeFromForm(u, 'Drifter');
    await waitPath(page, `/t/${tree.key}`, 'on Families');
    await u.expectHome();
  } finally {
    await context.close();
  }
});

test('Static pages and headers: robots.txt disallows all; pages send noindex and no-referrer', T, async () => {
  const robots = await h.api('GET', '/robots.txt');
  assert.equal(robots.status, 200);
  assert.match(robots.text, /User-agent: \*\s+Disallow: \//);
  for (const p of ['/', `/t/${tree.key}`, `/t/${tree.key}/person/joy`]) {
    const r = await h.api('GET', p);
    assert.equal(r.status, 200, p);
    assert.match(r.headers.get('x-robots-tag') ?? '', /noindex/, `${p} x-robots-tag`);
    assert.equal(r.headers.get('referrer-policy'), 'no-referrer', `${p} referrer-policy`);
    assert.match(r.text, /<meta name="robots" content="noindex, nofollow"/);
  }
});

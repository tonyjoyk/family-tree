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
    ['S1 tree home', `/t/${k}`, 'Kokkad family tree'],
    ['S0c share', `/t/${k}/share`, 'Share the family tree'],
    ['S2 family', `/t/${k}/family/${f}`, 'Generation 1'],
    ['S2 no family yet', `/t/${k}/family/none`, 'Loner'],
    ['S3 person', `/t/${k}/person/joy`, "Edit Joy's details"],
    ['S3 person with trail', `/t/${k}/person/appu?trail=f:${f},p:mathew,p:joy`, "Edit Appu's details"],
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
  for (const [name, path, text] of routes()) {
    const context = await h.phone(browser);
    const page = await context.newPage();
    const errors = h.watch(page);
    const u = h.ui(page);
    try {
      await page.goto(`${h.BASE}${path}`);
      if (!(await u.see(text, 15_000))) problems.push(`${name}: "${text}" not shown on first open`);
      await page.reload();
      if (!(await u.see(text, 15_000))) problems.push(`${name}: "${text}" not shown after reload`);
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
    await u.expectText("Edit Appu's details");
    const trail = page.getByRole('navigation', { name: 'How you got here' }).filter({ visible: true }).last();
    assert.match((await trail.textContent()).replace(/\s+/g, ' '), /Families\s*2 more\s*Appu/);
    await u.tap('2 more. How you got here', 'link');
    for (const row of ['Families', 'Kokkad family', 'Joy']) assert.ok(await u.shown(page.getByRole('button', { name: row, exact: true })), `"How you got here" lists ${row}`);
    await u.tap('Joy');
    await u.expectText("Edit Joy's details");
    assert.match(decodeURIComponent(page.url()), new RegExp(`/person/joy\\?trail=f:${tree.familyId}$`));
    // Back goes one step back in the trail, even after a reload.
    await page.reload();
    await u.expectText("Edit Joy's details");
    await u.tap('Back');
    await u.expectText('Generation 1');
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
    await u.expectText("Edit Joy's details");
    await page.goto(`${h.BASE}/`);
    await u.expectText('Kokkad family tree');
    assert.match(page.url(), new RegExp(`/t/${tree.key}$`));
    await page.goto(`${h.BASE}/?new=1`);
    await u.expectText('One family tree that your whole family builds together.');
    // An unknown address goes to Start, which reopens the remembered tree.
    await page.goto(`${h.BASE}/no/such/page`);
    await u.expectText('Kokkad family tree');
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
    await u.expectText('Kokkad family tree');
    await page.goto(`${h.BASE}/t/${tree.key}/family/no-such-family`);
    await u.expectText('This family is no longer in the tree.');
    await page.goto(`${h.BASE}/t/${tree.key}/edit/no-such-person`);
    await u.expectText('This person is no longer in the tree.');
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

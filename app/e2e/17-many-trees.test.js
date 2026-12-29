'use strict';
/**
 * Suite 17: many family trees (multi-tree-directions-audit.md section 3). Start with two doors, the
 * two-step create with a family code, Share showing the code, a second phone finding the tree by name
 * and joining with the code, the returning list, no match, two families with the same name, and the
 * 320 px and 200% text checks of Start and the two keypad screens. Local only: it makes findable trees.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const T = { timeout: 120_000 };
const NAME = `Kokkad${h.uid().replace(/\D/g, '').slice(0, 4)}`;
let browser, a, b, ua, ub, errorsA, key;

before(async () => {
  assert.ok(!h.LIVE, 'suite 17 makes findable trees: local only');
  browser = await h.launch();
  const ctxA = await h.phone(browser);
  const ctxB = await h.phone(browser);
  a = await ctxA.newPage();
  b = await ctxB.newPage();
  errorsA = h.watch(a);
  h.watch(b, [/403|404|Forbidden|Not Found/]);
  h.trackUiTrees(a, '17-many-trees');
  ua = h.ui(a);
  ub = h.ui(b);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

/** A findable tree made through the API, tracked for clean-up. */
async function apiTree(name, code) {
  const r = await h.api('POST', '/api/trees', { name, familyName: name, code });
  assert.equal(r.status, 201, r.text);
  h.track(r.json.key, r.json.adminToken, '17-many-trees');
  return r.json;
}

test('phone A: Start shows two doors; the name, then a code; weak and short codes are refused by the field; Share shows the code', T, h.guard(() => a, 'many-create', async () => {
  await a.goto(`${h.BASE}/`);
  await ua.expectText('Open the link, or find your family and type its code.');
  assert.ok(await ua.shown(a.getByRole('button', { name: 'Join a family tree', exact: true })), 'Join is offered');
  await ua.shot('many-trees-01-start');
  await ua.tap('Start a family tree');
  await ua.expectText('Step 1 of 2');
  await ua.fill('What is your family called?', `${NAME} family`);
  await ua.shot('many-trees-02-create-name');
  await ua.tap('Choose a code');
  await ua.expectText('Choose a family code');
  await ua.expectText(`Anyone who finds ${NAME} and types this code can open and change the tree.`);
  await ua.shot('many-trees-03-create-code');
  await ua.fill('Family code', '12345');
  await ua.tap('Start the tree');
  await ua.expectText('Pick numbers that are harder to guess.');
  await ua.shot('many-trees-04-create-weak');
  await ua.fill('Family code', '4829');
  await ua.tap('Start the tree');
  await ua.expectText('Type all 5 numbers.');
  await ua.fill('Family code', '48 2-91');
  await ua.tap('Start the tree');
  await ua.expectText('Your family tree is ready');
  key = a.url().match(/\/t\/([A-Za-z0-9_-]+)\/share/)[1];
  assert.equal(await a.getByText('Family code: 4 8 2 9 1', { exact: true }).count(), 1, 'the code, read one number at a time');
  await ua.expectText('Anyone with the link, or the name and code, can change this tree.');
  await ua.expectText(`Send the link to your family. Or tell them to find ${NAME} and type the code.`);
  await ua.shot('many-trees-05-ready');
  assert.deepEqual(errorsA, []);
}));

test('phone B: finds the family by name (nothing before 4 letters), a wrong code is refused, the right code opens Home', T, h.guard(() => b, 'many-join', async () => {
  assert.ok(key, 'needs the tree from the first test');
  await b.goto(`${h.BASE}/`);
  await ub.tap('Join a family tree');
  await ub.expectText('Type the first 4 letters.');
  await ub.fill('Family name', NAME.slice(0, 3));
  await b.waitForTimeout(900);
  await ub.expectNoText(`${NAME} family`);
  await ub.fill('Family name', NAME.slice(0, 4).toLowerCase());
  await ub.expectText(`${NAME} family`);
  await ub.shot('many-trees-06-join-find');
  await ub.tap(`${NAME} family`);
  await ub.expectText(`Join the ${NAME} family tree`);
  await ub.shot('many-trees-07-join-code');
  await ub.fill('Family code', '482');
  await ub.tap('Open the tree');
  await ub.expectText('Type all 5 numbers.');
  await ub.fill('Family code', '48290');
  await ub.tap('Open the tree');
  await ub.expectText("That code doesn't match. Check the numbers and try again.");
  await ub.expectNoText('Pick another family'); // only one family was found
  await ub.shot('many-trees-08-join-wrong');
  await ub.fill('Family code', '48291');
  await ub.tap('Open the tree');
  await ub.expectText(`You're in the ${NAME} family tree.`);
  assert.match(b.url(), new RegExp(`/t/${key}`));
  // Joining goes on to "Which one is you?" (owner default, your-families step 1), or with nobody in the
  // tree yet to the family page; Home is one tap away.
  await b.waitForURL(new RegExp(`/t/${key}/(who|family/)`));
  if (/\/who/.test(b.url())) await ub.tap('Not now');
  await ub.tap('Families', 'tab');
  await ub.expectHome();
  await ub.shot('many-trees-09-joined-home');
}));

test('phone B: "Other family trees" opens Start with this phone\'s trees above the doors, and Back', T, h.guard(() => b, 'many-returning', async () => {
  await ub.tap('Other family trees', 'link');
  await ub.expectText('Your family trees');
  assert.ok(await ub.shown(b.getByRole('button', { name: `${NAME} family`, exact: true })), 'the tree is listed');
  assert.ok(await ub.shown(b.getByRole('button', { name: 'Back', exact: true })), 'Back is there');
  await ub.expectNoText('One family tree that your whole family builds together.');
  await ub.shot('many-trees-10-start-returning');
  await ub.tap(`${NAME} family`);
  await ub.expectText('Families');
  // `/` still reopens the last tree.
  await b.goto(`${h.BASE}/`);
  await b.waitForURL(new RegExp(`/t/${key}`));
}));

test('no match says what to do next and offers no Start button', T, h.guard(() => b, 'many-nomatch', async () => {
  await b.goto(`${h.BASE}/join`);
  await ub.fill('Family name', 'Zqzqzqxx');
  await ub.expectText('No family tree found with this name.');
  await ub.expectText('Check the spelling, or ask your family for the link.');
  assert.equal(await b.getByRole('button', { name: 'Start a family tree' }).filter({ visible: true }).count(), 0);
  await ub.shot('many-trees-11-join-nomatch');
}));

test('two families with the same name: each row says when it started; a wrong code offers "Pick another family", which keeps the name', T, h.guard(() => b, 'many-twins', async () => {
  const twin = `Chiramel${h.uid().replace(/\D/g, '').slice(0, 4)}`;
  await apiTree(twin, '73019');
  await apiTree(twin, '19560');
  await b.goto(`${h.BASE}/join`);
  await ub.fill('Family name', twin);
  const rows = b.getByRole('button', { name: new RegExp(`^${twin} family\\. Started [A-Z][a-z]{2} \\d{4}$`) });
  await rows.first().waitFor({ state: 'visible' });
  assert.equal(await rows.count(), 2, 'both rows show the month started');
  await ub.shot('many-trees-12-join-twins');
  await rows.first().click();
  await ub.expectText(`Join the ${twin} family tree`);
  await ub.fill('Family code', '10000');
  await ub.tap('Open the tree');
  await ub.expectText("That code doesn't match. Check the numbers and try again.");
  await ub.shot('many-trees-13-join-wrong-pick-another');
  await ub.tap('Pick another family', 'link');
  await ub.expectText('Join a family tree');
  assert.equal(await b.getByLabel('Family name', { exact: true }).inputValue(), twin, 'the typed name is kept');
  await rows.first().waitFor({ state: 'visible' });
  assert.equal(await rows.count(), 2);
}));

test('320 px and 200% text: Start, "Choose a family code" and the join code page fit, nothing cut off', T, h.guard(() => a, 'many-sizes', async () => {
  const other = `Varghese${h.uid().replace(/\D/g, '').slice(0, 4)}`;
  await apiTree(other, '73019');
  for (const [tag, opts, q] of [
    ['320', { viewport: { width: 320, height: 640 } }, ''],
    ['200pct', {}, '?textScale=2'],
  ]) {
    const ctx = await h.phone(browser, opts);
    const p = await ctx.newPage();
    h.trackUiTrees(p, '17-many-trees');
    const u = h.ui(p);
    const noSideScroll = async (what) => assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), `${what} at ${tag}: no sideways scroll`);
    await p.goto(`${h.BASE}/${q}`);
    await u.expectText('Nothing to sign up for');
    await noSideScroll('Start');
    await u.shot(`many-trees-${tag}-start`);
    await u.tap('Start a family tree');
    await u.fill('What is your family called?', 'Sizecheck');
    await u.tap('Choose a code');
    await u.expectText('Choose a family code');
    await u.fill('Family code', '12345');
    await u.tap('Start the tree');
    await u.expectText('Pick numbers that are harder to guess.');
    await noSideScroll('Choose a family code');
    assert.ok(await u.shown(p.getByRole('button', { name: 'Start the tree', exact: true })), 'Start the tree stays reachable');
    await u.shot(`many-trees-${tag}-create-code`);
    await p.goto(`${h.BASE}/join${q}`);
    await u.fill('Family name', other);
    await u.tap(`${other} family`);
    await u.fill('Family code', '10000');
    await u.tap('Open the tree');
    await u.expectText("That code doesn't match. Check the numbers and try again.");
    await noSideScroll('Join code');
    await u.shot(`many-trees-${tag}-join-code`);
    await ctx.close();
  }
}));

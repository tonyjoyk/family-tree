'use strict';
/**
 * Suite 36: "Add yourself" (your-families-step1.md, story H; 5.4). "Not here? Add your name" and
 * "Add yourself as Maria" open the live Add form titled "Add yourself", with "Family you were born
 * in" and the typed name carried in. Save makes her "you" and opens her own page with "Added
 * Maria."; Back with something typed asks "Discard this new person?" and returns to "Which one is
 * you?". Sample names only (Parambil, Gomez, Thomas). Screenshots: artifacts/local-yf-h-*.png.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree;
const T = { timeout: 120_000 };
const WHO = 'Which one is you?';

async function newPhone(opts = {}) {
  const context = await h.phone(browser, opts);
  const page = await context.newPage();
  return { context, page, u: h.ui(page), errors: h.watch(page) };
}
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).filter({ visible: true });
/** "Which one is you?", asked on opening the tree on a phone that has it (rule 5). */
async function openWho(p, q = '', key = tree.key) {
  await p.page.goto(`${h.BASE}/t/${key}/person/tom`);
  await p.u.personPage('Tom');
  await p.page.goto(`${h.BASE}/t/${key}${q}`);
  await heading(p.page, WHO).waitFor();
}

before(async () => {
  tree = await h.yourFamiliesTree('36-add-yourself');
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('from the pinned button: the form "Add yourself", "Family you were born in"; Back with something typed asks first', T, async () => {
  const p = await newPhone();
  const { page, u, errors } = p;
  await h.guard(() => page, 'add-yourself-pinned', async () => {
    await openWho(p);
    await u.tap('Not here? Add your name');
    await heading(page, 'Add yourself').waitFor();
    const name = u.vis(page.getByLabel('Name', { exact: true }));
    assert.equal(await name.inputValue(), '', 'nothing typed, nothing carried');
    await u.expectText('Family you were born in');
    await u.expectNoText('Family they were born in');
    // She is not asked whether she knows her own name (UX audit 3).
    await u.expectText('Full name (if different)');
    await u.expectNoText('Full name (if you know it)');
    // The live form: one black button, Save.
    assert.ok(await u.shown(page.getByRole('button', { name: 'Save', exact: true })));
    await u.shot('yf-h-form');
    await name.fill('Thomas');
    await u.tap('Back');
    await u.expectText('Discard this new person?');
    await u.tap('Discard');
    await heading(page, WHO).waitFor();
    assert.deepEqual(errors, []);
  })();
  await p.context.close();
});

test('from a search that finds nobody: the name is carried; Save makes her "you" and opens her page with "Added Maria."', T, async () => {
  const p = await newPhone();
  const { page, u, errors } = p;
  await h.guard(() => page, 'add-yourself-save', async () => {
    await openWho(p);
    await u.fill('Type your name', 'Maria');
    await u.tap('Add yourself as Maria');
    await heading(page, 'Add yourself').waitFor();
    assert.equal(await u.vis(page.getByLabel('Name', { exact: true })).inputValue(), 'Maria');
    await u.tap('Woman', 'radio');
    await u.tap('Save');
    await u.personPage('Maria');
    await u.waitStatus(/Added Maria\./);
    await u.shot('yf-h-her-page');
    const snap = await h.getTree(tree.key, (s) => s.people.some((x) => x.calledName === 'Maria'));
    assert.equal(snap.people.filter((x) => x.calledName === 'Maria').length, 1, 'one Maria, saved once');
    const maria = snap.people.find((x) => x.calledName === 'Maria');
    assert.deepEqual(await h.readMe(page, tree.key), { id: maria.id, asked: true, last: null });
    // Her page took the place of the form and the question: Back goes to Home.
    await u.tap('Back');
    await u.expectHome();
    // Not asked again.
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await page.waitForURL(/\/family\//);
    assert.equal(await heading(page, WHO).count(), 0);
    assert.deepEqual(errors, []);
  })();
  await p.context.close();
});

test('at 320 wide and at 200% text: the form wraps, nothing cut or sideways', T, async () => {
  for (const [w, q, name] of [
    [320, '?textScale=1', 'yf-h-form-320'],
    [375, '?textScale=2', 'yf-h-form-200'],
  ]) {
    const p = await newPhone({ viewport: { width: w, height: w === 320 ? 640 : 812 } });
    await h.guard(() => p.page, name, async () => {
      await openWho(p, q);
      await p.u.tap('Not here? Add your name');
      await heading(p.page, 'Add yourself').waitFor();
      assert.deepEqual(await h.sideways(p.page), []);
      await p.u.shot(name);
    })();
    await p.context.close();
  }
});

test('"Already in the tree?" never offers someone in memory as "you": Mary (in memory) is a new person', T, async () => {
  // A tree of its own: the Maria added above would be offered as a close spelling.
  const fresh = await h.yourFamiliesTree('36-add-yourself');
  const p = await newPhone();
  const { page, u, errors } = p;
  await h.guard(() => page, 'add-yourself-memory', async () => {
    await openWho(p, '', fresh.key);
    await u.tap('Not here? Add your name');
    await heading(page, 'Add yourself').waitFor();
    await u.vis(page.getByLabel('Name', { exact: true })).fill('Mary');
    await u.tap('Woman', 'radio');
    await u.tap('Save');
    await u.personPage('Mary');
    await u.expectNoText("Yes, it's the same Mary");
    const snap = await h.getTree(fresh.key, (s) => s.people.filter((x) => x.calledName === 'Mary').length === 2);
    const mine = snap.people.find((x) => x.calledName === 'Mary' && !x.inMemory);
    assert.equal((await h.readMe(page, fresh.key)).id, mine.id, 'she is the new Mary, not the one in memory');
    assert.deepEqual(errors, []);
  })();
  await p.context.close();
});

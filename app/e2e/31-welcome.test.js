'use strict';
/**
 * Suite 31: the welcome page, plain and "For Rosa" (your-families-step1.md, story C; 5.1, routing
 * rules 3 and 4). A tree opened for the first time on a phone shows the plain welcome once; a link
 * for one person (`#p=`) shows "For Rosa" with who she is and "I'm not Rosa", and the name leaves
 * the address bar; on a phone that knows someone else the name is ignored; a name of someone in
 * memory reads as no name. Sample names only (Parambil, Gomez). Screenshots: artifacts/local-yf-c-*.png.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree;
const T = { timeout: 120_000 };
const OPEN = 'Open the Parambil tree';

/** A new phone (nothing kept), with its page, helpers and error list. */
async function newPhone(opts = {}) {
  const context = await h.phone(browser, opts);
  const page = await context.newPage();
  return { context, page, u: h.ui(page), errors: h.watch(page) };
}
const openButton = (page) => page.getByRole('button', { name: OPEN, exact: true }).filter({ visible: true });
/** Visible texts of the welcome page, top to bottom. */
const welcomeTexts = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('div[dir], [role=heading], [role=button], [role=link]')]
      .filter((e) => e.getBoundingClientRect().height > 0 && !e.querySelector('div[dir]') && e.textContent.trim())
      .map((e) => e.textContent.replace(/\u00a0/g, ' ').trim())
      .filter((x, i, a) => a.indexOf(x) === i),
  );

before(async () => {
  tree = await h.yourFamiliesTree('31-welcome');
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('a first open shows the plain welcome: the family square, "Parambil family tree", the count and one black button', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.guard(() => page, 'welcome-plain', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await openButton(page).waitFor();
    assert.match(page.url(), new RegExp(`/t/${tree.key}$`), 'the welcome is at the tree address');
    const texts = await welcomeTexts(page);
    for (const want of ['Parambil family tree', '8 people', OPEN]) assert.ok(texts.includes(want), `${want} in ${JSON.stringify(texts)}`);
    assert.ok(!texts.some((x) => /^For |^I'm not /.test(x)), 'no "For" line and no "I\'m not" link on a plain link');
    assert.equal(await page.getByRole('heading', { name: 'Parambil family tree', exact: true }).count(), 1, 'the title is the H1');
    assert.equal(await page.getByRole('tab').count(), 0, 'no tab bar');
    assert.deepEqual(await h.sideways(page), []);
    assert.deepEqual(await h.smallTargets(page), []);
    await u.shot('yf-c-welcome');
    // On: "Which one is you?" (story D).
    await openButton(page).click();
    await u.expectText('Which one is you?');
    await u.tap('Not now');
    await page.getByRole('heading', { name: 'Parambil family', exact: true }).filter({ visible: true }).waitFor();
    // A second open on this phone never shows the plain welcome.
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await page.getByRole('heading', { name: 'Parambil family', exact: true }).filter({ visible: true }).waitFor();
    assert.equal(await openButton(page).count(), 0, 'no welcome the second time');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('a tree already on this phone never shows the plain welcome', T, async () => {
  const { context, page, u } = await newPhone();
  await h.guard(() => page, 'welcome-known', async () => {
    // The tree was opened here before (a deep link), so the phone has it: no welcome, the question.
    await page.goto(`${h.BASE}/t/${tree.key}/person/tom`);
    await u.personPage('Tom');
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await u.expectText('Which one is you?');
    assert.equal(await openButton(page).count(), 0);
  })();
  await context.close();
});

test('a link for one person shows "For Rosa", who she is and "I\'m not Rosa"; the name leaves the address bar', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.guard(() => page, 'welcome-named', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}#p=rosa`);
    await openButton(page).waitFor();
    assert.ok(!page.url().includes('#'), `the name is taken out of the address: ${page.url()}`);
    const texts = await welcomeTexts(page);
    const at = (x) => texts.indexOf(x);
    for (const want of ['For Rosa', 'Parambil family tree', "George's wife · Annie's mother", OPEN, "I'm not Rosa"]) assert.ok(at(want) >= 0, `${want} in ${JSON.stringify(texts)}`);
    assert.ok(at('For Rosa') < at('Parambil family tree') && at('Parambil family tree') < at("George's wife · Annie's mother"), 'For Rosa above the title, who she is under it');
    assert.equal(await page.getByRole('button').filter({ visible: true }).count(), 1, 'one button; "I\'m not Rosa" is a link');
    assert.deepEqual(await h.smallTargets(page), []);
    await u.shot('yf-c-welcome-for-rosa');
    // Open: she is Rosa, and lands on her family page with no greeting line.
    await openButton(page).click();
    await page.getByRole('heading', { name: 'Parambil family', exact: true }).filter({ visible: true }).waitFor();
    assert.deepEqual(await h.readMe(page, tree.key), { id: 'rosa', asked: true, last: tree.P });
    await page.waitForTimeout(500);
    assert.ok(!(await u.status()).includes('Hello'), 'no greeting line after a link for one person');
    // Back reaches Home, not the welcome again.
    await u.tap('Back');
    await u.expectText('Parambil family tree');
    assert.ok(await u.shown(page.getByRole('button', { name: 'Add a family', exact: true })), 'Home');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('"I\'m not Rosa" opens "Which one is you?"', T, async () => {
  const { context, page, u } = await newPhone();
  await h.guard(() => page, 'welcome-not-me', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}#p=rosa`);
    await u.tap("I'm not Rosa", 'link');
    await u.expectText('Which one is you?');
    assert.equal((await h.readMe(page, tree.key))?.id ?? null, null, 'nothing changes until she picks someone');
    // Back: the page she came from.
    await u.tap('Back');
    await u.expectText('For Rosa');
  })();
  await context.close();
});

test('on a phone that knows someone else, the name on a link is ignored', T, async () => {
  const { context, page, u } = await newPhone();
  await h.seedMe(context, tree.key, { id: 'elsa', asked: true });
  await h.guard(() => page, 'welcome-ignored', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}#p=rosa`);
    await page.getByRole('heading', { name: 'Parambil family', exact: true }).filter({ visible: true }).waitFor();
    await u.expectNoText('For Rosa');
    assert.equal((await h.readMe(page, tree.key)).id, 'elsa');
    assert.ok(!page.url().includes('#p='), 'the name still leaves the address bar');
  })();
  await context.close();
});

test('a link naming someone in memory, or no one in the tree, is a plain link', T, async () => {
  const { context, page, u } = await newPhone();
  await h.guard(() => page, 'welcome-memory', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}#p=mary`);
    await openButton(page).waitFor();
    await u.expectNoText('For Mary');
    await u.expectNoText("I'm not Mary");
    await u.expectText('8 people');
  })();
  await context.close();
  const other = await newPhone();
  await h.guard(() => other.page, 'welcome-unknown', async () => {
    await other.page.goto(`${h.BASE}/t/${tree.key}#p=nobody`);
    await openButton(other.page).waitFor();
    assert.equal(await other.page.getByText(/^For /).filter({ visible: true }).count(), 0);
  })();
  await other.context.close();
});

test('at 320 wide and at 200% text: both welcomes wrap, nothing cut or sideways', T, async () => {
  for (const [w, q, suffix] of [
    [320, '?textScale=1', '320'],
    [375, '?textScale=2', '200'],
  ]) {
    for (const [hash, name] of [
      ['', 'yf-c-welcome'],
      ['#p=rosa', 'yf-c-welcome-for-rosa'],
    ]) {
      const { context, page, u } = await newPhone({ viewport: { width: w, height: w === 320 ? 640 : 812 } });
      await h.guard(() => page, `${name}-${suffix}`, async () => {
        await page.goto(`${h.BASE}/t/${tree.key}${q}${hash}`);
        await openButton(page).waitFor();
        assert.deepEqual(await h.sideways(page), []);
        assert.deepEqual(await h.smallTargets(page), []);
        if (hash) {
          // Who she is breaks after the dot first, never inside "Annie's mother" (UX audit 4).
          const lines = await page.evaluate(() => {
            const el = [...document.querySelectorAll('div[dir]')].find((d) => d.getBoundingClientRect().height > 0 && !d.querySelector('div[dir]') && d.textContent.replace(/\u00a0/g, ' ').includes("George's wife · Annie's mother"));
            return el ? el.innerText.split('\n').map((x) => x.replace(/\u00a0/g, ' ').trim()).filter(Boolean) : null;
          });
          assert.ok(lines, 'the line is there');
          if (lines.length > 1) assert.deepEqual(lines, ["George's wife ·", "Annie's mother"], `breaks after the dot: ${JSON.stringify(lines)}`);
        }
        await u.shot(`${name}-${suffix}`);
      })();
      await context.close();
    }
  }
});

test('an empty tree: "Open" goes to the family page, and Back reaches Home, not the welcome again', T, async () => {
  const empty = await h.createTree('Thomas', '31-welcome');
  const { context, page, u, errors } = await newPhone();
  await h.guard(() => page, 'welcome-empty', async () => {
    await page.goto(`${h.BASE}/t/${empty.key}`);
    await page.getByRole('button', { name: 'Open the Thomas tree', exact: true }).filter({ visible: true }).click();
    await page.waitForURL(/\/family\//);
    await u.tap('Back');
    await u.expectHome();
    assert.equal(await page.getByRole('button', { name: 'Open the Thomas tree', exact: true }).filter({ visible: true }).count(), 0);
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

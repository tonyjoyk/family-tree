'use strict';
/**
 * Suite 38: the privacy note at /privacy (design/veedu/PRIVACY-NOTE.md). Exactly its title and five
 * lines, nothing more and no "Accept"; it fits one screen at 375 px and normal text; at 200% it
 * scrolls with nothing cut or sideways; the support address is selectable text and a mailto link.
 * One tap from Start ("How Veedu keeps your tree private"), the Share sheet ("Privacy") and the beta
 * notice ("Read more"), each a 48 px target. Sample names only (Parambil). Screenshots:
 * artifacts/local-privacy-*.png.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree;
const T = { timeout: 120_000 };
const TITLE = 'Your family tree is for your family';
const EMAIL = 'veedusupport@gmail.com';
const LINES = [
  'Anyone with the link or the family code can see and change your tree. Share it only with family.',
  'What you add is used only for your family tree. We never sell it or share it, and there are no ads.',
  'The number of the person who started the tree is locked away and never shown.',
  'A copy is saved every day, so mistakes can be undone.',
  `To remove someone, open them and tap Edit. To remove a whole tree, write to ${EMAIL}.`,
];

async function newPhone(opts = {}) {
  const context = await h.phone(browser, opts);
  const page = await context.newPage();
  return { context, page, u: h.ui(page), errors: h.watch(page) };
}
const title = (page) => page.getByRole('heading', { name: TITLE, exact: true }).filter({ visible: true });
/** The note's lines as shown: list items, spaces made plain. */
const shownLines = (page) =>
  page.evaluate(() => [...document.querySelectorAll('[role=listitem]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.textContent.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()));
/** How far the page scrolls: 0 when it fits one screen. */
const overflow = (page) =>
  page.evaluate(() => Math.max(0, ...[document.scrollingElement, ...document.querySelectorAll('div')].filter((d) => d && /auto|scroll/.test(getComputedStyle(d).overflowY) || d === document.scrollingElement).map((d) => d.scrollHeight - d.clientHeight)));

before(async () => {
  tree = await h.yourFamiliesTree('38-privacy');
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('the note: its title and five lines word for word, no Accept, one screen at 375 px and normal text', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.guard(() => page, 'privacy', async () => {
    await page.goto(`${h.BASE}/privacy?textScale=1`);
    await title(page).waitFor();
    assert.equal(await page.title(), TITLE);
    assert.deepEqual(await shownLines(page), LINES, 'the five lines of PRIVACY-NOTE.md, nothing more');
    const buttons = await page.getByRole('button').filter({ visible: true }).allTextContents();
    assert.deepEqual(buttons.map((b) => b.trim()).filter(Boolean), [], `no button with words, no Accept: ${JSON.stringify(buttons)}`);
    assert.equal(await page.getByRole('button', { name: 'Back', exact: true }).filter({ visible: true }).count(), 1, 'Back in the top bar');
    assert.equal(await overflow(page), 0, 'fits one screen with no scrolling');
    // The last line is above the fold.
    const last = await page.getByRole('listitem').filter({ visible: true }).last().boundingBox();
    assert.ok(last.y + last.height <= 812, `the fifth line ends at ${last.y + last.height}`);
    // The address: a mailto link whose words can be selected and copied.
    const mail = page.getByRole('link', { name: EMAIL, exact: true }).filter({ visible: true });
    assert.equal(await mail.count(), 1);
    assert.equal(await mail.getAttribute('href'), `mailto:${EMAIL}`);
    assert.notEqual(await mail.evaluate((e) => getComputedStyle(e).userSelect || getComputedStyle(e).webkitUserSelect), 'none', 'the address can be selected');
    const picked = await mail.evaluate((e) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      return sel.toString();
    });
    assert.equal(picked, EMAIL, 'selecting it gives the plain address');
    assert.ok((await mail.boundingBox()).height >= 20);
    assert.deepEqual(await h.smallTargets(page), []);
    await u.shot('privacy');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('at 320 wide and at 200% text: it wraps and scrolls, nothing cut or sideways', T, async () => {
  for (const [w, q, name] of [
    [320, '?textScale=1', 'privacy-320'],
    [375, '?textScale=2', 'privacy-200'],
  ]) {
    const { context, page, u } = await newPhone({ viewport: { width: w, height: w === 320 ? 640 : 812 } });
    await h.guard(() => page, name, async () => {
      await page.goto(`${h.BASE}/privacy${q}`);
      await title(page).waitFor();
      assert.deepEqual(await shownLines(page), LINES);
      assert.deepEqual(await h.sideways(page), []);
      assert.deepEqual(await h.smallTargets(page), []);
      await u.shot(name);
      // The end can be reached: the address is on screen after scrolling.
      const mail = page.getByRole('link', { name: EMAIL, exact: true }).filter({ visible: true });
      await mail.scrollIntoViewIfNeeded();
      const box = await mail.boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= (w === 320 ? 640 : 812), 'the address scrolls into view');
      if (q.endsWith('2')) await u.shot(`${name}-end`);
    })();
    await context.close();
  }
});

test('one tap from Start: "How Veedu keeps your tree private"; Back returns', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.guard(() => page, 'privacy-from-start', async () => {
    await page.goto(`${h.BASE}/?new=1`);
    const open = page.getByRole('link', { name: 'How Veedu keeps your tree private', exact: true }).filter({ visible: true });
    await open.waitFor();
    assert.ok((await open.boundingBox()).height >= 47.5, '48 target');
    await u.shot('privacy-link-start');
    await open.click();
    await title(page).waitFor();
    assert.match(page.url(), /\/privacy$/);
    await u.tap('Back');
    await u.expectText('Start a family tree');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('one tap from the Share sheet ("Privacy", a quiet line) and from the beta notice ("Read more")', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.guard(() => page, 'privacy-from-tree', async () => {
    await h.openHome(page, tree.key);
    // The beta notice.
    const more = page.getByRole('link', { name: 'Read more', exact: true }).filter({ visible: true });
    assert.ok(await u.shown(more));
    assert.ok((await more.boundingBox()).height >= 47.5, '48 target');
    assert.deepEqual(await h.smallTargets(page), []);
    await u.shot('privacy-link-beta');
    await more.click();
    await title(page).waitFor();
    await u.tap('Back');
    await u.expectHome();
    // The Share sheet.
    await u.tap('Share');
    const quiet = page.getByRole('link', { name: 'Privacy', exact: true }).filter({ visible: true });
    assert.ok(await u.shown(quiet));
    assert.ok((await quiet.boundingBox()).height >= 47.5, '48 target');
    await u.shot('privacy-link-share');
    await quiet.click();
    await title(page).waitFor();
    await u.tap('Back');
    await u.expectHome();
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

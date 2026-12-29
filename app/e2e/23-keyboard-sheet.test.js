'use strict';
/**
 * Suite 23: sheets and the form's Save stay above the on-screen keyboard (QA, 28 Dec 2026: the "Add a
 * family" sheet's button was under the keyboard). Android Chrome resizes the page for the keyboard
 * (viewport meta interactive-widget=resizes-content); here the keyboard is simulated the same way, by
 * taking ~300 px off the viewport's height. Sample names only (Parambil). Screenshot:
 * artifacts/local-sheet-keyboard.png (375 wide, 2x).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const inView = async (loc) => {
  const b = await loc.boundingBox();
  const vh = await page.evaluate(() => window.visualViewport?.height ?? window.innerHeight);
  return !!b && b.y >= 0 && b.y + b.height <= vh + 0.5;
};

before(async () => {
  tree = await h.createTree('Parambil', '23-keyboard-sheet');
  await h.seed(tree.key, [h.put(h.person({ id: 'annie', calledName: 'Annie', gender: 'f', familyId: tree.familyId, birthDate: '1967' }))]);
  browser = await h.launch();
  context = await h.phone(browser);
  page = await context.newPage();
  errors = h.watch(page);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('The viewport lets the keyboard resize the page', T, h.guard(() => page, 'kb-meta', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}`);
  const meta = await page.evaluate(() => document.querySelector('meta[name=viewport]')?.getAttribute('content'));
  assert.match(meta, /interactive-widget=resizes-content/);
}));

test('"Add a family": with the keyboard open the sheet and its "Add family" button sit above it', T, h.guard(() => page, 'kb-sheet', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${h.BASE}/t/${tree.key}?textScale=1`);
  await u.tap('Add a family');
  const field = u.vis(page.getByLabel('What is this family called?', { exact: true }));
  await field.waitFor();
  await page.setViewportSize({ width: 375, height: 512 }); // the keyboard takes ~300
  await field.fill('Gomez');
  const add = u.vis(page.getByRole('button', { name: 'Add family', exact: true }));
  assert.ok(await inView(add), 'the button is in view above the keyboard');
  assert.ok(await inView(field), 'the field is in view');
  // UX audit F1: the 5 px focus ring (2 white, 3 blue) is not cut off at the sides by the sheet's scroll area.
  const room = await field.evaluate((el) => {
    let a = el.parentElement;
    while (a && getComputedStyle(a).overflowX === 'visible') a = a.parentElement;
    const f = el.getBoundingClientRect();
    const r = a.getBoundingClientRect();
    return Math.min(f.left - r.left, r.right - f.right);
  });
  assert.ok(room >= 5, `room for the ring at the sides: ${room}px`);
  await page.waitForTimeout(300);
  await u.shot('sheet-keyboard');
  await page.setViewportSize({ width: 375, height: 812 });
}));

test('The form: the focused field and Save stay in view with the keyboard open', T, h.guard(() => page, 'kb-form', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/edit/annie?textScale=1`);
  await u.expectText("Edit Annie's details");
  await page.setViewportSize({ width: 375, height: 512 });
  const age = u.vis(page.getByLabel('Age in years', { exact: true }));
  await age.focus();
  await age.scrollIntoViewIfNeeded();
  assert.ok(await inView(age), 'the focused field is in view');
  assert.ok(await inView(u.vis(page.getByRole('button', { name: 'Save', exact: true }))), 'Save is docked above the keyboard');
  await page.setViewportSize({ width: 375, height: 812 });
  assert.deepEqual(errors, []);
}));

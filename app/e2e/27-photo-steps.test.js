'use strict';
/**
 * Suite 27: photos, the chosen badge and the steps around the camera (design/wireframes/photo-badge/,
 * "Chosen: F1, 32 px" and "After the shutter"; RULES.md Exceptions, 64 px buttons). The badge is a
 * 32 px deep-teal circle centred 6 px outside the avatar's lower right, a 48 px target. The sheet
 * offers "Choose photo" first. Before the camera, the first two times on this phone: "After the photo,
 * tap ✓ to use it." and a 64 px "Open the camera". The cropper: 64 px black "Use this photo", outlined
 * "Take again" (or "Choose another"), "Cancel" last. Sample names only (Parambil); the fixture is a
 * synthetic drawing. Screenshots: artifacts/local-photo-*.png (375 wide, 2x).
 */
const path = require('node:path');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const FIXTURE = path.join(__dirname, 'fixtures', 'synthetic-portrait.jpg');
const FIXTURE_2 = path.join(__dirname, 'fixtures', 'synthetic-portrait-2.jpg');
let browser, context, page, u, errors, tree;
const T = { timeout: 180_000 };
const sheet = () => page.getByRole('dialog', { name: "Clara's photo" }).filter({ visible: true });
const buttonsIn = (loc) => loc.getByRole('button').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.getAttribute('aria-label') || e.textContent.trim()).filter((l) => l && l !== 'Close'));

before(async () => {
  tree = await h.createTree('Parambil', '27-photo-steps');
  await h.seed(tree.key, [h.put(h.person({ id: 'clara', calledName: 'Clara', gender: 'f', familyId: tree.familyId, birthDate: '1961' }))]);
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

test('The badge: 32 px deep teal, white ring, centred 6 px outside the lower right; a 48 px target', T, h.guard(() => page, 'photo-badge', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/clara?textScale=1`);
  await u.personPage('Clara');
  const av = await u.vis(page.getByTestId('heading-avatar')).boundingBox();
  const dot = u.vis(page.getByTestId('avatar-camera-dot'));
  const d = await dot.boundingBox();
  assert.ok(Math.abs(d.width - 32) <= 1 && Math.abs(d.height - 32) <= 1, `32 px (${d.width})`);
  const style = await dot.evaluate((el) => ({ bg: getComputedStyle(el).backgroundColor, ring: getComputedStyle(el).borderTopColor, w: getComputedStyle(el).borderTopWidth }));
  assert.equal(style.bg, 'rgb(0, 95, 89)');
  assert.equal(style.ring, 'rgb(255, 255, 255)');
  assert.equal(style.w, '2px');
  const cx = av.x + av.width / 2;
  const cy = av.y + av.height / 2;
  const dist = Math.hypot(d.x + d.width / 2 - cx, d.y + d.height / 2 - cy);
  assert.ok(Math.abs(dist - (av.width / 2 + 6)) <= 2, `centre ${dist.toFixed(1)} from the avatar's centre`);
  const target = await page.getByRole('button', { name: 'Add a photo of Clara', exact: true }).boundingBox();
  assert.ok(target.width >= 48 && target.height >= 48);
  await u.shot('photo-badge');
}));

test('An empty avatar opens the sheet; "Choose photo" comes first', T, h.guard(() => page, 'photo-sheet-order', async () => {
  await u.vis(page.getByTestId('heading-avatar')).click();
  await sheet().waitFor();
  assert.deepEqual(await buttonsIn(sheet()), ['Choose a photo of Clara', 'Take a photo of Clara']);
  await page.waitForTimeout(300);
  await u.shot('photo-sheet');
}));

test('Take photo: the first two times a step comes first; the cropper has 64 px "Use this photo", "Take again", "Cancel" last', T, h.guard(() => page, 'photo-camera', async () => {
  await sheet().getByRole('button', { name: 'Take a photo of Clara' }).click();
  await u.expectText('After the photo, tap ✓ to use it.');
  const open = u.vis(page.getByRole('button', { name: 'Open the camera', exact: true }));
  assert.ok((await open.boundingBox()).height >= 64, 'a 64 px "Open the camera"');
  await page.waitForTimeout(300);
  await u.shot('photo-before-camera');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), open.click()]);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('[data-testid="photo-input"]')].pop()?.getAttribute('capture')), 'environment');
  await chooser.setFiles(FIXTURE);
  const use = u.vis(page.getByRole('button', { name: 'Use this photo', exact: true }));
  await use.waitFor({ state: 'visible', timeout: 20_000 });
  assert.ok((await use.boundingBox()).height >= 64, 'a 64 px "Use this photo"');
  const crop = page.getByRole('dialog', { name: "Clara's photo" }).filter({ visible: true }).last();
  const order = (await buttonsIn(crop)).filter((l) => !/smaller|bigger/.test(l));
  assert.deepEqual(order, ['Use this photo', 'Take again', 'Cancel']);
  assert.ok((await u.vis(page.getByRole('button', { name: 'Take again', exact: true })).boundingBox()).height >= 64);
  await page.waitForTimeout(500);
  await u.shot('photo-crop');
  // "Take again" opens the camera again, without the step.
  const [again] = await Promise.all([page.waitForEvent('filechooser'), u.tap('Take again')]);
  assert.equal(await page.evaluate(() => [...document.querySelectorAll('[data-testid="photo-input"]')].pop()?.getAttribute('capture')), 'environment');
  await again.setFiles([]);
  await u.tap('Cancel');
  // The second time: the step again. The third: straight to the camera.
  await u.tap('Add a photo of Clara');
  await sheet().getByRole('button', { name: 'Take a photo of Clara' }).click();
  await u.expectText('After the photo, tap ✓ to use it.');
  await u.tap('Cancel');
  await u.tap('Add a photo of Clara');
  const [third] = await Promise.all([page.waitForEvent('filechooser'), sheet().getByRole('button', { name: 'Take a photo of Clara' }).click()]);
  await third.setFiles([]);
  assert.deepEqual(errors, []);
}));

test('Choose photo: the cropper offers "Choose another"; at 200% the buttons stay in reach', T, h.guard(() => page, 'photo-choose-200', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/clara?textScale=2`);
  await u.personPage('Clara');
  await u.tap('Add a photo of Clara');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), sheet().getByRole('button', { name: 'Choose a photo of Clara' }).click()]);
  await chooser.setFiles(FIXTURE);
  const use = u.vis(page.getByRole('button', { name: 'Use this photo', exact: true }));
  await use.waitFor({ state: 'visible', timeout: 20_000 });
  await u.vis(page.getByRole('button', { name: 'Choose another', exact: true })).waitFor();
  const b = await use.boundingBox();
  assert.ok(b.y + b.height <= 812, `"Use this photo" in reach without scrolling (${Math.round(b.y + b.height)})`);
  await page.waitForTimeout(500);
  await u.shot('photo-crop-200');
  await u.tap('Cancel');
  assert.deepEqual(errors, []);
}));

test('"Choose another": the old photo goes at once and "Use this photo" waits for the new one (code review S1)', T, h.guard(() => page, 'photo-choose-another', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/clara?textScale=1`);
  await u.personPage('Clara');
  await u.tap('Add a photo of Clara');
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), sheet().getByRole('button', { name: 'Choose a photo of Clara' }).click()]);
  await chooser.setFiles(FIXTURE);
  const use = u.vis(page.getByRole('button', { name: 'Use this photo', exact: true }));
  await use.waitFor({ state: 'visible', timeout: 20_000 });
  const cropImg = () => page.getByTestId('photo-crop-area').locator('img');
  await cropImg().waitFor();
  await page.waitForFunction(() => document.querySelector('[aria-label="Use this photo"]')?.getAttribute('aria-disabled') !== 'true');
  const first = await cropImg().getAttribute('src');
  // Hold the next picture's decoding, so the moment before it is ready can be seen.
  await page.evaluate(() => {
    const real = window.createImageBitmap.bind(window);
    window.__release = null;
    const gate = new Promise((r) => (window.__release = r));
    window.createImageBitmap = async (...a) => (await gate, real(...a));
  });
  const [again] = await Promise.all([page.waitForEvent('filechooser'), u.tap('Choose another')]);
  await again.setFiles(FIXTURE_2);
  await page.waitForTimeout(300);
  assert.equal(await use.getAttribute('aria-disabled'), 'true', '"Use this photo" waits for the new photo');
  assert.equal(await cropImg().count(), 0, 'the old photo is not shown');
  await page.evaluate(() => window.__release());
  await cropImg().waitFor();
  await page.waitForFunction(() => document.querySelector('[aria-label="Use this photo"]')?.getAttribute('aria-disabled') !== 'true');
  assert.notEqual(await cropImg().getAttribute('src'), first, 'the new photo is shown');
  await page.waitForTimeout(500);
  await u.tap('Use this photo');
  await u.waitStatus(/^Saved Clara's photo\.$/, 30_000);
  assert.deepEqual(errors, []);
}));

test('With a photo: the 32 px badge overlaps it by about a quarter, white ring showing', T, h.guard(() => page, 'photo-badge-with-photo', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/clara?textScale=1`);
  await u.personPage('Clara');
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="heading-avatar"] img')].some((i) => i.complete && i.naturalWidth > 0), null, { timeout: 20_000 });
  const av = await u.vis(page.getByTestId('heading-avatar')).boundingBox();
  const dot = u.vis(page.getByTestId('avatar-camera-dot'));
  const d = await dot.boundingBox();
  assert.ok(Math.abs(d.width - 32) <= 1 && Math.abs(d.height - 32) <= 1, `32 px (${d.width})`);
  const style = await dot.evaluate((el) => ({ ring: getComputedStyle(el).borderTopColor, w: getComputedStyle(el).borderTopWidth }));
  assert.equal(style.ring, 'rgb(255, 255, 255)');
  assert.equal(style.w, '2px');
  // How much of the badge lies over the photo: sample the badge's circle.
  const R = av.width / 2, r = d.width / 2;
  const [ax, ay, bx, by] = [av.x + R, av.y + R, d.x + r, d.y + r];
  let inside = 0, all = 0;
  for (let x = -r; x <= r; x += 0.5) for (let y = -r; y <= r; y += 0.5) {
    if (x * x + y * y > r * r) continue;
    all++;
    if ((bx + x - ax) ** 2 + (by + y - ay) ** 2 <= R * R) inside++;
  }
  const share = inside / all;
  assert.ok(share > 0.15 && share < 0.35, `about a quarter of the badge over the photo (${Math.round(share * 100)}%)`);
  assert.equal(await page.getByRole('button', { name: "Edit Clara's photo", exact: true }).count(), 1);
  await page.waitForTimeout(300);
  await u.shot('photo-badge-with-photo');
  assert.deepEqual(errors, []);
}));

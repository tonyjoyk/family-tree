'use strict';
/**
 * Suite 13: profile photos (photos-architecture.md; photos UX audit). Add a photo from the person page
 * (the camera badge or the heading avatar; pick, circle crop, "Use this photo"), see it in the heading and in
 * rows, Take, Choose and Delete in the "Joy's photo" sheet (safe-first confirmation), the enlarged photo, reload, offline
 * upload, uploading and failure states, a broken image falling back to the figure, no photo actions
 * on "Name not added", and the 320 px / 200% text floor for the page and the cropper.
 * The fixture is a synthetic drawing (e2e/fixtures/synthetic-portrait.jpg), not a photo of anyone.
 */
const path = require('node:path');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const FIXTURE = path.join(__dirname, 'fixtures', 'synthetic-portrait.jpg');
// A second synthetic drawing (another ground, face and shirt), so two people never share a picture.
const FIXTURE_2 = path.join(__dirname, 'fixtures', 'synthetic-portrait-2.jpg');
let browser, context, page, u, errors, tree;
const T = { timeout: 180_000 };
const joy = (s) => s.people.find((p) => p.id === 'joy');

before(async () => {
  tree = await h.createTree('Kokkad', '13-photos');
  await h.seed(tree.key, [
    h.put(h.person({ id: 'appu', calledName: 'Appu', gender: 'm', familyId: tree.familyId })),
    h.put(h.person({ id: 'joy', calledName: 'Joy', gender: 'm', familyId: tree.familyId, fatherId: 'appu', birthDate: '1964-08-14' })),
    h.put(h.person({ id: 'ann', calledName: 'Ann', gender: 'f', familyId: tree.familyId, fatherId: 'joy', motherId: 'ph' })),
    h.put(h.person({ id: 'ph', calledName: '', isPlaceholder: true, gender: 'f', familyId: tree.familyId })),
  ]);
  browser = await h.launch();
  context = await h.phone(browser);
  page = await context.newPage();
  // A photo removed or replaced on another phone answers 404 until the page catches up.
  errors = h.watch(page, [/Failed to load resource/]);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

/** The photos drawn in avatars: their image address and whether the picture loaded. */
async function avatarPhotos(p = page) {
  return p.evaluate(() =>
    [...document.querySelectorAll('[data-testid="avatar-photo"] img')]
      .filter((img) => img.getBoundingClientRect().width > 0)
      .map((img) => ({ src: img.getAttribute('src'), loaded: img.complete && img.naturalWidth > 0, size: Math.round(img.getBoundingClientRect().width) })),
  );
}

async function waitPhotos(pred, timeout = 15_000, p = page) {
  const end = Date.now() + timeout;
  let last;
  while (Date.now() < end) {
    last = await avatarPhotos(p);
    if (pred(last)) return last;
    await p.waitForTimeout(200);
  }
  throw new assert.AssertionError({ message: `avatar photos never matched; last ${JSON.stringify(last)}` });
}

/**
 * The photo sheet (WhatsApp's pattern): opened by the camera badge ("Add a photo of Joy", "Edit Joy's photo"), or by the
 * heading avatar while there is no photo; "Take photo" or "Choose photo" then opens the picker.
 * Returns the file chooser and the picker input's `capture` attribute.
 */
async function sheetPicker(p, opener, row = 'Choose photo') {
  const ux = h.ui(p);
  if (opener === 'avatar') await ux.vis(p.getByTestId('heading-avatar')).click();
  else await ux.tap(opener);
  const sheet = p.getByRole('dialog', { name: /'s photo$/ }).filter({ has: p.getByRole('button', { name: /^Choose a photo of/ }) });
  await sheet.waitFor({ state: 'visible' });
  await p.waitForTimeout(300);
  const rowButton = sheet.getByRole('button', { name: new RegExp(`^${row.split(' ')[0]} a photo of`) });
  let chooser;
  if (row === 'Take photo') {
    // The first two times on a phone a step comes before the camera (photo-badge "After the shutter").
    const chosen = p.waitForEvent('filechooser', { timeout: 4000 }).catch(() => null);
    await rowButton.click();
    chooser = await chosen;
    if (!chooser) [chooser] = await Promise.all([p.waitForEvent('filechooser'), ux.tap('Open the camera')]);
  } else [chooser] = await Promise.all([p.waitForEvent('filechooser'), rowButton.click()]);
  const capture = await p.evaluate(() => [...document.querySelectorAll('[data-testid="photo-input"]')].pop()?.getAttribute('capture') ?? null);
  return { chooser, capture };
}

/** Opens the picker for Joy: 'add' (the badge), 'edit' (the badge, with a photo), 'avatar' (no photo yet). */
async function openPicker(how) {
  const opener = how === 'edit' ? "Edit Joy's photo" : how === 'avatar' ? 'avatar' : 'Add a photo of Joy';
  return (await sheetPicker(page, opener)).chooser;
}

/** Pick the fixture through the photo picker, then "Use this photo". */
async function choosePhoto(how = 'add') {
  const chooser = await openPicker(how);
  await chooser.setFiles(FIXTURE);
  await u.expectText("Joy's photo");
  await u.vis(page.getByRole('button', { name: 'Use this photo', exact: true })).waitFor({ state: 'visible', timeout: 20_000 });
  // The crop area reports its square once the picture is laid out.
  await page.waitForTimeout(500);
  await u.tap('Use this photo');
}

/**
 * Polls a photo address until it answers 404: on production the CDN can serve a deleted file for a
 * while, so each try asks past the cache with a fresh query (live run of 0560aa5).
 */
async function untilGone(url, timeout = h.LIVE ? 60_000 : 10_000) {
  const end = Date.now() + timeout;
  let r;
  do {
    r = await fetchBytes(`${url}?gone=${Date.now()}`);
    if (r.status === 404) return r;
    await new Promise((res) => setTimeout(res, h.LIVE ? 1000 : 200));
  } while (Date.now() < end);
  return r;
}

async function fetchBytes(url) {
  const res = await fetch(new URL(url, h.BASE));
  return { status: res.status, type: res.headers.get('content-type'), bytes: Buffer.from(await res.arrayBuffer()) };
}

let firstPhoto;

test('Add photo: pick, crop to a circle, "Use this photo"; the heading and the rows show it', T, h.guard(() => page, 'photo-add', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.personPage('Joy');
  assert.deepEqual(await avatarPhotos(), [], 'no photo yet');
  // H1 (Tony 28 Dec 2026): the camera badge is the one photo control; no "Add photo" words.
  assert.equal(await page.getByTestId('avatar-camera-badge').filter({ visible: true }).count(), 1, 'the camera badge on the avatar');
  assert.equal(await page.getByRole('link', { name: /photo/i }).count(), 0, 'no photo link');
  const badge = await page.getByRole('button', { name: 'Add a photo of Joy', exact: true }).boundingBox();
  assert.ok(badge.width >= 48 && badge.height >= 48, `the badge is a 48 target (${JSON.stringify(badge)})`);
  await choosePhoto('add');
  await u.waitStatus(/^Saved Joy's photo\.$/, 30_000);
  await page.waitForTimeout(600);
  await u.shot('13-photo-saved');
  const shown = await waitPhotos((l) => l.length === 1 && l[0].loaded);
  assert.equal(shown[0].size, 72, 'the heading avatar');
  assert.equal(await page.getByRole('link', { name: /Delete|Remove/ }).count(), 0, 'Delete is not on the page');
  assert.equal(await page.getByRole('button', { name: "Edit Joy's photo", exact: true }).count(), 1, 'the badge stays on the photo and reads "Edit Joy\'s photo" now');

  const snap = await h.getTree(tree.key, (s) => !!joy(s).photo);
  firstPhoto = joy(snap).photo;
  assert.match(firstPhoto.id, /^[A-Za-z0-9_-]{22}$/);
  assert.ok(firstPhoto.hash.length > 0 && firstPhoto.hash.length <= 40, 'blur preview hash');
  assert.equal(firstPhoto.w, 512);
  assert.ok(snap.photoBase && !snap.photoBase.includes(tree.key), 'the photo address never holds the tree key');

  // Both files are plain WebP of the right size, with no metadata from the original.
  const profile = await fetchBytes(`${snap.photoBase}${firstPhoto.id}.webp`);
  const thumb = await fetchBytes(`${snap.photoBase}${firstPhoto.id}.t.webp`);
  for (const f of [profile, thumb]) {
    assert.equal(f.status, 200);
    assert.equal(f.type, 'image/webp');
    assert.equal(f.bytes.subarray(0, 4).toString('latin1'), 'RIFF');
    assert.equal(f.bytes.subarray(12, 16).toString('latin1'), 'VP8 ');
    assert.ok(!f.bytes.includes('SyntheticCam'), 'camera details stripped');
  }
  assert.equal(profile.bytes.readUInt16LE(26) & 0x3fff, 512);
  assert.equal(thumb.bytes.readUInt16LE(26) & 0x3fff, 128);
  assert.ok(profile.bytes.length < 200 * 1024 && thumb.bytes.length < 20 * 1024);

  // The family page row shows it too (the list image, 48 px).
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  await u.personRow('Joy').waitFor({ state: 'visible', timeout: 15_000 });
  const rows = await waitPhotos((l) => l.length === 1 && l[0].loaded);
  assert.equal(rows[0].size, 48);
}));

test('After a reload the photo comes from the server: page and row', T, h.guard(() => page, 'photo-reload', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await page.reload();
  await u.personPage('Joy');
  const snap = await h.getTree(tree.key);
  const [heading] = await waitPhotos((l) => l.length === 1 && l[0].loaded);
  assert.equal(heading.src, `${snap.photoBase}${firstPhoto.id}.webp`);
  await page.goto(`${h.BASE}/t/${tree.key}/person/ann`);
  await u.personPage('Ann');
  const [row] = await waitPhotos((l) => l.length === 1 && l[0].loaded);
  assert.equal(row.src, `${snap.photoBase}${firstPhoto.id}.t.webp`, "Joy's row on Ann's page uses the list image");
}));

test('One person, one avatar: Joy\'s photo on the family page, his father\'s and his daughter\'s pages, Search and Dates (avatar v2 audit fix 2)', T, h.guard(() => page, 'photo-everywhere', async () => {
  const snap = await h.getTree(tree.key);
  const thumb = `${snap.photoBase}${firstPhoto.id}.t.webp`;
  /** Joy's row shows the list image, loaded, and no figure or letter shows through it. */
  const joyRowHasPhoto = async (where) => {
    // A Dates row is named "Joy, man · Birthday · …"; elsewhere "Joy. …" or "Joy, man. …".
    const row = page.getByRole('button', { name: /^Joy[,.]/ }).filter({ visible: true }).first();
    await row.waitFor({ state: 'visible', timeout: 15_000 });
    const end = Date.now() + 15_000;
    let got;
    while (Date.now() < end) {
      got = await row.evaluate((el) => {
        const img = [...el.querySelectorAll('[data-testid="avatar-photo"] img')].find((i) => i.getBoundingClientRect().width > 0);
        return img ? { src: img.getAttribute('src'), loaded: img.complete && img.naturalWidth > 0, size: Math.round(img.getBoundingClientRect().width) } : null;
      });
      if (got?.loaded) break;
      await page.waitForTimeout(200);
    }
    assert.deepEqual(got, { src: thumb, loaded: true, size: 48 }, `${where}: Joy's row shows his photo`);
  };
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  await joyRowHasPhoto('family page');
  await page.goto(`${h.BASE}/t/${tree.key}/person/appu`);
  await u.personPage('Appu');
  await joyRowHasPhoto("his father's page (CHILDREN)");
  await page.goto(`${h.BASE}/t/${tree.key}/person/ann`);
  await u.personPage('Ann');
  await joyRowHasPhoto("his daughter's page (PARENTS)");
  await page.goto(`${h.BASE}/t/${tree.key}/search`);
  await u.fill('Search for a person', 'Joy');
  await joyRowHasPhoto('Search');
  await page.goto(`${h.BASE}/t/${tree.key}/dates`);
  await joyRowHasPhoto('Dates');
}));

test('Edit photo, Choose photo: the new one shows and the old files are deleted', T, h.guard(() => page, 'photo-change', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.personPage('Joy');
  await choosePhoto('edit');
  await u.waitStatus(/^Saved Joy's photo\.$/, 30_000);
  const snap = await h.getTree(tree.key, (s) => joy(s).photo && joy(s).photo.id !== firstPhoto.id);
  assert.equal((await untilGone(`${snap.photoBase}${firstPhoto.id}.webp`)).status, 404, 'the old profile file is gone');
  assert.equal((await untilGone(`${snap.photoBase}${firstPhoto.id}.t.webp`)).status, 404, 'the old list file is gone');
}));

test('The photo sheet: Choose photo opens the library, Take photo the camera; Delete photo is last and asks first', T, h.guard(() => page, 'photo-remove', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.personPage('Joy');
  const current = joy(await h.getTree(tree.key)).photo;
  await u.tap("Edit Joy's photo");
  const photoSheet = page.getByRole('dialog', { name: "Joy's photo" });
  await photoSheet.waitFor({ state: 'visible' });
  const order = await photoSheet.getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.textContent.trim()).filter((l) => l && l !== 'Close'));
  assert.deepEqual(order, ['Choose a photo of Joy', 'Take a photo of Joy', "Delete Joy's photo"], 'Choose, Take, then Delete last');
  assert.equal(await photoSheet.locator('[data-testid="avatar-photo"] img').count(), 1, 'the header shows the small photo');
  await page.waitForTimeout(600);
  await u.shot('13-photo-sheet');
  // Take photo: the picker input asks for the camera; Choose photo does not. Both closed unchosen.
  await photoSheet.getByRole('button', { name: 'Close' }).last().click();
  await page.waitForTimeout(300);
  const take = await sheetPicker(page, "Edit Joy's photo", 'Take photo');
  assert.equal(take.capture, 'environment', 'Take photo opens the camera');
  await take.chooser.setFiles([]);
  const choose = await sheetPicker(page, "Edit Joy's photo", 'Choose photo');
  assert.equal(choose.capture, null, 'Choose photo opens the library');
  await choose.chooser.setFiles([]);
  await page.waitForTimeout(300);
  assert.equal(joy(await h.getTree(tree.key)).photo.id, current.id, 'closing the picker changes nothing');
  // Delete.
  await u.tap("Edit Joy's photo");
  await photoSheet.waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
  await photoSheet.getByRole('button', { name: "Delete Joy's photo", exact: true }).click();
  await u.expectText("Delete Joy's photo?");
  // The safe choice is the black button, first; the red one is last (RULES.md 2.4).
  const sheet = page.getByRole('dialog', { name: "Delete Joy's photo?" });
  const buttons = await sheet.getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.textContent.trim()));
  assert.deepEqual(buttons.filter((b) => /photo/.test(b)), ["Keep Joy's photo", "Delete Joy's photo"]);
  await page.waitForTimeout(600); // the sheet's fade
  await u.shot('13-photo-remove-sheet');
  await sheet.getByRole('button', { name: "Delete Joy's photo", exact: true }).click();
  await u.waitStatus(/^(Deleted Joy's photo\.|Saved)$/, 15_000);
  await waitPhotos((l) => l.length === 0);
  await u.vis(page.getByRole('button', { name: 'Add a photo of Joy', exact: true })).waitFor();
  const snap = await h.getTree(tree.key, (s) => !joy(s).photo);
  assert.equal(joy(snap).photo, undefined);
  assert.equal((await untilGone(`${snap.photoBase}${current.id}.webp`)).status, 404, 'the files are deleted');
  await page.reload();
  await u.personPage('Joy');
  await u.vis(page.getByRole('button', { name: 'Add a photo of Joy', exact: true })).waitFor();
  assert.deepEqual(await avatarPhotos(), []);
}));

test('Offline: the photo shows at once from the phone, waits, and uploads when back online', T, h.guard(() => page, 'photo-offline', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.personPage('Joy');
  // Load the cropper's code while online, as a phone that used it before would have it.
  const chooser = await openPicker('avatar');
  await chooser.setFiles(FIXTURE);
  await u.vis(page.getByRole('button', { name: 'Use this photo', exact: true })).waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(500);
  await context.setOffline(true);
  await u.tap('Use this photo');
  await u.waitStatus(/You're offline\. The photo will upload when you're back online\./, 10_000);
  const local = await waitPhotos((l) => l.length === 1 && l[0].loaded);
  assert.match(local[0].src, /^blob:/, "this phone's own copy");
  await page.waitForTimeout(600);
  await u.shot('13-photo-offline');
  assert.equal(joy(await h.getTree(tree.key)).photo, undefined, 'not on the server yet');
  await context.setOffline(false);
  const snap = await h.getTree(tree.key, (s) => !!joy(s).photo, 30_000);
  assert.ok(joy(snap).photo.id);
}));

test('Uploading: the heading avatar shows a spinner until the server answers', T, h.guard(() => page, 'photo-uploading', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.personPage('Joy');
  let release;
  const held = new Promise((r) => (release = r));
  const hold = async (route) => {
    await held;
    await route.continue().catch(() => undefined);
  };
  await page.route(/\/photos$/, hold);
  try {
    await choosePhoto('edit');
    await page.waitForSelector('[data-testid="heading-avatar"] [role="progressbar"]', { timeout: 10_000 });
    await page.waitForTimeout(300);
    await u.shot('13-photo-uploading');
  } finally {
    release();
  }
  await u.waitStatus(/^Saved Joy's photo\.$/, 30_000);
  await page.unroute(/\/photos$/, hold);
}));

test('"Name not added" has no camera badge', T, h.guard(() => page, 'photo-placeholder', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/ph`);
  await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'visible', timeout: 15_000 });
  await page.waitForTimeout(500);
  assert.equal(await page.getByRole('link', { name: /photo/i }).count(), 0);
  assert.equal(await page.getByTestId('avatar-camera-badge').count(), 0);
  assert.equal(await page.getByTestId('heading-avatar').count(), 0, 'the avatar is not a target');
}));

test('Cropper failures: a file that is not a photo, a HEIC photo, and the cropper code not loading', T, h.guard(() => page, 'photo-fail', async () => {
  const p2 = await context.newPage();
  const u2 = h.ui(p2);
  try {
    // The cropper code fails to load (a fresh page, the chunk blocked).
    await p2.goto(`${h.BASE}/t/${tree.key}/person/ann`);
    await u2.personPage('Ann');
    await p2.route(/\/_expo\/static\/js\/.*\.js$/, (r) => r.abort());
    const { chooser: c1 } = await sheetPicker(p2, 'Add a photo of Ann');
    await c1.setFiles(FIXTURE);
    await u2.expectText("The photo couldn't be opened. Check your connection and try again.");
    await p2.waitForTimeout(400);
    await p2.screenshot({ path: h.shotPath('13-photo-tool-failed') });
    await u2.tap('Close');
    await p2.unroute(/\/_expo\/static\/js\/.*\.js$/);
    await p2.reload();
    await u2.personPage('Ann');
    // Not a photo.
    const { chooser: c2 } = await sheetPicker(p2, 'Add a photo of Ann');
    await c2.setFiles({ name: 'notes.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('this is not a picture') });
    await u2.expectText("This photo couldn't be opened. Try another one.");
    await p2.waitForTimeout(400);
    await p2.screenshot({ path: h.shotPath('13-photo-cannot-open') });
    await u2.tap('Close');
    // A HEIC this browser can't open.
    const { chooser: c3 } = await sheetPicker(p2, 'Add a photo of Ann');
    await c3.setFiles({ name: 'IMG_0001.HEIC', mimeType: 'image/heic', buffer: Buffer.from('ftypheic not really') });
    await u2.expectText("This photo couldn't be opened. Try a JPEG photo instead.");
    await u2.tap('Close');
    assert.equal(joy(await h.getTree(tree.key)).photo === undefined ? 'none' : 'kept', 'kept', "Joy's photo is untouched");
  } finally {
    await p2.close();
  }
}));

test('The cropper at 320 × 568 with 200% text: the crop square leaves room to scroll, zoom buttons work, nothing sideways', T, h.guard(() => page, 'photo-crop-200', async () => {
  const small = await browser.newContext({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 2 });
  const p2 = await small.newPage();
  const u2 = h.ui(p2);
  try {
    await p2.goto(`${h.BASE}/t/${tree.key}/person/ann?textScale=2`);
    await u2.personPage('Ann');
    const { chooser } = await sheetPicker(p2, 'Add a photo of Ann');
    await chooser.setFiles(FIXTURE);
    const use = u2.vis(p2.getByRole('button', { name: 'Use this photo', exact: true }));
    await use.waitFor({ state: 'attached', timeout: 20_000 });
    await p2.waitForTimeout(800);
    const square = await p2.getByTestId('photo-crop-area').boundingBox();
    assert.ok(square && square.height <= 568 / 2 + 1, `the crop square is at most half the screen (${square && square.height})`);
    assert.deepEqual(await h.sideways(p2), []);
    assert.deepEqual(await h.smallTargets(p2), []);
    await p2.screenshot({ path: h.shotPath('13-photo-crop-320-200') });
    // Zoom with the buttons: the slider says how big, as a percentage.
    const slider = p2.getByRole('slider', { name: 'Make it bigger or smaller' });
    assert.equal(await slider.getAttribute('aria-valuetext'), '100%');
    assert.equal(await p2.getByRole('button', { name: 'Make the photo smaller' }).isDisabled(), true, 'smaller is off at 100%');
    await u2.tap('Make the photo bigger');
    assert.equal(await slider.getAttribute('aria-valuetext'), '150%');
    // "Use this photo" is reached by scrolling from beside the crop square.
    await use.scrollIntoViewIfNeeded();
    assert.ok(await use.isVisible());
    await u2.tap('Cancel');
  } finally {
    await small.close();
  }
}));

test('Tapping the photo enlarges it: closed by ×, the backdrop and Escape; focus goes back to the photo', T, h.guard(() => page, 'photo-viewer', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.personPage('Joy');
  const snap = await h.getTree(tree.key, (s) => !!joy(s).photo);
  const avatar = page.getByRole('button', { name: "Enlarge Joy's photo", exact: true });
  const viewer = page.getByRole('dialog', { name: "Joy's photo, enlarged" });
  const open = async () => {
    await u.vis(avatar).click();
    await viewer.waitFor({ state: 'visible' });
    await page.waitForFunction(() => {
      const img = document.querySelector('[data-testid="photo-viewer-image"] img');
      return img && img.complete && img.naturalWidth > 0;
    }, null, { timeout: 15_000 });
  };
  const closed = async (how) => {
    await viewer.waitFor({ state: 'hidden', timeout: 5_000 });
    await page.waitForTimeout(150);
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    assert.equal(focused, "Enlarge Joy's photo", `focus is back on the photo after ${how}`);
  };
  await open();
  const src = await page.locator('[data-testid="photo-viewer-image"] img').getAttribute('src');
  assert.equal(src, `${snap.photoBase}${joy(snap).photo.id}.webp`, 'the large file');
  const close = viewer.getByRole('button', { name: 'Close', exact: true });
  const box = await close.boundingBox();
  assert.ok(box.width >= 47.5 && box.height >= 47.5, 'the × is a 48 px target');
  const photoBox = await page.getByTestId('photo-viewer-image').boundingBox();
  assert.ok(box.y + box.height <= photoBox.y, 'the × sits in its own band above the photo');
  const bg = await viewer.evaluate((el) => getComputedStyle(el).backgroundColor);
  const alpha = Number((bg.match(/rgba\(0, 0, 0, ([0-9.]+)\)/) || [])[1] ?? 1);
  assert.ok(alpha >= 0.94, `the backdrop is near-opaque (${bg})`);
  await page.waitForTimeout(400);
  await u.shot('13-photo-viewer');
  await close.click();
  await closed('×');
  await open();
  await page.mouse.click(10, 700); // the backdrop, away from the photo and the ×
  await closed('a tap on the backdrop');
  // Escape at once, while it is still fading in.
  await u.vis(avatar).click();
  await viewer.waitFor({ state: 'attached' });
  await page.keyboard.press('Escape');
  await closed('Escape');
}));

test('A read-only month: no camera badge, but a photo still enlarges', T, h.guard(() => page, 'photo-readonly', async () => {
  const ro = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2 });
  const p2 = await ro.newPage();
  try {
    // The server says read-only on every tree read (as it does once the month's saves are used up).
    await p2.route(new RegExp(`/api/trees/${tree.key}$`), async (route) => {
      const res = await route.fetch();
      const body = await res.json();
      await route.fulfill({ response: res, json: { ...body, readOnly: true } });
    });
    await p2.goto(`${h.BASE}/t/${tree.key}/person/joy`);
    await h.ui(p2).personPage('Joy');
    await p2.waitForTimeout(800);
    assert.equal(await p2.getByTestId('avatar-camera-badge').count(), 0, 'no camera badge');
    await h.ui(p2).vis(p2.getByRole('button', { name: "Enlarge Joy's photo", exact: true })).click();
    await p2.getByRole('dialog', { name: "Joy's photo, enlarged" }).waitFor({ state: 'visible' });
  } finally {
    await ro.close();
  }
}));

test('A photo that fails to load shows the figure instead', T, h.guard(() => page, 'photo-broken', async () => {
  const p2 = await context.newPage();
  try {
    await p2.route(/\.webp$/, (r) => r.fulfill({ status: 404, body: 'gone' }));
    await p2.goto(`${h.BASE}/t/${tree.key}/person/ann`);
    await h.ui(p2).personPage('Ann');
    await p2.waitForTimeout(1500);
    assert.deepEqual(await avatarPhotos(p2), [], 'no broken image');
    const row = h.ui(p2).personRow('Joy');
    assert.equal(await row.locator('img[data-figure="man"]').count(), 1, 'the man figure is drawn');
    // B2: the blue man on the blue tint, as if there had never been a photo.
    const ground = await row.locator('img[data-figure="man"]').evaluate((img) => getComputedStyle(img.parentElement).backgroundColor);
    assert.equal(ground, 'rgb(238, 243, 255)', 'on the man tint');
    assert.match(decodeURIComponent(await row.locator('img[data-figure="man"]').getAttribute('src')), /color="#5985E8"/, 'in the man ink');
  } finally {
    await p2.close();
  }
}));

test('320 px wide at 200% text: the camera badge, nothing scrolls sideways, targets are 48', T, h.guard(() => page, 'photo-200', async () => {
  const small = await browser.newContext({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
  const p2 = await small.newPage();
  try {
    await p2.goto(`${h.BASE}/t/${tree.key}/person/joy?textScale=2`);
    await h.ui(p2).personPage('Joy');
    await h.ui(p2).vis(p2.getByRole('button', { name: "Edit Joy's photo", exact: true })).waitFor();
    assert.deepEqual(await h.sideways(p2), []);
    assert.deepEqual(await h.smallTargets(p2), []);
    await waitPhotos((l) => l.length === 1 && l[0].loaded, 15_000, p2);
    await p2.waitForTimeout(400);
    await p2.screenshot({ path: h.shotPath('13-photo-320-200') });
    // The photo sheet and the enlarged photo at the same size.
    await h.ui(p2).tap("Edit Joy's photo");
    await p2.getByRole('dialog', { name: "Joy's photo" }).waitFor({ state: 'visible' });
    await p2.waitForTimeout(500);
    assert.deepEqual(await h.sideways(p2), [], 'the sheet: nothing sideways');
    assert.deepEqual(await h.smallTargets(p2), [], 'the sheet: 48 px targets');
    await p2.screenshot({ path: h.shotPath('13-photo-sheet-320-200') });
    await p2.getByRole('dialog', { name: "Joy's photo" }).getByRole('button', { name: 'Close', exact: true }).click();
    await p2.waitForTimeout(400);
    await h.ui(p2).vis(p2.getByRole('button', { name: "Enlarge Joy's photo", exact: true })).click();
    await p2.getByRole('dialog', { name: "Joy's photo, enlarged" }).waitFor({ state: 'visible' });
    await p2.waitForTimeout(800);
    assert.deepEqual(await h.sideways(p2), [], 'the viewer: nothing sideways');
    await p2.screenshot({ path: h.shotPath('13-photo-viewer-320-200') });
  } finally {
    await small.close();
  }
}));

test('Two people with different photos show different pictures (avatar v2 built audit fix 1)', T, h.guard(() => page, 'photo-two-people', async () => {
  /** Adds a photo from a person's page through the camera badge, with the given fixture. */
  const addPhoto = async (id, name, file) => {
    await page.goto(`${h.BASE}/t/${tree.key}/person/${id}`);
    await u.personPage(name);
    const { chooser } = await sheetPicker(page, `Add a photo of ${name}`);
    await chooser.setFiles(file);
    await u.vis(page.getByRole('button', { name: 'Use this photo', exact: true })).waitFor({ state: 'visible', timeout: 20_000 });
    await page.waitForTimeout(500);
    await u.tap('Use this photo');
    await u.waitStatus(new RegExp(`^Saved ${name}'s photo\\.$`), 30_000);
  };
  if (!joy(await h.getTree(tree.key)).photo) await addPhoto('joy', 'Joy', FIXTURE);
  await addPhoto('appu', 'Appu', FIXTURE_2);
  const snap = await h.getTree(tree.key, (s) => !!joy(s).photo && !!s.people.find((p) => p.id === 'appu').photo);
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  const shown = await waitPhotos((l) => l.length === 2 && l.every((x) => x.loaded));
  assert.notEqual(shown[0].src, shown[1].src, 'two image addresses');
  const [a, b] = await Promise.all(shown.map((x) => fetchBytes(x.src)));
  assert.equal(a.status, 200);
  assert.equal(b.status, 200);
  assert.ok(!a.bytes.equals(b.bytes), 'two different pictures');
  assert.ok(snap.people.find((p) => p.id === 'appu').photo.id !== joy(snap).photo.id);
}));

test('No page errors', () => {
  assert.deepEqual(errors, []);
});

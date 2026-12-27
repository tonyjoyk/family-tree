'use strict';
/**
 * Suite 13: profile photos (photos-architecture.md). Add a photo from the person page (pick, circle
 * crop, "Use this photo"), see it in the heading and in rows, Change, Remove (safe-first sheet),
 * reload, offline upload, a broken image falling back to the figure, and the 320 px / 200% text floor.
 * The fixture is a synthetic drawing (e2e/fixtures/synthetic-portrait.jpg), not a photo of anyone.
 */
const path = require('node:path');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

const FIXTURE = path.join(__dirname, 'fixtures', 'synthetic-portrait.jpg');
let browser, context, page, u, errors, tree;
const T = { timeout: 180_000 };
const joy = (s) => s.people.find((p) => p.id === 'joy');

before(async () => {
  tree = await h.createTree('Kokkad', '13-photos');
  await h.seed(tree.key, [
    h.put(h.person({ id: 'joy', calledName: 'Joy', gender: 'm', familyId: tree.familyId })),
    h.put(h.person({ id: 'ann', calledName: 'Ann', gender: 'f', familyId: tree.familyId, fatherId: 'joy' })),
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

/** Pick the fixture through the photo picker the link opens, then "Use this photo". */
async function choosePhoto(linkName) {
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), u.tap(linkName, 'link')]);
  await chooser.setFiles(FIXTURE);
  await u.expectText("Joy's photo");
  await u.vis(page.getByRole('button', { name: 'Use this photo', exact: true })).waitFor({ state: 'visible', timeout: 20_000 });
  // The crop area reports its square once the picture is laid out.
  await page.waitForTimeout(500);
  await u.tap('Use this photo');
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
  await choosePhoto('Add a photo of Joy');
  await u.waitStatus(/^Photo saved\.$/, 30_000);
  await page.waitForTimeout(600);
  await u.shot('13-photo-saved');
  const shown = await waitPhotos((l) => l.length === 1 && l[0].loaded);
  assert.equal(shown[0].size, 72, 'the heading avatar');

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

test('Change photo: the new one shows and the old files are deleted', T, h.guard(() => page, 'photo-change', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.personPage('Joy');
  await choosePhoto("Change Joy's photo");
  await u.waitStatus(/^Photo saved\.$/, 30_000);
  const snap = await h.getTree(tree.key, (s) => joy(s).photo && joy(s).photo.id !== firstPhoto.id);
  const end = Date.now() + 10_000;
  let old;
  do {
    old = await fetchBytes(`${snap.photoBase}${firstPhoto.id}.webp`);
  } while (old.status !== 404 && Date.now() < end && (await new Promise((r) => setTimeout(r, 200)), true));
  assert.equal(old.status, 404, 'the old profile file is gone');
  assert.equal((await fetchBytes(`${snap.photoBase}${firstPhoto.id}.t.webp`)).status, 404, 'the old list file is gone');
}));

test('Remove photo asks first ("Keep Joy\'s photo" first), then the figure comes back, also after a reload', T, h.guard(() => page, 'photo-remove', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.personPage('Joy');
  const current = joy(await h.getTree(tree.key)).photo;
  await u.tap("Remove Joy's photo", 'link');
  await u.expectText("Remove Joy's photo?");
  // The safe choice is the black button, first; the red one is last (RULES.md 2.4).
  const sheet = page.getByRole('dialog', { name: "Remove Joy's photo?" });
  const buttons = await sheet.getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.textContent.trim()));
  assert.deepEqual(buttons.filter((b) => /photo/.test(b)), ["Keep Joy's photo", "Remove Joy's photo"]);
  await page.waitForTimeout(600); // the sheet's fade
  await u.shot('13-photo-remove-sheet');
  await sheet.getByRole('button', { name: "Remove Joy's photo", exact: true }).click();
  await u.waitStatus(/^(Photo removed\.|Saved)$/, 15_000);
  await waitPhotos((l) => l.length === 0);
  await u.expectText('Add photo');
  const snap = await h.getTree(tree.key, (s) => !joy(s).photo);
  assert.equal(joy(snap).photo, undefined);
  const end = Date.now() + 10_000;
  let gone;
  do {
    gone = await fetchBytes(`${snap.photoBase}${current.id}.webp`);
  } while (gone.status !== 404 && Date.now() < end && (await new Promise((r) => setTimeout(r, 200)), true));
  assert.equal(gone.status, 404, 'the files are deleted');
  await page.reload();
  await u.personPage('Joy');
  await u.expectText('Add photo');
  assert.deepEqual(await avatarPhotos(), []);
}));

test('Offline: the photo shows at once from the phone, waits, and uploads when back online', T, h.guard(() => page, 'photo-offline', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.personPage('Joy');
  // Load the cropper's code while online, as a phone that used it before would have it.
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), u.tap('Add a photo of Joy', 'link')]);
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

test('A photo that fails to load shows the figure instead', T, h.guard(() => page, 'photo-broken', async () => {
  const p2 = await context.newPage();
  try {
    await p2.route(/\.webp$/, (r) => r.fulfill({ status: 404, body: 'gone' }));
    await p2.goto(`${h.BASE}/t/${tree.key}/person/ann`);
    await h.ui(p2).personPage('Ann');
    await p2.waitForTimeout(1500);
    assert.deepEqual(await avatarPhotos(p2), [], 'no broken image');
    const row = h.ui(p2).personRow('Joy');
    assert.ok(await row.locator('img[src^="data:image/svg"]').count(), 'the man figure is drawn');
  } finally {
    await p2.close();
  }
}));

test('320 px wide at 200% text: the photo links wrap, nothing scrolls sideways, targets are 48', T, h.guard(() => page, 'photo-200', async () => {
  const small = await browser.newContext({ viewport: { width: 320, height: 700 }, deviceScaleFactor: 2 });
  const p2 = await small.newPage();
  try {
    await p2.goto(`${h.BASE}/t/${tree.key}/person/joy?textScale=2`);
    await h.ui(p2).personPage('Joy');
    await h.ui(p2).expectText('Change photo');
    assert.deepEqual(await h.sideways(p2), []);
    assert.deepEqual(await h.smallTargets(p2), []);
    await waitPhotos((l) => l.length === 1 && l[0].loaded, 15_000, p2);
    await p2.waitForTimeout(400);
    await p2.screenshot({ path: h.shotPath('13-photo-320-200') });
  } finally {
    await small.close();
  }
}));

test('No page errors', () => {
  assert.deepEqual(errors, []);
});

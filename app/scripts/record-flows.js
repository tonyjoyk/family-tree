#!/usr/bin/env node
/**
 * Records one short video per user flow, so each can be watched and checked.
 *
 *   BASE_URL=http://127.0.0.1:8796 node scripts/record-flows.js [--only 03,07]
 *
 * Videos land in e2e/artifacts/videos/<flow>.webm and .mp4 (needs /usr/bin/ffmpeg).
 * The steps mirror e2e/11-married-in.test.js and e2e/02-people.test.js. Test trees are deleted
 * at the end. Exits non-zero if any flow fails.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');
const h = require('../e2e/helpers');

const OUT = path.join(h.ARTIFACTS, 'videos');
const SIZE = { width: 375, height: 812 };
const BAR = 52; // caption bar height; the app is laid out below it so no header is hidden
const READ_MS = 1200;
// A synthetic drawing, not a photo of anyone (as in e2e/13-photos.test.js).
const PHOTO_FIXTURE = path.join(__dirname, '..', 'e2e', 'fixtures', 'synthetic-portrait.jpg');

// ---------------------------------------------------------------- caption

/** Runs in the page before its own scripts; the caption survives reloads via sessionStorage. */
function captionScript(bar) {
  const draw = () => {
    if (!document.documentElement || !document.body) return;
    let el = document.getElementById('__caption');
    if (!el) {
      const style = document.createElement('style');
      style.textContent = `#root{box-sizing:border-box;padding-top:${bar}px}`;
      document.head.appendChild(style);
      el = document.createElement('div');
      el.id = '__caption';
      el.setAttribute('aria-hidden', 'true');
      el.style.cssText = `position:fixed;top:0;left:0;right:0;height:${bar}px;box-sizing:border-box;padding:0 12px;display:flex;align-items:center;background:#000;color:#fff;font:15px/19px sans-serif;pointer-events:none;z-index:2147483647`;
      document.documentElement.appendChild(el);
    }
    el.textContent = sessionStorage.getItem('__caption') || '';
  };
  window.__caption = (text) => {
    sessionStorage.setItem('__caption', text);
    draw();
  };
  document.addEventListener('DOMContentLoaded', draw);
}

// ---------------------------------------------------------------- per-flow toolkit

function kit(page) {
  const u = h.ui(page);
  let n = 0;
  let caption = '';
  const k = {
    page,
    u,
    look: (ms = READ_MS) => page.waitForTimeout(ms),
    async step(text) {
      caption = `Step ${++n}: ${text}`;
      await page.evaluate((t) => window.__caption(t), caption);
      await page.waitForTimeout(600);
    },
    async open(url, text) {
      await page.goto(url);
      await k.step(text);
    },
    /** Wait for a screen, then give the viewer time to read it. */
    async screen(text) {
      await u.expectText(text);
      await k.look();
    },
    /** Their person page: its top-bar Edit is named for them. */
    async person(name) {
      await u.personPage(name);
      await k.look();
    },
    async status(re) {
      await u.waitStatus(re);
      await k.look();
    },
    button: (name) => u.vis(page.getByRole('button', { name, exact: true })),
    async chooseFamily(question, name) {
      await u.vis(page.getByRole('button', { name: new RegExp(`^${question}`) })).click();
      await u.tap(name);
    },
  };
  return k;
}

const byName = (snap, name) => snap.people.find((p) => p.calledName === name);

/** As in e2e/11-married-in.test.js: a Kokkad tree with two other families, seeded with `people`. */
async function kokkad(people = []) {
  const tree = await h.createTree('Kokkad', 'record-flows');
  const che = h.uid();
  const put = h.uid();
  const K = tree.familyId;
  await h.seed(tree.key, [
    { op: 'putFamily', family: { id: che, name: 'Chempakamattom' } },
    { op: 'putFamily', family: { id: put, name: 'Puthenpurakkal' } },
    ...(typeof people === 'function' ? people({ K, che, put }) : people).map((f) => h.put(h.person(f))),
  ]);
  return { ...tree, che, put, url: `${h.BASE}/t/${tree.key}/family/${K}` };
}

// ---------------------------------------------------------------- shared steps

async function addMini(k, tree) {
  const { u } = k;
  await k.open(tree.url, 'The Kokkad family page is empty');
  await k.screen('Add the first person');
  await k.step("Tap 'Add the first person'");
  await u.tap('Add the first person');
  await k.look();
  await k.step("Type the name 'Mini' and choose Woman");
  await u.fill('Name the family uses', 'Mini');
  await u.tap('Woman', 'radio');
  await k.step('She was born in the Chempakamattom family');
  await k.chooseFamily('Family they were born in', 'Chempakamattom family');
  await k.step("A note says we'll ask how Mini joins Kokkad");
  await u.vis(k.page.getByText("After you save, we'll ask how Mini is part of the Kokkad family.")).scrollIntoViewIfNeeded();
  await k.screen("After you save, we'll ask how Mini is part of the Kokkad family.");
  await k.step('Tap Save');
  await u.tap('Save');
  await k.screen('How is Mini part of the Kokkad family?');
}

async function addHusbandJoy(k, tree) {
  const { u, page } = k;
  await k.step("Choose 'She is someone's wife'");
  await u.tap("She is someone's wife. Choose her husband");
  await k.screen("Mini's husband");
  assert.ok(await u.shown(page.getByRole('button', { name: 'His family: Kokkad family. Change' })), 'His family is preset to Kokkad');
  await k.step("Kokkad is filled in already. Type 'Joy'");
  await u.fill('Name the family uses', 'Joy');
  await k.step('Tap Save');
  await u.tap('Save');
  await u.waitStatus(/Added Joy as Mini's husband\./);
  await k.step('The Kokkad page now shows Joy and his wife Mini');
  await k.screen('2 people');
  await u.personRow('Joy').waitFor();
  await u.personRow('Mini').waitFor();
  await k.look(2000);
  const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Joy'));
  assert.deepEqual(byName(snap, 'Mini').spouseIds, [byName(snap, 'Joy').id]);
}

// ---------------------------------------------------------------- flows

const FLOWS = {
  async '01-add-mini-wife-of-joy'(k) {
    const tree = await kokkad();
    await addMini(k, tree);
    await addHusbandJoy(k, tree);
  },

  async '02-not-now-then-link'(k) {
    const { u, page } = k;
    const tree = await kokkad();
    await addMini(k, tree);
    await k.step("Choose 'Not now'");
    await u.tap('Not now. She stays in the Kokkad family. Link her later.');
    await u.waitStatus(/Mini is in the Kokkad family\. Not linked yet\./);
    await k.step("Mini is listed under 'Not linked yet'");
    await k.screen('Not linked yet');
    await k.step('Open Mini');
    await u.tapPerson('Mini');
    await k.step('A grey panel says she is not linked yet');
    await k.screen('Mini is not linked to anyone in the Kokkad family yet.');
    await k.step("Tap 'Link Mini to the Kokkad family'");
    await u.tap('Link Mini to the Kokkad family');
    await k.screen('How is Mini part of the Kokkad family?');
    await k.step("Choose 'She is someone's wife'");
    await u.tap("She is someone's wife. Choose her husband");
    await k.screen("Mini's husband");
    await k.step("No man to pick yet, so add her husband 'Joy'");
    await u.fill('Name the family uses', 'Joy');
    await k.step('Tap Save');
    await u.tap('Save');
    // Opened from Mini's page, so the app returns there.
    await k.person('Mini');
    await u.expectNoText('Mini is not linked to anyone in the Kokkad family yet.');
    await k.step('Mini is linked; the grey panel is gone');
    await k.look(2000);
    await k.step('Check the Kokkad family page');
    await page.goto(tree.url);
    await k.screen('2 people');
    await u.expectNoText('Not linked yet');
    await u.personRow('Joy').waitFor();
    await u.personRow('Mini').waitFor();
    await k.look();
    const snap = await h.getTree(tree.key, (s) => byName(s, 'Mini')?.spouseIds.length === 1);
    assert.deepEqual(byName(snap, 'Mini').spouseIds, [byName(snap, 'Joy').id]);
  },

  async '03-picker-mother'(k) {
    const { u } = k;
    const tree = await kokkad(({ K, put }) => [
      { id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1930', spouseIds: ['kunju'] },
      { id: 'thomas', calledName: 'Thomas', gender: 'm', familyId: K, birthDate: '1960', fatherId: 'ouseph' },
      { id: 'kunju', calledName: 'Kunju', gender: 'f', familyId: put, birthDate: '1934', spouseIds: ['ouseph'] },
    ]);
    await k.open(tree.url, 'Kokkad family: Thomas has no mother yet');
    await k.screen('3 people');
    await k.step('Add someone to this family');
    await u.tap('Add someone to this family');
    await k.look();
    await k.step("Type 'Leela', Woman, born Chempakamattom");
    await u.fill('Name the family uses', 'Leela');
    await u.tap('Woman', 'radio');
    await k.chooseFamily('Family they were born in', 'Chempakamattom family');
    await k.step('Tap Save');
    await u.tap('Save');
    await k.screen('How is Leela part of the Kokkad family?');
    await k.step("Choose 'She is someone's mother'");
    await u.tap("She is someone's mother. Choose her son or daughter");
    await k.screen("Who is Leela's son or daughter?");
    await k.step('Pick her son, Thomas');
    await u.tapPerson('Thomas');
    await u.waitStatus(/Linked Leela as Thomas's mother\./);
    await k.step("Leela now shows as Thomas's mother");
    await k.screen('4 people');
    const row = u.personRow('Leela');
    await row.scrollIntoViewIfNeeded();
    assert.match(await row.getAttribute('aria-label'), /Thomas's mother/);
    await k.look(2000);
  },

  async '04-birth-family-edit'(k) {
    const { u, page } = k;
    const tree = await kokkad(({ K }) => [{ id: 'anna', calledName: 'Anna', gender: 'f', familyId: K }]);
    await k.open(tree.url, 'Anna was born in the Kokkad family');
    await k.screen('1 person');
    await k.step('Open Anna');
    await u.tapPerson('Anna');
    await k.person('Anna');
    await k.step("Tap 'Edit' at the top right");
    await u.tap("Edit Anna's details");
    await k.look();
    await k.step('Change her birth family to Chempakamattom');
    await k.chooseFamily('Family they were born in', 'Chempakamattom family');
    await k.look();
    await k.step('Tap Save');
    await u.tap('Save');
    await k.step('The app asks: is Anna still part of Kokkad?');
    await k.screen('Is Anna still part of the Kokkad family?');
    await k.look();
    await k.step("Choose 'Yes, keep Anna in the Kokkad family'");
    await u.tap('Yes, keep Anna in the Kokkad family');
    await k.screen('How is Anna part of the Kokkad family?');
    await k.step("For now, choose 'Not now'");
    await u.tap('Not now. She stays in the Kokkad family. Link her later.');
    await k.person('Anna');
    await k.step("Under Families, Anna's page lists 'Kokkad family, Not linked yet'");
    assert.ok(await u.shown(page.getByRole('button', { name: 'Kokkad family. Not linked yet', exact: true })));
    await k.look(2000);
    const snap = await h.getTree(tree.key, (s) => byName(s, 'Anna')?.familyId === tree.che);
    assert.equal(byName(snap, 'Anna').joinedFamilyId, tree.familyId);
  },

  async '05-fix-existing-record'(k) {
    const { u } = k;
    const tree = await kokkad(({ che }) => [{ id: 'mini', calledName: 'Mini', gender: 'f', familyId: che }]);
    await k.open(tree.url, 'Mini is already in the tree (Chempakamattom)');
    await k.screen('Add the first person');
    await k.step("On Kokkad, tap 'Add the first person'");
    await u.tap('Add the first person');
    await k.look();
    await k.step("Type 'Mini' again, choose Woman");
    await u.fill('Name the family uses', 'Mini');
    await u.tap('Woman', 'radio');
    await k.step('Tap Save');
    await u.tap('Save');
    await k.step('The app asks if she is already in the tree');
    await k.screen('Already in the tree?');
    await k.look();
    await k.step("Choose 'Yes, it's the same Mini'");
    await u.tap("Yes, it's the same Mini");
    await k.screen('How is Mini part of the Kokkad family?');
    await k.step("For now, choose 'Not now'");
    await u.tap('Not now. She stays in the Kokkad family. Link her later.');
    await u.waitStatus(/Mini is in the Kokkad family\. Not linked yet\./);
    await k.step('Only one Mini: no second person was added');
    await k.screen('1 person');
    await k.look();
    const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Mini')?.joinedFamilyId);
    assert.equal(snap.people.filter((p) => p.calledName === 'Mini').length, 1, 'no second Mini');
  },

  async '06-thread-lines'(k) {
    const { u, page } = k;
    const tree = await kokkad(({ K, put }) => [
      { id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1930' },
      { id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1960', fatherId: 'ouseph' },
      { id: 'annu', calledName: 'Annu', gender: 'f', familyId: K, birthDate: '1963', fatherId: 'ouseph', spouseIds: ['saji'] },
      { id: 'saji', calledName: 'Saji', gender: 'm', familyId: put, spouseIds: ['annu'] },
      { id: 'tony', calledName: 'Tony', gender: 'm', familyId: K, birthDate: '1990', fatherId: 'joy' },
      { id: 'bibin', calledName: 'Bibin', gender: 'm', familyId: put, birthDate: '1990', fatherId: 'saji', motherId: 'annu' },
      { id: 'binu', calledName: 'Binu', gender: 'm', familyId: put, birthDate: '1993', fatherId: 'saji', motherId: 'annu' },
    ]);
    const label = "Children: Bibin, Binu. Puthenpurakkal family. Opens Annu's children.";
    const names = async () => (await u.outline()).filter((x) => x.p && /^(Ouseph|Joy|Annu|Saji|Tony)[.,]/.test(x.p)).map((x) => x.p.split(/[.,]/)[0]);
    await k.open(tree.url, 'The Kokkad family page: one order, eldest first');
    await k.screen('Eldest first');
    assert.equal(await page.getByRole('radio', { name: 'By age' }).count(), 0, 'no sort switch');
    await k.step('Ouseph at the top; thin lines join him to Joy and Annu');
    assert.deepEqual(await names(), ['Ouseph', 'Joy', 'Tony', 'Annu', 'Saji']);
    await k.look(2500);
    await k.step("Tony hangs under Joy; Annu's sons are one 'Children' row");
    await k.button(label).waitFor();
    await k.look(2000);
    await k.step('Tap the Children row');
    await u.tap(label);
    await k.screen("Annu's children");
    await k.look();
    await k.step('Tap Bibin to open his page');
    await u.tapPerson('Bibin');
    await k.person('Bibin');
    await k.step('At 200% text the lines go: one list, the same order');
    await page.goto(`${tree.url}?textScale=2`);
    await k.screen('Eldest first');
    assert.deepEqual(await names(), ['Ouseph', 'Joy', 'Tony', 'Annu', 'Saji']);
    await k.look(2500);
    await page.goto(`${tree.url}?textScale=1`);
    await k.screen('Eldest first');
  },

  async '07-remove-and-discard'(k) {
    const { u, page } = k;
    const tree = await kokkad(({ K, che }) => [
      { id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, spouseIds: ['mini'] },
      { id: 'mini', calledName: 'Mini', gender: 'f', familyId: che, spouseIds: ['joy'] },
    ]);
    const buttons = () => page.evaluate(() => [...[...document.querySelectorAll('[role=dialog]')].pop().querySelectorAll('[role=button]')].map((b) => b.getAttribute('aria-label')));
    await k.open(tree.url, 'Joy and Mini are on the Kokkad page');
    await k.screen('2 people');
    await k.step('Open Joy');
    await u.tapPerson('Joy');
    await k.person('Joy');
    await k.step("Tap 'Edit', then 'Remove Joy from the tree' at the foot of the form");
    await u.openRemove('Joy');
    await k.screen("Mini stays in the tree. Removing Joy can't be undone.");
    await k.step('Keep is black, Remove is a red link, last');
    assert.deepEqual(await buttons(), ['Close', 'Keep Joy', 'Remove Joy']);
    await k.look(2000);
    await k.step('Close: nothing is removed');
    await u.tap('Close');
    await k.screen("Edit Joy's details");
    await k.step('Open it again and choose Remove Joy');
    await u.tap('Remove Joy from the tree');
    await k.look();
    await u.tap('Remove Joy');
    await u.waitStatus(/Removed Joy from the tree\./);
    await k.step("Joy is gone; Mini is 'Not linked yet'");
    await k.screen('Not linked yet');
    await k.look();
    await k.step("Now Discard: open Mini and tap 'Edit'");
    await u.tapPerson('Mini');
    await k.look();
    await u.tap("Edit Mini's details");
    await k.look();
    await k.step('Type a full name, do not save, tap Back');
    await u.fill('Full name (if you know it)', 'Mary Joseph');
    await k.look();
    await u.tap('Back');
    await k.screen('Discard your changes to Mini?');
    await k.step('Keep editing is black, Discard is red, last');
    assert.deepEqual(await buttons(), ['Close', 'Keep editing', 'Discard']);
    await k.look(2000);
    await k.step('Choose Discard');
    await u.tap('Discard');
    await k.person('Mini');
    await k.step('The typed name was not saved');
    await u.expectNoText('Mary Joseph');
    await k.look();
  },

  async '08-age-after-birthday'(k) {
    const { u, page } = k;
    const tree = await kokkad();
    await k.open(tree.url, 'Add a person to the Kokkad family');
    await k.screen('Add the first person');
    await u.tap('Add the first person');
    await k.look();
    await k.step("Type 'Joy' and choose Man");
    await u.fill('Name the family uses', 'Joy');
    await u.tap('Man', 'radio');
    await k.step('Type the birthday: 14 August 1964');
    await u.birthday('14', 'August', '1964');
    const echo = /^14 August 1964 · age\s\d+$/;
    await u.expectText(echo);
    await u.vis(page.getByText(echo)).scrollIntoViewIfNeeded();
    await k.step('The age shows under the birthday');
    await k.look(2500);
    await k.step('Tap Save');
    await u.tap('Save');
    await k.screen('Added Joy.');
    const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Joy'));
    assert.equal(byName(snap, 'Joy').birthDate, '1964-08-14');
  },

  async '09-person-page'(k) {
    const { u, page } = k;
    const tree = await kokkad(({ K, che }) => [
      { id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1930' },
      { id: 'joy', calledName: 'Joy', legalName: 'Joy Antony', gender: 'm', familyId: K, birthDate: '1964-08-14', fatherId: 'ouseph', spouseIds: ['mini'] },
      { id: 'mini', calledName: 'Mini', gender: 'f', familyId: che, birthDate: '1966-06-20', spouseIds: ['joy'] },
      { id: 'tony', calledName: 'Tony', gender: 'm', familyId: K, birthDate: '1990-12-26', fatherId: 'joy', motherId: 'mini' },
    ]);
    const box = (loc) => u.vis(loc).boundingBox();
    await k.open(tree.url, 'The Kokkad family page');
    await k.screen('Ouseph');
    await k.step('Open Joy');
    await u.tapPerson('Joy');
    await k.person('Joy');
    await k.step('The name comes first, with his details right under it');
    const birthday = await box(page.getByText(/^14 August 1964 · age\s\d+$/));
    const parents = await box(page.getByRole('heading', { name: 'Parents', exact: true }));
    assert.ok(birthday.y < parents.y, 'birthday above Parents');
    await k.look(2500);
    await k.step('Then his relatives: father, wife, son');
    await u.vis(page.getByRole('heading', { name: 'Children', exact: true })).scrollIntoViewIfNeeded();
    await k.look(2500);
    await k.step("Each group ends with a quiet add row; 'Add a relative' sits under his details");
    await u.vis(page.getByRole('button', { name: 'Add a brother or sister of Joy', exact: true })).scrollIntoViewIfNeeded();
    await k.look();
    await u.vis(page.getByRole('heading', { name: 'Families', exact: true })).scrollIntoViewIfNeeded();
    await k.look(2000);
    await k.step('No black button on this page: Edit is in the top bar');
    await page.evaluate(() => window.scrollTo(0, 0));
    await k.look(2000);
    await k.step("Tap 'Edit': Save sits at the foot of the screen");
    await u.tap("Edit Joy's details");
    await k.screen("Edit Joy's details");
    await k.look();
    await k.step('Remove is a red link below Save, at the very end');
    await u.vis(page.getByRole('button', { name: 'Remove Joy from the tree', exact: true })).scrollIntoViewIfNeeded();
    await k.look(2500);
    await k.step('Back to Joy without changes');
    await u.tap('Back');
    await k.person('Joy');
    await k.step('Tap Tony to walk the family');
    await u.tapPerson('Tony');
    await k.person('Tony');
    await k.look();
  },

  async '10-search-first'(k) {
    const { u, page } = k;
    const tree = await kokkad(({ K }) => [
      { id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1938', spouseIds: ['mariakutty'] },
      { id: 'mariakutty', calledName: 'Mariakutty', gender: 'f', familyId: K, birthDate: '1942', spouseIds: ['ouseph'] },
      { id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1964', fatherId: 'ouseph', motherId: 'mariakutty' },
      { id: 'jojy', calledName: 'Jojy', gender: 'm', familyId: K, birthDate: '1966' },
    ]);
    const undoCount = () => page.getByRole('button', { name: /^Undo linking/ }).filter({ visible: true }).count();
    await k.open(tree.url, 'The Kokkad family page: Jojy is not linked yet');
    await k.screen('Not linked yet');
    await k.step('Open Joy');
    await u.tapPerson('Joy');
    await k.person('Joy');
    await k.step("Tap 'Add a brother or sister'");
    await u.tap('Add a brother or sister of Joy');
    await k.screen("Joy's brother or sister");
    await k.step('Jojy is guessed first, with the reason');
    await k.button("Jojy, Kokkad family, not linked yet. Links Jojy as Joy's brother.").waitFor();
    await k.look(2500);
    await k.step('Typing searches the whole tree: "Joji" finds Jojy');
    await u.fill("Joy's brother or sister. Type a name", 'Joji');
    await k.screen('In the tree');
    await k.step('Tap Jojy: linked at once, back on Joy\'s page');
    await u.vis(page.getByRole('button', { name: /^Jojy, / })).click();
    await k.screen("Linked Jojy as Joy's brother.");
    assert.equal(await undoCount(), 1, 'the line has Undo');
    await k.step('Changed your mind? Tap Undo');
    await u.tap("Undo linking Jojy as Joy's brother");
    await k.screen("Undone. Jojy is not Joy's brother now.");
    await h.getTree(tree.key, (s) => !byName(s, 'Jojy').fatherId);
    await k.step("Link him again from the family page: 'Add a child of Ouseph'");
    await page.goto(tree.url);
    await k.screen('Eldest first');
    await u.vis(page.getByRole('button', { name: 'Add a child of Ouseph', exact: true })).scrollIntoViewIfNeeded();
    await k.look();
    await u.tap('Add a child of Ouseph');
    await k.screen("Ouseph's son or daughter");
    await k.step('Tap Jojy');
    await u.vis(page.getByRole('button', { name: /^Jojy, / })).click();
    await k.screen("Linked Jojy as Ouseph's son.");
    const snap = await h.getTree(tree.key, (s) => byName(s, 'Jojy').fatherId === 'ouseph');
    assert.equal(byName(snap, 'Jojy').motherId, 'mariakutty');
    await k.step('Someone new: open Joy, add a sister, type her name');
    await u.tapPerson('Joy');
    await k.person('Joy');
    await u.tap('Add a brother or sister of Joy');
    await u.fill("Joy's brother or sister. Type a name", 'Lissy');
    await k.screen('No one called "Lissy" yet.');
    await k.step('Tap "Add Lissy as a new person": the name is carried');
    await u.tap("Add Lissy as a new person, as Joy's brother or sister");
    await k.screen("Lissy will be Joy's brother or sister.");
    await u.tap('Woman', 'radio');
    await k.screen("Lissy will be Joy's sister.");
    await k.step('Tap Save');
    await u.tap('Save');
    await k.screen("Added Lissy as Joy's sister.");
    await k.look();
  },
  async '11-add-photo'(k) {
    const { u, page } = k;
    const tree = await kokkad(({ K }) => [
      { id: 'joy', calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1964' },
      { id: 'tony', calledName: 'Tony', gender: 'm', familyId: K, birthDate: '1990', fatherId: 'joy' },
    ]);
    await k.open(`${h.BASE}/t/${tree.key}/person/joy`, "Joy's page: no photo yet, a camera on his picture");
    await k.person('Joy');
    await k.step("Tap 'Add photo': take a photo, or choose one");
    await u.tap('Add a photo of Joy', 'link');
    await k.screen('Choose photo');
    await k.step("Tap 'Choose photo' and pick a picture");
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), u.tap('Choose a photo of Joy')]);
    await chooser.setFiles(PHOTO_FIXTURE);
    await k.screen("Joy's photo");
    await u.vis(page.getByRole('button', { name: 'Use this photo', exact: true })).waitFor({ state: 'visible', timeout: 20_000 });
    await k.step('Move the photo until his face is in the circle');
    await k.look();
    await k.step("Tap '+' to make it bigger");
    await u.tap('Make the photo bigger');
    await k.look();
    await k.step("Tap 'Use this photo'");
    await u.tap('Use this photo');
    await k.status(/^Saved Joy's photo\.$/);
    await k.step('Tap the photo: it opens big');
    await u.tap("Enlarge Joy's photo");
    await k.look(2000);
    await k.step('Tap × to close it');
    await u.tap('Close');
    await k.person('Joy');
    await k.step("'Edit photo': take or choose another, or delete it (last, in red)");
    await u.tap("Edit Joy's photo", 'link');
    await k.screen('Delete photo');
    await k.step("Tap 'Delete photo': it asks first, keeping is the safe choice");
    await u.tap("Delete Joy's photo");
    await k.screen("Delete Joy's photo?");
    await k.step("Keep it: tap 'Keep Joy's photo'");
    await u.tap("Keep Joy's photo");
    await k.person('Joy');
    await k.step('The family page shows Joy with his photo');
    await page.goto(tree.url);
    await k.screen('Joy');
    await k.look(2000);
  },
};

// ---------------------------------------------------------------- runner

async function record(browser, name, flow) {
  const webm = path.join(OUT, `${name}.webm`);
  const mp4 = path.join(OUT, `${name}.mp4`);
  const failShot = path.join(OUT, `${name}-FAILED.png`);
  for (const f of [webm, mp4, failShot]) fs.rmSync(f, { force: true });

  const started = Date.now();
  const problems = [];
  let context;
  let page;
  try {
    context = await h.phone(browser, { viewport: SIZE, deviceScaleFactor: 1, recordVideo: { dir: OUT, size: SIZE } });
    await context.addInitScript(captionScript, BAR);
    page = await context.newPage();
    const errors = h.watch(page);
    await flow(kit(page));
    problems.push(...errors);
  } catch (e) {
    problems.push(e.stack || String(e));
    await page?.screenshot({ path: failShot }).catch(() => undefined);
  }
  try {
    const video = page?.video();
    await context?.close();
    if (video) {
      fs.renameSync(await video.path(), webm);
      execFileSync('/usr/bin/ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
    }
  } catch (e) {
    problems.push(`video: ${e.stack || e}`);
  }
  for (const p of problems) console.error(`[${name}] ${p}`);
  return { flow: name, ok: problems.length ? 'failed' : 'ok', seconds: Math.round((Date.now() - started) / 1000), mp4: fs.existsSync(mp4) ? mp4 : '-' };
}

async function main() {
  const i = process.argv.indexOf('--only');
  const only = i >= 0 ? (process.argv[i + 1] || '').split(',').filter(Boolean) : null;
  const names = Object.keys(FLOWS).filter((n) => !only || only.some((o) => n === o || n.startsWith(`${o}-`)));
  if (!names.length || (only && !only.length)) throw new Error(`no flow matches --only ${only?.join(',') ?? ''}; flows: ${Object.keys(FLOWS).join(', ')}`);
  fs.mkdirSync(OUT, { recursive: true });

  const results = [];
  let browser;
  try {
    // h.launch() takes no options, and the videos need slowMo.
    browser = await chromium.launch({ slowMo: 350 });
    for (const name of names) {
      console.log(`recording ${name}`);
      results.push(await record(browser, name, FLOWS[name]));
    }
  } finally {
    await browser?.close();
    await h.cleanupTrees();
  }
  console.table(results);
  if (results.some((r) => r.ok !== 'ok')) process.exitCode = 1;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});

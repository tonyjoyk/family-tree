'use strict';
/** Suite 4: the duplicate panel. "Yes, it's the same…" links the existing person; "No, add a new…" adds one. */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, page, u, errors, tree;
const T = { timeout: 300_000 };
const named = (snap, n) => snap.people.filter((p) => p.calledName === n);

before(async () => {
  tree = await h.createTree('Kokkad', '04-duplicates');
  const K = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'joy', calledName: 'Joy', legalName: 'Joseph Mathew Kokkad', gender: 'm', familyId: K, birthDate: '1964-08-14' })),
    h.put(h.person({ id: 'mini', calledName: 'Mini', gender: 'f', familyId: null, spouseIds: ['joy'] })),
    h.put(h.person({ id: 'appu', calledName: 'Appu', gender: 'm', familyId: K })),
    h.put(h.person({ id: 'tina', calledName: 'Tina', gender: 'f', familyId: null })),
  ]);
  browser = await h.launch();
  const context = await h.phone(browser);
  page = await context.newPage();
  errors = h.watch(page);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('A name one letter off, in another case, shows "Already in the tree?" on leaving the field', T, h.guard(() => page, 'dup-panel', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.openRelative('Joy', 'Son');
  await u.fill('Name the family uses', 'apu');
  await page.keyboard.press('Tab');
  await u.expectText('Already in the tree?');
  await u.expectText('We found Appu, Kokkad family.');
  await u.shot('04-duplicate-panel');
}));

test('"Yes, it\'s the same Appu" links the existing person as Joy\'s son and adds no one', T, h.guard(() => page, 'dup-same', async () => {
  await u.tap("Yes, it's the same Appu");
  await u.expectText("Linked Appu as Joy's son.");
  await u.vis(page.getByRole('button', { name: /^Appu\. Son/ })).waitFor({ timeout: 10_000 });
  const snap = await h.getTree(tree.key, (s) => s.people.find((p) => p.id === 'appu')?.fatherId === 'joy');
  assert.equal(snap.people.length, 4, 'nobody was added');
  const appu = snap.people.find((p) => p.id === 'appu');
  assert.equal(appu.fatherId, 'joy');
  assert.equal(appu.motherId, 'mini', "Joy's wife becomes the second parent, as for a new son");
}));

test('"No, add a new Tina" hides the panel and Save adds a second Tina', T, h.guard(() => page, 'dup-new', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
  await u.openRelative('Joy', 'Daughter');
  await u.fill('Name the family uses', 'Tina');
  await page.keyboard.press('Tab');
  await u.expectText('Already in the tree?');
  await u.expectText('We found Tina.');
  await u.tap('No, add a new Tina');
  await u.expectNoText('Already in the tree?');
  await u.tap('Save');
  await u.expectText("Added Tina as Joy's daughter.");
  const snap = await h.getTree(tree.key, (s) => named(s, 'Tina').length === 2);
  const tinas = named(snap, 'Tina');
  assert.equal(tinas.length, 2);
  assert.equal(tinas.filter((t) => t.fatherId === 'joy').length, 1, 'the new Tina is Joy\'s daughter; the old one is untouched');
}));

test('Save checks too: a near match blocks the save until answered; "Yes" with no relative opens that person', T, h.guard(() => page, 'dup-on-save', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  await u.tap('Add someone to this family');
  await u.tap('Woman', 'radio');
  await u.fill('Name the family uses', 'Minni');
  await u.tap('Save');
  await u.expectText('Already in the tree?');
  await u.expectNoText('Added Minni.');
  await u.tap("Yes, it's the same Mini");
  await u.personPage('Mini');
  const snap = await h.getTree(tree.key);
  assert.equal(named(snap, 'Minni').length, 0, 'no Minni was added');
}));

test('A full name that matches shows the panel even when the called name differs', T, h.guard(() => page, 'dup-fullname', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  await u.tap('Add someone to this family');
  await u.tap('Man', 'radio');
  await u.fill('Name the family uses', 'Jose');
  await u.fill('Full name (if you know it)', 'joseph mathew  kokkad');
  await u.tap('Save');
  await u.expectText('Already in the tree?');
  await u.expectText("Yes, it's the same Joy");
}));

/** On production a read can be up to a minute stale, in the browser too: open their page until it shows them. */
async function untilBrowserHas(id, name) {
  for (const end = Date.now() + 90_000; ; ) {
    await page.goto(`${h.BASE}/t/${tree.key}/person/${id}`);
    if (await u.shown(page.getByRole('heading', { name: new RegExp(`^${name}(, (man|woman))?$`) }), 5_000)) return;
    if (Date.now() > end) assert.fail(`${name} never reached the browser`);
  }
}

test('Brother or sister: "Yes, it\'s the same Jojy" never replaces a real father (Thomas\'s father is added beside his own); with no father it shares Thomas\'s', T, h.guard(() => page, 'dup-sibling', async () => {
  const K = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'mathew', calledName: 'Mathew', gender: 'm', familyId: K, birthDate: '1935' })),
    h.put(h.person({ id: 'ouseph', calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1938' })),
    h.put(h.person({ id: 'thomas', calledName: 'Thomas', gender: 'm', familyId: K, fatherId: 'mathew' })),
    h.put(h.person({ id: 'jojy', calledName: 'Jojy', gender: 'm', familyId: K, fatherId: 'ouseph' })),
    h.put(h.person({ id: 'babu', calledName: 'Babu', gender: 'm', familyId: K })),
  ]);
  // On production a read can be up to a minute stale: wait until it includes the new people.
  await h.getTree(tree.key, (s) => ['mathew', 'ouseph', 'thomas', 'jojy', 'babu'].every((id) => s.people.some((x) => x.id === id)));
  await untilBrowserHas('jojy', 'Jojy');
  // Different real fathers: linked all the same (search-first plan, rule 12); Jojy keeps Ouseph and
  // gets Thomas's father Mathew as a second father beside him.
  await page.goto(`${h.BASE}/t/${tree.key}/add?anchor=thomas&relation=brother`);
  await u.fill('Name the family uses', 'Jojy');
  await page.keyboard.press('Tab');
  await u.expectText('Already in the tree?');
  await u.tap("Yes, it's the same Jojy");
  await u.expectText("Linked Jojy as Thomas's brother.");
  let snap = await h.getTree(tree.key, (s) => (s.people.find((p) => p.id === 'jojy').extraFatherIds ?? []).includes('mathew'));
  assert.equal(snap.people.find((p) => p.id === 'jojy').fatherId, 'ouseph', "Jojy's father is still Ouseph");
  assert.deepEqual(snap.people.find((p) => p.id === 'jojy').extraFatherIds, ['mathew'], 'Mathew is a second father beside him');
  assert.equal(snap.people.find((p) => p.id === 'thomas').fatherId, 'mathew');
  assert.equal(snap.people.filter((p) => p.isPlaceholder).length, 0, 'no "Name not added" father was made');
  // No father yet: Babu shares Thomas's father, Mathew.
  await page.goto(`${h.BASE}/t/${tree.key}/add?anchor=thomas&relation=brother`);
  await u.fill('Name the family uses', 'Babu');
  await page.keyboard.press('Tab');
  await u.tap("Yes, it's the same Babu");
  await u.expectText("Linked Babu as Thomas's brother.");
  snap = await h.getTree(tree.key, (s) => s.people.find((p) => p.id === 'babu')?.fatherId === 'mathew');
  assert.equal(snap.people.find((p) => p.id === 'babu').fatherId, 'mathew');
  assert.equal(snap.people.filter((p) => p.isPlaceholder).length, 0);
  // Neither has a father or mother: linked through a "Name not added" father, and the line says so.
  await h.seed(tree.key, [
    h.put(h.person({ id: 'kuttan', calledName: 'Kuttan', gender: 'm', familyId: K })),
    h.put(h.person({ id: 'tony', calledName: 'Tony', gender: 'm', familyId: K })),
  ]);
  await untilBrowserHas('kuttan', 'Kuttan');
  await untilBrowserHas('tony', 'Tony');
  // Through the page and the find screen, so the form knows the page to go back to (its Undo line shows there).
  await page.goto(`${h.BASE}/t/${tree.key}/person/kuttan`);
  await u.personPage('Kuttan');
  await u.tap('Add a relative of Kuttan');
  await u.tap("Brother. Kuttan's brother");
  await u.vis(page.getByRole('button', { name: /^Add a new person as / })).click();
  await u.fill('Name the family uses', 'Tony');
  await page.keyboard.press('Tab');
  await u.tap("Yes, it's the same Tony");
  await u.expectText("Linked Tony as Kuttan's brother.");
  // The same link with Undo as from the find screen (UX audit m2).
  assert.ok(await u.shown(u.vis(page.getByRole('button', { name: "Undo linking Tony as Kuttan's brother", exact: true }))), 'the line has Undo');
  await u.expectNoText("Their father's name isn't added yet.");
  snap = await h.getTree(tree.key, (s) => !!s.people.find((p) => p.id === 'tony')?.fatherId);
  const ph = snap.people.find((p) => p.id === 'tony').fatherId;
  assert.equal(snap.people.find((p) => p.id === 'kuttan').fatherId, ph);
  assert.equal(snap.people.find((p) => p.id === ph).isPlaceholder, true);
}));

test('no page or console errors', T, () => {
  assert.deepEqual(errors, []);
});

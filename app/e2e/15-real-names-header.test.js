'use strict';
/**
 * Suite 15: real names (option 3) and the compact person header (H1), Tony 28 Dec 2026
 * (design/wireframes/real-names, design/wireframes/person-header; audit
 * _bmad-output/planning-artifacts/real-names-header-audit.md). The real given name is the first
 * phrase of a row's second line when it differs from the pet name: family page, person page
 * relation rows, Search, the find screen; never Dates. The header: name, "<relation> · <family>",
 * one photo link in the text column, no camera badge, then one facts line each. Seeded through the
 * API; sample names only. Screenshots at 375, 320 and 200% text.
 */
const path = require('node:path');
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree;
const T = { timeout: 120_000 };
const FIXTURE = path.join(__dirname, 'fixtures', 'synthetic-portrait.jpg');
const today = new Date();
// Peramachi's birthday in two days, so she is on Dates.
const soon = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 2);
const pad = (n) => String(n).padStart(2, '0');
const familyUrl = (extra = '') => `${h.BASE}/t/${tree.key}/family/${tree.familyId}${extra}`;
const personUrl = (id, extra = '') => `${h.BASE}/t/${tree.key}/person/${id}${extra}`;
/** Every person row's label, no-break spaces as spaces. */
const labels = () => page.evaluate(() => [...document.querySelectorAll('[role=button][aria-label]')].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getAttribute('aria-label').replace(/\u00a0/g, ' ')));
const settle = async () => {
  await page.waitForTimeout(400);
  await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
};

before(async () => {
  tree = await h.createTree('Kokkad', '15-real-names-header');
  const K = tree.familyId;
  await h.seed(tree.key, [
    h.put(h.person({ id: 'ammachi', calledName: 'Ammachi', legalName: 'Annamma Joseph', gender: 'f', familyId: K, birthDate: '1920', inMemory: true, deathDate: '1999-05-02' })),
    h.put(h.person({ id: 'achachen', calledName: 'Achachen', legalName: 'C T Varkey', gender: 'm', familyId: K, birthDate: '1942', motherId: 'ammachi', spouseIds: ['peramachi'] })),
    h.put(h.person({ id: 'peramachi', calledName: 'Peramachi', legalName: 'Monamma Varkey', gender: 'f', familyId: null, birthDate: `1946-${pad(soon.getMonth() + 1)}-${pad(soon.getDate())}`, spouseIds: ['achachen'] })),
    h.put(h.person({ id: 'thomas', calledName: 'Thomas', legalName: 'Thomas Varkey Kokkad', gender: 'm', familyId: K, birthDate: '1967-06-01', fatherId: 'achachen', motherId: 'peramachi' })),
    h.put(h.person({ id: 'baby', calledName: 'Baby', legalName: 'Elizabeth Varkey', gender: 'f', familyId: K, birthDate: '1974', fatherId: 'achachen', motherId: 'peramachi', spouseIds: ['thankachan'] })),
    h.put(h.person({ id: 'thankachan', calledName: 'Thankachan', legalName: 'Sebastian Kokkad', gender: 'm', familyId: null, birthDate: '1972', spouseIds: ['baby'] })),
    h.put(h.person({ id: 'joy', calledName: 'Joy', legalName: 'Joy Varkey', gender: 'm', familyId: K, birthDate: '1977', fatherId: 'achachen', motherId: 'peramachi' })),
    h.put(h.person({ id: 'antony', calledName: 'Antony Ittoop', legalName: 'Antony Ittoop Kokkad', gender: 'm', familyId: K, birthDate: '1948-03-12', inMemory: true, deathDate: '2001-10-01', spouseIds: ['memma'] })),
    h.put(h.person({ id: 'memma', calledName: 'Memma Antony', legalName: 'Mariam Antony', gender: 'f', familyId: null, birthDate: '1950', spouseIds: ['antony'] })),
  ]);
  await h.getTree(tree.key, (s) => s.people.length >= 9);
  browser = await h.launch();
  context = await h.phone(browser);
  page = await context.newPage();
  errors = h.watch(page, [/Failed to load resource/]);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('Family page: the real name leads line 2 only where it differs; one label per row; 375, 320 and 200%', T, h.guard(() => page, 'rn-family', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(familyUrl());
  await u.expectText('Eldest first');
  // Married-in partner 2A: wives and husbands of the family's children start folded; open them (the phone remembers).
  await u.openPartners();
  const all = await labels();
  assert.ok(all.some((l) => /^Peramachi, Monamma\. Achachen's wife, age \d+\.$/.test(l)), JSON.stringify(all));
  assert.ok(all.some((l) => /^Achachen, Varkey\. Ammachi's son, age \d+\. Married to Peramachi\.$/.test(l)), `initials skipped: ${JSON.stringify(all)}`);
  assert.ok(all.includes("Ammachi, Annamma, woman, in memory. Kokkad family."), JSON.stringify(all));
  assert.ok(all.some((l) => /^Thankachan, Sebastian\. Baby's husband/.test(l)), JSON.stringify(all));
  // Same as the pet name, or no full name: unchanged.
  assert.ok(all.some((l) => /^Joy\. Achachen's son, age \d+\.$/.test(l)), JSON.stringify(all));
  assert.ok(all.some((l) => /^Thomas\. Achachen's son, age \d+\.$/.test(l)), JSON.stringify(all));
  const pera = (await h.rowLines(page, 'Peramachi'))[0];
  // The relation first, then the real name (Tony, 28 Dec 2026): "Achachen's wife · Monamma · age 80".
  assert.match(pera.line.lines.join(' '), /^Achachen's wife · Monamma · age \d+$/, JSON.stringify(pera));
  assert.equal(pera.name.lines.join(' '), 'Peramachi');
  await settle();
  await u.shot('15-family-375');

  for (const [w, scale, name] of [[320, 1, '15-family-320'], [375, 2, '15-family-200']]) {
    await page.setViewportSize({ width: w, height: 812 });
    await page.goto(familyUrl(`?textScale=${scale}`));
    await u.expectText('Eldest first');
    await settle();
    assert.deepEqual(await h.sideways(page), [], `${name}: nothing sideways`);
    for (const who of ['Peramachi', 'Thankachan', 'Baby', 'Achachen']) {
      for (const r of await h.rowLines(page, who)) {
        assert.equal(r.line.cut, false, `${name} ${who}: no word cut ${JSON.stringify(r.line)}`);
        // The dot ends its phrase, never starts a line; "Baby's husband" and "age 54" stay whole.
        for (const l of r.line.lines) assert.ok(!l.startsWith('·'), `${name} ${who}: ${JSON.stringify(r.line)}`);
        assert.ok(!r.line.lines.some((l) => /(^|\s)Baby's$/.test(l)), `${name} ${who}: "Baby's husband" whole ${JSON.stringify(r.line)}`);
        assert.ok(!r.line.lines.some((l) => /(^|\s)age$/.test(l)), `${name} ${who}: "age 54" whole ${JSON.stringify(r.line)}`);
      }
    }
    await u.shot(name);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  assert.deepEqual(errors, []);
}));

test('Person page relation rows, Search and the find screen show it; Dates does not', T, h.guard(() => page, 'rn-where', async () => {
  await page.goto(personUrl('joy', '?textScale=1'));
  await u.personPage('Joy');
  const rows = await labels();
  assert.ok(rows.some((l) => /^Peramachi, Monamma\. Mother, age \d+\.$/.test(l)), JSON.stringify(rows));
  assert.ok(rows.some((l) => /^Baby, Elizabeth\. Elder sister, age \d+\.$/.test(l)), JSON.stringify(rows));
  // The header never carries it: the labelled "Full name" fact does.
  await u.expectText('Full name');

  await page.goto(`${h.BASE}/t/${tree.key}/search`);
  await u.fill('Search for a person', 'Mon');
  await u.vis(page.getByRole('button', { name: /^Peramachi, Monamma\. Achachen's wife\.$/ })).waitFor();
  assert.match((await h.rowLines(page, 'Peramachi'))[0].line.lines.join(' '), /^Monamma · Achachen's wife$/);

  await page.goto(`${h.BASE}/t/${tree.key}/dates`);
  await u.vis(page.getByRole('button', { name: /^Peramachi, woman · Birthday/ })).waitFor({ timeout: 15_000 });
  await u.expectNoText('Monamma');

  // The find screen: adding a mother to Thankachan, "Mon" finds Peramachi by her real name.
  await page.goto(personUrl('thankachan'));
  await u.personPage('Thankachan');
  await u.tap('Add a relative of Thankachan');
  await u.tap("Mother. Thankachan's mother");
  await u.vis(page.getByRole('textbox')).fill('Mon');
  await u.vis(page.getByRole('button', { name: /^Peramachi, Monamma, Achachen's wife\. / })).waitFor();
  assert.match((await h.rowLines(page, 'Peramachi'))[0].line.lines.join(' '), /^Monamma · /);
  assert.deepEqual(errors, []);
}));

test('Header H1, in memory and no photo: name, relation · family, the camera badge as the one photo control, one facts line each', T, h.guard(() => page, 'rn-header-memory', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(personUrl('antony', '?textScale=1'));
  await u.personPage('Antony Ittoop');
  const heading = page.getByRole('heading', { level: 1, name: 'Antony Ittoop, man, in memory', exact: true });
  await heading.waitFor({ state: 'visible' });
  // The camera badge is the one photo control (Tony: "no need to say Add photo again").
  assert.equal(await page.getByRole('link', { name: /photo/i }).count(), 0, 'no photo link');
  const [av, badge, fullName, ormma, add] = await Promise.all([
    page.getByTestId('heading-avatar').boundingBox(),
    page.getByRole('button', { name: 'Add a photo of Antony Ittoop', exact: true }).boundingBox(),
    u.vis(page.getByText('Full name', { exact: true })).boundingBox(),
    u.vis(page.getByText('1 October 2001', { exact: true })).boundingBox(),
    u.vis(page.getByRole('button', { name: 'Add a relative of Antony Ittoop', exact: true })).boundingBox(),
  ]);
  assert.ok(badge.width >= 48 && badge.height >= 48, `the badge is a 48 target ${JSON.stringify(badge)}`);
  const mid = { x: badge.x + badge.width / 2, y: badge.y + badge.height / 2 };
  assert.ok(mid.x > av.x + av.width / 2 && mid.y > av.y + av.height / 2, `the badge sits on the avatar's lower right ${JSON.stringify({ av, badge })}`);
  assert.ok(fullName.y < ormma.y && ormma.y < add.y, 'Full name, then In memory · Ormma, then Add a relative');
  assert.ok(fullName.x < av.x + av.width, 'the facts start at the gutter, under the avatar');
  // One line through the phrase rule: "Memma Antony's husband ·" / "Kokkad family".
  // A husband or wife is named by the whole called name ("Memma Antony's husband"; Tony, 28 Dec 2026).
  const rel = await page.evaluate(() => [...document.querySelectorAll('div[dir]')].map((e) => e.textContent.replace(/\u00ad/g, '').replace(/\u00a0/g, ' ')).find((t) => /^Memma Antony's husband/.test(t)));
  assert.equal(rel, "Memma Antony's husband · Kokkad family");
  // "In memory" sits with its date, hidden from screen readers (the heading says it).
  const chip = page.getByText('In memory', { exact: true }).filter({ visible: true });
  assert.equal(await chip.count(), 1);
  assert.equal(await chip.evaluate((e) => !!e.closest('[aria-hidden=true]')), true, 'the chip is hidden from screen readers');
  assert.deepEqual(await h.smallTargets(page), []);
  await settle();
  await u.shot('15-header-memory-375');
  // With no photo, a tap on the avatar or on the badge opens the photo sheet.
  for (const tap of [() => page.getByTestId('heading-avatar').click({ position: { x: 20, y: 20 } }), () => page.getByTestId('avatar-camera-badge').click()]) {
    await tap();
    const sheet = page.getByRole('dialog', { name: "Antony Ittoop's photo" });
    await sheet.waitFor({ state: 'visible' });
    await sheet.getByRole('button', { name: 'Close', exact: true }).click();
    await sheet.waitFor({ state: 'hidden' });
  }

  for (const [w, scale, name] of [[320, 1, '15-header-memory-320'], [375, 2, '15-header-memory-200']]) {
    await page.setViewportSize({ width: w, height: 812 });
    await page.goto(personUrl('antony', `?textScale=${scale}`));
    await u.personPage('Antony Ittoop');
    await settle();
    assert.deepEqual(await h.sideways(page), [], `${name}: nothing sideways`);
    await u.shot(name);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  assert.deepEqual(errors, []);
}));

test('Header H1 with a photo: the badge stays and opens the sheet, a tap on the photo enlarges it, birthday facts line', T, h.guard(() => page, 'rn-header-photo', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(personUrl('thomas', '?textScale=1'));
  await u.personPage('Thomas');
  await u.tap('Add a photo of Thomas');
  const sheet = page.getByRole('dialog', { name: "Thomas's photo" });
  await sheet.waitFor({ state: 'visible' });
  await page.waitForTimeout(300);
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), sheet.getByRole('button', { name: 'Choose a photo of Thomas' }).click()]);
  await chooser.setFiles(FIXTURE);
  await u.vis(page.getByRole('button', { name: 'Use this photo', exact: true })).waitFor({ state: 'visible', timeout: 20_000 });
  await page.waitForTimeout(500);
  await u.tap('Use this photo');
  await u.waitStatus(/^Saved Thomas's photo\.$/, 30_000);
  await page.reload();
  await u.personPage('Thomas');
  await u.vis(page.getByRole('button', { name: "Edit Thomas's photo", exact: true })).waitFor();
  await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="heading-avatar"] img')].some((i) => i.complete && i.naturalWidth > 0), null, { timeout: 15_000 });
  assert.equal(await page.getByRole('link', { name: /photo/i }).count(), 0, 'no photo link');
  await u.expectText("Achachen's son");
  await u.expectText(/1 June 1967 · age/);
  await settle();
  await u.shot('15-header-photo-375');
  // The badge opens the sheet, with Delete photo; a tap on the photo itself enlarges it.
  await page.getByRole('button', { name: "Edit Thomas's photo", exact: true }).click();
  const edit = page.getByRole('dialog', { name: "Thomas's photo" });
  await edit.getByRole('button', { name: "Delete Thomas's photo", exact: true }).waitFor({ state: 'visible' });
  await edit.getByRole('button', { name: 'Close', exact: true }).click();
  await edit.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: "Enlarge Thomas's photo" }).click({ position: { x: 20, y: 20 } });
  await page.getByRole('dialog', { name: "Thomas's photo, enlarged" }).waitFor({ state: 'visible' });
  await page.keyboard.press('Escape');

  for (const [w, scale, name] of [[320, 1, '15-header-photo-320'], [375, 2, '15-header-photo-200']]) {
    await page.setViewportSize({ width: w, height: 812 });
    await page.goto(personUrl('thomas', `?textScale=${scale}`));
    await u.personPage('Thomas');
    await settle();
    assert.deepEqual(await h.sideways(page), [], `${name}: nothing sideways`);
    await u.shot(name);
  }
  await page.setViewportSize({ width: 375, height: 812 });
  assert.deepEqual(errors, []);
}));

test('The father-or-mother form asks Man or woman before the family; Man fills in the family (Tony, 28 Dec 2026)', T, h.guard(() => page, 'form-order', async () => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(familyUrl('?textScale=1'));
  await u.tap("Add Ammachi's father or mother");
  await u.throughFind();
  const [gender, family] = await Promise.all([
    u.vis(page.getByText('Man or woman', { exact: true })).boundingBox(),
    u.vis(page.getByText('Family they were born in', { exact: true })).boundingBox(),
  ]);
  assert.ok(gender.y < family.y, `Man or woman comes first (${gender.y} < ${family.y})`);
  await u.tap('Man', 'radio');
  await u.vis(page.getByRole('button', { name: /^Family they were born in: Kokkad family/ })).waitFor();
  await page.waitForTimeout(300);
  await u.shot('form-order');
  assert.deepEqual(errors, []);
}));

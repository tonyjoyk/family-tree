'use strict';
/**
 * Suite 2: add the first person, add every kind of relative, a brother to someone with no
 * parents ("Name not added"), edit every field, remove someone who has children.
 * The steps build one family, in order, the way a person would.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, page, u, errors, tree;
const T = { timeout: 120_000 };
const byName = (snap, name) => snap.people.find((p) => p.calledName === name);
const rowVisible = async (label, timeout = 3000) => u.shown(page.getByRole('button', { name: label, exact: true }), timeout);
/** A row label, exactly as screen readers hear it ("Ouseph. Father, about 88."). */
const rowRe = (label) => new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
const expectRow = async (label) => {
  await u.vis(page.getByRole('button', { name: rowRe(label) })).waitFor({ state: 'visible', timeout: 10_000 }).catch(async () => {
    throw new assert.AssertionError({ message: `expected a row "${label}" on ${page.url()}; page has ${JSON.stringify(await u.outline())}` });
  });
};
/** The heading above the row with this label (waits for the row to settle into the page). */
const sectionOf = async (rowLabelStart) => {
  const end = Date.now() + 5000;
  for (;;) {
    let head = null;
    for (const x of await u.outline()) {
      if (x.h) head = x.h;
      else if (x.p.startsWith(rowLabelStart)) return head;
    }
    if (Date.now() > end) return undefined;
    await page.waitForTimeout(200);
  }
};

const familyUrl = () => `${h.BASE}/t/${tree.key}/family/${tree.familyId}`;
/** Start each step on a person's page, reached from the family page as a person would. */
const openPerson = async (name, via = familyUrl()) => {
  await page.goto(via);
  await u.tapPerson(name);
  await u.personPage(name);
};

before(async () => {
  tree = await h.createTree('Kokkad', '02-people');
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

test('Add the first person saves with only a called name and Man or Woman', T, h.guard(() => page, 'first-person', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  await u.tap('Add the first person');
  await u.expectText('Add to the Kokkad family');
  await u.tap('Save');
  await u.expectText('Please enter the name the family uses.');
  await u.expectText('Please choose one.');
  await u.fill('Name the family uses', 'Joy');
  await u.tap('Man', 'radio');
  await u.tap('Save');
  await u.expectText('Added Joy.');
  await expectRow('Joy, man. Kokkad family.');
  const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Joy'));
  const joy = byName(snap, 'Joy');
  assert.equal(joy.gender, 'm');
  assert.equal(joy.familyId, tree.familyId);
}));

test('Father: the sheet offers it, gender is implied, the family defaults to Joy\'s, and he shows on both pages', T, h.guard(() => page, 'father', async () => {
  await openPerson('Joy');
  // No relatives yet: one likely place and "Add a relative" (RULES.md 5.6). With no age added the
  // likely place is his father or mother; only someone known to be grown-up gets the wife place.
  await u.expectText('Relatives');
  assert.ok(await rowVisible("Add Joy's father or mother"), 'the likely place on an empty page');
  assert.ok(!(await rowVisible("Add Joy's wife", 300)), 'no wife place for someone of unknown age');
  for (const g of ['Parents', 'Children', 'Brothers and sisters']) assert.equal(await page.getByRole('heading', { name: g, exact: true }).filter({ visible: true }).count(), 0, `no empty ${g} group`);
  await u.tap('Add a relative of Joy');
  await u.expectText("Add to Joy's family");
  for (const r of ['Father', 'Mother', 'Wife', 'Son', 'Daughter', 'Brother', 'Sister']) {
    assert.ok(await rowVisible(`${r}. Joy's ${r.toLowerCase()}`), `sheet row ${r}`);
  }
  assert.ok(!(await rowVisible("Husband. Joy's husband", 300)), 'no Husband row for a man');
  await u.tap("Father. Joy's father");
  await u.expectText("Joy's father");
  assert.equal(await page.getByRole('radio', { name: 'Man' }).filter({ visible: true }).count(), 0, 'Man or Woman is hidden');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Family they were born in: Kokkad family. Change' })), 'family defaults to Kokkad');
  await u.fill('Name the family uses', 'Ouseph');
  // Age or date of birth (age-dob option A): the age is typed straight into its box.
  await u.fill('Age in years', '88');
  await u.tap('Save');
  await u.expectText("Added Ouseph as Joy's father.");
  await expectRow('Ouseph. Father, about 88.');
  assert.equal(await sectionOf('Ouseph.'), 'Parents');
  await u.tapPerson('Ouseph');
  await expectRow('Joy. Son.');
  assert.equal(await sectionOf('Joy.'), 'Children');
  await page.goBack();
}));

test('Mother: in memory with an ormma day; family defaults to "Not sure yet"', T, h.guard(() => page, 'mother', async () => {
  await openPerson('Joy');
  await u.openRelative('Joy', 'Mother');
  assert.ok(await u.shown(page.getByRole('button', { name: /^Her family before she married: Not sure yet( \(you can skip this\))?\. Change$/ })), 'mother family defaults to Not sure yet');
  await u.fill('Name the family uses', 'Mariakutty');
  await u.tap('In memory', 'radio');
  await u.birthday('2', 'March', '2015', 'Ormma day');
  await u.expectText('2 March 2015');
  await u.tap('Save');
  await u.expectText("Added Mariakutty as Joy's mother.");
  await expectRow('Mariakutty, in memory. Mother.');
  assert.equal(await sectionOf('Mariakutty, in memory.'), 'Parents');
  await u.tapPerson('Mariakutty');
  await u.expectText('Ormma 2 March 2015');
  await expectRow('Joy. Son.');
  await page.goBack();
}));

test('Wife: from a family added in the form; "Wife · from the Chiramel family" on his page, Husband on hers', T, h.guard(() => page, 'wife', async () => {
  await openPerson('Joy');
  await u.openRelative('Joy', 'Wife');
  await u.fill('Name the family uses', 'Mini');
  await u.birthday('5', 'January', '1967');
  await u.expectText('5 Jan 1967');
  await u.vis(page.getByRole('button', { name: /^Her family before she married/ })).click();
  await u.tap('A new family'); // "Add a family" before b8a8799
  await u.fill('What is this family called?', 'Chiramel');
  await u.tap('Add family');
  assert.ok(await u.shown(page.getByRole('button', { name: 'Her family before she married: Chiramel family. Change' })));
  await u.tap('Save');
  await u.expectText("Added Mini as Joy's wife.");
  await expectRow('Mini. Wife, from the Chiramel family.');
  assert.equal(await sectionOf('Mini.'), 'Wife');
  await u.tapPerson('Mini');
  await expectRow('Joy. Husband, from the Kokkad family.');
  assert.equal(await sectionOf('Joy.'), 'Husband');
  await page.goBack();
}));

test('Each group ends with its own quiet add row; groups that are full have none (father, mother and wife are set); "Add a relative" sits under the details', T, h.guard(() => page, 'sheet-rows', async () => {
  await openPerson('Joy');
  const add = (label) => page.getByRole('button', { name: new RegExp(`^${label}(\\.|$)`) }).filter({ visible: true });
  assert.ok(await u.shown(add('Add a child of Joy')), 'Children add row');
  assert.ok(await u.shown(add('Add a brother or sister of Joy')), 'Brothers and sisters add row');
  for (const r of ["Add Joy's father", "Add Joy's mother", "Add Joy's wife", "Add Joy's husband"]) {
    assert.equal(await add(r).count(), 0, `no "${r}" row`);
  }
  // Search-first plan: "Add a relative" is on every page once, under the details and above the
  // first group, with no second line.
  assert.ok(await u.shown(page.getByRole('button', { name: 'Add a relative of Joy', exact: true })), '"Add a relative" on a full page');
  await u.expectNoText('Wife, child, brother or sister');
  // The add row sits right after its group, in reading order (RULES.md 4.5).
  const order = (await u.outline()).map((x) => x.h ?? x.p.split(/[.,]/)[0]);
  assert.ok(order.indexOf('Add a relative of Joy') < order.indexOf('Parents'), JSON.stringify(order));
  assert.ok(order.indexOf('Brothers and sisters') < order.indexOf('Add a brother or sister of Joy'), JSON.stringify(order));
  assert.ok(order.indexOf('Add a child of Joy') < order.indexOf('Brothers and sisters'), JSON.stringify(order));
  assert.ok(order.indexOf('Add a brother or sister of Joy') < order.indexOf('Families'), JSON.stringify(order));
}));

test('Son and daughter get Joy as father and his wife Mini as mother', T, h.guard(() => page, 'children', async () => {
  await openPerson('Joy');
  await u.openRelative('Joy', 'Son');
  await u.expectText("Joy's son");
  await u.fill('Name the family uses', 'Tony');
  await u.birthday('26', 'June', '1990');
  await u.tap('Save');
  await u.expectText("Added Tony as Joy's son.");
  await u.openRelative('Joy', 'Daughter');
  await u.fill('Name the family uses', 'Tina');
  await u.birthday('9', 'March', '1993');
  await u.tap('Save');
  await u.expectText("Added Tina as Joy's daughter.");
  assert.equal(await sectionOf('Tony.'), 'Children');
  assert.equal(await sectionOf('Tina.'), 'Children');
  const o = (await u.outline()).filter((x) => x.p && /^(Tony|Tina)\./.test(x.p)).map((x) => x.p.split(/[.,]/)[0]);
  assert.deepEqual(o, ['Tony', 'Tina'], 'children elder first');
  await u.tapPerson('Tony');
  await expectRow('Joy. Father.');
  await expectRow('Mini. Mother, age 59.');
  await expectRow('Tina. Younger sister, age 33.');
  await page.goBack();
  const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Tina'));
  const [joy, mini, tony, tina] = ['Joy', 'Mini', 'Tony', 'Tina'].map((n) => byName(snap, n));
  for (const c of [tony, tina]) {
    assert.equal(c.fatherId, joy.id);
    assert.equal(c.motherId, mini.id);
    assert.equal(c.familyId, tree.familyId, 'children default to the father\'s family');
  }
}));

test('Person page layout: Edit in the top bar, details above Parents, the add row closes the relatives, families last, no black button', T, h.guard(() => page, 'person-layout', async () => {
  await openPerson('Tony');
  const box = (loc) => u.vis(loc).boundingBox();
  const edit = await box(page.getByRole('button', { name: "Edit Tony's details", exact: true }));
  const heading = await box(page.getByRole('heading', { name: 'Tony, man', exact: true }));
  assert.ok(edit.height >= 47.5 && edit.width >= 72, `Edit is a 48px target, 72 wide: ${JSON.stringify(edit)}`);
  assert.ok(edit.y + edit.height <= heading.y, 'Edit sits in the top bar, above the name');
  assert.ok(await u.shown(page.getByRole('button', { name: "Edit Tony's details", exact: true }).filter({ hasText: /^Edit$/ })), 'the top-bar button shows the one word "Edit"');
  const birthday = await box(page.getByText('26 June 1990 · age 36', { exact: true }));
  const parents = await box(page.getByRole('heading', { name: 'Parents', exact: true }));
  assert.ok(birthday.y < parents.y, 'the birthday is above PARENTS, with the heading');
  // Reading order: name, details, relatives, the add row, then FAMILIES (RULES.md 4.5).
  const order = (await u.outline()).map((x) => x.h ?? x.p.split(/[.,]/)[0]);
  const at = (x) => order.indexOf(x);
  assert.ok(at('Tony') < at('Parents') && at('Parents') < at('Brothers and sisters'), JSON.stringify(order));
  assert.ok(at('Tony') < at('Add a relative of Tony') && at('Add a relative of Tony') < at('Parents'), JSON.stringify(order));
  assert.ok(at('Tina') < at('Add a brother or sister of Tony') && at('Add a brother or sister of Tony') < at('Families') && at('Families') < at('Kokkad family'), JSON.stringify(order));
  assert.ok(await u.shown(page.getByRole('button', { name: 'Kokkad family. Born in this family.', exact: true })), 'family row');
  // No black button and no blue family link in the heading; Remove is not on this page.
  const black = await page.evaluate(() =>
    [...document.querySelectorAll('[role=button]')].filter((e) => e.getBoundingClientRect().height > 0 && getComputedStyle(e).backgroundColor === 'rgb(17, 17, 17)').map((e) => e.getAttribute('aria-label')),
  );
  assert.deepEqual(black, [], 'no black button on a person page (RULES.md 1.1)');
  const links = await page.evaluate(() =>
    [...document.querySelectorAll('[role=link]')].filter((e) => e.getBoundingClientRect().height > 0 && !e.closest('[role=navigation]')).map((e) => e.getAttribute('aria-label') || e.textContent),
  );
  // The photo links under the name (photos-architecture.md) are the only other links.
  assert.deepEqual(links.filter((l) => !/photo/.test(l)), [], 'no links outside the trail: the family is plain text in the heading');
  await u.expectNoText('Remove Tony from the tree');
  // Remove is reachable from Edit, at the foot of the form, under the fields.
  await u.tap("Edit Tony's details");
  const remove = page.getByRole('button', { name: 'Remove Tony from the tree', exact: true });
  await u.vis(remove).scrollIntoViewIfNeeded();
  assert.ok(await u.shown(remove), 'Remove is on the Edit form');
  const family = await box(page.getByRole('button', { name: /^Family they were born in/ }));
  assert.ok((await box(remove)).y > family.y, 'Remove is the last thing on the form');
  await u.tap('Back');
  await u.personPage('Tony');
}));

test('Brother gets the same parents and shows under Brothers and sisters on both pages', T, h.guard(() => page, 'brother', async () => {
  await openPerson('Joy');
  await u.openRelative('Joy', 'Brother');
  await u.fill('Name the family uses', 'Baby');
  await u.birthday(null, null, '1970');
  await u.tap('Save');
  await u.expectText("Added Baby as Joy's brother.");
  await expectRow('Baby. Brother, age 56.'); // Joy's age is unknown, so not "Younger"
  assert.equal(await sectionOf('Baby.'), 'Brothers and sisters');
  await u.tapPerson('Baby');
  await expectRow('Ouseph. Father, about 88.');
  await expectRow('Mariakutty, in memory. Mother.');
  assert.equal(await sectionOf('Joy.'), 'Brothers and sisters');
  await page.goBack();
}));

test('Sister from a child: shares both parents', T, h.guard(() => page, 'sister', async () => {
  await openPerson('Tony');
  await u.openRelative('Tony', 'Sister');
  await u.fill('Name the family uses', 'Anu');
  await u.tap('Save');
  await u.expectText("Added Anu as Tony's sister.");
  assert.equal(await sectionOf('Anu.'), 'Brothers and sisters');
  await expectRow('Anu. Sister.'); // no age: plain "Sister"
  const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Anu'));
  const anu = byName(snap, 'Anu');
  assert.equal(anu.fatherId, byName(snap, 'Joy').id);
  assert.equal(anu.motherId, byName(snap, 'Mini').id);
  assert.equal(anu.gender, 'f');
  await page.goBack();
}));

test('A brother for someone with no parents makes a "Name not added" father; his open place names him', T, h.guard(() => page, 'sibling-no-parents', async () => {
  await page.goto(familyUrl());
  await u.tap('Add someone to this family');
  await u.fill('Name the family uses', 'Kunjamma');
  await u.tap('Woman', 'radio');
  await u.tap('Save');
  await u.expectText('Added Kunjamma.');
  await u.tapPerson('Kunjamma');
  await u.openRelative('Kunjamma', 'Brother');
  await u.fill('Name the family uses', 'Kuttan');
  await u.tap('Save');
  await u.expectText("Added Kuttan as Kunjamma's brother.");
  assert.equal(await sectionOf('Kuttan.'), 'Brothers and sisters');
  await u.expectNoText("Their father's name isn't added yet.");
  // The unnamed father is an open place in Parents, not a person row (RULES.md 5.6), one line only
  // (search-first plan, copy fixes); keyboard use is checked in suite 9.
  await u.expectNoText('Name not added yet. Also the father of Kuttan.');
  assert.equal(await sectionOf("Add Kunjamma's father"), 'Parents');
  await u.vis(page.getByRole('button', { name: "Add Kunjamma's father", exact: true })).click();
  await u.throughFind();
  await u.expectText("Kunjamma's father");
  // A "Name not added" parent is not someone to remove yet: the form has no Remove link.
  assert.equal(await page.getByRole('button', { name: /^Remove / }).filter({ visible: true }).count(), 0, 'no Remove on a "Name not added" parent');
  await u.fill('Name the family uses', 'Varkey');
  await u.tap('Save');
  await expectRow('Varkey. Father.');
  await u.expectNoText('Name not added');
  const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Varkey'));
  const v = byName(snap, 'Varkey');
  assert.ok(!v.isPlaceholder, 'the placeholder became a real person');
  assert.equal(byName(snap, 'Kuttan').fatherId, v.id);
  assert.equal(byName(snap, 'Kunjamma').fatherId, v.id);
}));

test('Husband: a woman with no husband can get one', T, h.guard(() => page, 'husband', async () => {
  await openPerson('Kunjamma');
  assert.ok(await rowVisible("Add Kunjamma's husband"), 'Husband place for a woman');
  assert.ok(!(await rowVisible("Add Kunjamma's wife", 300)), 'no Wife place for a woman');
  await u.tap("Add Kunjamma's husband");
  await u.throughFind();
  await u.fill('Name the family uses', 'Thomas');
  await u.tap('Save');
  await u.expectText("Added Thomas as Kunjamma's husband.");
  assert.equal(await sectionOf('Thomas.'), 'Husband');
  await u.tapPerson('Thomas');
  await expectRow('Kunjamma. Wife, from the Kokkad family.');
  assert.equal(await sectionOf('Kunjamma.'), 'Wife');
  await page.goBack();
}));

test('A second husband: once she has one, "Add a relative" still offers Husband (code review M3)', T, h.guard(() => page, 'second-spouse', async () => {
  await openPerson('Kunjamma');
  assert.ok(!(await rowVisible("Add Kunjamma's husband", 300)), 'the Husband place is full');
  await u.tap('Add a relative of Kunjamma');
  await u.expectText("Add to Kunjamma's family");
  await u.tap("Husband. Kunjamma's husband");
  await u.throughFind();
  await u.expectText("Kunjamma's husband");
  await u.fill('Name the family uses', 'Mathew');
  await u.tap('Save');
  await u.expectText("Added Mathew as Kunjamma's husband.");
  assert.equal(await sectionOf('Mathew.'), 'Husbands');
  assert.equal(await sectionOf('Thomas.'), 'Husbands');
  const snap = await h.getTree(tree.key, (s) => byName(s, 'Kunjamma')?.spouseIds.length === 2);
  assert.deepEqual([...byName(snap, 'Kunjamma').spouseIds].sort(), [byName(snap, 'Mathew').id, byName(snap, 'Thomas').id].sort());
}));

test('Edit changes every field in one form and says "Saved … details."', T, h.guard(() => page, 'edit', async () => {
  await openPerson('Tina');
  await u.tap("Edit Tina's details");
  await u.expectText("Edit Tina's details");
  await u.fill('Name the family uses', 'Tinu');
  await u.fill('Full name (if you know it)', 'Tina Joy Kokkad');
  await u.tap('Man', 'radio'); // a deliberate change of every field
  await u.tap('Woman', 'radio');
  await u.birthday('10', 'April', '1994');
  await u.tap('In memory', 'radio');
  await u.birthday('1', 'May', '2020', 'Ormma day');
  await u.vis(page.getByRole('button', { name: /^Family they were born in/ })).click();
  await u.tap('Chiramel family');
  await u.tap('Save');
  // Nothing else ties her to Kokkad, so S5 asks first (married-in flow, wireframe 10).
  await u.expectText('Is Tinu still part of the Kokkad family?');
  await u.tap('No, only the Chiramel family');
  await u.expectText("Saved Tinu's details.");
  await u.expectText('Tina Joy Kokkad');
  await u.expectText('Ormma 1 May 2020');
  await u.expectText('10 April 1994');
  const snap = await h.getTree(tree.key, (s) => !!byName(s, 'Tinu'));
  const t = byName(snap, 'Tinu');
  assert.equal(t.legalName, 'Tina Joy Kokkad');
  assert.equal(t.birthDate, '1994-04-10');
  assert.equal(t.inMemory, true);
  assert.equal(t.deathDate, '2020-05-01');
  assert.equal(t.gender, 'f');
  assert.equal(t.familyId, snap.families.find((f) => f.name === 'Chiramel').id);
  assert.ok(!byName(snap, 'Tina'), 'no second record');
}));

test('Remove someone with children: the dialog says what the children lose, Keep keeps, Remove clears the links and keeps the children', T, h.guard(() => page, 'remove', async () => {
  await openPerson('Joy');
  await u.openRemove('Joy');
  await u.expectText('Remove Joy from the tree?');
  // Audit L1 (28 Dec 2026): what his children lose, in place of who stays.
  await u.expectText(/^\S+ and 2 others will have no father\. Removing Joy can't be undone\.$/);
  await u.shot('02-remove-confirm');
  await u.tap('Keep Joy');
  await u.expectText("Edit Joy's details"); // still on the form
  await u.tap('Remove Joy from the tree');
  await u.tap('Remove Joy');
  await u.expectText('Removed Joy from the tree.');
  await u.expectText('Eldest first'); // back on the family page, past Joy's page
  assert.ok(!(await u.personRow('Joy').isVisible()), 'Joy is gone from the family page');
  await u.tapPerson('Tony');
  await expectRow('Mini. Mother, age 59.');
  assert.ok(!(await u.personRow('Joy').isVisible()), 'Tony has no link to Joy');
  const snap = await h.getTree(tree.key, (s) => !byName(s, 'Joy'));
  assert.ok(!byName(snap, 'Joy'), 'Joy is removed on the server');
  for (const n of ['Mini', 'Tony', 'Tinu', 'Anu', 'Ouseph', 'Baby']) assert.ok(byName(snap, n), `${n} stays`);
  const mini = byName(snap, 'Mini');
  assert.deepEqual(mini.spouseIds, [], 'Mini no longer has a husband');
  assert.equal(byName(snap, 'Tony').fatherId, null);
  assert.equal(byName(snap, 'Tony').motherId, mini.id);
}));

test('Remove someone with no relatives says "This removes … for everyone."', T, h.guard(() => page, 'remove-plain', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  await u.tap('Add someone to this family');
  await u.fill('Name the family uses', 'Solo');
  await u.tap('Man', 'radio');
  await u.tap('Save');
  await u.tapPerson('Solo');
  await u.openRemove('Solo');
  await u.expectText("This removes Solo for everyone and can't be undone.");
  await u.tap('Remove Solo');
  await u.expectText('Removed Solo from the tree.');
}));

test('The form refuses a birthday in the future, a day not in the month, and a bad rough age', T, h.guard(() => page, 'form-validation', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/add?family=${tree.familyId}`);
  await u.fill('Name the family uses', 'Future');
  await u.tap('Man', 'radio');
  // The date is checked in its sheet, before Done (age-dob option A).
  await u.birthday('1', 'January', String(new Date().getFullYear() + 1), 'Date of birth', { done: false });
  await u.tap('Done');
  await u.expectText('This date is in the future.');
  // The sheet stays open on its error: type over it.
  await u.fill('Date of birth: day', '31');
  await u.chooseMonth('Date of birth', 'February');
  await u.fill('Date of birth: year (if known)', '1990');
  await u.tap('Done');
  await u.expectText('This day is not in that month.');
  await u.tap('Close');
  await u.fill('Age in years', '131');
  await u.tap('Save');
  await u.expectText('Please type an age in years, like 70.');
  await u.expectText('Please check the fields above.');
  const snap = await h.getTree(tree.key);
  assert.ok(!byName(snap, 'Future'), 'nothing was saved');
}));

test('Someone saved without a name: labels say "this person", never "Name not added\'s" or "Remove  from the tree"', T, h.guard(() => page, 'remove-no-name', async () => {
  const id = h.uid();
  await h.seed(tree.key, [h.put(h.person({ id, calledName: '', gender: 'm', familyId: tree.familyId }))]);
  // On production a read can be up to a minute stale: wait until it includes the new person.
  await h.getTree(tree.key, (s) => s.people.some((x) => x.id === id), 90_000);
  await page.goto(`${h.BASE}/t/${tree.key}/person/${id}`);
  await u.vis(page.getByRole('heading', { name: 'Name not added', exact: true })).waitFor({ timeout: 15_000 });
  await u.tap("Edit this person's details");
  await u.expectText("Edit this person's details");
  await u.tap('Remove this person from the tree');
  await u.expectText('Remove this person from the tree?');
  await u.expectText("This removes them for everyone and can't be undone.");
  await u.tap('Remove this person');
  await u.waitStatus(/^Removed the person with no name from the tree\./);
  const labels = (await u.outline()).map((x) => x.h ?? x.p).join(' | ');
  assert.ok(!/Name not added's|Remove +from/.test(labels), labels);
  const snap = await h.getTree(tree.key, (s) => !s.people.some((p) => p.id === id));
  assert.ok(!snap.people.some((p) => p.id === id), 'removed on the server');
}));

test('no page or console errors', T, () => {
  assert.deepEqual(errors, []);
});

'use strict';
/** Suite 5: Search (called name, full name, family name) and Dates (birthdays, ormmas, people in memory). */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, page, u, errors, tree, chiramel;
const T = { timeout: 120_000 };
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const now = new Date();
const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
const plus = (n) => {
  const d = new Date(today);
  d.setDate(d.getDate() + n);
  return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
};
const pad = (n) => String(n).padStart(2, '0');
const md = (x) => `${pad(x.m)}-${pad(x.d)}`;
const words = (x) => `${x.d} ${MONTHS[x.m - 1]}`;

const D = { joy: plus(0), mini: plus(10), appBirth: plus(5), appOrmma: plus(20), lissy: plus(40), babu: plus(-1) };
D.babuNext = { ...D.babu, y: D.babu.y + 1 }; // yesterday's birthday comes round next year

before(async () => {
  tree = await h.createTree('Kokkad', '05-search-dates');
  chiramel = h.uid();
  const K = tree.familyId;
  const P = (id, f) => h.put(h.person({ id, ...f }));
  await h.seed(tree.key, [
    { op: 'putFamily', family: { id: chiramel, name: 'Chiramel' } },
    P('joy', { calledName: 'Joy', gender: 'm', familyId: K, birthDate: `1964-${md(D.joy)}` }),
    P('mini', { calledName: 'Mini', gender: 'f', familyId: chiramel, birthDate: `1967-${md(D.mini)}`, spouseIds: ['joy'] }),
    P('tony', { calledName: 'Tony', legalName: 'Tony Joseph Kokkad', gender: 'm', familyId: K, birthDate: '1990', fatherId: 'joy', motherId: 'mini' }),
    P('appachan', { calledName: 'Appachan', gender: 'm', familyId: K, inMemory: true, birthDate: `1930-${md(D.appBirth)}`, deathDate: `2015-${md(D.appOrmma)}` }),
    P('ammachi', { calledName: 'Ammachi', gender: 'f', familyId: K, inMemory: true }),
    P('lissy', { calledName: 'Lissy', gender: 'f', familyId: K, birthDate: `--${md(D.lissy)}` }),
    P('babu', { calledName: 'Babu', gender: 'm', familyId: K, birthDate: `2000-${md(D.babu)}` }),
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

const results = async () => (await u.outline()).filter((x) => x.p && /\. /.test(x.p) && !/^(Families|Search|Dates|Add a person)/.test(x.p)).map((x) => x.p);

/** The focused element is the Search field (its label), and no stand-in field is left behind. */
const searchFocus = () =>
  page.evaluate(() => ({ label: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.tagName, standIns: document.querySelectorAll('input[data-standin]').length }));

test('Search: the cursor is in the field on arrival, from the tab and from a link (keyboard open at once)', T, h.guard(() => page, 'search-focus', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  await u.expectText('Eldest first');
  await u.tap('Search', 'tab');
  await u.vis(page.getByLabel('Search for a person', { exact: true })).waitFor();
  await page.waitForTimeout(300);
  assert.deepEqual(await searchFocus(), { label: 'Search for a person', standIns: 0 }, 'after tapping the Search tab');
  // Straight away: typing goes into the field with no tap on it.
  await page.keyboard.type('Lis');
  await u.vis(page.getByRole('button', { name: /^Lissy[,.]/ })).waitFor();
  // From Dates (the tab replaces the page) and from the address.
  await u.tap('Dates', 'tab');
  await u.expectText('Birthdays and ormmas in the next 12 months.');
  await u.tap('Search', 'tab');
  await u.vis(page.getByLabel('Search for a person', { exact: true })).waitFor();
  await page.waitForTimeout(300);
  assert.deepEqual(await searchFocus(), { label: 'Search for a person', standIns: 0 }, 'after Dates, tapping the Search tab');
  await page.goto(`${h.BASE}/t/${tree.key}/search`);
  await u.vis(page.getByLabel('Search for a person', { exact: true })).waitFor();
  await page.waitForTimeout(300);
  assert.deepEqual(await searchFocus(), { label: 'Search for a person', standIns: 0 }, 'opening /search directly');
  // Back from a result: no focus (the person is browsing the results).
  await page.keyboard.type('Lis');
  await u.vis(page.getByRole('button', { name: /^Lissy[,.]/ })).click();
  await u.personPage('Lissy');
  await page.goBack();
  await u.vis(page.getByRole('button', { name: /^Lissy[,.]/ })).waitFor();
  await page.waitForTimeout(300);
  assert.notEqual((await searchFocus()).label, 'Search for a person', 'back from a result leaves the field alone');
  // Search tapped again on Search: the cursor goes back into the field.
  await u.tap('Search', 'tab');
  await page.waitForTimeout(300);
  assert.deepEqual(await searchFocus(), { label: 'Search for a person', standIns: 0 }, 'tapping Search again on Search');
}));

test('Search finds people by called name (part of it, any case)', T, h.guard(() => page, 'search-called', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/search`);
  await u.expectText('Type a name or a family name.');
  await u.fill('Search for a person', 'TON');
  await u.vis(page.getByRole('button', { name: /^Tony\./ })).waitFor();
  assert.deepEqual(await results(), ["Tony. Joy's son, Kokkad family."]);
  await u.shot('05-search');
}));

test('Search finds people by full name', T, h.guard(() => page, 'search-full', async () => {
  await u.fill('Search for a person', 'joseph');
  await u.vis(page.getByRole('button', { name: /^Tony\./ })).waitFor();
  assert.deepEqual(await results(), ["Tony. Joy's son, Kokkad family."]);
}));

test('Search finds people by family name, and people in memory say so', T, h.guard(() => page, 'search-family', async () => {
  await u.fill('Search for a person', 'chiramel');
  await u.vis(page.getByRole('button', { name: /^Mini\./ })).waitFor();
  // A family name also finds who married in, with "from the … family" (married-in flow).
  assert.deepEqual(await results(), ["Joy. Mini's husband, from the Kokkad family.", "Mini. Joy's wife, from the Chiramel family."]);
  await u.fill('Search for a person', 'kokkad family');
  await u.vis(page.getByRole('button', { name: /^Appachan[,.]/ })).waitFor();
  const r = await results();
  assert.deepEqual(r.map((x) => x.split(/[.,]/)[0]).sort(), ['Ammachi', 'Appachan', 'Babu', 'Joy', 'Lissy', 'Mini', 'Tony']);
  assert.ok(r.includes('Appachan, man, in memory. Kokkad family.'), JSON.stringify(r));
}));

test('RULES 5.8: nothing before typing; matches end with "Add a new person"; no match: "No one called…" and "Add zzz as a new person" with the name filled in', T, h.guard(() => page, 'search-none', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/search`);
  // Names are typed with a capital at the start of each word, by the keyboard's own Shift (nothing is rewritten).
  assert.equal(await u.vis(page.getByLabel('Search for a person', { exact: true })).getAttribute('autocapitalize'), 'words');
  await u.expectText('Type a name or a family name.');
  await u.expectNoText("Can't find them?");
  assert.equal(await page.getByRole('button', { name: /new person/ }).filter({ visible: true }).count(), 0, 'no add control before typing');
  await u.fill('Search for a person', 'tony');
  await u.vis(page.getByRole('button', { name: /^Tony\./ })).waitFor();
  const addRow = u.vis(page.getByRole('button', { name: 'Add a new person', exact: true }));
  await addRow.waitFor();
  const tony = await u.vis(page.getByRole('button', { name: /^Tony\./ })).boundingBox();
  assert.ok((await addRow.boundingBox()).y > tony.y, 'the quiet add row ends the list');
  await u.fill('Search for a person', 'zzz');
  await u.expectText('No one called "zzz" yet.');
  await u.expectNoText("Can't find them?");
  const add = u.vis(page.getByRole('button', { name: 'Add zzz as a new person', exact: true }));
  const box = await add.boundingBox();
  assert.ok(box.height >= 56 && box.width >= 330, `outlined, full width, 56 high: ${JSON.stringify(box)}`);
  await add.click();
  await u.expectText('Name the family uses');
  assert.match(page.url(), /\/add/);
  assert.equal(await u.vis(page.getByLabel('Name the family uses', { exact: true })).inputValue(), 'zzz', 'the typed name is filled in');
  assert.equal(await u.vis(page.getByLabel('Name the family uses', { exact: true })).getAttribute('autocapitalize'), 'words');
  assert.equal(await u.vis(page.getByLabel('Full name (if you know it)', { exact: true })).getAttribute('autocapitalize'), 'words');
}));

test('A search result opens the person with a fresh trail (Families › Tony)', T, h.guard(() => page, 'search-open', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/search`);
  await u.fill('Search for a person', 'tony');
  await u.tapPerson('Tony');
  await u.personPage('Tony');
  const trail = page.getByRole('navigation', { name: 'How you got here' }).filter({ visible: true }).last();
  const links = await trail.getByRole('link').allTextContents();
  assert.deepEqual(links, ['Families']);
  assert.match(await trail.textContent(), /Families.*Tony/);
}));

test('Dates: today first, then by month, soonest first; birthdays for the living, ormmas for people in memory', T, h.guard(() => page, 'dates', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/dates`);
  await u.expectText('Birthdays and ormmas in the next 12 months.');
  await u.vis(page.getByRole('button', { name: /^Joy, man · Birthday/ })).waitFor();
  await u.shot('05-dates');
  const o = (await u.outline()).filter((x) => !(x.h === 'Veedu' || x.h === 'Dates') && !(x.p && /^(Families|Search|Dates)$/.test(x.p)));
  const rows = o.filter((x) => x.p).map((x) => x.p);
  const heads = o.filter((x) => x.h).map((x) => x.h);
  const expected = [
    `Joy, man · Birthday · ${words(D.joy)} · turns ${D.joy.y - 1964}`,
    `Mini, woman · Birthday · ${words(D.mini)} · turns ${D.mini.y - 1967}`,
    `Appachan, man · Ormma · ${words(D.appOrmma)} · ${D.appOrmma.y - 2015} years`,
    `Lissy, woman · Birthday · ${words(D.lissy)}`,
    `Babu, man · Birthday · ${words(D.babu)} · turns ${D.babuNext.y - 2000}`,
  ];
  assert.deepEqual(rows, expected);
  const months = [];
  for (const x of [D.mini, D.appOrmma, D.lissy, D.babuNext]) {
    const t = `${MONTHS[x.m - 1]} ${x.y}`;
    if (!months.includes(t)) months.push(t);
  }
  assert.equal(heads[0].replace(/\s+/g, ' ').trim().startsWith('Today'), true, `first heading is Today: ${heads[0]}`);
  assert.deepEqual(heads.slice(1), months);
  assert.ok(!rows.some((r) => r.startsWith('Appachan, man · Birthday')), 'no birthday row for a person in memory');
  assert.ok(!rows.some((r) => /^(Tony|Ammachi)\b/.test(r)), 'no row without a day and month');
}));

test('A Dates row opens the person', T, h.guard(() => page, 'dates-open', async () => {
  await u.vis(page.getByRole('button', { name: /^Appachan, man · Ormma/ })).click();
  await u.personPage('Appachan');
  await u.expectText(`Ormma ${words(D.appOrmma)} 2015`);
}));

test('no page or console errors', T, () => {
  assert.deepEqual(errors, []);
});

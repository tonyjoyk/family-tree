'use strict';
/**
 * Suite 3: the family page sorts. By seniority for three generations with a married-in wife,
 * an unlinked person and a contradictory link; By age with exact dates, a rough age and
 * unknown ages last. Also the S1 counts. The family is seeded through the public API.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, page, u, errors, tree, chiramel;
const T = { timeout: 120_000 };
const today = new Date();
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function age(y, m, d) {
  let a = today.getFullYear() - y;
  if (m && (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && d && today.getDate() < d))) a -= 1;
  return a;
}

before(async () => {
  tree = await h.createTree('Kokkad', '03-seniority');
  chiramel = h.uid();
  const K = tree.familyId;
  const P = (id, f) => h.put(h.person({ id, ...f }));
  await h.seed(tree.key, [
    { op: 'putFamily', family: { id: chiramel, name: 'Chiramel' } },
    P('mathew', { calledName: 'Mathew', gender: 'm', familyId: K, birthDate: '1935-03-10' }),
    P('joy', { calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1964-08-14', fatherId: 'mathew' }),
    P('mini', { calledName: 'Mini', gender: 'f', familyId: chiramel, birthDate: '1967-01-05', spouseIds: ['joy'] }),
    P('baby', { calledName: 'Baby', gender: 'm', familyId: K, ageRecorded: 58, ageRecordedOn: iso(today), fatherId: 'mathew' }),
    P('lissy', { calledName: 'Lissy', gender: 'f', familyId: K, fatherId: 'mathew' }),
    P('appu', { calledName: 'Appu', gender: 'm', familyId: K, birthDate: '1990-06-26', fatherId: 'joy', motherId: 'mini' }),
    // Contradictory: Mathew's daughter (generation 2) married to his grandson (generation 3).
    P('leela', { calledName: 'Leela', gender: 'f', familyId: K, birthDate: '1970', fatherId: 'mathew', spouseIds: ['appu'] }),
    P('kunjamma', { calledName: 'Kunjamma', gender: 'f', familyId: K }),
    P('stranger', { calledName: 'Stranger', gender: 'm', familyId: null }),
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

/** Group the outline into {heading: [row labels]} after the sort control. */
async function sections() {
  const o = await u.outline();
  const out = [];
  let cur = null;
  for (const x of o) {
    if (x.h) {
      if (x.h === 'Veedu' || x.h === 'Kokkad family' || x.h === 'Chiramel family' || x.h === 'No family yet') continue;
      cur = { h: x.h, rows: [] };
      out.push(cur);
    } else if (cur && /\. /.test(x.p) && !/^(By |Add |Rename)/.test(x.p)) cur.rows.push(x.p);
  }
  return out;
}

test('S1 counts born-in people plus married-in husbands and wives (Chiramel: Mini and her husband Joy); most people first; "No family yet" last', T, h.guard(() => page, 's1-counts', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}`);
  await u.expectText('Kokkad family tree');
  await u.expectText('8 people');
  const cards = (await u.outline()).filter((x) => x.p && /family|No family yet/.test(x.p) && !/Add a family/.test(x.p)).map((x) => x.p);
  assert.deepEqual(cards, ['Kokkad family. 8 people', 'Chiramel family. 2 people', 'No family yet. 1 person']);
}));

test('By seniority: grandfather, son, son\'s wife and grandchild are Generation 1, 2, 2, 3, the wife directly under her husband', T, h.guard(() => page, 'seniority', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  await u.expectText('Generation 1');
  await u.shot('03-by-seniority');
  const s = await sections();
  const titles = s.map((x) => x.h);
  assert.deepEqual(titles.map((t) => t.replace(/the eldest/, '').trim()), ['Generation 1', 'Generation 2', 'Generation 3', 'Not linked yet'], JSON.stringify(titles));
  assert.match(titles[0], /the eldest/);
  const [g1, g2, g3, loose] = s.map((x) => x.rows);
  assert.deepEqual(g1, [`Mathew. Kokkad family · age ${age(1935, 3, 10)}`]);
  const g2NoLeela = g2.filter((r) => !r.startsWith('Leela.'));
  assert.deepEqual(g2NoLeela, [
    `Joy. Mathew's son · age ${age(1964, 8, 14)}`,
    "Mini. Joy's wife · from the Chiramel family",
    "Baby. Mathew's son · about 58",
    "Lissy. Mathew's daughter",
  ], 'Generation 2: elder first, the wife under her husband, rough age after exact years, unknown last');
  assert.ok(g3.includes(`Appu. Joy's son · age ${age(1990, 6, 26)}`), JSON.stringify(g3));
  assert.deepEqual(loose, ['Kunjamma. Kokkad family']);
  await u.expectText('Tap a person to link them to this family.');
}));

test('Contradictory links break nothing: everyone shows exactly once', T, h.guard(() => page, 'contradiction', async () => {
  const all = (await sections()).flatMap((x) => x.rows.map((r) => r.split('.')[0]));
  for (const n of ['Mathew', 'Joy', 'Mini', 'Baby', 'Lissy', 'Appu', 'Leela', 'Kunjamma']) {
    assert.equal(all.filter((x) => x === n).length, 1, `${n} once in ${JSON.stringify(all)}`);
  }
  assert.equal(all.length, 8);
}));

test('By age: one flat list oldest first, rough age by its year, unknown ages last under "Age not added" A to Z; the choice is remembered', T, h.guard(() => page, 'by-age', async () => {
  await u.tap('By age', 'radio');
  await u.expectText('Age not added');
  await u.shot('03-by-age');
  const s = await sections();
  assert.deepEqual(s.map((x) => x.h), ['Oldest first', 'Age not added']);
  assert.deepEqual(s[0].rows, [
    `Mathew. Kokkad family · age ${age(1935, 3, 10)}`,
    `Joy. Mathew's son · age ${age(1964, 8, 14)}`,
    `Mini. Joy's wife · age ${age(1967, 1, 5)}`,
    "Baby. Mathew's son · about 58",
    `Leela. Mathew's daughter · age ${age(1970)}`,
    `Appu. Joy's son · age ${age(1990, 6, 26)}`,
  ]);
  assert.deepEqual(s[1].rows, ['Kunjamma. Kokkad family', "Lissy. Mathew's daughter"]);
  await page.reload();
  await u.expectText('Age not added');
  assert.deepEqual((await sections()).map((x) => x.h), ['Oldest first', 'Age not added'], 'By age is remembered after a reload');
  await u.tap('By seniority', 'radio');
  await u.expectText('Generation 1');
}));

test('A married-in wife also shows on her own family page with her husband under her, and her children in one row', T, h.guard(() => page, 'two-families', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${chiramel}`);
  await u.expectText('2 people');
  await u.tap('By seniority', 'radio');
  await u.expectText('Generation 1');
  const rows = (await sections()).flatMap((x) => x.rows);
  // Appu is Kokkad by birth: one "Children" row under Mini, not counted (wireframe 05b).
  assert.deepEqual(rows, [`Mini. Chiramel family · age ${age(1967, 1, 5)}`, "Joy. Mini's husband · from the Kokkad family", "Children: Appu. Kokkad family. Opens Mini's children."]);
}));

test('The "No family yet" page lists people with no family', T, h.guard(() => page, 'no-family', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/none`);
  await u.expectText('No family yet');
  const rows = (await sections()).flatMap((x) => x.rows);
  assert.deepEqual(rows, ['Stranger. No family yet']);
}));

test('no page or console errors', T, () => {
  assert.deepEqual(errors, []);
});

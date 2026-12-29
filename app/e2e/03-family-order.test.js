'use strict';
/**
 * Suite 3: the family page order and thread lines (Concept 4, 27 Dec 2026; RULES.md 5.5). One
 * fixed order, no sort switch: eldest generation at the top, eldest first under each parent, no
 * age last; three generations with a married-in wife, an unlinked person and a contradictory
 * link. Lines are decorative and drop at 200% text. Also the S1 counts. Seeded through the API.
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
  tree = await h.createTree('Kokkad', '03-family-order');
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

/** The name a row's label starts with ("Mathew, man. Kokkad family" is Mathew's row). */
const rowName = (label) => label.split(/[.,]/)[0];

/** Group the outline into {heading: [row labels]}. */
async function sections() {
  const o = await u.outline();
  const out = [];
  let cur = null;
  for (const x of o) {
    if (x.h) {
      if (x.h === 'Veedu' || x.h === 'Kokkad family' || x.h === 'Chiramel family' || x.h === 'No family yet') continue;
      cur = { h: x.h, rows: [] };
      out.push(cur);
    } else if (cur && /\. /.test(x.p) && !/^(Add |Edit the )/.test(x.p)) cur.rows.push(x.p);
  }
  return out;
}

/** Each person row's left edge, in page order, keyed by name: the thread's steps. */
async function lefts() {
  return page.evaluate(() => {
    const out = {};
    for (const el of document.querySelectorAll('[role=button][aria-label]')) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const av = el.querySelector('[aria-hidden=true]');
      out[el.getAttribute('aria-label').split(/[.,]/)[0]] = Math.round((av ?? el).getBoundingClientRect().left);
    }
    return out;
  });
}

/** Thread lines on screen: aria-hidden bars one device pixel wide (0.5 CSS px on 2x screens) in the `border` grey (#868A93; Tony, 28 Dec 2026: thinner, not lighter). */
async function lineCount() {
  return page.evaluate(() => [...document.querySelectorAll('[aria-hidden=true]')].filter((e) => {
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.width <= 1 && r.height > 10 && getComputedStyle(e).backgroundColor === 'rgb(134, 138, 147)';
  }).length);
}

/**
 * The line that runs at a parent's avatar centre: its pieces merged, with any gap between them, and
 * where it starts and ends against the parent's avatar and the last child's row.
 */
async function lineUnder(parent, lastChild) {
  return page.evaluate(([parentName, childName]) => {
    const rowOf = (n) => [...document.querySelectorAll('[role=button][aria-label]')].find((e) => e.getAttribute('aria-label').split(/[.,]/)[0] === n);
    const pr = rowOf(parentName);
    const av = pr.querySelector('[aria-hidden=true]').getBoundingClientRect();
    const cx = av.left + av.width / 2;
    const pieces = [...document.querySelectorAll('[aria-hidden=true]')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.width <= 1 && Math.abs(r.left + r.width / 2 - cx) < 1.5 && getComputedStyle(e).backgroundColor === 'rgb(134, 138, 147)';
      })
      .map((e) => {
        const r = e.getBoundingClientRect();
        return [r.top, r.bottom, getComputedStyle(e).borderTopLeftRadius];
      })
      .sort((a, b) => a[0] - b[0]);
    let gap = 0;
    for (let i = 1; i < pieces.length; i++) gap = Math.max(gap, pieces[i][0] - pieces[i - 1][1]);
    const cr = rowOf(childName).getBoundingClientRect();
    return { n: pieces.length, top: pieces[0]?.[0] - av.bottom, end: pieces[pieces.length - 1]?.[1] - (cr.top + cr.height / 2), gap, round: pieces.some((p) => p[2] !== '0px') };
  }, [parent, lastChild]);
}

test('S1 counts born-in people plus married-in husbands and wives (Chiramel: Mini and her husband Joy); most people first; "No family yet" last', T, h.guard(() => page, 's1-counts', async () => {
  // Opening the tree lands on a family page now (your-families step 1): Home through the Families tab.
  await h.openHome(page, tree.key);
  await u.expectText('Kokkad family tree');
  await u.expectText('8 people');
  const cards = (await u.outline()).filter((x) => x.p && /family|No family yet/.test(x.p) && !/Add a family/.test(x.p)).map((x) => x.p);
  assert.deepEqual(cards, ['Kokkad family. 8 people', 'Chiramel family. 2 people', 'No family yet. 1 person']);
}));

test('One fixed order, no switch: grandfather at the top, his sons one step in, eldest first and no age last; the wife under her husband; grandson two steps in', T, h.guard(() => page, 'thread-order', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
  await u.expectText('Eldest first');
  // Married-in partner 2A: Joy's wife and son start folded under "Children: Appu"; open them to read the whole order.
  await u.vis(page.getByRole('button', { name: "Joy's wife and children: Mini and Appu. Show all 2.", exact: true })).waitFor();
  await u.openPartners();
  await u.shot('03-thread-lines');
  assert.equal(await page.getByRole('radio', { name: 'By seniority' }).count(), 0, 'no sort switch');
  assert.equal(await page.getByRole('radio', { name: 'By age' }).count(), 0);
  const s = await sections();
  assert.deepEqual(s.map((x) => x.h), ['Eldest first', 'Not linked yet']);
  const [main, loose] = s.map((x) => x.rows);
  assert.deepEqual(main, [
    `Mathew, man. Kokkad family, age ${age(1935, 3, 10)}.`,
    `Joy. Mathew's son, age ${age(1964, 8, 14)}. Married to Mini.`,
    "Mini. Joy's wife.",
    // Appu and Leela are both born here and both have a father on the page: each keeps their line and adds the other (batch 1, case B).
    `Appu. Joy's son, age ${age(1990, 6, 26)}. Leela's husband.`,
    "Baby. Mathew's son, about 58.",
    `Leela. Mathew's daughter, age ${age(1970)}. Appu's wife.`,
    "Lissy. Mathew's daughter.",
  ], 'eldest first under Mathew; rough age after exact years; no age last; Appu on his father\'s line');
  assert.deepEqual(loose, ['Kunjamma, woman. Kokkad family.']);
  await u.expectText('Tap a person to link them.');
  const x = await lefts();
  assert.equal(x.Joy - x.Mathew, 32, 'children one step (32) in');
  assert.equal(x.Mini, x.Joy, 'the wife at her husband\'s step');
  assert.equal(x.Appu - x.Joy, 32, 'grandson one more step in');
  assert.equal(x.Lissy, x.Joy);
  assert.equal(x.Kunjamma, x.Mathew, 'Not linked yet starts at the left');
  assert.ok((await lineCount()) >= 3, 'thin grey lines are drawn');
  // Code review M2: Mathew's line starts 8 below his avatar and runs, one stroke, to the middle of Lissy's row.
  const m = await lineUnder('Mathew', 'Lissy');
  assert.ok(Math.abs(m.top - 8) <= 1, `starts 8 below Mathew's avatar (${m.top})`);
  assert.ok(Math.abs(m.end) <= 2, `ends level with Lissy's avatar (${m.end})`);
  assert.ok(m.gap <= 0, `no gap where rows join (${m.gap})`);
  assert.equal(m.round, false, 'square ends, no notches');
  // Joy has his wife under him: his line starts 8 below Mini's avatar, and reaches Appu, his only child.
  const j = await page.evaluate(() => {
    const rowOf = (n) => [...document.querySelectorAll('[role=button][aria-label]')].find((e) => e.getAttribute('aria-label').split(/[.,]/)[0] === n);
    return rowOf('Mini').querySelector('[aria-hidden=true]').getBoundingClientRect().bottom;
  });
  const jl = await lineUnder('Joy', 'Appu');
  const joyAvatarBottom = await page.evaluate(() => [...document.querySelectorAll('[role=button][aria-label]')].find((e) => e.getAttribute('aria-label').startsWith('Joy.')).querySelector('[aria-hidden=true]').getBoundingClientRect().bottom);
  assert.ok(Math.abs(jl.top + joyAvatarBottom - j - 8) <= 1, 'Joy\'s line starts 8 below his wife\'s avatar');
  assert.ok(Math.abs(jl.end) <= 2, 'a one-child line reaches the child');
  // A hairline divides separate lines: one above Kunjamma's line, none inside Mathew's.
  const rules = await page.evaluate(() => [...document.querySelectorAll('[role=button][aria-label]')].filter((e) => [...e.children].some((c) => { const r = c.getBoundingClientRect(); return r.height === 1 && getComputedStyle(c).position === 'absolute'; })).map((e) => e.getAttribute('aria-label').split(/[.,]/)[0]));
  assert.deepEqual(rules, [], 'no hairline inside a line, and the first row of a section has none');
  const hidden = await page.evaluate(() => [...document.querySelectorAll('[aria-hidden=true]')].filter((e) => { const w = e.getBoundingClientRect().width; return w > 0 && w <= 1; }).every((e) => !e.textContent));
  assert.ok(hidden, 'lines are empty and hidden from screen readers');
}));

test('Contradictory links break nothing: everyone shows exactly once', T, h.guard(() => page, 'contradiction', async () => {
  const all = (await sections()).flatMap((x) => x.rows.map((r) => rowName(r))).filter((n) => !n.startsWith('Hide '));
  for (const n of ['Mathew', 'Joy', 'Mini', 'Baby', 'Lissy', 'Appu', 'Leela', 'Kunjamma']) {
    assert.equal(all.filter((x) => x === n).length, 1, `${n} once in ${JSON.stringify(all)}`);
  }
  assert.equal(all.length, 8);
}));

test('At 200% text the lines and steps go; the same order stays, nothing scrolls sideways at 320 wide', T, h.guard(() => page, 'thread-200', async () => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}?textScale=2`);
  await u.expectText('Eldest first');
  await u.shot('03-thread-200-320');
  assert.equal(await lineCount(), 0, 'no thread lines at 200%');
  const x = await lefts();
  assert.equal(x.Joy, x.Mathew, 'no steps at 200%');
  assert.equal(x.Appu, x.Mathew);
  assert.deepEqual(await h.sideways(page), []);
  assert.deepEqual(await h.smallTargets(page), []);
  // Joy's line stays open (this phone's choice, from the first test); the Hide row is a control, not a person.
  const names = (await sections()).flatMap((y) => y.rows.map((r) => rowName(r))).filter((n) => !n.startsWith('Hide '));
  assert.deepEqual(names, ['Mathew', 'Joy', 'Mini', 'Appu', 'Baby', 'Leela', 'Lissy', 'Kunjamma']);
  // 320 wide at normal text: lines stay, with the narrow 24 step.
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}?textScale=1`);
  await u.expectText('Eldest first');
  const n = await lefts();
  assert.equal(n.Joy - n.Mathew, 24, 'step 24 under 360 wide');
  assert.deepEqual(await h.sideways(page), []);
  await u.shot('03-thread-320');
  await page.setViewportSize({ width: 375, height: 812 });
}));

test('A married-in wife also shows on her own family page with her husband under her, and her children in one row', T, h.guard(() => page, 'two-families', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${chiramel}`);
  await u.expectText('2 people');
  await u.expectText('Eldest first');
  const rows = (await sections()).flatMap((x) => x.rows);
  // Appu is Kokkad by birth: one "Children" row under Mini, not counted (wireframe 05b).
  assert.deepEqual(rows, [`Mini, woman. Chiramel family, age ${age(1967, 1, 5)}.`, "Joy. Mini's husband.", "Children: Appu. Kokkad family. Opens Mini's children."]);
}));

test('The "No family yet" page lists people with no family', T, h.guard(() => page, 'no-family', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/none`);
  await u.expectText('No family yet');
  const rows = (await sections()).flatMap((x) => x.rows);
  assert.deepEqual(rows, ['Stranger, man. No family yet.']);
}));

test('Batch 1, item 2: each household under "Not linked yet" has its label in ink, a full-width hairline, and is one group for screen readers', T, h.guard(() => page, 'households', async () => {
  const t2 = await h.createTree('Kokkad', '03-family-order');
  const K = t2.familyId;
  const P = (id, f) => h.put(h.person({ id, ...f }));
  await h.seed(t2.key, [
    P('mathew', { calledName: 'Mathew', gender: 'm', familyId: K, birthDate: '1935-03-10' }),
    P('joy', { calledName: 'Joy', gender: 'm', familyId: K, birthDate: '1964-08-14', fatherId: 'mathew' }),
    P('baby', { calledName: 'Baby', gender: 'm', familyId: K, birthDate: '1966', fatherId: 'mathew' }),
    P('lissy', { calledName: 'Lissy', gender: 'f', familyId: K, birthDate: '1968', fatherId: 'mathew' }),
    P('kunjamma', { calledName: 'Kunjamma', gender: 'f', familyId: K, birthDate: '1950' }),
    P('jojy', { calledName: 'Jojy', gender: 'm', familyId: K, birthDate: '1962-02-01', spouseIds: ['jaya'] }),
    P('jaya', { calledName: 'Jaya', gender: 'f', familyId: null, spouseIds: ['jojy'] }),
    P('kiran', { calledName: 'Kiran', gender: 'm', familyId: K, birthDate: '1992-05-01', fatherId: 'jojy', motherId: 'jaya' }),
  ]);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${h.BASE}/t/${t2.key}/family/${K}?textScale=1`);
  await u.expectText('Tap a person to link them.');
  await u.expectNoText('Tap a person to link them to this family.');
  await u.expectText('Jojy, Jaya and Kiran');
  await u.shot('03-households');
  assert.equal(await page.getByRole('button', { name: /^Jojy, Jaya and Kiran/ }).count(), 0, 'the label is not a button');
  const group = page.getByRole('group', { name: 'Jojy, Jaya and Kiran. Not linked to the rest of the family yet.', exact: true });
  assert.equal(await group.count(), 1, 'the household is a group named by the full sentence');
  assert.equal(await group.getByRole('button').count(), 3, 'Jojy, Jaya and Kiran are its rows');
  const got = await page.evaluate(() => {
    const label = [...document.querySelectorAll('div[dir]')].find((e) => e.textContent === 'Jojy, Jaya and Kiran');
    const kun = [...document.querySelectorAll('[role=button][aria-label]')].find((e) => /^Kunjamma\b/.test(e.getAttribute('aria-label')));
    const lr = label.getBoundingClientRect();
    const kr = kun.getBoundingClientRect();
    // The hairline between Kunjamma (alone) and the household: from the gutter to the right gutter.
    const rules = [...document.querySelectorAll('div')].filter((d) => {
      const r = d.getBoundingClientRect();
      return r.height === 1 && r.top >= kr.bottom - 1 && r.bottom <= lr.top + 1;
    }).map((d) => [Math.round(d.getBoundingClientRect().left), Math.round(d.getBoundingClientRect().width)]);
    const st = getComputedStyle(label);
    return { hidden: !!label.closest('[aria-hidden=true]'), color: st.color, weight: st.fontWeight, size: st.fontSize, gap: Math.round(lr.top - Math.max(...[...document.querySelectorAll('div')].filter((d) => d.getBoundingClientRect().height === 1 && d.getBoundingClientRect().bottom <= lr.top + 1).map((d) => d.getBoundingClientRect().bottom))), rules, kunGrouped: !!kun.closest('[role=group]') };
  });
  assert.equal(got.hidden, true, 'the label is not read twice');
  assert.equal(got.color, 'rgb(17, 17, 17)', 'the label is ink');
  assert.equal(got.weight, '500');
  assert.equal(got.size, '16px');
  assert.deepEqual(got.rules, [[20, 335]], 'a full-width hairline between households');
  assert.equal(got.gap, 24, '24 between the hairline and the label');
  assert.equal(got.kunGrouped, false, 'a lone person is not grouped and has no label');
  // 200% text: the count drops to its own line under the header.
  await page.goto(`${h.BASE}/t/${t2.key}/family/${K}?textScale=2`);
  await u.expectText('Jojy, Jaya and Kiran');
  const head = await page.evaluate(() => {
    const hd = [...document.querySelectorAll('[role=heading]')].find((e) => /Not linked yet/i.test(e.textContent));
    const [title, count] = [...hd.querySelectorAll('div[dir]')].filter((e) => !e.querySelector('div[dir]'));
    return { title: title.textContent, count: count.textContent, below: count.getBoundingClientRect().top >= title.getBoundingClientRect().bottom - 1 };
  });
  assert.equal(head.count, '4 people');
  assert.equal(head.below, true, 'the count is on its own line at 200%');
  assert.deepEqual(await h.sideways(page), []);
  await u.shot('03-households-200');
  await page.goto(`${h.BASE}/t/${t2.key}/family/${K}?textScale=1`);
  await u.expectText('Eldest first');
}));

test('Batch 1, item 4: a couple both born here. Case A: the thread and "Thomas\'s wife"; case B: no thread, both rows keep their line and add the husband or wife', T, h.guard(() => page, 'same-family-couples', async () => {
  const t3 = await h.createTree('Kokkad', '03-family-order');
  const K = t3.familyId;
  const P = (id, f) => h.put(h.person({ id, ...f }));
  await h.seed(t3.key, [
    P('ouseph', { calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1938-02-02' }),
    P('thomas', { calledName: 'Thomas', gender: 'm', familyId: K, birthDate: '1967-06-01', fatherId: 'ouseph', spouseIds: ['annie'] }),
    P('annie', { calledName: 'Annie', gender: 'f', familyId: K, birthDate: '1971-05-01', spouseIds: ['thomas'] }),
    P('mathew', { calledName: 'Mathew', gender: 'm', familyId: K, birthDate: '1940-01-01', fatherId: 'ouseph' }),
  ]);
  await page.goto(`${h.BASE}/t/${t3.key}/family/${K}?textScale=1`);
  await u.expectText('Eldest first');
  await u.expectText('4 people');
  // Case A sits under Thomas like a wife who married in, so (2A) she folds under him: "Wife: Annie".
  assert.match(await u.vis(page.getByRole('button', { name: "Thomas's wife: Annie. Show Annie.", exact: true })).textContent(), /^Wife: Annie$/);
  await u.openPartners();
  let main = (await sections())[0].rows;
  const thomasA = main.find((r) => r.startsWith('Thomas'));
  assert.match(thomasA, /Married to Annie\.$/);
  assert.equal(await page.getByRole('button', { name: "Hide Thomas's wife", exact: true }).filter({ visible: true }).count(), 1);
  assert.equal(main[main.indexOf(thomasA) + 1], "Annie. Thomas's wife.", 'case A: Annie straight under Thomas (after the Hide row), the link alone');
  const thread = await page.evaluate(() => [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).backgroundColor === 'rgb(20, 184, 166)' && d.getBoundingClientRect().width > 0 && d.getBoundingClientRect().width <= 1).length);
  assert.equal(thread, 3, 'case A: the teal couple thread joins them, down from Thomas, through the fold row, up to Annie');
  await u.shot('03-couple-case-a');
  // From A to B: link Mathew as Annie's father from her page. The status line names only the two.
  await u.tapPerson('Annie');
  await u.personPage('Annie');
  await u.tap("Add Annie's father or mother");
  await u.fill("Annie's father or mother. Type a name", 'Mathew');
  await u.vis(page.getByRole('button', { name: /^Mathew, / })).click();
  await u.waitStatus(/^Linked Mathew as Annie's father\./);
  assert.doesNotMatch(await u.status(), /Thomas|Ouseph/, 'the status line names only the two people linked');
  const focused = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
  assert.doesNotMatch(focused, /^(Annie|Thomas|Mathew)\b/, `focus is not on a row that moved (${focused})`);
  await page.goto(`${h.BASE}/t/${t3.key}/family/${K}`);
  await u.expectText('Eldest first');
  main = (await sections())[0].rows;
  assert.ok(main.includes(`Thomas. Ouseph's son, age ${age(1967, 6, 1)}. Annie's husband.`), JSON.stringify(main));
  assert.ok(main.includes(`Annie. Mathew's daughter, age ${age(1971, 5, 1)}. Thomas's wife.`), JSON.stringify(main));
  assert.ok(main.indexOf(main.find((r) => r.startsWith('Annie'))) === main.indexOf(main.find((r) => r.startsWith('Mathew'))) + 1, 'Annie is in her father\'s line');
  const b = await page.evaluate(() => {
    const thread = [...document.querySelectorAll('div')].filter((d) => getComputedStyle(d).backgroundColor === 'rgb(20, 184, 166)' && d.getBoundingClientRect().width > 0 && d.getBoundingClientRect().width <= 1).length;
    const extra = [...document.querySelectorAll('div[dir]')].find((e) => e.textContent.replace(/\u00a0/g, ' ') === "Annie's husband");
    const line = extra.previousElementSibling;
    return { thread, gap: Math.round(extra.getBoundingClientRect().top - line.getBoundingClientRect().bottom), button: !!extra.closest('[role=button]') && extra.closest('[role=button]').getAttribute('aria-label').startsWith('Thomas') };
  });
  assert.equal(b.thread, 0, 'case B: no thread');
  assert.equal(b.gap, 4, '4 above the extra line');
  assert.ok(b.button, 'the extra line is part of Thomas\'s row, not a target of its own');
  await u.shot('03-couple-case-b');
  // 200% and 320: 8 above the extra line (UX audit m4); "Ouseph's son ·" is wider than the line, so
  // it breaks inside and the age joins its last line (QA of batch 1), never cut inside a word.
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`${h.BASE}/t/${t3.key}/family/${K}?textScale=2`);
  await u.expectText('Eldest first');
  const gap = await page.evaluate(() => {
    const extra = [...document.querySelectorAll('div[dir]')].find((e) => e.textContent.replace(/\u00a0/g, ' ') === "Annie's husband");
    return Math.round(extra.getBoundingClientRect().top - extra.previousElementSibling.getBoundingClientRect().bottom);
  });
  assert.equal(gap, 8, '8 above the extra line at 200%');
  const [big] = await h.rowLines(page, 'Thomas');
  // On the family page a child says "Son", not "Ouseph's son" (Tony, 28 Dec 2026); it still never breaks before a dot.
  assert.equal(big.line.lines.join(' '), `Son · age ${age(1967, 6, 1)}`);
  assert.ok(big.line.lines.every((l) => !l.startsWith('·')), JSON.stringify(big.line.lines));
  assert.equal(big.line.cut, false, 'no word is cut');
  assert.deepEqual(await h.sideways(page), []);
  await u.shot('03-couple-case-b-200-320');
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${h.BASE}/t/${t3.key}/family/${K}?textScale=1`);
  await u.expectText('Eldest first');
}));

test('UX audit M2: at 200% text a "Children:" row breaks a long family name between syllables, never mid-word with no hyphen', T, h.guard(() => page, 'children-200', async () => {
  const t4 = await h.createTree('Kokkad', '03-family-order');
  const K = t4.familyId;
  const put = h.uid();
  const P = (id, f) => h.put(h.person({ id, ...f }));
  await h.seed(t4.key, [
    { op: 'putFamily', family: { id: put, name: 'Puthenpurakkal' } },
    P('ouseph', { calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1938-02-02' }),
    P('tina', { calledName: 'Tina', gender: 'f', familyId: K, birthDate: '1966-03-03', fatherId: 'ouseph' }),
    P('bibin', { calledName: 'Bibin', gender: 'm', familyId: put, birthDate: '1992-04-04', motherId: 'tina' }),
  ]);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`${h.BASE}/t/${t4.key}/family/${K}?textScale=2`);
  await u.expectText('Eldest first');
  const kids = page.getByRole('button', { name: "Children: Bibin. Puthenpurakkal family. Opens Tina's children." });
  assert.equal(await kids.count(), 1);
  const fam = await kids.evaluate((el) => {
    const shown = [...el.querySelectorAll('[aria-hidden=true]')].map((e) => e.textContent).find((x) => /Puthen/.test(x)) ?? '';
    return { shown, plain: el.textContent.includes('Puthenpurakkal family') };
  });
  assert.match(fam.shown, /\u00ad/, 'the family name carries soft hyphens at 200%');
  assert.equal(fam.plain, true, 'screen readers keep the plain name');
  assert.deepEqual(await h.sideways(page), []);
  await u.shot('03-children-row-200-320');
  await page.setViewportSize({ width: 375, height: 812 });
}));

test('QA of batch 1: second lines wrap after a dot, no lone word when a better break exists, names never cut mid-word (320 normal; 320 and 375 at 200%)', T, h.guard(() => page, 'wrap-qa-b1', async () => {
  const t5 = await h.createTree('Kokkad', '03-family-order');
  const K = t5.familyId;
  const P = (id, f) => h.put(h.person({ id, ...f }));
  await h.seed(t5.key, [
    P('ouseph', { calledName: 'Ouseph', gender: 'm', familyId: K, birthDate: '1938' }),
    P('george', { calledName: 'George', gender: 'm', familyId: K, birthDate: '1965', fatherId: 'ouseph' }),
    P('thomas', { calledName: 'Thomas', gender: 'm', familyId: K, birthDate: '1967', fatherId: 'ouseph' }),
    P('jeena', { calledName: 'Jeena', gender: 'f', familyId: K, birthDate: '1995-11-20', fatherId: 'thomas' }),
    P('mathew', { calledName: 'Mathew', gender: 'm', familyId: K, birthDate: '1940' }),
    P('mary', { calledName: 'Mary', gender: 'f', familyId: K, birthDate: '1975', fatherId: 'mathew' }),
    P('pappachan', { calledName: 'Pappachan', gender: 'm', familyId: K, birthDate: '1973', spouseIds: ['mary'] }),
    P('ph', { calledName: '', isPlaceholder: true, gender: 'm', familyId: K }),
    P('appu', { calledName: 'Appu', gender: 'm', familyId: K, fatherId: 'ph' }),
    P('ammu', { calledName: 'Ammu', gender: 'f', familyId: K, fatherId: 'ph' }),
  ]);
  const one = async (name) => {
    const rows = await h.rowLines(page, name);
    assert.equal(rows.length, 1, `one row for ${name}`);
    return rows[0];
  };
  const noCuts = async () => {
    const all = await h.rowLines(page, '');
    const cut = all.filter((r) => r.name?.cut || r.line?.cut || r.extra?.cut).map((r) => JSON.stringify(r));
    assert.deepEqual(cut, [], 'no name or line is cut inside a word without a hyphen');
  };
  // 320 wide, normal text: two steps in, the phrase stays whole and the break comes after the dot.
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(`${h.BASE}/t/${t5.key}/family/${K}?textScale=1`);
  await u.expectText('Eldest first');
  // "Daughter", not "Thomas's daughter" on the family page (Tony, 28 Dec 2026): one line at 320.
  assert.deepEqual((await one('Jeena')).line.lines, [`Daughter · age ${age(1995, 11, 20)}`]);
  await noCuts();
  await u.shot('03-wrap-320');
  // 320 wide at 200%: "Ouseph's / son · age 61", not "son ·" alone; Pappachan whole or hyphenated.
  await page.goto(`${h.BASE}/t/${t5.key}/family/${K}?textScale=2`);
  await u.expectText('Eldest first');
  const george = (await one('George')).line.lines;
  assert.equal(george.join(' '), `Son · age ${age(1965)}`);
  assert.ok(george.every((l) => !l.startsWith('·') && l !== 'age'), JSON.stringify(george));
  const papp = await one('Pappachan');
  assert.equal(papp.name.cut, false, `Pappachan is not cut mid-word: ${JSON.stringify(papp.name.lines)}`);
  await noCuts();
  assert.deepEqual(await h.sideways(page), []);
  await u.shot('03-wrap-320-200');
  // 375 wide at 200%: "Father of / Appu and Ammu", never "Appu" alone.
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`${h.BASE}/t/${t5.key}/family/${K}?textScale=2`);
  await u.expectText('Eldest first');
  assert.deepEqual((await one('Name not added')).line.lines, ['Father of', 'Appu and Ammu']);
  await noCuts();
  // Dates at 375 and 200%: every break comes after a dot.
  await page.goto(`${h.BASE}/t/${t5.key}/dates?textScale=2`);
  await u.expectText('Jeena');
  const date = await one('Jeena');
  assert.ok(date.line.lines.length > 1 && date.line.lines.slice(0, -1).every((l) => l.endsWith('·')), JSON.stringify(date.line.lines));
  assert.equal(date.line.cut, false);
  await u.shot('03-wrap-dates-375-200');
  await page.goto(`${h.BASE}/t/${t5.key}/family/${K}?textScale=1`);
  await u.expectText('Eldest first');
}));

test('no page or console errors', T, () => {
  assert.deepEqual(errors, []);
});

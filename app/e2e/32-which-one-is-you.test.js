'use strict';
/**
 * Suite 32: "Which one is you?" (your-families-step1.md, story D; 5.2, 5.3, routing rules 4 and 5).
 * Asked once on a new phone (after the welcome) and once on a phone that has the tree; a person
 * chooses at once and her family page says "Hello Elsa." with "I'm not Elsa"; "Not now" and Back
 * open the home family page; typing filters with the live Search matching; nothing found offers
 * "Add yourself as Maria"; the pinned "Not here? Add your name" stays in view with 40 people and
 * the last row clears it. Sample names only (Parambil, Gomez, Thomas). Screenshots:
 * artifacts/local-yf-d-*.png.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree, big;
const T = { timeout: 120_000 };
const WHO = 'Which one is you?';
const PINNED = 'Not here? Add your name';

async function newPhone(opts = {}) {
  const context = await h.phone(browser, opts);
  const page = await context.newPage();
  return { context, page, u: h.ui(page), errors: h.watch(page) };
}
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).filter({ visible: true });
const button = (page, name) => page.getByRole('button', { name, exact: true }).filter({ visible: true });
/** A phone that has the tree (opened before by a deep link), not asked yet: rule 5. */
async function phoneWithTree(key, opts) {
  const p = await newPhone(opts);
  await p.page.goto(`${h.BASE}/t/${key}/person/tom`);
  await p.u.personPage('Tom');
  return p;
}
/** The group headers and person rows on show, in order. */
const listed = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role=heading], [role=button][aria-label]')]
      .filter((e) => e.getBoundingClientRect().height > 0)
      .map((e) => (e.getAttribute('role') === 'heading' ? `# ${e.textContent.trim()}` : e.getAttribute('aria-label').replace(/\u00a0/g, ' '))),
  );

before(async () => {
  // Elsa's brother, born in the Gomez family, so it has someone to list.
  tree = await h.yourFamiliesTree('32-which-one-is-you', ({ G }) => [h.put(h.person({ id: 'thomasg', calledName: 'Thomas Gomez', gender: 'm', familyId: G, birthDate: '1970' }))]);
  // 40 living people: a large family, for the pinned button.
  const many = [];
  for (let i = 0; i < 37; i++) many.push(h.put(h.person({ id: `kid${i}`, calledName: `Thomas ${String.fromCharCode(65 + (i % 26))}${i}`, gender: i % 2 ? 'm' : 'f', familyId: null, birthDate: String(1950 + i) })));
  big = await h.yourFamiliesTree('32-which-one-is-you', many);
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('a new phone: the welcome, then "Which one is you?": every living person, by family, the home family first', T, async () => {
  const { context, page, u, errors } = await newPhone();
  await h.guard(() => page, 'who-new-phone', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await u.tap('Open the Parambil tree');
    await heading(page, WHO).waitFor();
    assert.match(page.url(), new RegExp(`/t/${tree.key}/who`));
    const rows = await listed(page);
    assert.deepEqual(
      rows.filter((r) => r.startsWith('# ') && r !== `# ${WHO}` && r !== '# '),
      ['# Parambil family', '# Gomez family'],
      'one group per family, the home family first',
    );
    const people = rows.filter((r) => !r.startsWith('# ') && /^[A-Z][A-Za-z ]+[,.]/.test(r) && !['Back.', 'Not now.'].includes(r));
    assert.deepEqual(
      people.map((r) => r.split(/[,.]/)[0]),
      ['Paul Parambil', 'Joseph', 'Elsa', 'Tom', 'George', 'Rosa', 'Annie', 'Thomas Gomez'],
      'as on the family page; Elsa once, under the family she married into; Mary (in memory) not listed',
    );
    assert.ok(rows.includes("Elsa. Joseph's wife, age 58."), `Elsa's row is heard as "Elsa. Joseph's wife, age 58." (${rows.find((r) => r.startsWith('Elsa'))})`);
    // Not focused on arrival: the keyboard does not cover the names. Focus is on the title.
    assert.equal(await page.evaluate(() => document.activeElement?.tagName), 'H1');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), WHO);
    assert.equal(await page.getByLabel('Type your name', { exact: true }).getAttribute('autocapitalize'), 'words');
    // No black button; "Not now" in the top bar; the pinned button with its thin grey outline.
    assert.ok(await u.shown(button(page, 'Not now')));
    const pinned = button(page, PINNED);
    assert.ok(await u.shown(pinned));
    const border = await pinned.evaluate((e) => getComputedStyle(e).borderTopWidth + ' ' + getComputedStyle(e).borderTopColor);
    assert.equal(border, '1px rgb(134, 138, 147)', 'a 1px border line, not 1.5px ink');
    assert.equal(await page.getByRole('tab').count(), 0);
    assert.deepEqual(await h.smallTargets(page), []);
    await u.shot('yf-d-who');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('tapping a person chooses at once: her family page, "Hello Elsa." with "I\'m not Elsa"; never asked again', T, async () => {
  const { context, page, u, errors } = await phoneWithTree(tree.key);
  await h.guard(() => page, 'who-pick', async () => {
    // A phone that has the tree: the question once, with no welcome.
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await heading(page, WHO).waitFor();
    await u.expectNoText('Open the Parambil tree');
    await u.tapPerson('Elsa');
    await heading(page, 'Parambil family').waitFor();
    assert.deepEqual(await h.readMe(page, tree.key), { id: 'elsa', asked: true, last: tree.P });
    await u.waitStatus(/Hello Elsa\./);
    const notMe = button(page, "I'm not Elsa");
    assert.ok(await u.shown(notMe), 'the greeting line carries "I\'m not Elsa"');
    assert.ok((await notMe.boundingBox()).height >= 47.5);
    await u.shot('yf-d-hello');
    // No timer: still there after the usual 10 seconds.
    await page.waitForTimeout(10_500);
    assert.match(await u.status(), /Hello Elsa\./);
    // Back reaches Home; the question is not asked again on the next open.
    await u.tap('Back');
    await u.expectText('Parambil family tree');
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await heading(page, 'Parambil family').waitFor();
    await page.waitForTimeout(500);
    assert.equal(await heading(page, WHO).count(), 0);
    assert.ok(!(await u.status()).includes('Hello'), 'the greeting is for the pick only');
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('"I\'m not Elsa" on the greeting line reopens the question; Back returns; another pick moves who she is', T, async () => {
  const { context, page, u } = await phoneWithTree(tree.key);
  await h.guard(() => page, 'who-not-me', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await u.tapPerson('Elsa');
    await u.waitStatus(/Hello Elsa\./);
    await u.tap("I'm not Elsa");
    await heading(page, WHO).waitFor();
    assert.equal((await h.readMe(page, tree.key)).id, 'elsa', 'nothing changes until she picks someone else');
    await u.tap('Back');
    await heading(page, 'Parambil family').waitFor();
    // The greeting went when she left the page (it has no timer, but belongs to the page).
    assert.equal(await button(page, "I'm not Elsa").count(), 0);
    await page.waitForTimeout(500);
    await page.goto(`${h.BASE}/t/${tree.key}/who`);
    await heading(page, WHO).waitFor();
    await u.tapPerson('Rosa');
    await heading(page, 'Parambil family').waitFor();
    await u.waitStatus(/Hello Rosa\./);
    assert.equal((await h.readMe(page, tree.key)).id, 'rosa');
    // Back from her family page reaches Home, not the question.
    await u.tap('Back');
    await u.expectText('Parambil family tree');
  })();
  await context.close();
});

test('"Not now": the home family page, asked and nobody chosen; not asked again', T, async () => {
  const { context, page, u, errors } = await phoneWithTree(tree.key);
  await h.guard(() => page, 'who-not-now', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await heading(page, WHO).waitFor();
    await u.tap('Not now');
    await heading(page, 'Parambil family').waitFor();
    assert.deepEqual(await h.readMe(page, tree.key), { id: null, asked: true, last: null });
    await u.tap('Back');
    await u.expectText('Parambil family tree');
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await heading(page, 'Parambil family').waitFor();
    assert.equal(await heading(page, WHO).count(), 0);
    assert.deepEqual(errors, []);
  })();
  await context.close();
});

test('Back on the question asked on opening is the same as "Not now"', T, async () => {
  const { context, page, u } = await phoneWithTree(tree.key);
  await h.guard(() => page, 'who-back', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await heading(page, WHO).waitFor();
    await u.tap('Back');
    await heading(page, 'Parambil family').waitFor();
    assert.equal((await h.readMe(page, tree.key)).asked, true);
    await u.tap('Back');
    await u.expectText('Parambil family tree');
  })();
  await context.close();
});

test('typing filters with the live Search matching; the results end with the button; the pinned one hides', T, async () => {
  const { context, page, u } = await phoneWithTree(tree.key);
  await h.guard(() => page, 'who-search', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}/who`);
    await heading(page, WHO).waitFor();
    await u.fill('Type your name', 'El');
    await page.waitForTimeout(300);
    const people = (await listed(page)).filter((r) => /^(Paul|Joseph|Elsa|Tom|George|Rosa|Annie)\b/.test(r));
    assert.deepEqual(people, ["Elsa. Joseph's wife, age 58."]);
    const add = button(page, PINNED);
    assert.equal(await add.count(), 1, 'one "Not here? Add your name": after the results, the pinned one hidden');
    const rowBox = await u.personRow('Elsa').boundingBox();
    const addBox = await add.boundingBox();
    assert.ok(addBox.y >= rowBox.y + rowBox.height + 11, 'the button is 12 under the results');
    assert.ok(addBox.height >= 55.5, 'full width and 56 high');
    await u.shot('yf-d-results');
    // Close spellings too ("Elza" finds Elsa).
    await u.fill('Type your name', 'Elza');
    await u.personRow('Elsa').waitFor();
  })();
  await context.close();
});

test('nothing found: the line and "Add yourself as Maria", which opens the Add form with the name', T, async () => {
  const { context, page, u } = await phoneWithTree(tree.key);
  await h.guard(() => page, 'who-none', async () => {
    await page.goto(`${h.BASE}/t/${tree.key}/who`);
    await heading(page, WHO).waitFor();
    await u.fill('Type your name', 'Maria');
    await u.expectText('No one called "Maria" in this tree yet.');
    const add = button(page, 'Add yourself as Maria');
    assert.ok(await u.shown(add));
    assert.equal(await button(page, PINNED).count(), 0);
    assert.equal(await add.evaluate((e) => getComputedStyle(e).borderTopWidth), '1px');
    await u.shot('yf-d-none');
    await add.click();
    const name = u.vis(page.getByLabel('Name', { exact: true }));
    await name.waitFor();
    assert.equal(await name.inputValue(), 'Maria');
  })();
  await context.close();
});

test('with 40 people the pinned button stays in view and the last row clears it', T, async () => {
  const { context, page, u } = await phoneWithTree(big.key);
  await h.guard(() => page, 'who-40', async () => {
    await page.goto(`${h.BASE}/t/${big.key}/who`);
    await heading(page, WHO).waitFor();
    const pinned = button(page, PINNED);
    const inView = async () => {
      const b = await pinned.boundingBox();
      return b && b.y >= 0 && b.y + b.height <= 812;
    };
    assert.ok(await inView(), 'in view on arrival');
    await u.shot('yf-d-who-40');
    // Scrolled to the end: the last row sits above the pinned button.
    await page.evaluate(() => {
      for (const d of document.querySelectorAll('div')) if (d.scrollHeight > d.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(d).overflowY)) d.scrollTop = d.scrollHeight;
    });
    await page.waitForTimeout(300);
    assert.ok(await inView(), 'in view at the end of the list');
    const last = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('[role=button][aria-label]')].filter((e) => /^Thomas /.test(e.getAttribute('aria-label')));
      return rows[rows.length - 1].getBoundingClientRect().bottom;
    });
    const top = (await pinned.boundingBox()).y;
    assert.ok(last <= top, `the last row (bottom ${last}) clears the pinned button (top ${top})`);
    assert.deepEqual(await h.sideways(page), []);
  })();
  await context.close();
});

test('at 320 wide and at 200% text: the title and the pinned button wrap, nothing cut or sideways', T, async () => {
  for (const [w, q, name] of [
    [320, '?textScale=1', 'yf-d-who-320'],
    [375, '?textScale=2', 'yf-d-who-200'],
  ]) {
    const { context, page, u } = await phoneWithTree(tree.key, { viewport: { width: w, height: w === 320 ? 640 : 812 } });
    await h.guard(() => page, name, async () => {
      await page.goto(`${h.BASE}/t/${tree.key}/who${q}`);
      await heading(page, WHO).waitFor();
      assert.deepEqual(await h.sideways(page), []);
      assert.deepEqual(await h.smallTargets(page), []);
      const b = await button(page, PINNED).boundingBox();
      assert.ok(b && b.y + b.height <= (w === 320 ? 640 : 812), 'the pinned button in view');
      await u.shot(name);
      await u.fill('Type your name', 'Maria');
      await u.expectText('No one called "Maria" in this tree yet.');
      assert.deepEqual(await h.sideways(page), []);
      await u.shot(`${name}-none`);
    })();
    await context.close();
  }
});

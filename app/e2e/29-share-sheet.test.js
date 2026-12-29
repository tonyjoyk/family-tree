'use strict';
/**
 * Suite 29: Share on every family page (sharing v3 story 1; spec 3.1; since story F in the top bar
 * beside Edit, DESIGN.md "Top bar, two actions"; "Share sheet"). Share shows on every family page and opens one sheet
 * that shares the whole tree, also from Home's top bar (owner update, 29 Dec 2026: no home-family
 * logic; /t/<key>/share stays as it is). Local server only; sample names (Parambil, Gomez).
 * Screenshots: artifacts/local-share-*.png (375 and 320 wide, 200% text).
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, context, page, u, errors, tree, gomezId, long, plain;
const T = { timeout: 120_000 };
const CODE = '48213';
const LONG = 'Parambil Puthenveettil Kizhakkethil';
const sheet = () => page.getByRole('dialog', { name: 'Share the Parambil tree' });
const shareBeside = (name = 'Parambil') => page.getByRole('button', { name: `Share the ${name} tree`, exact: true }).filter({ visible: true });

/** A tree made through the API, with or without a code, tracked for clean-up. */
async function makeTree(name, code) {
  const r = await h.api('POST', '/api/trees', { name, familyName: name, ...(code ? { code } : {}) });
  assert.equal(r.status, 201, `create tree: ${r.status} ${r.text}`);
  h.track(r.json.key, r.json.adminToken, '29-share-sheet');
  return { key: r.json.key, familyId: r.json.snapshot.families[0].id };
}

before(async () => {
  assert.ok(!h.LIVE, 'suite 29 runs against the local server only');
  tree = await makeTree('Parambil', CODE);
  const P = tree.familyId;
  gomezId = h.uid();
  await h.seed(tree.key, [
    { op: 'putFamily', family: { id: gomezId, name: 'Gomez' } },
    h.put(h.person({ id: 'paul', calledName: 'Paul Parambil', gender: 'm', familyId: P, birthDate: '1934', spouseIds: ['lucy'] })),
    h.put(h.person({ id: 'lucy', calledName: 'Lucy Paul', gender: 'f', familyId: P, birthDate: '1938', spouseIds: ['paul'], inMemory: true })),
    h.put(h.person({ id: 'joseph', calledName: 'Joseph', gender: 'm', familyId: P, birthDate: '1965', fatherId: 'paul', motherId: 'lucy', spouseIds: ['elsa'] })),
    h.put(h.person({ id: 'elsa', calledName: 'Elsa', gender: 'f', familyId: P, birthDate: '1968', spouseIds: ['joseph'] })),
    h.put(h.person({ id: 'tom', calledName: 'Tom', gender: 'm', familyId: P, birthDate: '1992', fatherId: 'joseph', motherId: 'elsa' })),
    h.put(h.person({ id: 'jacob', calledName: 'Jacob Gomez', gender: 'm', familyId: gomezId, birthDate: '1940' })),
    h.put(h.person({ id: 'ben', calledName: 'Ben', gender: 'm', familyId: gomezId, birthDate: '1970', fatherId: 'jacob' })),
  ]);
  long = await makeTree(LONG, '50731');
  plain = await makeTree('Gomez');
  browser = await h.launch();
  context = await h.phone(browser);
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: h.BASE });
  page = await context.newPage();
  errors = h.watch(page);
  u = h.ui(page);
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

test('A family page has "Share" then "Edit" in the top bar, 48 high (owner v3 12: replaces Share beside the name)', T, h.guard(() => page, 'share-beside', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}?textScale=1`);
  await u.expectText('Parambil family');
  const btn = shareBeside();
  await btn.waitFor();
  const b = await btn.boundingBox();
  const edit = await page.getByRole('button', { name: "Edit Parambil family's details", exact: true }).filter({ visible: true }).boundingBox();
  const name = await page.getByRole('heading', { name: 'Parambil family', exact: true }).filter({ visible: true }).boundingBox();
  assert.ok(b.height >= 47.5 && b.width >= 72, `a 48 target, 72 wide: ${JSON.stringify(b)}`);
  assert.ok(b.y + b.height <= name.y, `in the top bar, above the name: ${JSON.stringify({ b, name })}`);
  assert.ok(b.x + b.width <= edit.x && Math.abs(b.y - edit.y) < 1, 'Share, then Edit, on one line');
  assert.ok(edit.x + edit.width <= 375, 'inside the screen');
  assert.equal(await btn.textContent(), 'Share');
  const color = await btn.evaluate((e) => getComputedStyle([...e.querySelectorAll('div')].find((d) => d.textContent === 'Share')).color);
  assert.equal(color, 'rgb(17, 17, 17)', 'ink, as Home\'s');
  await u.shot('share-family');
  assert.deepEqual(await h.sideways(page), []);
  assert.deepEqual(errors, []);
}));

test('Share opens the sheet: the title, the code, one black "Send on WhatsApp", outlined "Copy the link"', T, h.guard(() => page, 'share-sheet', async () => {
  await shareBeside().click();
  await sheet().waitFor();
  await u.expectText('Share the Parambil tree');
  // Screen readers get a hidden "Family code: 4 8 2 1 3"; the shown code is hidden from them, and can be selected.
  assert.equal(await sheet().getByText('Family code: 4 8 2 1 3', { exact: true }).count(), 1, 'the code, heard one number at a time');
  const shown = await sheet()
    .getByText('48213', { exact: true })
    .evaluate((e) => ({ hidden: !!e.closest('[aria-hidden="true"]'), select: getComputedStyle(e).userSelect }));
  assert.deepEqual(shown, { hidden: true, select: 'text' }, JSON.stringify(shown));
  assert.match(await sheet().innerText(), /Family code 48213/);
  await u.expectText('Anyone with the link or the code can see and change this tree.');
  const buttons = await sheet()
    .getByRole('button')
    .evaluateAll((els) => els.map((e) => ({ name: e.getAttribute('aria-label'), bg: getComputedStyle(e).backgroundColor })));
  const black = buttons.filter((b) => b.bg === 'rgb(17, 17, 17)').map((b) => b.name);
  assert.deepEqual(black, ['Send on WhatsApp'], `one black button: ${JSON.stringify(buttons)}`);
  assert.ok(buttons.some((b) => b.name === 'Copy the link'), 'Copy the link');
  assert.deepEqual(await h.smallTargets(page), []);
  await page.waitForTimeout(500); // the fade
  await u.shot('share-sheet');
}));

test('"Send on WhatsApp" opens wa.me with the three-line message, the site read from the address', T, h.guard(() => page, 'share-whatsapp', async () => {
  let waUrl = null;
  await context.route(/https:\/\/(wa\.me|api\.whatsapp\.com)\//, (route) => {
    waUrl = route.request().url();
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<p>whatsapp</p>' });
  });
  const popup = context.waitForEvent('page', { timeout: 8000 }).catch(() => null);
  await u.tap('Send on WhatsApp');
  const p2 = await popup;
  const deadline = Date.now() + 8000;
  while (!waUrl && Date.now() < deadline) await page.waitForTimeout(100);
  const url = waUrl ?? p2?.url() ?? page.url();
  assert.match(url, /wa\.me\/\?text=/, `opened ${url}`);
  const link = `${h.BASE}/t/${tree.key}`;
  assert.equal(
    new URL(url).searchParams.get('text'),
    [
      `This is our Parambil family tree on Veedu. Open it and add the people you know: ${link}`,
      `If the link doesn't open, go to ${new URL(h.BASE).host}, tap Join a family tree, find Parambil and type the code ${CODE}.`,
      'Please share it only with family.',
    ].join('\n\n'),
  );
  if (p2) await p2.close();
  await context.unroute(/https:\/\/(wa\.me|api\.whatsapp\.com)\//);
}));

test('"Copy the link" copies the tree link and says "Link copied"; Close goes back to the page', T, h.guard(() => page, 'share-copy', async () => {
  if (!(await sheet().isVisible())) await shareBeside().click();
  await u.tap('Copy the link');
  await u.expectText('Link copied');
  assert.equal(await page.evaluate(() => navigator.clipboard.readText()), `${h.BASE}/t/${tree.key}`);
  await sheet().getByRole('button', { name: 'Close', exact: true }).click();
  await sheet().waitFor({ state: 'detached' }).catch(() => {});
  assert.equal(await sheet().count(), 0);
  await shareBeside().click();
  await u.expectText('Copy the link'); // a fresh sheet
  await sheet().getByRole('button', { name: 'Close', exact: true }).click();
}));

test('Another family\'s page (Gomez) shows Share too, and it shares the whole Parambil tree', T, h.guard(() => page, 'share-related', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/family/${gomezId}?textScale=1`);
  await u.expectText('Gomez family');
  await u.expectText('Jacob Gomez');
  await shareBeside().click();
  await sheet().waitFor();
  assert.equal(await sheet().getByText('Family code: 4 8 2 1 3', { exact: true }).count(), 1);
  await page.waitForTimeout(500);
  await u.shot('share-related-sheet');
  await sheet().getByRole('button', { name: 'Close', exact: true }).click();
  assert.deepEqual(errors, []);
}));

test('Home\'s top-bar Share opens the same sheet, in place', T, h.guard(() => page, 'share-home', async () => {
  await h.openHome(page, tree.key, '?textScale=1');
  await u.expectText('Parambil family tree');
  await u.tap('Share');
  await sheet().waitFor();
  assert.equal(await sheet().getByText('Family code: 4 8 2 1 3', { exact: true }).count(), 1);
  assert.match(page.url(), new RegExp(`/t/${tree.key}(\\?|$)`), 'no new page');
  await page.waitForTimeout(500);
  await u.shot('share-home-sheet');
  await sheet().getByRole('button', { name: 'Close', exact: true }).click();
  await u.expectText('Parambil family tree');
}));

test('/t/<key>/share is still today\'s page; ?new=1 is still "Your family tree is ready"', T, h.guard(() => page, 'share-route', async () => {
  await page.goto(`${h.BASE}/t/${tree.key}/share`);
  await u.expectText('Share the family tree');
  assert.match(page.url(), new RegExp(`/t/${tree.key}/share`), 'no redirect');
  await page.goto(`${h.BASE}/t/${tree.key}/share?new=1`);
  await u.expectText('Your family tree is ready');
  assert.deepEqual(errors, []);
}));

test('With no clipboard API, the copy happens inside the sheet, and "Link copied" only when the link was copied', T, async () => {
  const c = await h.phone(browser);
  // An old in-app browser: no navigator.clipboard. Record what a copy really puts on the clipboard.
  await c.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'clipboard', { get: () => undefined, configurable: true });
    window.__copied = null;
    document.addEventListener('copy', () => {
      const a = document.activeElement;
      window.__copied = a && 'value' in a ? a.value.slice(a.selectionStart, a.selectionEnd) : String(document.getSelection());
      window.__inDialog = !!(a && a.closest('[aria-modal="true"]'));
    });
  });
  const p = await c.newPage();
  const errs = h.watch(p);
  const pu = h.ui(p);
  try {
    await p.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}?textScale=1`);
    await p.getByRole('button', { name: 'Share the Parambil tree', exact: true }).filter({ visible: true }).click();
    await pu.tap('Copy the link');
    await pu.expectText('Link copied');
    assert.equal(await p.evaluate(() => window.__copied), `${h.BASE}/t/${tree.key}`, 'the link itself was copied');
    assert.equal(await p.evaluate(() => window.__inDialog), true, 'from inside the open sheet');
    assert.equal(await p.getByRole('dialog').count(), 1, 'the sheet stays open');
    await p.waitForTimeout(500);
    await p.screenshot({ path: h.shotPath('share-sheet-copied') });
    assert.deepEqual(errs, []);
  } finally {
    await c.close();
  }
});

test('A tree with no code: the sheet has no code line', T, h.guard(() => page, 'share-no-code', async () => {
  await page.goto(`${h.BASE}/t/${plain.key}/family/${plain.familyId}?textScale=1`);
  await u.expectText('Gomez family');
  await shareBeside('Gomez').click();
  const s = page.getByRole('dialog', { name: 'Share the Gomez tree' });
  await s.waitFor();
  assert.doesNotMatch(await s.innerText(), /Family code/);
  await u.expectText('Anyone with the link can see and change this tree.');
  await s.getByRole('button', { name: 'Close', exact: true }).click();
}));

async function longPage(ctxOpts, scale) {
  const c = await h.phone(browser, ctxOpts);
  const p = await c.newPage();
  const errs = h.watch(p);
  await p.goto(`${h.BASE}/t/${long.key}/family/${long.familyId}?textScale=${scale}`);
  const heading = p.getByRole('heading', { name: `${LONG} family`, exact: true }).filter({ visible: true });
  await heading.waitFor();
  const btn = p.getByRole('button', { name: 'Share the Parambil Puthenveettil Kizhakkethil tree', exact: true }).filter({ visible: true });
  await btn.waitFor();
  return { c, p, errs, heading, btn };
}

/** The heading's lines as shown, and whether a word is cut. */
const headingLines = (heading) =>
  heading.evaluate((el) => {
    const node = [...el.childNodes].find((n) => n.nodeType === 3) ?? el.firstChild;
    const tops = new Set();
    for (let i = 0; i < node.textContent.length; i++) {
      const r = document.createRange();
      r.setStart(node, i);
      r.setEnd(node, i + 1);
      const box = r.getClientRects()[0];
      if (box) tops.add(Math.round(box.top));
    }
    return { lines: tops.size, scrollW: el.scrollWidth, clientW: el.clientWidth };
  });

test('A long family name at 320 px wraps, never cut; Share and Edit stay in the top bar with the mark alone', T, async () => {
  const { c, p, errs, heading, btn } = await longPage({ viewport: { width: 320, height: 700 } }, 1);
  try {
    const hl = await headingLines(heading);
    assert.ok(hl.lines >= 2, `the name wraps: ${JSON.stringify(hl)}`);
    assert.ok(hl.scrollW <= hl.clientW + 1, 'nothing cut');
    const n = await heading.boundingBox();
    const b = await btn.boundingBox();
    assert.ok(b.y + b.height <= n.y && b.x + b.width <= 320, `Share in the top bar, on screen: ${JSON.stringify({ n, b })}`);
    const brand = await p.getByRole('heading', { name: 'Veedu', exact: true }).filter({ visible: true }).boundingBox();
    assert.ok(brand.width <= 40, 'the mark alone');
    assert.deepEqual(await h.sideways(p), []);
    assert.deepEqual(await h.smallTargets(p), []);
    await p.screenshot({ path: h.shotPath('share-long-320') });
    await btn.click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(500);
    assert.deepEqual(await h.sideways(p), []);
    await p.screenshot({ path: h.shotPath('share-sheet-320') });
    assert.deepEqual(errs, []);
  } finally {
    await c.close();
  }
});

test('200% text: Share and Edit stay in the top bar; the name wraps, never cut', T, async () => {
  const { c, p, errs, heading, btn } = await longPage({ viewport: { width: 375, height: 812 } }, 2);
  try {
    const hl = await headingLines(heading);
    assert.ok(hl.scrollW <= hl.clientW + 1, 'nothing cut');
    const n = await heading.boundingBox();
    const b = await btn.boundingBox();
    assert.ok(b.y + b.height <= n.y, `in the top bar: ${JSON.stringify({ n, b })}`);
    assert.ok(b.height >= 47.5);
    assert.deepEqual(await h.sideways(p), []);
    await p.screenshot({ path: h.shotPath('share-long-200') });
    await btn.click();
    await p.getByRole('dialog').waitFor();
    await p.waitForTimeout(500);
    // The title breaks between syllables on screen; its spoken name stays the plain words.
    const title = p.getByRole('dialog').getByRole('heading', { name: 'Share the Parambil Puthenveettil Kizhakkethil tree', exact: true });
    assert.equal(await title.count(), 1);
    // Close sits level with the title's first line.
    const tb = await title.boundingBox();
    const cb = await p.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).boundingBox();
    assert.ok(cb.y < tb.y + 90, `Close by the first line: ${JSON.stringify({ tb, cb })}`);
    assert.deepEqual(await h.sideways(p), []);
    await p.screenshot({ path: h.shotPath('share-sheet-200') });
    assert.deepEqual(errs, []);
  } finally {
    await c.close();
  }
});

test('200% browser zoom (a 188px-wide page): Share and Edit are icons alone in the top bar, 48 targets with their full names', T, async () => {
  const { c, p, errs, heading, btn } = await longPage({ viewport: { width: 188, height: 406 }, deviceScaleFactor: 4 }, 1);
  try {
    const n = await heading.boundingBox();
    const b = await btn.boundingBox();
    assert.ok(b.y + b.height <= n.y, `in the top bar: ${JSON.stringify({ n, b })}`);
    assert.ok(b.height >= 47.5 && b.width >= 47.5);
    assert.equal((await btn.textContent()).trim(), '', 'the icon alone');
    assert.deepEqual(await h.smallTargets(p), []);
    assert.deepEqual(await h.sideways(p), []);
    assert.deepEqual(errs, []);
  } finally {
    await c.close();
  }
});

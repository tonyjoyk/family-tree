'use strict';
/**
 * Suite 9: the accessibility floor and phone sizes. 200% text (?textScale=2) on a 360px screen,
 * a 200% browser zoom, iPhone SE (375 x 667) and Pixel 7: nothing scrolls sideways, targets are
 * 48px or taller, no console errors. Keyboard focus is visible; controls have names and state.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let browser, tree;
const T = { timeout: 300_000 };

before(async () => {
  tree = await h.createTree('Chempakamattom', '09-a11y');
  const K = tree.familyId;
  const other = h.uid();
  await h.seed(tree.key, [
    { op: 'putFamily', family: { id: other, name: 'Puthenpurackal' } },
    h.put(h.person({ id: 'mathew', calledName: 'Mathew', legalName: 'Mathew Ouseph Chempakamattom', gender: 'm', familyId: K, birthDate: '1935-03-10' })),
    h.put(h.person({ id: 'mariakutty', calledName: 'Mariakutty', gender: 'f', familyId: other, inMemory: true, deathDate: '2015-03-02', spouseIds: ['mathew'] })),
    h.put(h.person({ id: 'joy', calledName: 'Joy', legalName: 'Joseph Mathew Chempakamattom', gender: 'm', familyId: K, birthDate: '1964-08-14', fatherId: 'mathew', motherId: 'mariakutty' })),
    h.put(h.person({ id: 'annamma', calledName: 'Annamma', gender: 'f', familyId: K, ageRecorded: 60, ageRecordedOn: '2026-12-26', fatherId: 'mathew', motherId: 'mariakutty' })),
    h.put(h.person({ id: 'appu', calledName: 'Appu', gender: 'm', familyId: K, birthDate: '1990-06-26', fatherId: 'joy' })),
    h.put(h.person({ id: 'ph', isPlaceholder: true, gender: 'm', familyId: K })),
    h.put(h.person({ id: 'kunjamma', calledName: 'Kunjamma', gender: 'f', familyId: K, fatherId: 'ph' })),
  ]);
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  await h.cleanupTrees();
});

const pages = () => {
  const k = tree.key;
  return [
    ['Start', `/?new=1`, 'Start a family tree'],
    ['S1', `/t/${k}`, 'Chempakamattom family tree'],
    ['S2', `/t/${k}/family/${tree.familyId}`, 'Generation 1'],
    ['S3', `/t/${k}/person/appu?trail=f:${tree.familyId},p:joy`, "Edit Appu's details"],
    ['S4', `/t/${k}/add?anchor=joy&relation=daughter`, "Joy's daughter"],
    ['S5', `/t/${k}/edit/mariakutty`, "Edit Mariakutty's details"],
    ['Search', `/t/${k}/search`, 'Type a name or a family name.'],
    ['Dates', `/t/${k}/dates`, 'Birthdays and ormmas in the next 12 months.'],
    ['Share', `/t/${k}/share`, 'Share the family tree'],
  ];
};

async function sweep(label, contextOpts, query = '') {
  const problems = [];
  const context = await browser.newContext(contextOpts);
  try {
    for (const [name, path, text] of pages()) {
      const page = await context.newPage();
      const errors = h.watch(page);
      const u = h.ui(page);
      const url = `${h.BASE}${path}${query ? (path.includes('?') ? '&' : '?') + query : ''}`;
      try {
        await page.goto(url);
        if (!(await u.see(text, 15_000))) {
          problems.push(`${name}: "${text}" not shown`);
          continue;
        }
        if (name === 'Search') await u.fill('Search for a person', 'chempakamattom');
        await page.waitForTimeout(300);
        const side = await h.sideways(page);
        if (side.length) problems.push(`${name}: scrolls sideways (${side.join('; ')})`);
        const small = await h.smallTargets(page);
        if (small.length) problems.push(`${name}: targets under 48px: ${small.slice(0, 6).join(', ')}`);
        if (name === 'S3') {
          // The sheet too.
          await u.tap('Add a relative of Appu');
          await page.waitForTimeout(300);
          const s2 = await h.sideways(page);
          if (s2.length) problems.push(`S3 sheet: scrolls sideways (${s2.join('; ')})`);
          const t2 = await h.smallTargets(page);
          if (t2.length) problems.push(`S3 sheet: targets under 48px: ${t2.slice(0, 6).join(', ')}`);
        }
        if (errors.length) problems.push(`${name}: ${errors.join(' | ')}`);
      } catch (e) {
        problems.push(`${name}: ${e.message.split('\n')[0]}`);
      } finally {
        if (problems.some((p) => p.startsWith(name))) await page.screenshot({ path: h.shotPath(`FAIL-${label}-${name}`), fullPage: true }).catch(() => undefined);
        await page.close();
      }
    }
  } finally {
    await context.close();
  }
  return problems;
}

const BUG5 = /^S3( sheet)?: scrolls sideways \(div "Chempakamattom family"/;

test('200% text on a 360px screen: no sideways scroll, targets 48px or taller, no console errors', T, async () => {
  // The S3 header overflow is BUG-5 and has its own test below.
  assert.deepEqual((await sweep('text200', { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 }, 'textScale=2')).filter((p) => !BUG5.test(p)), []);
});

test('200% text: a long family name in the person header wraps instead of being cut off (BUG-5)', { ...T, todo: 'BUG-5: "Chempakamattom family" runs past the right edge of S3 at 200% text on 360px (new in b8a8799)' }, async () => {
  const context = await h.phone(browser, { viewport: { width: 360, height: 780 } });
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/appu?textScale=2`);
    await u.expectText("Edit Appu's details");
    const side = await h.sideways(page);
    if (side.length) await page.screenshot({ path: h.shotPath('BUG-5-s3-header-200') });
    assert.deepEqual(side, []);
  } finally {
    await context.close();
  }
});

test('200% text: the trail collapses ("Families › 2 more › Appu", even "1 more")', T, async () => {
  const context = await h.phone(browser, { viewport: { width: 360, height: 780 } });
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/joy?trail=f:${tree.familyId}&textScale=2`);
    await u.expectText("Edit Joy's details");
    const trail = page.getByRole('navigation', { name: 'How you got here' }).filter({ visible: true }).last();
    assert.match((await trail.textContent()).replace(/\s+/g, ' '), /Families\s*1 more\s*Joy/);
    await u.shot('09-text200-person');
  } finally {
    await context.close();
  }
});

test('320px wide (WCAG reflow width): nothing scrolls sideways', T, async () => {
  const problems = (await sweep('w320', { viewport: { width: 320, height: 640 }, deviceScaleFactor: 2 })).filter((p) => !/targets under 48px/.test(p));
  assert.deepEqual(problems, []);
});

test('200% browser zoom on a phone (a 188px-wide page): nothing scrolls sideways (BUG-4)', { ...T, todo: 'BUG-4: illustrations and the Day/Month/Year and With us/In memory rows are wider than 188px and are cut off' }, async () => {
  const problems = (await sweep('zoom200', { viewport: { width: 188, height: 406 }, deviceScaleFactor: 4 })).filter((p) => !/targets under 48px/.test(p));
  assert.deepEqual(problems, []);
});

test('iPhone SE (375 x 667): no sideways scroll, targets 48px or taller, no console errors', T, async () => {
  assert.deepEqual(await sweep('iphone-se', { viewport: { width: 375, height: 667 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }), []);
});

test('Pixel 7: no sideways scroll, targets 48px or taller, no console errors', T, async () => {
  const { defaultBrowserType, ...pixel } = h.devices['Pixel 7'];
  assert.deepEqual(await sweep('pixel-7', pixel), []);
});

test('Keyboard: Tab moves through the controls and the focused control shows a visible focus ring', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await u.expectText('Chempakamattom family tree');
    const seen = [];
    const noRing = [];
    for (let i = 0; i < 14; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => {
        const e = document.activeElement;
        if (!e || e === document.body) return null;
        const s = getComputedStyle(e);
        const ring = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) || (s.boxShadow && s.boxShadow !== 'none');
        return { name: (e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40), ring, visible: e.matches(':focus-visible') };
      });
      if (!f) continue;
      seen.push(f.name);
      if (!f.ring) noRing.push(f.name);
    }
    assert.ok(seen.includes('Share'), `Share is reachable: ${JSON.stringify(seen)}`);
    assert.ok(seen.some((n) => /^Chempakamattom family\./.test(n)), `a family card is reachable: ${JSON.stringify(seen)}`);
    assert.ok(seen.includes('Add a family'), `Add a family is reachable: ${JSON.stringify(seen)}`);
    assert.deepEqual(noRing, [], 'every focused control shows a focus ring');
  } finally {
    await context.close();
  }
});

test('Every control has a spoken name; the status line is a live region', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  const unnamed = [];
  try {
    for (const [name, path, text] of pages()) {
      await page.goto(`${h.BASE}${path}`);
      await u.see(text, 15_000);
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll('[role=button],[role=link],[role=tab],[role=radio],input,button,a')]
          .filter((e) => e.getBoundingClientRect().height > 0)
          .filter((e) => !(e.getAttribute('aria-label') || e.textContent.trim() || e.getAttribute('placeholder')))
          .map((e) => e.outerHTML.slice(0, 80)),
      );
      if (bad.length) unnamed.push(`${name}: ${bad.join(' ')}`);
    }
    await page.goto(`${h.BASE}/t/${tree.key}`);
    await u.expectText('Chempakamattom family tree');
    assert.ok(await page.locator('[role=status][aria-live=polite]').count(), 'status line is role=status, aria-live=polite');
    assert.deepEqual(unnamed, []);
  } finally {
    await context.close();
  }
});

test('Choices expose their state to screen readers (By seniority/By age, Man/Woman, tabs) (BUG-2)', { ...T, todo: 'BUG-2: radios and tabs have no aria-checked / aria-selected; accessibilityState is not mapped on web' }, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}`);
    await u.expectText('Generation 1');
    const seg = await page.getByRole('radio', { name: 'By seniority' }).filter({ visible: true }).last().getAttribute('aria-checked');
    await page.goto(`${h.BASE}/t/${tree.key}/edit/joy`);
    await u.expectText("Edit Joy's details");
    const man = await page.getByRole('radio', { name: 'Man' }).filter({ visible: true }).last().getAttribute('aria-checked');
    await page.goto(`${h.BASE}/t/${tree.key}/dates`);
    await u.expectText('Birthdays and ormmas in the next 12 months.');
    const tab = await page.getByRole('tab', { name: 'Dates' }).filter({ visible: true }).last().getAttribute('aria-selected');
    assert.deepEqual({ seg, man, tab }, { seg: 'true', man: 'true', tab: 'true' });
  } finally {
    await context.close();
  }
});

test('"Add his name" on a "Name not added" father works from the keyboard and is not announced as disabled (BUG-3)', { ...T, todo: 'BUG-3: the link sits inside an aria-disabled row; Enter does nothing' }, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/kunjamma`);
    await u.expectText('Father · Name not added');
    const link = page.getByRole('link', { name: "Add the name of Kunjamma's father" }).filter({ visible: true }).last();
    const disabledAncestor = await link.evaluate((e) => !!e.closest('[aria-disabled=true]'));
    let reached = false;
    for (let i = 0; i < 20 && !reached; i++) {
      await page.keyboard.press('Tab');
      reached = await link.evaluate((e) => document.activeElement === e);
    }
    if (reached) await page.keyboard.press('Enter');
    const opened = await u.see("Kunjamma's father", 4000);
    if (!opened) await page.screenshot({ path: h.shotPath('BUG-3-add-his-name-keyboard') });
    assert.deepEqual({ reached, opened, disabledAncestor }, { reached: true, opened: true, disabledAncestor: false });
  } finally {
    await context.close();
  }
});

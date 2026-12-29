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
    // A tree new to this phone opens on the welcome page (your-families step 1, 5.1).
    ['Welcome', `/t/${k}`, h.welcomeMarker('Chempakamattom')],
    // Home itself, reached as people reach it: through the welcome or the question ("Not now"), then Families.
    ['S1', `/t/${k}`, h.homeMarker, (page, query) => h.openHome(page, k, query ? `?${query}` : '')],
    ['Which one is you?', `/t/${k}/who`, 'Which one is you?'],
    ['Privacy', '/privacy', 'Your family tree is for your family'],
    ['S2', `/t/${k}/family/${tree.familyId}`, 'Eldest first'],
    ['S3', `/t/${k}/person/appu?trail=f:${tree.familyId},p:joy`, h.personMarker('Appu')],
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
    for (const [name, path, text, open] of pages()) {
      const page = await context.newPage();
      const errors = h.watch(page);
      const u = h.ui(page);
      const url = `${h.BASE}${path}${query ? (path.includes('?') ? '&' : '?') + query : ''}`;
      try {
        if (open) await open(page, query);
        else await page.goto(url);
        if (!(await u.seeMarker(text, 15_000))) {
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
          // The add form an open place leads to, too (RULES.md 5.6).
          await u.tap('Add a child of Appu');
          await u.seeMarker("Appu's son or daughter", 10_000);
          await page.waitForTimeout(300);
          const s2 = await h.sideways(page);
          if (s2.length) problems.push(`S3 add form: scrolls sideways (${s2.join('; ')})`);
          const t2 = await h.smallTargets(page);
          if (t2.length) problems.push(`S3 add form: targets under 48px: ${t2.slice(0, 6).join(', ')}`);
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

test('200% text on a 360px screen: no sideways scroll, targets 48px or taller, no console errors', T, async () => {
  assert.deepEqual(await sweep('text200', { viewport: { width: 360, height: 780 }, deviceScaleFactor: 2 }, 'textScale=2'), []);
});

test('200% text: a long family name in the person header wraps instead of being cut off (BUG-5)', T, async () => {
  const context = await h.phone(browser, { viewport: { width: 360, height: 780 } });
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/appu?textScale=2`);
    await u.personPage('Appu');
    const side = await h.sideways(page);
    if (side.length) await page.screenshot({ path: h.shotPath('BUG-5-s3-header-200') });
    assert.deepEqual(side, []);
  } finally {
    await context.close();
  }
});

test('200% text on the person page: Edit stays one line after the name (Edit v2), the avatar sits above the name, long family names break between syllables', T, async () => {
  const context = await h.phone(browser, { viewport: { width: 360, height: 780 } });
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/joy?textScale=2`);
    await u.personPage('Joy');
    const edit = await u.vis(page.getByRole('button', { name: "Edit Joy's details", exact: true })).boundingBox();
    assert.ok(edit.height >= 47.5 && edit.height <= 60, `Edit is one line, 48 high: ${JSON.stringify(edit)}`);
    const name = await u.vis(page.getByRole('heading', { name: 'Joy, man', exact: true })).boundingBox();
    assert.ok(edit.y >= name.y - 4, 'Edit follows the name, never above it (RULES.md 8.12)');
    // The heading is one column: the name starts at the gutter, under the 72px avatar.
    assert.ok(name.x < 30, `the name has the full width at 200% (x=${name.x})`);
    // "Chempakamattom" (family and full name) only breaks at a space or a soft hyphen, never at a random letter.
    const bad = await page.evaluate(() => {
      const out = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const plain = n.data.replace(/\u00AD/g, '');
        if (!/Chempakamattom/.test(plain) || !n.parentElement.getClientRects().length) continue;
        const range = document.createRange();
        let lastTop = null;
        for (let i = 0; i < n.data.length; i++) {
          if (n.data[i] === '\u00AD' || n.data[i] === ' ') continue;
          range.setStart(n, i);
          range.setEnd(n, i + 1);
          const r = range.getClientRects()[0];
          if (!r) continue;
          // Chrome reports the first letter after a broken soft hyphen on the line above, so the
          // jump can show one letter late: a space or soft hyphen just before it is a good break.
          if (lastTop !== null && r.top > lastTop + 2 && !/[ \u00AD]/.test(n.data.slice(Math.max(0, i - 2), i))) out.push(`${plain} breaks before "${n.data.slice(i, i + 4)}"`);
          lastTop = r.top;
        }
      }
      return out;
    });
    assert.deepEqual(bad, []);
    await u.shot('09-text200-person-heading');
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
    await u.personPage('Joy');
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

test('200% browser zoom on a phone (a 188px-wide page): nothing scrolls sideways (BUG-4)', T, async () => {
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
    await h.openHome(page, tree.key);
    await u.expectHome();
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

test('Edit form reading order is fields, Save, remove (RULES.md 4.5): Tab and screen readers reach Save before Remove; Save still sits at the foot of the screen', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const errors = h.watch(page);
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/edit/appu`);
    await u.expectText("Edit Appu's details");
    const save = u.vis(page.getByRole('button', { name: 'Save', exact: true }));
    const remove = u.vis(page.getByRole('button', { name: 'Remove Appu from the tree', exact: true }));
    // Document (and so accessibility-tree) order: the last field, then Save, then the "Linked to"
    // rows' Remove link (remove-link, option A: between Save and Remove), the "In the tree twice?"
    // row (merge-person, RULES 4.5), then Remove.
    const order = await page.evaluate(() =>
      [...document.querySelectorAll('[role=button],[role=radio],input')]
        .filter((e) => e.getBoundingClientRect().height > 0)
        .map((e) => (e.getAttribute('aria-label') || e.textContent || '').trim().replace(/:.*/, '')),
    );
    const at = order.indexOf('Save');
    assert.equal(order[at - 1], 'Family they were born in', JSON.stringify(order));
    assert.equal(order[order.length - 1], 'Remove Appu from the tree', JSON.stringify(order));
    const between = order.slice(at + 1, -1);
    assert.ok(between.length > 1 && between.slice(0, -1).every((n) => /^Remove .+ as /.test(n)), JSON.stringify(between));
    assert.equal(between[between.length - 1], 'Appu is the same person as someone else in the tree. Choose who.');
    // Keyboard: from the last field, Tab goes to Save, then through the rows' Remove link, then to Remove.
    await u.vis(page.getByRole('button', { name: /^Family they were born in/ })).focus();
    const focused = async () => page.evaluate(() => (document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent || '').trim());
    await page.keyboard.press('Tab');
    assert.equal(await focused(), 'Save');
    for (const name of between) {
      await page.keyboard.press('Tab');
      assert.equal(await focused(), name);
    }
    await page.keyboard.press('Tab');
    assert.equal(await focused(), 'Remove Appu from the tree');
    // On screen: Save is docked at the foot when the form opens; Remove is under it, at the end of the scroll.
    await page.goto(`${h.BASE}/t/${tree.key}/edit/appu`);
    await u.expectText("Edit Appu's details");
    const vh = page.viewportSize().height;
    const s1 = await save.boundingBox();
    assert.ok(Math.abs(s1.y + s1.height + 16 - vh) <= 2, `Save is docked at the foot: ${JSON.stringify(s1)} in ${vh}`);
    assert.ok(!(await remove.isVisible()) || (await remove.boundingBox()).y >= vh, 'Remove is below the fold until the end of the form');
    await remove.scrollIntoViewIfNeeded();
    const [s2, r2] = [await save.boundingBox(), await remove.boundingBox()];
    assert.ok(r2.y >= s2.y + s2.height + 31, `Remove is 32 below Save: ${JSON.stringify({ s2, r2 })}`);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
});

test('200% text: names and lines broken with soft hyphens are read, found and copied as plain words', T, async () => {
  const context = await h.phone(browser, { viewport: { width: 360, height: 780 } });
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/mathew?textScale=2`);
    await u.personPage('Mathew');
    assert.ok(await page.evaluate(() => document.body.textContent.includes('\u00AD')), 'the page does break long words with soft hyphens');
    // Screen readers: the family line and the full-name detail have plain accessible text.
    const spoken = await page.evaluate(() => {
      const out = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.data.includes('\u00AD')) continue;
        if (!n.parentElement.closest('[aria-hidden=true]')) out.push(n.data);
      }
      return out;
    });
    assert.deepEqual(spoken, [], 'no text with soft hyphens is exposed to screen readers');
    await u.vis(page.getByText('Chempakamattom family', { exact: true })).waitFor();
    await u.vis(page.getByText('Mathew Ouseph Chempakamattom', { exact: true })).waitFor();
    // Copy: selecting the family line copies the plain words.
    const copied = await page.evaluate(() => {
      const el = [...document.querySelectorAll('[aria-hidden=true]')].find((e) => e.textContent.replace(/\u00AD/g, '') === 'Chempakamattom family');
      const range = document.createRange();
      range.selectNodeContents(el.parentElement);
      const sel = getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      const ev = new ClipboardEvent('copy', { clipboardData: new DataTransfer(), bubbles: true, cancelable: true });
      document.dispatchEvent(ev);
      return ev.clipboardData.getData('text/plain');
    });
    assert.equal(copied, 'Chempakamattom family');
    // Search: a pasted name with soft hyphens still finds him.
    await page.goto(`${h.BASE}/t/${tree.key}/search?textScale=2`);
    await u.fill('Search for a person', 'Chem\u00ADpa\u00ADka\u00ADmattom');
    assert.equal(await page.getByLabel('Search for a person', { exact: true }).filter({ visible: true }).last().inputValue(), 'Chempakamattom');
    await u.personRow('Mathew').waitFor({ timeout: 10_000 });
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
    for (const [name, path, text, open] of pages()) {
      if (open) await open(page, '');
      else await page.goto(`${h.BASE}${path}`);
      await u.seeMarker(text, 15_000);
      const bad = await page.evaluate(() =>
        [...document.querySelectorAll('[role=button],[role=link],[role=tab],[role=radio],input,button,a')]
          .filter((e) => e.getBoundingClientRect().height > 0)
          .filter((e) => !(e.getAttribute('aria-label') || e.textContent.trim() || e.getAttribute('placeholder')))
          .map((e) => e.outerHTML.slice(0, 80)),
      );
      if (bad.length) unnamed.push(`${name}: ${bad.join(' ')}`);
    }
    await h.openHome(page, tree.key);
    await u.expectHome();
    assert.ok(await page.locator('[role=status][aria-live=polite]').count(), 'status line is role=status, aria-live=polite');
    assert.deepEqual(unnamed, []);
  } finally {
    await context.close();
  }
});

test('Batch 1, item 1: rows say "man" or "woman" only when line 2 names no relation; avatars and figures are hidden from screen readers', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/family/${tree.familyId}?textScale=1`);
    await u.expectText('Eldest first');
    const names = await page.evaluate(() => [...document.querySelectorAll('[role=button][aria-label]')].map((e) => e.getAttribute('aria-label').replace(/\u00a0/g, ' ')));
    assert.ok(names.some((n) => /^Mathew, man\. Chempakamattom family, age \d+\.$/.test(n)), `the eldest's row adds "man": ${JSON.stringify(names)}`);
    assert.ok(names.some((n) => /^Appu\. Joy's son, age \d+\.$/.test(n)), `"Joy's son" adds nothing: ${JSON.stringify(names)}`);
    assert.ok(names.includes("Mariakutty, in memory. Mathew's wife."), 'a wife adds nothing');
    // Avatar v2 (B2): figures keyed on data-figure; a man is blue on the blue tint, a woman pink on
    // the pink tint, and no person circle takes a family tint.
    const figures = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll('img[data-figure]')];
      const of = (kind) => imgs.filter((i) => i.getAttribute('data-figure') === kind);
      const paint = (i) => `${getComputedStyle(i.parentElement).backgroundColor} ${/color="(#[0-9A-F]{6})"/.exec(decodeURIComponent(i.getAttribute('src')))?.[1]}`;
      return { men: of('man').length, women: of('woman').length, menPaint: [...new Set(of('man').map(paint))], womenPaint: [...new Set(of('woman').map(paint))], hidden: imgs.every((i) => i.closest('[aria-hidden=true]')) };
    });
    assert.ok(figures.men >= 3, `men are drawn with the figure (${figures.men})`);
    assert.ok(figures.women >= 1, `women are drawn with the figure (${figures.women})`);
    assert.deepEqual(figures.menPaint, ['rgb(238, 243, 255) #5985E8'], 'every man: manInk on manTint');
    assert.deepEqual(figures.womenPaint, ['rgb(255, 240, 245) #D6628F'], 'every woman: womanInk on womanTint');
    assert.equal(figures.hidden, true, 'every figure is inside an aria-hidden avatar');
    assert.equal(await page.getByRole('img').count(), 0, 'no avatar is exposed to screen readers');
    await page.goto(`${h.BASE}/t/${tree.key}/person/joy`);
    await u.vis(page.getByRole('heading', { name: 'Joy, man', exact: true })).waitFor({ timeout: 15_000 });
    assert.equal(await page.getByRole('img').count(), 0, 'the heading avatar is hidden too');
  } finally {
    await context.close();
  }
});

test('Choices expose their state to screen readers (Man/Woman, tabs) (BUG-2)', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/edit/joy`);
    await u.expectText("Edit Joy's details");
    const man = await page.getByRole('radio', { name: 'Man', exact: true }).filter({ visible: true }).last().getAttribute('aria-checked');
    await page.goto(`${h.BASE}/t/${tree.key}/dates`);
    await u.expectText('Birthdays and ormmas in the next 12 months.');
    const tab = await page.getByRole('tab', { name: 'Dates' }).filter({ visible: true }).last().getAttribute('aria-selected');
    assert.deepEqual({ man, tab }, { man: 'true', tab: 'true' });
  } finally {
    await context.close();
  }
});

test('The open place for a "Name not added" father works from the keyboard and is not announced as disabled (BUG-3)', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  try {
    await page.goto(`${h.BASE}/t/${tree.key}/person/kunjamma`);
    await u.expectText("Add Kunjamma's father");
    const link = page.getByRole('button', { name: "Add Kunjamma's father", exact: true }).filter({ visible: true }).last();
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

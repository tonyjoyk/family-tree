'use strict';
/**
 * Suite 40: the owner's numbers at /admin (metrics-dashboard-mock-v2.html, metrics-dashboard-audit.md
 * sections 3 and 4). Local only: 12 weeks of sample stats files are written to the local METRICS_DIR
 * (what was there is put aside and put back after), and the dev server must have the same
 * STATS_SECRET as this run:
 *
 *   STATS_SECRET=<32+ characters> node scripts/dev-server.js --port 8787
 *   STATS_SECRET=<same> npm run test:e2e
 *
 * Covers: the key screen; a wrong key gets 401 and asks again; every section shows; Sign out forgets
 * the key; the key is never in an address, localStorage or a cookie, only in sessionStorage.
 * Screenshots with sample data at 375 px, 1200 px and 200% text: artifacts/local-admin-*.png.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const h = require('./helpers');

const SECRET = process.env.STATS_SECRET || '';
const METRICS_DIR = path.resolve(process.env.METRICS_DIR || path.join(__dirname, '..', '.data-private'));
const STATS = path.join(METRICS_DIR, 'stats');
const ASIDE = path.join(METRICS_DIR, `stats.aside-${process.pid}`);
const skip = h.LIVE ? 'local only' : SECRET.length < 32 ? 'set STATS_SECRET (32+ characters) here and on the dev server' : false;
const T = { timeout: 120_000, skip };

const addDays = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const today = new Date().toISOString().slice(0, 10);
/** Sunday of the last complete week: the week the page judges. */
const lastSunday = addDays(today, -(((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7) + 1));

/** One sample file a day for 12 weeks and a bit, ending today: a small beta that grows. Sample data only. */
function sampleFiles() {
  const out = [];
  for (let i = 90; i >= 0; i--) {
    const day = addDays(today, -i);
    const n = 90 - i;
    const trees = 1 + Math.floor(n / 9);
    const families = 1 + Math.floor(n / 4);
    const people = 11 + n * 5;
    const opened = {};
    for (let t = 0; t < Math.min(trees, 1 + Math.floor(n / 14)); t++) opened[`tree${t}`] = t % 3 === 0 ? 2 : 1;
    out.push({
      v: 1,
      day,
      // One missed backup, long ago.
      backupComplete: i !== 40,
      growth: {
        trees,
        newTrees: 0,
        families,
        people,
        perFamilyAverage: Math.round((people / families) * 10) / 10,
        perFamilyMiddle: 18,
        perFamilyLargest: 40,
        nearLimit: 0,
        withStarter: 0,
        withCode: trees,
      },
      eventsDay: addDays(day, -1),
      changed: Object.keys(opened).slice(0, 2),
      peopleTouched: 6,
      events: {
        add_find_open: 9,
        add_linked: 1,
        add_form_open: 7,
        add_saved: i === 0 ? 3 : 5,
        start_open: n % 3 === 0 ? 2 : 0,
        start_code_step: n % 3 === 0 ? 2 : 0,
        start_done: n % 3 === 0 ? 1 : 0,
        join_open: 3,
        join_noresult: n % 4 === 0 ? 1 : 0,
        join_pick: 2,
        join_done: 2,
        join_wrongcode: n % 2,
        who_shown: 2,
        who_answered: 2,
        share_open: 3,
        share_whatsapp: 2,
        share_copy: n % 5 === 0 ? 1 : 0,
        // The judged week's Sunday file: one save failed (a "Fix this" item and a warning under "Is anything broken?").
        ...(day === lastSunday ? { save_failed: 1 } : {}),
      },
      phones: { active: 1 + Math.floor(n / 12), back: Math.floor(n / 25) },
      opened,
      capped: false,
    });
  }
  return out;
}

let browser;
before(async () => {
  if (skip) return;
  fs.mkdirSync(METRICS_DIR, { recursive: true });
  if (fs.existsSync(STATS)) fs.renameSync(STATS, ASIDE);
  fs.mkdirSync(STATS, { recursive: true });
  for (const f of sampleFiles()) fs.writeFileSync(path.join(STATS, `${f.day}.json`), JSON.stringify(f));
  browser = await h.launch();
});

after(async () => {
  await browser?.close();
  if (skip) return;
  fs.rmSync(STATS, { recursive: true, force: true });
  if (fs.existsSync(ASIDE)) fs.renameSync(ASIDE, STATS);
});

/** Every address the page asks for, and the headers sent to /api/stats. */
function watchRequests(page) {
  const urls = [];
  const auth = [];
  page.on('request', (r) => {
    urls.push(r.url());
    if (new URL(r.url()).pathname === '/api/stats') auth.push(r.headers().authorization ?? '');
  });
  return { urls, auth };
}
const storage = (page) =>
  page.evaluate(() => ({
    local: Object.entries(localStorage),
    session: Object.entries(sessionStorage),
    cookie: document.cookie,
  }));

async function openWithKey(page, u, key) {
  await page.goto(`${h.BASE}/admin`);
  await u.fill('Admin key', key);
  await u.tap('Open dashboard');
}

/** The page scrolls inside its own frame: grow the window to the page before a full screenshot. */
async function fullShot(page, name) {
  const { w, hgt } = await page.evaluate(() => ({ w: window.innerWidth, hgt: document.querySelector('.vadm main').scrollHeight }));
  const old = page.viewportSize();
  await page.setViewportSize({ width: w, height: Math.max(old.height, hgt) });
  await page.waitForTimeout(150);
  await page.screenshot({ path: h.shotPath(name) });
  await page.setViewportSize(old);
}

test('the key screen: one field, one button, not indexed', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const errors = h.watch(page);
  const u = h.ui(page);
  await h.guard(
    () => page,
    'admin-key',
    async () => {
      await page.goto(`${h.BASE}/admin`);
      await u.vis(page.getByLabel('Admin key', { exact: true })).waitFor();
      assert.equal(await page.getByLabel('Admin key', { exact: true }).last().getAttribute('type'), 'password');
      assert.ok(await u.see('Kept in this tab only.'));
      assert.equal(await page.getByRole('button', { name: 'Open dashboard', exact: true }).count(), 1);
      const robots = await page.locator('meta[name=robots]').evaluateAll((xs) => xs.map((x) => x.content));
      assert.ok(robots.length >= 1 && robots.every((x) => x.includes('noindex')), robots.join(' | '));
      assert.deepEqual(await h.smallTargets(page), []);
      // An empty key is not sent.
      await u.tap('Open dashboard');
      assert.ok(await u.see('Type the admin key.'));
      assert.deepEqual(errors, []);
    },
  )();
  await context.close();
});

test('a wrong key gets 401 and asks again', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const errors = h.watch(page, [/status of 401/]);
  const u = h.ui(page);
  const req = watchRequests(page);
  await h.guard(
    () => page,
    'admin-wrong-key',
    async () => {
      const wrong = 'not-the-key-' + 'x'.repeat(30);
      const answer = page.waitForResponse((r) => new URL(r.url()).pathname === '/api/stats');
      await openWithKey(page, u, wrong);
      assert.equal((await answer).status(), 401);
      assert.ok(await u.see("That key didn't work."), 'says the key did not work');
      await u.vis(page.getByLabel('Admin key', { exact: true })).waitFor();
      const s = await storage(page);
      assert.ok(!JSON.stringify(s).includes(wrong), 'a refused key is forgotten');
      assert.deepEqual(req.auth, [`Bearer ${wrong}`]);
      assert.ok(req.urls.every((x) => !x.includes(wrong)));
      assert.deepEqual(errors, []);
    },
  )();
  await context.close();
});

test('the dashboard shows every section; Sign out forgets the key; the key is only in sessionStorage', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const errors = h.watch(page);
  const u = h.ui(page);
  const req = watchRequests(page);
  await h.guard(
    () => page,
    'admin-dashboard',
    async () => {
      await openWithKey(page, u, SECRET);
      await page.locator('.vadm h1').waitFor();
      // The answer first: the lead and the facts, then "Fix this" (3 at most, the failed save first), all about the last complete week, which the header names.
      assert.match(await page.locator('.vadm h1').innerText(), /^Veedu (is growing|did not grow)/);
      assert.match(await page.locator('.facts').innerText(), /were added\. \d+ phones? opened Veedu/);
      const fix = await page.locator('.fix li').allInnerTexts();
      assert.ok(fix.length >= 1 && fix.length <= 3, fix.join(' | '));
      assert.match(fix[0], /^1 save failed\./);
      for (const name of ['Fix this', 'Is Veedu growing?', 'Are families using it?', 'Can people finish what they start?', 'Is anything broken?']) {
        assert.equal(await page.getByRole('heading', { name, exact: true }).count(), 1, name);
      }
      assert.equal(await page.locator('.card').count(), 6);
      assert.equal(await page.locator('.card .chart svg').count(), 6, 'a 12-week line on every card');
      assert.equal(await page.locator('.chart polyline').first().getAttribute('stroke'), '#008D80');
      assert.match(await page.locator('[data-card=trees] .trend').innerText(), /(\d+ new|None new|\d+ fewer|First week)$/);
      // One week everywhere: the header names the last complete week, and no line speaks of an unfinished "this week".
      const all = await page.locator('.vadm').innerText();
      assert.match(all, new RegExp(`Week of [^\\n]* to ${Number(lastSunday.slice(8))} `));
      assert.doesNotMatch(all, /this week|last 7 days/);
      assert.equal(await page.locator('.flow').count(), 5);
      assert.match(await page.locator('[data-flow=add] .res').innerText(), /^\d+ of \d+ finished/);
      // The tag only where a rule fires: each tagged row is named in "Fix this".
      for (const id of await page.locator('.flow:has(.chip)').evaluateAll((xs) => xs.map((x) => x.dataset.flow))) {
        assert.ok(
          fix.some((t) => t.startsWith({ add: 'Adding', start: 'Starting', join: 'Joining' }[id])),
          id,
        );
      }
      const checks = await page.locator('.checks li').allInnerTexts();
      assert.equal(checks.length, 3);
      assert.match(checks[0], /^1 save failed\./);
      assert.match(await page.locator('footer').innerText(), new RegExp(`Last updated ${Number(today.slice(8))} \\w+ ${today.slice(0, 4)}\\.`));
      // 375 px: nothing sideways, every control 48 px or more.
      assert.deepEqual(await h.sideways(page), []);
      const small = await page.locator('.vadm button, .vadm summary').evaluateAll((xs) => xs.filter((x) => x.getBoundingClientRect().height < 47.5).map((x) => x.textContent));
      assert.deepEqual(small, []);
      // The table is shut until asked for.
      assert.equal(await page.locator('table').count(), 0);
      await page.getByText("See every week's numbers", { exact: true }).click();
      await page.locator('table').waitFor();
      assert.equal(await page.locator('table tr').count(), 9);
      assert.equal(await page.locator('table tr').first().locator('th').count(), 13);
      // Touch a chart: the week shows.
      const chart = page.locator('[data-card=people] .chart');
      await chart.scrollIntoViewIfNeeded();
      const box = await chart.boundingBox();
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
      assert.match(await page.locator('[data-card=people] .tip').innerText(), /^\d+ · week of \d+ \w{3}$/);
      await page.mouse.move(1, 1);
      await page.getByText("See every week's numbers", { exact: true }).click();
      await page.locator('.vadm').evaluate((e) => e.scrollTo(0, 0));
      await fullShot(page, 'admin-375');

      // The key: sent only in the header, kept only in sessionStorage.
      assert.ok(req.auth.length >= 1 && req.auth.every((a) => a === `Bearer ${SECRET}`));
      assert.ok(
        req.urls.every((x) => !x.includes(SECRET)),
        'never in an address',
      );
      assert.ok(!page.url().includes(SECRET));
      let s = await storage(page);
      assert.ok(!JSON.stringify(s.local).includes(SECRET), 'not in localStorage');
      assert.ok(!s.cookie.includes(SECRET), 'not in a cookie');
      assert.ok((await context.cookies()).every((c) => !c.value.includes(SECRET)));
      assert.ok(
        s.session.some(([, v]) => v === SECRET),
        'in sessionStorage',
      );
      // A reload in the same tab needs no key.
      await page.reload();
      await page.locator('.vadm h1').waitFor();

      // Sign out: the key is gone, and the key screen shows, also after a reload.
      await u.tap('Sign out');
      await u.vis(page.getByLabel('Admin key', { exact: true })).waitFor();
      s = await storage(page);
      assert.ok(!JSON.stringify(s).includes(SECRET), 'forgotten');
      await page.reload();
      await u.vis(page.getByLabel('Admin key', { exact: true })).waitFor();
      assert.deepEqual(errors, []);
    },
  )();
  await context.close();
});

test('1200 px and 200% text', T, async () => {
  for (const [name, opts, q] of [
    ['admin-1200', { viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 }, ''],
    ['admin-375-200', {}, '?textScale=2'],
  ]) {
    const context = await h.phone(browser, opts);
    const page = await context.newPage();
    const errors = h.watch(page);
    const u = h.ui(page);
    await h.guard(
      () => page,
      name,
      async () => {
        await page.goto(`${h.BASE}/admin${q}`);
        await u.fill('Admin key', SECRET);
        await u.tap('Open dashboard');
        await page.locator('.vadm h1').waitFor();
        assert.equal(await page.locator('.card').count(), 6);
        assert.deepEqual(await h.sideways(page), [], name);
        if (name === 'admin-1200') {
          // Three cards a row; the lead and "Fix this" side by side.
          const tops = await page
            .locator('.cards')
            .first()
            .locator('.card')
            .evaluateAll((xs) => xs.map((x) => Math.round(x.getBoundingClientRect().top)));
          assert.equal(new Set(tops).size, 1);
        } else {
          assert.equal(parseFloat(await page.locator('.vadm h1').evaluate((e) => getComputedStyle(e).fontSize)), 64);
        }
        await fullShot(page, name);
        assert.deepEqual(errors, []);
      },
    )();
    await context.close();
  }
});

test('before the first night: "No numbers yet"', T, async () => {
  const context = await h.phone(browser);
  const page = await context.newPage();
  const u = h.ui(page);
  const held = path.join(METRICS_DIR, `stats.held-${process.pid}`);
  fs.renameSync(STATS, held);
  try {
    await h.guard(
      () => page,
      'admin-empty',
      async () => {
        await openWithKey(page, u, SECRET);
        assert.ok(await u.see("No numbers yet. The first ones arrive after tonight's backup."));
        assert.equal(await page.locator('.card').count(), 0);
        assert.equal(await page.getByRole('button', { name: 'Sign out', exact: true }).count(), 1);
      },
    )();
  } finally {
    fs.renameSync(held, STATS);
    await context.close();
  }
});

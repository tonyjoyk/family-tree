'use strict';
/**
 * Shared bits for the Veedu beta end-to-end tests (node:test + the Playwright library).
 *
 *   BASE_URL   where the app and /api live (default http://127.0.0.1:8787, scripts/dev-server.js)
 *
 * Every tree a test makes is written to artifacts/tree-ledger.jsonl and deleted after the file
 * runs (DELETE /api/trees/:key with the admin token from POST /api/trees). `node e2e/cleanup.js`
 * deletes anything a crashed run left behind.
 */
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { chromium, devices } = require('playwright');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8787').replace(/\/$/, '');
const LIVE = !/^http:\/\/(127\.0\.0\.1|localhost)(:|\/|$)/.test(BASE);
const ARTIFACTS = path.join(__dirname, 'artifacts');
const LEDGER = path.join(ARTIFACTS, 'tree-ledger.jsonl');
fs.mkdirSync(ARTIFACTS, { recursive: true });

/** Polls run every 60 s (30 s before b8a8799); production reads can also lag. */
const SYNC_TIMEOUT = LIVE ? 150_000 : 90_000;

const uid = () => randomUUID();
/**
 * `local-` or `live-`; with E2E_TEXT_SCALE also `ts<scale>-`, so a run at another text size never
 * writes over the normal-text screenshots of the same names (UX audit of 29 Dec 2026: three Home
 * captures were left at 200% by an E2E_TEXT_SCALE=2 run).
 */
const runTag = `${LIVE ? 'live' : 'local'}${process.env.E2E_TEXT_SCALE ? `-ts${String(process.env.E2E_TEXT_SCALE).replace(/[^0-9]+/g, '')}` : ''}`;
const shotPath = (name) => path.join(ARTIFACTS, `${runTag}-${name.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}.png`);

/** Live runs are never counted as use (success-metrics.md): the phone's counting is switched off. */
const NO_COUNTS = () => localStorage.setItem('veedu/track', 'off');

/**
 * The browser for a suite. On a live run, every context it makes (through `phone()` or straight from
 * `browser.newContext()` / `browser.newPage()`) has counting switched off before any page loads.
 */
async function launch() {
  const proxy = LIVE && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
  const browser = await chromium.launch({ proxy });
  if (LIVE) {
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (opts) => {
      const context = await newContext(opts);
      await context.addInitScript(NO_COUNTS);
      return context;
    };
    browser.newPage = async (opts) => (await browser.newContext(opts)).newPage();
  }
  return browser;
}

/** A phone-size context (375 x 812 unless told otherwise). */
async function phone(browser, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, ...opts });
  // E2E_TEXT_SCALE=2: every page at that text size, unless a test's own `?textScale=` says otherwise.
  if (process.env.E2E_TEXT_SCALE) {
    await context.addInitScript((scale) => {
      for (const store of [localStorage, sessionStorage]) if (!store.getItem('veedu/textScale')) store.setItem('veedu/textScale', scale);
    }, process.env.E2E_TEXT_SCALE);
  }
  return context;
}

/** Collect page errors and console errors. `allow` filters expected ones (offline, 404 on bad links). */
function watch(page, allow = []) {
  const errors = [];
  const ok = (text) => [/ERR_INTERNET_DISCONNECTED/, /net::ERR_FAILED/, ...allow].some((re) => re.test(text));
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error' && !ok(m.text())) errors.push(`console: ${m.text()}`);
  });
  return errors;
}

// ---------------------------------------------------------------- API

async function api(method, p, body, headers = {}) {
  const init = { method, headers: { ...headers } };
  if (body !== undefined) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    init.headers['content-type'] ??= 'application/json';
  }
  const res = await fetch(`${BASE}${p}`, init);
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* not JSON */
  }
  return { status: res.status, headers: res.headers, json, text };
}

const created = [];

function ledger(entry) {
  fs.appendFileSync(LEDGER, `${JSON.stringify({ at: new Date().toISOString(), base: BASE, ...entry })}\n`);
}

function track(key, adminToken, who) {
  created.push({ key, adminToken });
  ledger({ event: 'created', key, adminToken, who });
}

/** POST /api/trees. Returns {key, adminToken, snapshot, familyId}. */
async function createTree(familyName = 'Kokkad', who = path.basename(require.main?.filename ?? 'test')) {
  const r = await api('POST', '/api/trees', { name: familyName, familyName });
  assert.equal(r.status, 201, `create tree: ${r.status} ${r.text}`);
  track(r.json.key, r.json.adminToken, who);
  return { key: r.json.key, adminToken: r.json.adminToken, snapshot: r.json.snapshot, familyId: r.json.snapshot.families[0].id };
}

/** Remember trees the UI creates (S0b posts to /api/trees). */
function trackUiTrees(page, who) {
  page.on('response', async (res) => {
    if (res.request().method() !== 'POST' || !/\/api\/trees\/?$/.test(new URL(res.url()).pathname) || res.status() !== 201) return;
    try {
      const j = await res.json();
      track(j.key, j.adminToken, who);
    } catch {
      /* ignore */
    }
  });
}

async function postEdits(key, edits, baseVersion = null) {
  return api('POST', `/api/trees/${key}/edits`, { baseVersion, edits });
}

/** Post edits and insist they all landed. Returns the new snapshot. */
async function seed(key, edits) {
  const r = await postEdits(key, edits);
  assert.equal(r.status, 200, `seed: ${r.status} ${r.text}`);
  assert.deepEqual(r.json.rejected, [], `seed rejected: ${JSON.stringify(r.json.rejected)}`);
  return r.json.snapshot;
}

/** GET the tree. On production the read can be up to a minute stale; `until` polls for a condition. */
async function getTree(key, until, timeout = SYNC_TIMEOUT) {
  const end = Date.now() + timeout;
  for (;;) {
    const r = await api('GET', `/api/trees/${key}`);
    if (r.status === 200 && (!until || until(r.json))) return r.json;
    if (Date.now() > end) {
      if (r.status !== 200) assert.fail(`GET tree: ${r.status} ${r.text}`);
      return r.json; // let the caller's assertion say what is wrong
    }
    await new Promise((res) => setTimeout(res, 2000));
  }
}

async function deleteTree(t) {
  const r = await api('DELETE', `/api/trees/${t.key}`, undefined, { authorization: `Bearer ${t.adminToken}` });
  const ok = r.status === 200 || r.status === 404;
  ledger({ event: ok ? 'deleted' : 'delete-failed', key: t.key, status: r.status });
  return r;
}

async function cleanupTrees() {
  while (created.length) {
    const t = created.pop();
    await deleteTree(t).catch((e) => ledger({ event: 'delete-failed', key: t.key, error: String(e) }));
  }
}

/** A person record for seeding. */
function person(fields) {
  return { id: uid(), familyId: null, calledName: null, gender: null, inMemory: false, spouseIds: [], ...fields };
}
const put = (p) => ({ op: 'putPerson', person: p });

// ---------------------------------------------------------------- UI

/** Locator helpers bound to one page; mirror scripts/beta-screenshots.js. */
function ui(page) {
  const vis = (loc) => loc.filter({ visible: true }).last();
  const T = 15_000;
  const h = {
    page,
    vis,
    async tap(name, role = 'button') {
      const el = vis(page.getByRole(role, { name, exact: true }));
      await el.waitFor({ state: 'visible', timeout: T });
      await el.click();
    },
    /** A person row: its label starts with the name (then the real name, "man" or "woman", "in memory", after commas) and a full stop. */
    personRow(name) {
      return vis(page.getByRole('button', { name: new RegExp(`^${escape(name)}(, [^.]+)?\\.`) }));
    },
    async tapPerson(name) {
      const el = h.personRow(name);
      await el.waitFor({ state: 'visible', timeout: T });
      await el.click();
    },
    async fill(label, value) {
      const el = vis(page.getByLabel(label, { exact: true }));
      await el.waitFor({ state: 'visible', timeout: T });
      await el.fill(value);
    },
    /** True once the locator is visible (waits up to `timeout`). */
    async shown(loc, timeout = 6000) {
      try {
        await vis(loc).waitFor({ state: 'visible', timeout });
        return true;
      } catch {
        return false;
      }
    },
    async see(text, timeout = 6000) {
      try {
        await vis(page.getByText(text)).waitFor({ state: 'visible', timeout });
        return true;
      } catch {
        return false;
      }
    },
    /** A screen's marker: text to see, or a function giving a locator (the person page's top-bar Edit). */
    async seeMarker(marker, timeout = 6000) {
      return typeof marker === 'function' ? h.shown(marker(page), timeout) : h.see(marker, timeout);
    },
    async expectText(text, timeout = T) {
      await vis(page.getByText(text)).waitFor({ state: 'visible', timeout }).catch(() => {
        throw new assert.AssertionError({ message: `expected to see ${text} on ${page.url()}` });
      });
    },
    /** Home (S1) itself, not the welcome page that shares its title: its "Add a family" is on Home only. */
    async expectHome(timeout = T) {
      await vis(page.getByRole('button', { name: 'Add a family', exact: true })).waitFor({ state: 'visible', timeout }).catch(() => {
        throw new assert.AssertionError({ message: `expected Home ("Add a family") on ${page.url()}` });
      });
    },
    /** A family page with people: its quiet foot row (there is no "Eldest first" header since story F). */
    async familyPage(timeout = T) {
      await vis(familyMarker(page)).waitFor({ state: 'visible', timeout }).catch(() => {
        throw new assert.AssertionError({ message: `expected a family page on ${page.url()}` });
      });
    },
    async expectNoText(text) {
      const n = await page.getByText(text).filter({ visible: true }).count();
      assert.equal(n, 0, `did not expect to see ${text} on ${page.url()}`);
    },
    async chooseMonth(field, month) {
      await vis(page.getByRole('button', { name: new RegExp(`^${field}: month`) })).click();
      await h.tap(month);
    },
    /**
     * Type a date in its sheet (age-dob option A; the Ormma day too, edit-and-sticky "mem" option B):
     * open it from its box ("Date of birth", "Ormma day"), type, then Done (`done: false` leaves the
     * sheet open, to see an error).
     */
    async birthday(d, m, y, field = 'Date of birth', { done = true } = {}) {
      await h.openDateSheet(field);
      if (d) await h.fill(`${field}: day`, d);
      if (m) await h.chooseMonth(field, m);
      if (y) await h.fill(`${field}: year (if known)`, y);
      if (done) {
        await h.tap('Done');
        await page.getByRole('button', { name: 'Done', exact: true }).filter({ visible: true }).first().waitFor({ state: 'hidden', timeout: T });
      }
    },
    /**
     * Open every folded married son's or daughter's line on the page (married-in partner 2A: their
     * husband or wife and children fold together under one row). The phone remembers each choice.
     */
    async openPartners() {
      for (let i = 0; i < 20; i++) {
        const shut = page.locator('[data-testid="fold-row"][aria-expanded="false"]').filter({ visible: true });
        if (!(await shut.count())) return;
        await shut.first().click();
        await page.waitForTimeout(50);
      }
    },
    /** Open the date-of-birth sheet from its box on the Add or Edit form (not the sheet's own Day, Month, Year). */
    async openDateSheet(field) {
      await vis(page.getByRole('button', { name: new RegExp(`^${field}: (?!day|month|year)`) })).click();
    },
    async openBirthSheet() {
      await vis(page.getByRole('button', { name: /^Date of birth: (?!day|month|year)/ })).click();
      await vis(page.getByRole('button', { name: 'Done', exact: true })).waitFor({ state: 'visible', timeout: T });
    },
    /** Their person page is open: its top-bar Edit is named for them ("Edit Joy's details"). The Edit form has that as its title, not a button. */
    async personPage(name, timeout = T) {
      await vis(page.getByRole('button', { name: `Edit ${name}'s details`, exact: true }))
        .waitFor({ state: 'visible', timeout })
        .catch(() => {
          throw new assert.AssertionError({ message: `expected ${name}'s page on ${page.url()}` });
        });
    },
    /** Remove now lives at the foot of the Edit form (RULES.md 2.4): open Edit, then tap Remove. */
    async openRemove(name) {
      await h.tap(`Edit ${name}'s details`);
      await h.tap(`Remove ${name} from the tree`);
    },
    /**
     * Open the add form for `personName`'s `rel` ("Son", "Wife"…) from their page: through the
     * group's own quiet add row when there is one (RULES.md 5.6; the child, brother-or-sister and
     * father-or-mother rows let Man or Woman decide), else through "Add a relative" and its sheet.
     * Every add row opens the find screen first (search first); "Add a new person" there opens
     * the form. With nobody else in the tree, the form opens straight away.
     */
    async openRelative(personName, rel) {
      const r = rel.toLowerCase();
      const row = (label) => vis(page.getByRole('button', { name: label, exact: true }));
      const general = row(`Add a relative of ${personName}`);
      await general.waitFor({ state: 'visible', timeout: T });
      const direct = { wife: `Add ${personName}'s wife`, husband: `Add ${personName}'s husband`, father: `Add ${personName}'s father`, mother: `Add ${personName}'s mother` }[r];
      if (direct && (await row(direct).isVisible().catch(() => false))) {
        await row(direct).click();
        return h.throughFind();
      }
      if ((r === 'wife' || r === 'husband') && (await row(`Add ${personName}'s husband or wife`).isVisible().catch(() => false))) {
        await row(`Add ${personName}'s husband or wife`).click();
        await h.tap(`${rel}. ${personName}'s ${r}`);
        return h.throughFind();
      }
      const generic = r === 'son' || r === 'daughter' ? `Add a child of ${personName}` : r === 'brother' || r === 'sister' ? `Add a brother or sister of ${personName}` : `Add ${personName}'s father or mother`;
      if (await row(generic).isVisible().catch(() => false)) {
        await row(generic).click();
        await h.throughFind();
        return h.tap(['son', 'brother', 'father'].includes(r) ? 'Man' : 'Woman', 'radio');
      }
      await general.click();
      await h.tap(`${rel}. ${personName}'s ${r}`);
      return h.throughFind();
    },
    /** On the find screen, "Add a new person" (the form opens); nothing to do when the form is already open. */
    async throughFind() {
      const add = vis(page.getByRole('button', { name: /^Add a new person as / }));
      const form = vis(page.getByLabel('Name', { exact: true }));
      await Promise.race([add.waitFor({ state: 'visible', timeout: T }), form.waitFor({ state: 'visible', timeout: T })]);
      if (await add.isVisible().catch(() => false)) {
        await add.click();
        await form.waitFor({ state: 'visible', timeout: T });
      }
    },
    /** Visible headings and person rows, in page order. */
    async outline() {
      return page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('[role=heading], [role=button][aria-label]')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !r.height) continue;
          let hidden = false;
          for (let n = el; n; n = n.parentElement) {
            const s = getComputedStyle(n);
            if (s.display === 'none' || s.visibility === 'hidden') hidden = true;
          }
          if (hidden) continue;
          // Ages keep a non-breaking space ("age 31"); compare with a plain one.
          const plain = (x) => x.replace(/\u00a0/g, ' ');
          // The top-bar brand is a picture with the name in aria-label ("Veedu"), so fall back to that.
          const heading = el.textContent.trim() || (el.getAttribute('aria-label') ?? '').trim();
          out.push(el.getAttribute('role') === 'heading' ? { h: plain(heading) } : { p: plain(el.getAttribute('aria-label')) });
        }
        return out;
      });
    },
    /** The text of the visible S7 status line, or ''. */
    async status() {
      return page.evaluate(() => {
        const els = [...document.querySelectorAll('[role=status]')].filter((e) => e.getBoundingClientRect().height > 0);
        return els.length ? els[els.length - 1].textContent.replace(/\u00a0/g, ' ').trim() : '';
      });
    },
    async waitStatus(re, timeout = T) {
      const end = Date.now() + timeout;
      let last = '';
      while (Date.now() < end) {
        last = await h.status();
        if (re.test(last)) return last;
        await page.waitForTimeout(100);
      }
      throw new assert.AssertionError({ message: `status line never matched ${re}; last was "${last}"` });
    },
    async shot(name) {
      await page.screenshot({ path: shotPath(name) });
      return shotPath(name);
    },
  };
  return h;
}

function escape(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Run a test body and keep a screenshot when it fails. */
function guard(getPage, name, fn) {
  return async (t) => {
    try {
      await fn(t);
    } catch (e) {
      const p = typeof getPage === 'function' ? getPage() : getPage;
      if (p && !p.isClosed()) await p.screenshot({ path: shotPath(`FAIL-${name}`) }).catch(() => undefined);
      throw e;
    }
  };
}

/** Elements that stick out past the right edge (sideways scroll), ignoring fixed overlays. */
async function sideways(page) {
  return page.evaluate(() => {
    const w = window.innerWidth;
    const bad = [];
    if (document.documentElement.scrollWidth > w + 1) bad.push(`document ${document.documentElement.scrollWidth}px`);
    for (const e of document.querySelectorAll('body *')) {
      const r = e.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.right > w + 1 && getComputedStyle(e).position !== 'fixed') {
        bad.push(`${e.tagName.toLowerCase()} "${(e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 30)}" right=${Math.round(r.right)}`);
      }
      const s = getComputedStyle(e);
      if ((s.overflowX === 'auto' || s.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1) bad.push(`scroller ${e.scrollWidth}>${e.clientWidth}`);
    }
    return bad.slice(0, 5);
  });
}

/** Controls shorter than 48px (47.5 for rounding). */
async function smallTargets(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('[role=button],[role=link],[role=tab],[role=radio],input')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        if (!r.width || !r.height) return false;
        // Links inside a sentence (inline text links) are exempt, as in WCAG 2.5.8.
        if (e.tagName === 'SPAN' && e.closest('[dir]') && e.parentElement?.tagName === 'DIV' && e.parentElement.textContent !== e.textContent) return false;
        return r.height < 47.5;
      })
      .map((e) => `${(e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 40)} (${Math.round(e.getBoundingClientRect().height)}px)`),
  );
}

/**
 * How a row's texts wrap on screen (QA of batch 1): for every person row button whose label starts
 * with `name`, its name, second line and extra line as the lines shown ("Thomas's daughter ·",
 * "age 31"; no-break spaces as spaces, soft hyphens left out), and `cut`: a line that ends inside a
 * word with no hyphen. Read from the characters' boxes, so it is what the eye sees.
 */
async function rowLines(page, name) {
  return page.evaluate((name) => {
    const lines = (el) => {
      const rows = [];
      let cut = false;
      let prev = null;
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        // Skip the visually hidden plain copy that screen readers read.
        const box = node.parentElement.getBoundingClientRect();
        if (box.width <= 1 && box.height <= 1) continue;
        for (let i = 0; i < node.textContent.length; i++) {
          const ch = node.textContent[i];
          const range = document.createRange();
          range.setStart(node, i);
          range.setEnd(node, i + 1);
          const r = [...range.getClientRects()].find((x) => x.width > 0 || ch === ' ');
          if (!r) {
            prev = { ch, top: prev?.top };
            continue;
          }
          const top = Math.round(r.top);
          if (!rows.length || (top > rows[rows.length - 1].top + 4 && ch !== ' ')) {
            if (rows.length && prev && /[\p{L}\p{N}]/u.test(prev.ch) && /[\p{L}\p{N}]/u.test(ch)) cut = true;
            rows.push({ top, text: '' });
          }
          rows[rows.length - 1].text += ch;
          prev = { ch, top };
        }
      }
      return { lines: rows.map((x) => x.text.replace(/\u00ad/g, '').replace(/\u00a0/g, ' ').trim()).filter(Boolean), cut };
    };
    return [...document.querySelectorAll('[role=button]')]
      .filter((b) => (b.getAttribute('aria-label') || '').startsWith(name) && b.getBoundingClientRect().height > 0)
      .map((b) => {
        const texts = [...b.querySelectorAll('div[dir]')].filter((d) => !d.querySelector('div[dir]') && !/^In memory$/.test(d.textContent));
        const [nameEl, lineEl, extraEl] = texts;
        return { name: nameEl && lines(nameEl), line: lineEl && lines(lineEl), extra: extraEl && lines(extraEl) };
      });
  }, name);
}

/**
 * Your families (step 1): the sample tree. Parambil is the tree's family; Elsa was born in the Gomez
 * family and married Joseph; Rosa (born in the Thomas family, not in the tree) married George; Tom is
 * Elsa's son; Annie is Rosa's daughter; Mary is in memory. `more`: edits, or a function of the two
 * family ids giving edits. Returns ids and the two families.
 */
async function yourFamiliesTree(who, more = []) {
  const tree = await createTree('Parambil', who);
  const P = tree.familyId;
  const G = uid();
  await seed(tree.key, [
    { op: 'putFamily', family: { id: G, name: 'Gomez' } },
    put(person({ id: 'paul', calledName: 'Paul Parambil', gender: 'm', familyId: P, birthDate: '1934' })),
    put(person({ id: 'joseph', calledName: 'Joseph', gender: 'm', familyId: P, fatherId: 'paul', birthDate: '1965', spouseIds: ['elsa'] })),
    put(person({ id: 'elsa', calledName: 'Elsa', gender: 'f', familyId: G, birthDate: '1968', spouseIds: ['joseph'] })),
    put(person({ id: 'tom', calledName: 'Tom', gender: 'm', familyId: P, fatherId: 'joseph', motherId: 'elsa', birthDate: '1996' })),
    put(person({ id: 'george', calledName: 'George', gender: 'm', familyId: P, fatherId: 'paul', birthDate: '1969', spouseIds: ['rosa'] })),
    put(person({ id: 'rosa', calledName: 'Rosa', gender: 'f', familyId: null, birthDate: '1972', spouseIds: ['george'] })),
    put(person({ id: 'annie', calledName: 'Annie', gender: 'f', familyId: P, fatherId: 'george', motherId: 'rosa', birthDate: '2000' })),
    put(person({ id: 'mary', calledName: 'Mary', gender: 'f', familyId: G, inMemory: true, birthDate: '1940' })),
    ...(typeof more === 'function' ? more({ P, G }) : more),
  ]);
  return { ...tree, P, G };
}

/** What this phone keeps about who is looking at a tree (`veedu.me.<key>`), set before any page of the context loads (kept once set). */
async function seedMe(context, key, me) {
  await context.addInitScript(
    ({ k, v }) => {
      if (!localStorage.getItem(`seeded:${k}`)) {
        localStorage.setItem(k, v);
        localStorage.setItem(`seeded:${k}`, "1");
      }
    },
    { k: `veedu.me.${key}`, v: JSON.stringify({ id: null, asked: false, last: null, ...me }) },
  );
}

/** What this phone keeps about who is looking at a tree, or null. */
async function readMe(page, key) {
  return page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), `veedu.me.${key}`);
}

/**
 * Open the tree's Home on a phone that has not been asked who it is: through the welcome or "Which
 * one is you?" ("Not now"), then the Families tab (your-families step 1: opening a tree lands on a
 * family page). For suites that start on Home.
 */
async function openHome(page, key, query = '') {
  await page.goto(`${BASE}/t/${key}${query}`);
  const u = ui(page);
  const welcome = page.getByRole('button', { name: /^Open the .+ tree$/ }).filter({ visible: true });
  const notNow = page.getByRole('button', { name: 'Not now', exact: true }).filter({ visible: true });
  const home = page.getByRole('button', { name: 'Add a family', exact: true }).filter({ visible: true });
  const families = page.getByRole('tab', { name: 'Families', exact: true }).filter({ visible: true });
  for (let i = 0; i < 4; i++) {
    await Promise.race([welcome.first().waitFor(), notNow.first().waitFor(), home.first().waitFor(), families.first().waitFor()].map((p) => p.catch(() => undefined)));
    if (await home.count()) return;
    if (await welcome.count()) await welcome.first().click();
    else if (await notNow.count()) await notNow.first().click();
    else if (await families.count()) await families.first().click();
    await page.waitForTimeout(150);
  }
  await u.vis(page.getByRole('button', { name: 'Add a family', exact: true })).waitFor({ timeout: 15_000 });
}

/** A family page's marker for route sweeps: its quiet foot row "Add someone to this family". */
const familyMarker = Object.assign((page) => page.getByRole('button', { name: 'Add someone to this family', exact: true }), { toString: () => 'Add someone to this family (a family page)' });
/** Home's marker for route sweeps: "Add a family", which the welcome page (same title) does not have. */
const homeMarker = Object.assign((page) => page.getByRole('button', { name: 'Add a family', exact: true }), { toString: () => 'Add a family (Home only)' });
/** The welcome page's marker: its one black button. */
const welcomeMarker = (family) => Object.assign((page) => page.getByRole('button', { name: `Open the ${family} tree`, exact: true }), { toString: () => `Open the ${family} tree (welcome)` });

/** The person page's marker for route sweeps: its top-bar Edit, named for them. */
const personMarker = (name) => Object.assign((page) => page.getByRole('button', { name: `Edit ${name}'s details`, exact: true }), { toString: () => `Edit ${name}'s details (top bar)` });

module.exports = {
  personMarker,
  homeMarker,
  welcomeMarker,
  yourFamiliesTree,
  familyMarker,
  seedMe,
  readMe,
  openHome,
  BASE,
  LIVE,
  ARTIFACTS,
  SYNC_TIMEOUT,
  devices,
  uid,
  launch,
  phone,
  watch,
  api,
  createTree,
  track,
  trackUiTrees,
  postEdits,
  seed,
  getTree,
  deleteTree,
  cleanupTrees,
  person,
  put,
  ui,
  guard,
  shotPath,
  sideways,
  smallTargets,
  rowLines,
};

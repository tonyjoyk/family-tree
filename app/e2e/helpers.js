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
const runTag = LIVE ? 'live' : 'local';
const shotPath = (name) => path.join(ARTIFACTS, `${runTag}-${name.replace(/[^a-z0-9-]+/gi, '-').toLowerCase()}.png`);

function launch() {
  const proxy = LIVE && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1,localhost' } : undefined;
  return chromium.launch({ proxy });
}

/** A phone-size context (375 x 812 unless told otherwise). */
async function phone(browser, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, ...opts });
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
    /** A person row: its label starts with the name and a full stop. */
    personRow(name) {
      return vis(page.getByRole('button', { name: new RegExp(`^${escape(name)}\\.`) }));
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
    async expectNoText(text) {
      const n = await page.getByText(text).filter({ visible: true }).count();
      assert.equal(n, 0, `did not expect to see ${text} on ${page.url()}`);
    },
    async chooseMonth(field, month) {
      await vis(page.getByRole('button', { name: new RegExp(`^${field}: month`) })).click();
      await h.tap(month);
    },
    async birthday(d, m, y, field = 'Birthday') {
      if (d) await h.fill(`${field}: day`, d);
      if (m) await h.chooseMonth(field, m);
      if (y) await h.fill(`${field}: year`, y);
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
     * Open the add form for `personName`'s `rel` ("Son", "Wife"…) from their page. With no relatives
     * the page has "Add a relative" and its sheet; otherwise each group has its own add row
     * (RULES.md 5.6), and the son-or-daughter, brother-or-sister and father-or-mother rows let
     * Man or Woman decide.
     */
    async openRelative(personName, rel) {
      const r = rel.toLowerCase();
      const row = (label) => vis(page.getByRole('button', { name: new RegExp(`^${escape(label)}(\\.|$)`) }));
      const general = vis(page.getByRole('button', { name: `Add a relative to ${personName}`, exact: true }));
      // Wait for the page's add rows first: any of them, so the check below is not a race.
      const anyAdd = new RegExp(`^Add (a relative to |a son or daughter of |a brother or sister of )?${escape(personName)}\\b`);
      await vis(page.getByRole('button', { name: anyAdd })).waitFor({ state: 'visible', timeout: T });
      if (await general.isVisible().catch(() => false)) {
        await general.click();
        return h.tap(`${rel}. ${personName}'s ${r}`);
      }
      const direct = { wife: `Add ${personName}'s wife`, husband: `Add ${personName}'s husband`, father: `Add ${personName}'s father`, mother: `Add ${personName}'s mother` }[r];
      if (direct && (await h.shown(row(direct), 3000))) return row(direct).click();
      if (r === 'wife' || r === 'husband') {
        await row(`Add ${personName}'s husband or wife`).click();
        return h.tap(`${rel}. ${personName}'s ${r}`);
      }
      const generic = r === 'son' || r === 'daughter' ? `Add a son or daughter of ${personName}` : r === 'brother' || r === 'sister' ? `Add a brother or sister of ${personName}` : `Add ${personName}'s father or mother`;
      await row(generic).waitFor({ state: 'visible', timeout: T });
      await row(generic).click();
      await h.tap(['son', 'brother', 'father'].includes(r) ? 'Man' : 'Woman', 'radio');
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
          out.push(el.getAttribute('role') === 'heading' ? { h: el.textContent.trim() } : { p: el.getAttribute('aria-label') });
        }
        return out;
      });
    },
    /** The text of the visible S7 status line, or ''. */
    async status() {
      return page.evaluate(() => {
        const els = [...document.querySelectorAll('[role=status]')].filter((e) => e.getBoundingClientRect().height > 0);
        return els.length ? els[els.length - 1].textContent.trim() : '';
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

/** The person page's marker for route sweeps: its top-bar Edit, named for them. */
const personMarker = (name) => Object.assign((page) => page.getByRole('button', { name: `Edit ${name}'s details`, exact: true }), { toString: () => `Edit ${name}'s details (top bar)` });

module.exports = {
  personMarker,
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
};

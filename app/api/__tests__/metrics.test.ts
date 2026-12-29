import { createHmac } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { type BackupStorage, type Entry, type Manifest, runBackup } from '../_lib/backup';
import { mintKey, photoDir } from '../_lib/keys';
import { checkEvents, EVENT_NAMES, fileStorage, ingest, newIngestState, privateStorageFromEnv, type PrivateStorage, statsAuthorized, treeNumber } from '../_lib/metrics';
import { median, type StatsFile, sumEvents, treeRow } from '../_lib/rollup';
import { buildStats, fixList, flowsOf, statsRequest, weekly, weekOf } from '../_lib/stats';

const SECRET = 'test-tree-key-secret-0123456789';
const KEY = mintKey(SECRET);
const NOW = new Date('2026-12-29T10:15:00Z');

/** The backup bucket as a map, listed one folder at a time like Supabase. Live side optional. */
function mapStorage(live = new Map<string, string>()) {
  const backup = new Map<string, string>();
  const writes: string[] = [];
  const list = (m: Map<string, string>, prefix: string): Entry[] => {
    const p = prefix ? `${prefix}/` : '';
    const seen = new Map<string, boolean>();
    for (const k of m.keys()) {
      if (!k.startsWith(p)) continue;
      const rest = k.slice(p.length);
      const i = rest.indexOf('/');
      seen.set(i < 0 ? rest : rest.slice(0, i), i >= 0);
    }
    return [...seen].map(([name, folder]) => ({ name, folder })).sort((a, b) => (a.name < b.name ? -1 : 1));
  };
  const s: BackupStorage = {
    ensurePrivateBucket: async () => undefined,
    listLive: async (p) => list(live, p),
    readLive: async (p) => live.get(p) ?? null,
    listBackup: async (p) => list(backup, p),
    readBackup: async (p) => backup.get(p) ?? null,
    async writeBackup(p, body) {
      writes.push(p);
      backup.set(p, body);
    },
    async deleteBackup(paths) {
      for (const p of paths) backup.delete(p);
    },
  };
  return { s, backup, live, writes };
}

/** A live bucket with one tree, so a backup run is complete. */
function seedLive() {
  const live = new Map<string, string>();
  live.set(`trees/${KEY}/s/1.json`, JSON.stringify({ tree: { key: KEY, name: 'Parambil', createdAt: '2026-12-01T00:00:00Z' }, version: 1, families: [], people: [], deleted: {}, stats: { month: '2026-12', writes: 1 } }));
  return live;
}

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://x.test/api/m', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'text/plain', ...headers } });

describe('the allow-list', () => {
  it('takes the 21 names with whole counts, phone.back, and a real tree key on its own', () => {
    expect(EVENT_NAMES).toHaveLength(21);
    expect(checkEvents({ c: { add_saved: 2, share_copy: 1 } }, SECRET)).toEqual({ ok: true, c: { add_saved: 2, share_copy: 1 } });
    expect(checkEvents({ c: { add_saved: 1 }, phone: { back: true } }, SECRET)).toMatchObject({ ok: true, back: true });
    expect(checkEvents({ phone: { back: true } }, SECRET)).toMatchObject({ ok: true, back: true });
    expect(checkEvents({ opened: KEY }, SECRET)).toMatchObject({ ok: true, key: KEY });
  });

  it('a tree opened goes in a call of its own: never with counts or the phone note', () => {
    for (const b of [{ c: { add_saved: 1 }, opened: KEY }, { phone: { back: false }, opened: KEY }, { c: {}, opened: KEY }]) expect(checkEvents(b, SECRET).ok, JSON.stringify(b)).toBe(false);
  });

  it('clamps an implausible count to 50 instead of trusting it', () => {
    expect(checkEvents({ c: { save_failed: 51 } }, SECRET)).toEqual({ ok: true, c: { save_failed: 50 } });
    expect(checkEvents({ c: { save_failed: 1_000_000 } }, SECRET)).toEqual({ ok: true, c: { save_failed: 50 } });
  });

  it('refuses unknown names, extra fields, bad counts and anything typed', () => {
    const bad: unknown[] = [
      { c: { add_saved: 1, tree_created: 1 } },
      { c: { add_saved: 1 }, name: 'Tom Parambil' },
      { c: { add_saved: 1 }, person: 'p1' },
      { c: { add_saved: 0 } },
      { c: { add_saved: -1 } },
      { c: { add_saved: Number.MAX_SAFE_INTEGER + 2 } },
      { c: { add_saved: 1.5 } },
      { c: { add_saved: '1' } },
      { c: { add_saved: 1, __proto__: { x: 1 } } },
      { phone: { back: 'yes' } },
      { phone: { back: true, id: 'abc' } },
      { opened: 'not-a-key' },
      { opened: mintKey('another-secret-0123456789') },
      { c: [1] },
      { c: {} },
      [],
      null,
      'add_saved',
    ];
    for (const b of bad) expect(checkEvents(b, SECRET).ok, JSON.stringify(b)).toBe(false);
  });

  it('answers 400 for anything outside the list and stores nothing', async () => {
    const { s, writes } = mapStorage();
    for (const b of [{ c: { hello: 1 } }, { c: { add_saved: 1 }, q: 'Parambil' }, 'not json']) {
      const res = await ingest(post(b), { storage: s, secret: SECRET, now: () => NOW, state: newIngestState() });
      expect(res.status).toBe(400);
    }
    expect(writes).toEqual([]);
  });

  it('refuses a body over 1 KB', async () => {
    const { s, writes } = mapStorage();
    const res = await ingest(post(`{"c":{"add_saved":1},"x":"${'a'.repeat(1100)}"}`), { storage: s, secret: SECRET, now: () => NOW, state: newIngestState() });
    expect(res.status).toBe(413);
    expect(writes).toEqual([]);
  });
});

describe('what is stored', () => {
  it('one small file per call under events/<UTC day>/<uuid>.json: counts and back, or a tree number alone', async () => {
    const { s, backup } = mapStorage();
    const headers = { 'x-forwarded-for': '203.0.113.9', 'user-agent': 'Mozilla/5.0 TestPhone' };
    const deps = { storage: s, secret: SECRET, now: () => NOW, state: newIngestState() };
    expect((await ingest(post({ c: { add_saved: 3 }, phone: { back: false } }, headers), deps)).status).toBe(204);
    expect((await ingest(post({ opened: KEY }, headers), deps)).status).toBe(204);
    const files = [...backup];
    for (const [path] of files) expect(path).toMatch(/^events\/2026-12-29\/[0-9a-f-]{36}\.json$/);
    expect(files.map(([, b]) => JSON.parse(b))).toEqual([{ c: { add_saved: 3 }, phone: { back: false } }, { tree: treeNumber(SECRET, KEY) }]);
    for (const [, body] of files) for (const never of [KEY, '203.0.113', 'Mozilla', 'TestPhone', '10:15', 'T10']) expect(body).not.toContain(never);
  });

  it('no stored record holds a time of day or ties a tree to a visit', async () => {
    const { s, backup } = mapStorage(seedLive());
    const deps = { storage: s, secret: SECRET, now: () => NOW, state: newIngestState() };
    // A visit: its counts, its phone note, and the trees it opened, as the phone sends them.
    await ingest(post({ c: { join_wrongcode: 3, who_notnow: 1 }, phone: { back: false } }), deps);
    await ingest(post({ opened: KEY }), deps);
    await ingest(post({ opened: mintKey(SECRET) }), deps);
    for (const [path, body] of backup) {
      const f = JSON.parse(body);
      // A tree number is always alone: nothing in its file says what was done or by which phone.
      if ('tree' in f) expect(Object.keys(f)).toEqual(['tree']);
      else expect(Object.keys(f).every((k) => k === 'c' || k === 'phone')).toBe(true);
      expect(`${path} ${body}`).not.toMatch(/\d{1,2}:\d{2}|T\d{2}|"(at|time|ts|when|created)"/);
    }
    // The nightly summary keeps day totals only, and the raw files go once it is written.
    await runBackup(s, { now: new Date('2026-12-30T21:30:00Z'), metricsSecret: SECRET });
    expect([...backup.keys()].filter((k) => k.startsWith('events/'))).toEqual([]);
    const stats = backup.get('stats/2026-12-30.json')!;
    expect(stats).not.toMatch(/\d{1,2}:\d{2}|T\d{2}/);
    expect(Object.keys(JSON.parse(stats)).sort()).toEqual(['backupComplete', 'capped', 'changed', 'day', 'events', 'eventsDay', 'growth', 'opened', 'peopleTouched', 'phones', 'v']);
  });

  it('the tree number is 12 characters, steady, its own label, and not the key or any part of it', () => {
    const n = treeNumber(SECRET, KEY);
    expect(n).toMatch(/^[A-Za-z0-9_-]{12}$/);
    expect(treeNumber(SECRET, KEY)).toBe(n);
    expect(n).toBe(createHmac('sha256', SECRET).update(`metrics-tree:${KEY}`).digest('base64url').slice(0, 12));
    expect(KEY).not.toContain(n.slice(0, 6));
    expect(photoDir(SECRET, KEY).startsWith(n)).toBe(false);
    // Without the secret it can't be matched to a key: another secret gives another number.
    expect(treeNumber('some-other-secret-0123456', KEY)).not.toBe(n);
    expect(treeNumber(SECRET, mintKey(SECRET))).not.toBe(n);
  });

  it('limits calls per address (in memory) and files per day', async () => {
    const { s } = mapStorage();
    const state = newIngestState();
    let last = 0;
    // Many phones share one carrier address: 600 calls in 10 minutes pass, the next waits.
    for (let i = 0; i < 601; i++) last = (await ingest(post({ c: { share_open: 1 } }, { 'x-forwarded-for': '198.51.100.1' }), { storage: s, secret: SECRET, now: () => NOW, state })).status;
    expect(last).toBe(429);
    const full = newIngestState();
    full.daily.set('2026-12-29', 2000);
    expect((await ingest(post({ c: { share_open: 1 } }), { storage: s, secret: SECRET, now: () => NOW, state: full })).status).toBe(429);
  });

  it('the day cap holds across instances: the stored count is read again every 100 writes', async () => {
    const { s, backup } = mapStorage();
    for (let i = 0; i < 2000; i++) backup.set(`events/2026-12-29/f${i}.json`, '{"c":{"share_open":1}}');
    // This instance last counted 1,900 (others wrote since): at the 100th write it counts again and stops.
    const stale = newIngestState();
    stale.daily.set('2026-12-29', 1900);
    expect((await ingest(post({ c: { share_open: 1 } }), { storage: s, secret: SECRET, now: () => NOW, state: stale })).status).toBe(429);
  });

  it('never writes when the bucket check fails (a public bucket)', async () => {
    const { s, writes } = mapStorage();
    s.ensurePrivateBucket = async () => {
      throw new Error('backup bucket is public; refusing to write');
    };
    const res = await ingest(post({ c: { share_open: 1 } }), { storage: s, secret: SECRET, now: () => NOW, state: newIngestState() });
    expect(res.status).toBe(503);
    expect(writes).toEqual([]);
  });
});

describe('events go only to the private bucket', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('on Supabase: checks the backup bucket is private, then writes only there, never to the live bucket', async () => {
    const calls: string[] = [];
    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      calls.push(`${(init.method ?? 'GET').toUpperCase()} ${url}`);
      if (url.endsWith('/bucket/veedu-backups')) return new Response(JSON.stringify({ public: false }), { status: 200 });
      if (url.includes('/object/list/veedu-backups')) return new Response('[]', { status: 200 });
      return new Response('{}', { status: 200 });
    });
    const storage = privateStorageFromEnv({ STORE_BACKEND: 'supabase', SUPABASE_URL: 'https://ref.supabase.co', SUPABASE_SERVICE_KEY: 'sb_secret_test' });
    const res = await ingest(post({ c: { join_open: 1 } }), { storage, secret: SECRET, now: () => NOW, state: newIngestState() });
    expect(res.status).toBe(204);
    expect(calls.some((c) => /\/veedu\//.test(c) || /\/object\/veedu\b(?!-)/.test(c))).toBe(false);
    expect(calls.filter((c) => c.startsWith('POST') && c.includes('/object/veedu-backups/events/2026-12-29/'))).toHaveLength(1);
  });

  it('no storage when the backup bucket would be the live bucket, or nothing is set up', () => {
    expect(privateStorageFromEnv({ STORE_BACKEND: 'supabase', SUPABASE_URL: 'https://ref.supabase.co', SUPABASE_SERVICE_KEY: 'k', BACKUP_BUCKET: 'veedu' })).toBeNull();
    expect(privateStorageFromEnv({})).toBeNull();
    expect(privateStorageFromEnv({ TREE_STORE: 'files' })).toBeNull();
  });

  it('locally: a private folder (METRICS_DIR), never inside the served tree data', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'veedu-metrics-'));
    const storage = privateStorageFromEnv({ TREE_STORE: 'files', METRICS_DIR: dir });
    expect((await ingest(post({ c: { who_shown: 1 } }), { storage, secret: SECRET, now: () => NOW, state: newIngestState() })).status).toBe(204);
    const [file] = readdirSync(join(dir, 'events', '2026-12-29'));
    expect(JSON.parse(readFileSync(join(dir, 'events', '2026-12-29', file), 'utf8'))).toEqual({ c: { who_shown: 1 } });
    await expect(fileStorage(dir).writeBackup('../escape.json', '{}')).rejects.toThrow();
  });
});

// ---------------------------------------------------------------- the roll-up

const person = (id: string, familyId: string | null, updatedAt: string, extra: Record<string, unknown> = {}) => ({ id, familyId, calledName: `Sample ${id}`, updatedAt, spouseIds: [], inMemory: false, ...extra });
function sampleTree(key: string, created: string, people: ReturnType<typeof person>[], families: { id: string; updatedAt: string }[], more: Record<string, unknown> = {}) {
  return JSON.stringify({ schemaVersion: 1, tree: { key, name: 'Parambil', createdAt: created }, version: 3, families: families.map((f) => ({ ...f, name: 'Parambil' })), people, deleted: {}, stats: { month: '2026-12', writes: 10 }, ...more });
}

describe('roll-up', () => {
  const RUN = new Date('2026-12-29T21:30:00Z');
  const kA = mintKey(SECRET);
  const kB = mintKey(SECRET);
  function seed() {
    const live = new Map<string, string>();
    live.set(
      `trees/${kA}/s/3.json`,
      sampleTree(
        kA,
        '2026-12-01T08:00:00Z',
        [person('a1', 'f1', '2026-12-28T09:00:00Z'), person('a2', 'f1', '2026-12-28T10:00:00Z'), person('a3', 'f1', '2026-11-01T00:00:00Z'), person('a4', 'f2', '2026-11-01T00:00:00Z'), person('ph', 'f2', '2026-12-28T00:00:00Z', { isPlaceholder: true, calledName: null })],
        [
          { id: 'f1', updatedAt: '2026-11-01T00:00:00Z' },
          { id: 'f2', updatedAt: '2026-11-01T00:00:00Z' },
        ],
        { code: '48213', startedBy: 'Tom', stats: { month: '2026-12', writes: 1250 } },
      ),
    );
    live.set(`trees/${kB}/s/1.json`, sampleTree(kB, '2026-12-28T12:00:00Z', [person('b1', 'g1', '2026-12-28T12:00:00Z')], [{ id: 'g1', updatedAt: '2026-12-28T12:00:00Z' }]));
    live.set('keepers/k1.json', '{"v":1}');
    const st = mapStorage(live);
    // Yesterday's event files, from three phones; each tree opened in a file of its own.
    st.backup.set('events/2026-12-28/1.json', JSON.stringify({ c: { add_find_open: 3, add_saved: 2 }, phone: { back: true } }));
    st.backup.set('events/2026-12-28/1t.json', JSON.stringify({ tree: treeNumber(SECRET, kA) }));
    st.backup.set('events/2026-12-28/2.json', JSON.stringify({ c: { add_find_open: 1, add_linked: 1 }, phone: { back: false } }));
    st.backup.set('events/2026-12-28/2t.json', JSON.stringify({ tree: treeNumber(SECRET, kA) }));
    st.backup.set('events/2026-12-28/3.json', JSON.stringify({ c: { share_open: 1, share_whatsapp: 1, bogus: 9 } }));
    st.backup.set('events/2026-12-28/3t.json', JSON.stringify({ tree: treeNumber(SECRET, kB) }));
    // Today's: not rolled up yet (the day is not over).
    st.backup.set('events/2026-12-29/4.json', JSON.stringify({ c: { add_saved: 5 } }));
    // An older day that was never summed (a missed run), and an old stats file (over 13 months).
    st.backup.set('events/2026-12-10/5.json', JSON.stringify({ c: { join_open: 1 } }));
    st.backup.set('stats/2025-11-01.json', '{}');
    st.backup.set('stats/2026-06-01.json', '{}');
    return st;
  }

  it('counts growth from the tree files and the day\'s events, by tree number only', async () => {
    const st = seed();
    const man: Manifest = await runBackup(st.s, { now: RUN, metricsSecret: SECRET });
    expect(man.complete).toBe(true);
    expect(man.metrics?.ok).toBe(true);
    const stats = JSON.parse(st.backup.get('stats/2026-12-29.json')!) as StatsFile;
    expect(stats.growth).toEqual({
      trees: 2,
      newTrees: 1,
      families: 3,
      people: 5,
      perFamilyAverage: 1.7,
      perFamilyMiddle: 1,
      perFamilyLargest: 3,
      nearLimit: 1,
      withStarter: 1,
      withCode: 1,
    });
    expect(stats.eventsDay).toBe('2026-12-28');
    expect(stats.changed).toEqual([treeNumber(SECRET, kA), treeNumber(SECRET, kB)].sort());
    expect(stats.peopleTouched).toBe(3);
    expect(stats.events).toEqual({ add_find_open: 4, add_saved: 2, add_linked: 1, share_open: 1, share_whatsapp: 1 });
    expect(stats.phones).toEqual({ active: 2, back: 1 });
    expect(stats.opened).toEqual({ [treeNumber(SECRET, kA)]: 2, [treeNumber(SECRET, kB)]: 1 });
    // Rows by tree number, kept beside the day's copies; no keys or names in either file.
    const rows = st.backup.get('2026-12-29/tree-stats.json')!;
    for (const body of [rows, JSON.stringify(stats)]) {
      for (const never of [kA, kB, 'Parambil', 'Sample', 'Tom', '48213']) expect(body).not.toContain(never);
    }
    expect(stats.capped).toBe(false);
    // Yesterday's raw files go once the summary is written; today's stay for tomorrow.
    expect([...st.backup.keys()].filter((k) => k.startsWith('events/2026-12-28/'))).toEqual([]);
    expect(st.backup.has('events/2026-12-29/4.json')).toBe(true);
  });

  it('a day whose summary is not written keeps its raw files until it is', async () => {
    const st = seed();
    const write = st.s.writeBackup;
    st.s.writeBackup = async (p, body) => (p.startsWith('stats/') ? Promise.reject(new Error('write failed: 500')) : write(p, body));
    const man = await runBackup(st.s, { now: RUN, metricsSecret: SECRET });
    expect(man.metrics?.ok).toBe(false);
    expect(st.backup.has('events/2026-12-28/1.json')).toBe(true);
    // The next night it succeeds: summed then, and the files go.
    st.s.writeBackup = write;
    const next = await runBackup(st.s, { now: new Date('2026-12-30T21:30:00Z'), metricsSecret: SECRET });
    expect(next.metrics?.ok).toBe(true);
    expect(JSON.parse(st.backup.get('stats/2026-12-29.json')!)).toMatchObject({ eventsDay: '2026-12-28', events: { add_find_open: 4 } });
    expect([...st.backup.keys()].filter((k) => k.startsWith('events/2026-12-28/'))).toEqual([]);
  });

  it('a day that reached the file cap is marked capped, from the stored count (any instance)', async () => {
    const st = seed();
    for (let i = 0; i < 2000; i++) st.backup.set(`events/2026-12-28/x${i}.json`, '{"c":{"share_open":1}}');
    await runBackup(st.s, { now: RUN, metricsSecret: SECRET });
    expect(JSON.parse(st.backup.get('stats/2026-12-29.json')!)).toMatchObject({ capped: true });
  });

  it('no event name counts more than 500 a day: held to 500, and the day is marked capped', async () => {
    const st = seed();
    for (let i = 0; i < 12; i++) st.backup.set(`events/2026-12-28/s${i}.json`, '{"c":{"save_failed":50}}');
    await runBackup(st.s, { now: RUN, metricsSecret: SECRET });
    expect(JSON.parse(st.backup.get('stats/2026-12-29.json')!)).toMatchObject({ capped: true, events: { save_failed: 500 } });
  });

  it('raw files of a day that can\'t be summed in time go after 7 days anyway', async () => {
    const st = seed();
    st.backup.set('events/2026-12-01/old.json', '{"c":{"join_open":1}}');
    st.backup.set('events/2026-12-26/new.json', '{"c":{"join_open":1}}');
    // Out of time once yesterday is summed: the filling-in can't run.
    let calls = 0;
    const man = await runBackup(st.s, { now: RUN, metricsSecret: SECRET, clock: () => (st.backup.has('stats/2026-12-29.json') ? 1_000_000 + calls++ : 0) });
    expect(man.metrics?.ok).toBe(false);
    expect(st.backup.has('events/2026-12-01/old.json')).toBe(false);
    expect(st.backup.has('events/2026-12-10/5.json')).toBe(false);
    // Within 7 days: kept, to be summed next time.
    expect(st.backup.has('events/2026-12-26/new.json')).toBe(true);
  });

  it('a count over 50 in a stored file is held to 50', () => {
    expect(sumEvents([{ c: { save_failed: 5000 } as Record<string, number> }]).events).toEqual({ save_failed: 50 });
  });

  it('a second run the same day keeps the rows of trees it skips', async () => {
    const st = seed();
    await runBackup(st.s, { now: RUN, metricsSecret: SECRET });
    const first = st.backup.get('stats/2026-12-29.json');
    const again = await runBackup(st.s, { now: new Date('2026-12-29T22:00:00Z'), metricsSecret: SECRET });
    expect(again.trees.copied).toBe(0);
    expect(again.metrics?.ok).toBe(true);
    expect(st.backup.get('stats/2026-12-29.json')).toBe(first);
  });

  it('retention: raw files only until their day is summed (an old missed day too); stats 13 months', async () => {
    const st = seed();
    const man = await runBackup(st.s, { now: RUN, metricsSecret: SECRET });
    expect(JSON.parse(st.backup.get('stats/2026-12-11.json')!)).toMatchObject({ eventsDay: '2026-12-10', growth: null, events: { join_open: 1 } });
    expect([...st.backup.keys()].filter((k) => k.startsWith('events/') && !k.startsWith('events/2026-12-29/'))).toEqual([]);
    expect(st.backup.has('stats/2025-11-01.json')).toBe(false);
    expect(st.backup.has('stats/2026-06-01.json')).toBe(true);
    expect(man.metrics).toMatchObject({ deletedEventDays: 2, deletedStats: 1 });
  });

  it('fills in a missed day from the raw files still kept', async () => {
    const st = seed();
    st.backup.set('events/2026-12-26/9.json', JSON.stringify({ c: { join_open: 2 } }));
    const man = await runBackup(st.s, { now: RUN, metricsSecret: SECRET });
    expect(man.metrics?.statsWritten).toContain('2026-12-27');
    expect(JSON.parse(st.backup.get('stats/2026-12-27.json')!)).toMatchObject({ eventsDay: '2026-12-26', growth: null, events: { join_open: 2 } });
  });

  it('keeps the backup\'s safety rules: never writes to the live bucket; no roll-up after an incomplete run', async () => {
    const st = seed();
    const liveBefore = new Map(st.live);
    st.s.readLive = async (p) => (p.includes(kB) ? Promise.reject(new Error('read failed: 500')) : (st.live.get(p) ?? null));
    const man = await runBackup(st.s, { now: RUN, metricsSecret: SECRET });
    expect(man.complete).toBe(false);
    expect(man.metrics?.ok).toBe(false);
    expect(st.backup.has('stats/2026-12-29.json')).toBe(false);
    expect(st.live).toEqual(liveBefore);
    expect(st.writes.every((p) => !p.startsWith('trees/'))).toBe(true);
  });

  it('the row of one tree: placeholders are not people; median of family sizes', () => {
    const row = treeRow(sampleTree(kA, '2026-12-01T00:00:00Z', [person('x', 'f', '2026-12-28T01:00:00Z'), person('y', null, '2026-01-01T00:00:00Z'), person('z', 'f', '2026-12-28T01:00:00Z', { placeholder: true })], [{ id: 'f', updatedAt: '2026-01-01T00:00:00Z' }]), kA, SECRET, '2026-12-28', '2026-12');
    expect(row).toMatchObject({ people: 2, families: 1, sizes: [1], touched: 1, changed: true, writes: 10, created: '2026-12-01' });
    expect(median([1, 9, 3, 4])).toBe(3.5);
    expect(sumEvents([{ c: { add_saved: 1 } }, { c: { add_saved: 2 }, phone: { back: true } }])).toEqual({ events: { add_saved: 3 }, phones: { active: 1, back: 1 }, opened: {} });
  });
});

// ---------------------------------------------------------------- GET /api/stats

describe('stats auth', () => {
  const S = 'a-stats-secret-of-at-least-32-chars!!';
  const get = (headers: Record<string, string> = {}, q = '') => new Request(`https://x.test/api/stats${q}`, { headers });
  const store = (): PrivateStorage => mapStorage().s;

  it('header only: exactly Bearer <STATS_SECRET>', async () => {
    expect(statsAuthorized(`Bearer ${S}`, S)).toBe(true);
    expect(statsAuthorized(`Bearer ${S}x`, S)).toBe(false);
    expect(statsAuthorized(`bearer ${S}`, S)).toBe(false);
    expect(statsAuthorized(S, S)).toBe(false);
    expect(statsAuthorized(null, S)).toBe(false);
    expect((await statsRequest(get({ authorization: `Bearer ${S}` }), { STATS_SECRET: S }, store(), NOW)).status).toBe(200);
    // Never from the address.
    for (const q of [`?token=${S}`, `?secret=${S}`, `?authorization=Bearer%20${encodeURIComponent(S)}`]) expect((await statsRequest(get({}, q), { STATS_SECRET: S }, store(), NOW)).status).toBe(401);
  });

  it('unset, empty or short secret: always refuses', async () => {
    for (const secret of [undefined, '', '   ', 'short-secret-under-32']) {
      expect(statsAuthorized(`Bearer ${secret ?? ''}`, secret)).toBe(false);
      expect(statsAuthorized('Bearer ', secret)).toBe(false);
      const res = await statsRequest(get({ authorization: `Bearer ${secret}` }), { STATS_SECRET: secret }, store(), NOW);
      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({ error: 'unauthorized', message: 'Not allowed.' });
    }
  });

  it('refuses when the stats key is the cron secret', async () => {
    const res = await statsRequest(get({ authorization: `Bearer ${S}` }), { STATS_SECRET: S, CRON_SECRET: S }, store(), NOW);
    expect(res.status).toBe(500);
    expect((await res.json()).error).toBe('not-configured');
  });

  it('vercel.json never lets /api/stats be cached (its own rule: no-store)', () => {
    const cfg = JSON.parse(readFileSync(join(__dirname, '..', '..', 'vercel.json'), 'utf8')) as { headers: { source: string; headers: { key: string; value: string }[] }[] };
    const matches = (src: string) => new RegExp(`^${src.replace(/:(\w+)/g, '[^/]+')}$`).test('/api/stats');
    const cc = cfg.headers.filter((r) => matches(r.source)).flatMap((r) => r.headers).filter((x) => x.key.toLowerCase() === 'cache-control').map((x) => x.value);
    expect(cc).toEqual(['no-store']);
  });

  it('compares in constant time (hashes of equal length, timingSafeEqual)', async () => {
    const src = readFileSync(join(__dirname, '..', '_lib', 'metrics.ts'), 'utf8');
    const fn = src.slice(src.indexOf('export function statsAuthorized'), src.indexOf('export function statsAuthorized') + 500);
    expect(fn).toContain('timingSafeEqual');
    expect(fn).not.toMatch(/===\s*`Bearer|header\s*===/);
  });
});

describe('stats for the page', () => {
  const file = (day: string, f: Partial<StatsFile>): StatsFile => ({
    v: 1,
    day,
    backupComplete: true,
    growth: null,
    eventsDay: new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10),
    changed: [],
    peopleTouched: 0,
    events: {},
    phones: { active: 0, back: 0 },
    opened: {},
    capped: false,
    ...f,
  });
  const g = (trees: number, families: number, people: number, nearLimit = 0) => ({ trees, newTrees: 0, families, people, perFamilyAverage: Math.round((people / families) * 10) / 10, perFamilyMiddle: 4, perFamilyLargest: 9, nearLimit, withStarter: 0, withCode: 0 });
  /** One stats file a day for `n` days up to `to`, each with a snapshot. */
  const daily = (to: string, n: number, f: (day: string, i: number) => Partial<StatsFile> = () => ({})) =>
    Array.from({ length: n }, (_, i) => {
      const day = new Date(Date.parse(`${to}T00:00:00Z`) - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10);
      return file(day, { growth: g(2, 4, 30 + i), opened: { aaaaaaaaaaaa: 1, bbbbbbbbbbbb: 1 }, ...f(day, i) });
    });

  it('12 complete weeks, Monday to Sunday, ending on the last complete week; running totals and weekly gain', () => {
    // Today is Tuesday 5 January 2027: the judged week is 28 December to 3 January.
    const files = [
      file('2026-12-13', { growth: g(2, 4, 30) }),
      file('2026-12-22', { growth: g(2, 5, 40), phones: { active: 12, back: 0 } }),
      file('2026-12-23', { growth: g(3, 6, 52), opened: { aaaaaaaaaaaa: 2, bbbbbbbbbbbb: 1 }, changed: ['aaaaaaaaaaaa'], phones: { active: 3, back: 2 } }),
      file('2026-12-29', { growth: g(3, 7, 60, 1), opened: { aaaaaaaaaaaa: 1 }, phones: { active: 5, back: 4 }, events: { save_failed: 1, join_open: 4, join_noresult: 2, join_pick: 1, join_done: 1, join_wrongcode: 3 } }),
      file('2026-12-30', { opened: { aaaaaaaaaaaa: 1, cccccccccccc: 1 } }),
      // The unfinished week: only in `soFar`.
      file('2027-01-05', { growth: g(4, 9, 75), phones: { active: 2, back: 1 }, events: { save_failed: 9 } }),
    ];
    const d = buildStats(files, '2027-01-05', 12);
    expect(weekOf('2027-01-05')).toBe('2027-01-04');
    expect(d.weeks).toHaveLength(12);
    expect(d.weeks[11]).toBe('2026-12-28');
    expect(d.weeks[0]).toBe('2026-10-12');
    expect(d.growth.people.total).toMatchObject({ thisWeek: 60, lastWeek: 52 });
    expect(d.growth.people.gain).toMatchObject({ thisWeek: 8, lastWeek: 22 });
    expect(d.growth.trees.total.thisWeek).toBe(3);
    expect(d.growth.perFamily.average.thisWeek).toBe(8.6);
    expect(d.growth.perFamily.median.thisWeek).toBe(4);
    // Trees open on 2+ phones: the phones of a tree add up across the week's days.
    expect(d.use.shared.trees).toMatchObject({ thisWeek: 1, lastWeek: 1 });
    expect(d.use.opened).toMatchObject({ thisWeek: 2, lastWeek: 2 });
    expect(d.use.phones).toMatchObject({ thisWeek: 5, lastWeek: 15 });
    expect(d.use.cameBack).toMatchObject({ thisWeek: 4, lastWeek: 2 });
    expect(d.flows.join.stops.noResult.thisWeek).toBe(2);
    expect(d.flows.join.wrongCodes.thisWeek).toBe(3);
    expect(d.flows.join.percent.thisWeek).toBeNull();
    expect(d.health.savesFailed.thisWeek).toBe(1);
    expect(d.health.nearLimit).toBe(1);
    expect(d.soFar).toEqual({ from: '2027-01-04', to: '2027-01-05', people: 75, trees: 4, phones: 2 });
    // "Fix this" judges the same week as everything else: the 9 failed saves of this unfinished week are not in it.
    expect(d.fix[0]).toMatchObject({ broken: true, t: '1 save failed.' });
  });

  it('came back is judged against the phones of the week before', () => {
    const files = [file('2026-12-22', { phones: { active: 20, back: 0 } }), file('2026-12-30', { phones: { active: 6, back: 3 } })];
    const d = buildStats(files, '2027-01-05', 12);
    expect(d.use.cameBack.thisWeek).toBe(3);
    expect(d.use.phones.lastWeek).toBe(20);
    expect(fixList(weekly(files, '2027-01-05', 12)).map((f) => f.t)).toContain('Only 3 of the 20 phones from the week before came back.');
  });

  it('the first week of numbers has no gain, not the whole total', () => {
    const d = buildStats([file('2026-12-29', { growth: g(2, 5, 96) })], '2027-01-05', 12);
    expect(d.growth.people.total.thisWeek).toBe(96);
    expect(d.growth.people.gain.thisWeek).toBeNull();
    expect(d.lead).toMatch(/^These are Veedu’s first numbers\./);
  });

  it('the lead and "Fix this" judge the last complete week, not the week just begun', () => {
    // Monday 4 January 2027: the week of 28 December to 3 January holds the news.
    const files = daily('2027-01-04', 20, (day) => ({
      phones: { active: 3, back: 2 },
      events: (day === '2027-01-01' ? { save_failed: 2, start_open: 4, start_code_step: 4, start_done: 1, start_refused: 1 } : {}) as Record<string, number>,
    }));
    const d = buildStats(files, '2027-01-04', 12);
    expect(d.weeks[11]).toBe('2026-12-28');
    expect(d.growth.people.gain.thisWeek).toBe(7);
    expect(d.fix[0]).toMatchObject({ broken: true, t: '2 saves failed.' });
    expect(d.fix.map((f) => f.t)).toContain('Starting a family tree: 3 of 4 stopped at the family code.');
    expect(d.lead).toBe('Veedu is growing. Two things need fixing.');
  });

  it('a refused code that is then fixed and finished is not a stop', () => {
    // 3 starts, 3 trees made, 2 of them after a refused code (an older phone that still counted them).
    const f = flowsOf({ start_open: 3, start_code_step: 3, start_done: 3, start_refused: 2 });
    expect(f.start).toMatchObject({ started: 3, finished: 3, refused: 0, stops: { atName: 0, atCode: 0 }, inconsistent: false });
    // One refused and gave up, one left at the code: both stopped at the code.
    const g2 = flowsOf({ start_open: 3, start_code_step: 3, start_done: 1, start_refused: 1 });
    expect(g2.start).toMatchObject({ refused: 1, stops: { atCode: 1 } });
    const d = buildStats(daily('2027-01-04', 10, (day) => (day === '2027-01-01' ? { events: { start_open: 3, start_code_step: 3, start_done: 3, start_refused: 2 } } : {})), '2027-01-04', 12);
    expect(d.fix.filter((x) => x.flow === 'start')).toEqual([]);
  });

  it('backups: from the manifests; a failed day in the judged week is named', () => {
    const files = daily('2027-01-04', 20);
    const manifests = { '2026-12-31': false, '2027-01-01': true, '2027-01-02': true };
    const d = buildStats(files, '2027-01-04', 12, manifests);
    expect(d.health.backups.failed).toEqual(['2026-12-31']);
    expect(d.fix[0]).toMatchObject({ broken: true, t: 'The backup failed on 31 Dec.' });
    expect(d.health.backups.complete).toMatchObject({ thisWeek: 6, lastWeek: 7 });
    expect(d.health.backups.days.thisWeek).toBe(7);
    // After the first backup, a day with neither a manifest nor a stats file is a failed backup.
    expect(buildStats(daily('2027-01-04', 3), '2027-01-04', 12, { '2026-12-28': true }).health.backups.failed).toEqual(['2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01']);
  });

  it('days before the first backup are "not running yet", never failed', () => {
    // Live, 29 Dec 2026: the backup's first run was 29 Dec; the judged week is 21 to 27 Dec.
    const d = buildStats([file('2026-12-29', { growth: g(2, 3, 11) })], '2026-12-29', 12, { '2026-12-29': true });
    expect(d.health.backups.startedOn).toBe('2026-12-29');
    expect(d.health.backups.failed).toEqual([]);
    expect(d.health.backups.days.thisWeek).toBe(0);
    expect(d.fix.filter((x) => /backup/i.test(x.t))).toEqual([]);
    // Started mid-week (Thursday 31 Dec): only the days from then are judged; a failed Saturday is named.
    const e = buildStats(daily('2027-01-04', 5), '2027-01-04', 12, { '2026-12-31': true, '2027-01-01': true, '2027-01-02': false, '2027-01-03': true });
    expect(e.health.backups.startedOn).toBe('2026-12-31');
    expect(e.health.backups.failed).toEqual(['2027-01-02']);
    expect(e.health.backups.days.thisWeek).toBe(4);
    expect(e.health.backups.complete.thisWeek).toBe(3);
    // Never ran at all: nothing is failed.
    expect(buildStats([], '2027-01-04', 12).health.backups).toMatchObject({ startedOn: null, failed: [] });
  });

  it('a capped day: the lead and "Fix this" say so, and no flow rule fires from that week', () => {
    const files = daily('2027-01-04', 10, (day) => ({
      capped: day === '2027-01-03',
      events: (day === '2027-01-01' ? { start_open: 4, start_code_step: 4, start_done: 1, join_open: 4, join_noresult: 3 } : {}) as Record<string, number>,
    }));
    const d = buildStats(files, '2027-01-04', 12);
    expect(d.health.capped).toEqual(['2027-01-02']);
    expect(d.fix[0]).toMatchObject({ broken: true, t: 'Counts were capped on 2 Jan, so some numbers may be wrong.' });
    expect(d.fix.filter((x) => x.flow)).toEqual([]);
    expect(d.lead).toBe('Veedu is growing. Some counts may be incomplete. One thing needs fixing.');
  });

  it('counts that don\'t add up are flagged', () => {
    const bad = flowsOf({ start_open: 1, start_code_step: 3, share_open: 1, share_whatsapp: 1, share_copy: 1 });
    expect(bad.start.stops.atName).toBe(0);
    expect(bad.start.inconsistent).toBe(true);
    expect(bad.share.inconsistent).toBe(true);
    expect(flowsOf({ start_open: 5 }).start.stops).toEqual({ atName: 5, atCode: 0 });
    const d = buildStats(daily('2027-01-04', 10, (day) => (day === '2027-01-01' ? { events: { start_open: 1, start_code_step: 3 } } : {})), '2027-01-04', 12);
    expect(d.flows.start.inconsistent.thisWeek).toBe(true);
  });

  it('a quiet good week: nothing to fix', () => {
    const d = buildStats(daily('2027-01-04', 20), '2027-01-04', 12, Object.fromEntries(Array.from({ length: 20 }, (_, i) => [new Date(Date.parse('2027-01-04T00:00:00Z') - i * 86_400_000).toISOString().slice(0, 10), true])));
    expect(d.fix).toEqual([]);
    expect(d.lead).toBe('Veedu is growing and working well.');
  });

  it('reads the manifests from storage for the backups', async () => {
    const S = 'a-stats-secret-of-at-least-32-chars!!';
    const { s, backup } = mapStorage();
    for (const f of daily('2027-01-04', 12)) backup.set(`stats/${f.day}.json`, JSON.stringify(f));
    backup.set('2027-01-02/manifest.json', JSON.stringify({ complete: false }));
    backup.set('2027-01-03/manifest.json', JSON.stringify({ complete: true }));
    const res = await statsRequest(new Request('https://x.test/api/stats', { headers: { authorization: `Bearer ${S}` } }), { STATS_SECRET: S }, s, new Date('2027-01-04T10:00:00Z'));
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect((await res.json()).health.backups.failed).toEqual(['2027-01-02']);
  });
});

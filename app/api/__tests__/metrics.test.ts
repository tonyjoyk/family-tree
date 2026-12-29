import { createHmac } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { type BackupStorage, type Entry, type Manifest, runBackup } from '../_lib/backup';
import { mintKey, photoDir } from '../_lib/keys';
import { checkEvents, EVENT_NAMES, fileStorage, ingest, newIngestState, privateStorageFromEnv, type PrivateStorage, statsAuthorized, treeNumber } from '../_lib/metrics';
import { median, type StatsFile, sumEvents, treeRow } from '../_lib/rollup';
import { buildStats, fixList, statsRequest, weekly, weekOf } from '../_lib/stats';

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

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request('https://x.test/api/m', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'text/plain', ...headers } });

describe('the allow-list', () => {
  it('takes the 21 names with whole counts 1 to 50, phone.back, and a real tree key', () => {
    expect(EVENT_NAMES).toHaveLength(21);
    expect(checkEvents({ c: { add_saved: 2, share_copy: 1 } }, SECRET)).toEqual({ ok: true, c: { add_saved: 2, share_copy: 1 } });
    expect(checkEvents({ phone: { back: true } }, SECRET)).toMatchObject({ ok: true, back: true });
    expect(checkEvents({ c: {}, opened: KEY }, SECRET)).toMatchObject({ ok: true, key: KEY });
  });

  it('refuses unknown names, extra fields, bad counts and anything typed', () => {
    const bad: unknown[] = [
      { c: { add_saved: 1, tree_created: 1 } },
      { c: { add_saved: 1 }, name: 'Tom Parambil' },
      { c: { add_saved: 1 }, person: 'p1' },
      { c: { add_saved: 0 } },
      { c: { add_saved: 51 } },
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
  it('one small file per call under events/<UTC day>/<uuid>.json: counts, back, a tree number; nothing else', async () => {
    const { s, backup } = mapStorage();
    const res = await ingest(
      post({ c: { add_saved: 3 }, phone: { back: false }, opened: KEY }, { 'x-forwarded-for': '203.0.113.9', 'user-agent': 'Mozilla/5.0 TestPhone' }),
      { storage: s, secret: SECRET, now: () => NOW, state: newIngestState() },
    );
    expect(res.status).toBe(204);
    const [path, body] = [...backup][0];
    expect(path).toMatch(/^events\/2026-12-29\/[0-9a-f-]{36}\.json$/);
    const stored = JSON.parse(body);
    expect(stored).toEqual({ c: { add_saved: 3 }, phone: { back: false }, tree: treeNumber(SECRET, KEY) });
    for (const never of [KEY, '203.0.113', 'Mozilla', 'TestPhone', '10:15', 'T10']) expect(body).not.toContain(never);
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
    for (let i = 0; i < 61; i++) last = (await ingest(post({ c: { share_open: 1 } }, { 'x-forwarded-for': '198.51.100.1' }), { storage: s, secret: SECRET, now: () => NOW, state })).status;
    expect(last).toBe(429);
    const full = newIngestState();
    full.daily.set('2026-12-29', 2000);
    expect((await ingest(post({ c: { share_open: 1 } }), { storage: s, secret: SECRET, now: () => NOW, state: full })).status).toBe(429);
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
    // Yesterday's event files, from three phones.
    st.backup.set('events/2026-12-28/1.json', JSON.stringify({ c: { add_find_open: 3, add_saved: 2 }, phone: { back: true }, tree: treeNumber(SECRET, kA) }));
    st.backup.set('events/2026-12-28/2.json', JSON.stringify({ c: { add_find_open: 1, add_linked: 1 }, phone: { back: false }, tree: treeNumber(SECRET, kA) }));
    st.backup.set('events/2026-12-28/3.json', JSON.stringify({ c: { share_open: 1, share_whatsapp: 1, bogus: 9 }, tree: treeNumber(SECRET, kB) }));
    // Today's: not rolled up yet (the day is not over).
    st.backup.set('events/2026-12-29/4.json', JSON.stringify({ c: { add_saved: 5 } }));
    // Old raw files (over 14 days) and an old stats file (over 13 months).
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
    // Today's events stay raw for tomorrow.
    expect(st.backup.has('events/2026-12-29/4.json')).toBe(true);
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

  it('retention: raw events after 14 days, stats after 13 months; recent ones stay', async () => {
    const st = seed();
    const man = await runBackup(st.s, { now: RUN, metricsSecret: SECRET });
    expect(st.backup.has('events/2026-12-10/5.json')).toBe(false);
    expect(st.backup.has('events/2026-12-28/1.json')).toBe(true);
    expect(st.backup.has('stats/2025-11-01.json')).toBe(false);
    expect(st.backup.has('stats/2026-06-01.json')).toBe(true);
    expect(man.metrics).toMatchObject({ deletedEventDays: 1, deletedStats: 1 });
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
    ...f,
  });
  const g = (trees: number, families: number, people: number, nearLimit = 0) => ({ trees, newTrees: 0, families, people, perFamilyAverage: Math.round((people / families) * 10) / 10, perFamilyMiddle: 4, perFamilyLargest: 9, nearLimit, withStarter: 0, withCode: 0 });

  it('12 weeks, Monday to Sunday, this week last; running totals and weekly gain', () => {
    const files = [
      file('2026-12-13', { growth: g(2, 4, 30) }),
      file('2026-12-22', { growth: g(2, 5, 40), phones: { active: 12, back: 0 } }),
      file('2026-12-23', { growth: g(3, 6, 52), opened: { aaaaaaaaaaaa: 2, bbbbbbbbbbbb: 1 }, changed: ['aaaaaaaaaaaa'], phones: { active: 3, back: 2 } }),
      file('2026-12-29', { growth: g(3, 7, 60, 1), opened: { aaaaaaaaaaaa: 1 }, phones: { active: 5, back: 4 }, events: { save_failed: 1, join_open: 4, join_noresult: 2, join_pick: 1, join_done: 1, join_wrongcode: 3 } }),
      file('2026-12-30', { opened: { aaaaaaaaaaaa: 1, cccccccccccc: 1 } }),
    ];
    const d = buildStats(files, '2026-12-30', 12);
    expect(weekOf('2026-12-30')).toBe('2026-12-28');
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
    // Broken things first, at most 3, each a plain line.
    expect(d.fix.length).toBeLessThanOrEqual(3);
    expect(d.fix[0]).toMatchObject({ broken: true, t: '1 save failed this week.' });
    expect(d.fix.map((f) => f.t)).toContain('1 tree is close to the monthly limit.');
    expect(d.fix.map((f) => f.broken)).toEqual([true, true, false]);
    expect(d.fix[2]).toMatchObject({ flow: 'join', t: 'Joining: 2 of 4 found no family.' });
    // The full list goes on past 3: the "came back" rule compares with last week's phones.
    expect(fixList(weekly(files, '2026-12-30', 12)).map((f) => f.t)).toContain('Only 4 of last week\u2019s 15 phones came back.');
    expect(d.lead).toBe('Veedu is growing. Three things need fixing.');
  });

  it('a quiet good week: nothing to fix', () => {
    const d = buildStats([file('2026-12-29', { growth: g(1, 1, 5) }), file('2026-12-30', { growth: g(1, 1, 6) })], '2026-12-30', 12);
    expect(d.fix).toEqual([]);
    expect(d.lead).toBe('Veedu is growing and working well.');
  });
});

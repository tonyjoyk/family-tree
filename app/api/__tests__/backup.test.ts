import { describe, expect, it } from 'vitest';
import { type BackupStorage, backupRequest, cronAuthorized, type Entry, type Manifest, runBackup, supabaseBackupStorage } from '../_lib/backup';
import type { SupabaseConfig } from '../_lib/supabaseStore';

/** Two buckets as plain maps, listed one folder level at a time like Supabase. No network. */
function fakeStorage(opts: { failRead?: (path: string) => boolean; publicBucket?: boolean } = {}) {
  const live = new Map<string, string>();
  const backup = new Map<string, string>();
  const calls = { liveWrites: 0, bucketChecks: 0, writes: [] as string[], deletes: [] as string[] };
  const list = (m: Map<string, string>, prefix: string): Entry[] => {
    const p = prefix ? `${prefix}/` : '';
    const seen = new Map<string, boolean>();
    for (const k of m.keys()) {
      if (!k.startsWith(p)) continue;
      const rest = k.slice(p.length);
      const i = rest.indexOf('/');
      if (i < 0) seen.set(rest, false);
      else seen.set(rest.slice(0, i), true);
    }
    return [...seen].map(([name, folder]) => ({ name, folder }));
  };
  const s: BackupStorage = {
    async ensurePrivateBucket() {
      calls.bucketChecks++;
      if (opts.publicBucket) throw new Error('backup bucket is public; refusing to write');
    },
    listLive: async (p) => list(live, p),
    async readLive(p) {
      if (opts.failRead?.(p)) throw new Error('read failed: 500');
      return live.get(p) ?? null;
    },
    listBackup: async (p) => list(backup, p),
    readBackup: async (p) => backup.get(p) ?? null,
    async writeBackup(p, body) {
      calls.writes.push(p);
      backup.set(p, body);
    },
    async deleteBackup(paths) {
      calls.deletes.push(...paths);
      for (const p of paths) backup.delete(p);
    },
  };
  return { s, live, backup, calls };
}

const doc = (key: string, version: number, photos = 0) =>
  JSON.stringify({
    tree: { key, name: 'Fam' },
    version,
    families: [],
    people: Array.from({ length: 3 }, (_, i) => ({ id: `p${i}`, ...(i < photos ? { photo: { id: `ph${i}` } } : {}) })),
  });

/** Trees as the public versioned layout stores them, plus keepers and photo files. */
function seed(live: Map<string, string>) {
  live.set('trees/keyA/s/1.json', doc('keyA', 1));
  live.set('trees/keyA/s/2.json', doc('keyA', 2, 2));
  live.set('trees/keyB/s/50.json', doc('keyB', 50));
  live.set('trees/keyB/s/71.json', doc('keyB', 71, 1));
  live.set('trees/keyC/s/1.json', doc('keyC', 1));
  live.set('keepers/k1.json', '{"v":1,"iv":"x","data":"sealed1"}');
  live.set('keepers/k2.json', '{"v":1,"iv":"y","data":"sealed2"}');
  live.set('photos/dirA/ph0.webp', 'BYTES');
  live.set('photos/dirA/ph0.t.webp', 'BYTES');
  live.set('find-ids/abc.json', '{"key":"keyA"}');
}

const NOW = new Date('2026-12-29T21:30:00Z');
const SECRET = 'a-cron-secret-of-32-characters!!';
const ENV = { CRON_SECRET: SECRET, STORE_BACKEND: 'supabase', SUPABASE_URL: 'https://ref.supabase.co', SUPABASE_SERVICE_KEY: 'sb_secret_test' };
const get = (auth?: string) => new Request('https://x.test/api/backup', { headers: auth ? { authorization: auth } : {} });
const manifestOf = (backup: Map<string, string>, day = '2026-12-29') => JSON.parse(backup.get(`${day}/manifest.json`)!) as Manifest;

describe('backup auth', () => {
  it('accepts exactly Bearer <CRON_SECRET>', () => {
    expect(cronAuthorized(`Bearer ${SECRET}`, SECRET)).toBe(true);
    expect(cronAuthorized(`Bearer ${SECRET}x`, SECRET)).toBe(false);
    expect(cronAuthorized(SECRET, SECRET)).toBe(false);
    expect(cronAuthorized(`bearer ${SECRET}`, SECRET)).toBe(false);
    expect(cronAuthorized(null, SECRET)).toBe(false);
  });

  it('refuses everything when CRON_SECRET is unset, empty or short', () => {
    expect(cronAuthorized('Bearer ', undefined)).toBe(false);
    expect(cronAuthorized('Bearer ', '')).toBe(false);
    expect(cronAuthorized('Bearer undefined', undefined)).toBe(false);
    expect(cronAuthorized('Bearer short', 'short')).toBe(false);
  });

  it('answers 401 and touches no storage without the right header', async () => {
    const f = fakeStorage();
    seed(f.live);
    for (const [auth, env] of [
      [undefined, ENV],
      ['Bearer wrong', ENV],
      [`Bearer ${SECRET}`, { ...ENV, CRON_SECRET: undefined }],
    ] as const) {
      const res = await backupRequest(get(auth), env, () => f.s, { now: NOW });
      expect(res.status).toBe(401);
    }
    expect(f.calls.bucketChecks).toBe(0);
    expect(f.backup.size).toBe(0);
  });

  it('is a no-op ("skipped") on the file store, the memory store and Vercel Blob', async () => {
    const f = fakeStorage();
    for (const env of [
      { CRON_SECRET: SECRET, TREE_STORE: 'files' },
      { CRON_SECRET: SECRET, TREE_STORE: 'memory', STORE_BACKEND: 'supabase' },
      { CRON_SECRET: SECRET },
    ]) {
      const res = await backupRequest(get(`Bearer ${SECRET}`), env, () => f.s, { now: NOW });
      expect(res.status).toBe(200);
      expect(await res.json()).toMatchObject({ skipped: true });
    }
    expect(f.calls.bucketChecks).toBe(0);
  });

  it('refuses a backup bucket that is the live bucket', async () => {
    const f = fakeStorage();
    const res = await backupRequest(get(`Bearer ${SECRET}`), { ...ENV, BACKUP_BUCKET: 'veedu' }, () => f.s, { now: NOW });
    expect(res.status).toBe(500);
    expect(f.calls.bucketChecks).toBe(0);
  });

  it('runs with the right header and answers the manifest', async () => {
    const f = fakeStorage();
    seed(f.live);
    const res = await backupRequest(get(`Bearer ${SECRET}`), ENV, () => f.s, { now: NOW });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ day: '2026-12-29', complete: true });
  });
});

describe('backup run', () => {
  it('copies the latest file of every tree and every keeper, not photos, into the dated folder', async () => {
    const f = fakeStorage();
    seed(f.live);
    const liveBefore = new Map(f.live);
    const m = await runBackup(f.s, { now: NOW });
    expect([...f.backup.keys()].sort()).toEqual([
      '2026-12-29/keepers/k1.json',
      '2026-12-29/keepers/k2.json',
      '2026-12-29/manifest.json',
      '2026-12-29/trees/keyA.json',
      '2026-12-29/trees/keyB.json',
      '2026-12-29/trees/keyC.json',
    ]);
    expect(f.backup.get('2026-12-29/trees/keyA.json')).toBe(doc('keyA', 2, 2));
    expect(f.backup.get('2026-12-29/trees/keyB.json')).toBe(doc('keyB', 71, 1));
    expect(f.backup.get('2026-12-29/keepers/k1.json')).toBe(f.live.get('keepers/k1.json'));
    expect(f.live).toEqual(liveBefore); // read-only on the live trees
    expect(m.photos).toBe(3);
    expect(m.trees).toEqual({ live: 3, inBackup: 3, copied: 3, failed: 0 });
    expect(m.keepers).toEqual({ live: 2, inBackup: 2, copied: 2, failed: 0 });
  });

  it('writes a manifest of counts only: no keys, names or sealed data', async () => {
    const f = fakeStorage();
    seed(f.live);
    await runBackup(f.s, { now: NOW, clock: (() => { let t = 0; return () => (t += 5); })() });
    const text = f.backup.get('2026-12-29/manifest.json')!;
    const m = JSON.parse(text) as Manifest;
    expect(m).toMatchObject({ v: 1, day: '2026-12-29', complete: true, runs: 1, errors: [] });
    expect(m.bytesCopied).toBeGreaterThan(0);
    expect(m.durationMs).toBeGreaterThan(0);
    for (const secret of ['keyA', 'keyB', 'Fam', 'sealed1', 'k1.json']) expect(text).not.toContain(secret);
  });

  it('uses the UTC date of the run', async () => {
    const f = fakeStorage();
    seed(f.live);
    await runBackup(f.s, { now: new Date('2027-01-01T00:10:00Z') });
    expect(f.backup.has('2027-01-01/manifest.json')).toBe(true);
  });

  it('retention deletes only dated folders over 30 days old', async () => {
    const f = fakeStorage();
    seed(f.live);
    for (const d of ['2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-28']) {
      f.backup.set(`${d}/manifest.json`, '{}');
      f.backup.set(`${d}/trees/keyA.json`, 'x');
      f.backup.set(`${d}/keepers/k1.json`, 'x');
    }
    f.backup.set('notes/readme.txt', 'kept');
    f.backup.set('2026-1-1/x.json', 'kept'); // not a date folder
    const m = await runBackup(f.s, { now: NOW });
    const days = new Set([...f.backup.keys()].map((k) => k.split('/')[0]));
    // 29 Nov is 30 days before 29 Dec: kept. 28 Nov is 31 days: deleted.
    expect([...days].sort()).toEqual(['2026-1-1', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-28', '2026-12-29', 'notes']);
    expect(f.calls.deletes.sort()).toEqual(['2026-11-28/keepers/k1.json', '2026-11-28/manifest.json', '2026-11-28/trees/keyA.json']);
    expect(m.retention).toEqual({ deletedFolders: 1, deletedFiles: 3, folders: 5 });
  });

  it('one failing tree does not stop the others', async () => {
    const f = fakeStorage({ failRead: (p) => p.startsWith('trees/keyB/') });
    seed(f.live);
    const m = await runBackup(f.s, { now: NOW });
    expect(f.backup.has('2026-12-29/trees/keyA.json')).toBe(true);
    expect(f.backup.has('2026-12-29/trees/keyB.json')).toBe(false);
    expect(f.backup.has('2026-12-29/trees/keyC.json')).toBe(true);
    expect(f.backup.has('2026-12-29/keepers/k2.json')).toBe(true);
    expect(m.trees).toEqual({ live: 3, inBackup: 2, copied: 2, failed: 1 });
    expect(m.complete).toBe(false);
    expect(m.errors).toEqual([{ step: 'tree', message: 'read failed: 500' }]);
  });

  it('a tree folder with no version files counts as failed, the rest go on', async () => {
    const f = fakeStorage();
    seed(f.live);
    f.live.set('trees/keyD/other/x.json', '{}');
    const m = await runBackup(f.s, { now: NOW });
    expect(m.trees).toMatchObject({ live: 4, inBackup: 3, failed: 1 });
  });

  it('running twice in a day is idempotent and the second run copies nothing new', async () => {
    const f = fakeStorage();
    seed(f.live);
    await runBackup(f.s, { now: NOW });
    const after1 = new Map(f.backup);
    const writes1 = f.calls.writes.length;
    const m2 = await runBackup(f.s, { now: new Date(NOW.getTime() + 60_000) });
    expect([...f.backup.keys()].sort()).toEqual([...after1.keys()].sort());
    for (const [k, v] of after1) if (!k.endsWith('manifest.json')) expect(f.backup.get(k)).toBe(v);
    expect(f.calls.writes.length - writes1).toBe(1); // the manifest only
    expect(m2).toMatchObject({ complete: true, runs: 2, trees: { live: 3, inBackup: 3, copied: 0, failed: 0 }, keepers: { inBackup: 2, copied: 0 } });
  });

  it('a second run the same day picks up a tree made since the first', async () => {
    const f = fakeStorage();
    seed(f.live);
    await runBackup(f.s, { now: NOW });
    f.live.set('trees/keyE/s/1.json', doc('keyE', 1));
    const m = await runBackup(f.s, { now: NOW });
    expect(f.backup.has('2026-12-29/trees/keyE.json')).toBe(true);
    expect(m.trees).toMatchObject({ live: 4, inBackup: 4, copied: 1 });
  });

  it('stops at the time budget, records where, and the next day starts there', async () => {
    const f = fakeStorage();
    seed(f.live);
    let t = 0;
    // Each clock read moves 10 ms; a 15 ms budget lets one tree through.
    const m1 = await runBackup(f.s, { now: NOW, clock: () => (t += 10), budgetMs: 15 });
    expect(m1.complete).toBe(false);
    expect(m1.trees.copied).toBe(1);
    expect(m1.nextIndex).toBe(1);
    expect(f.backup.has('2026-12-29/trees/keyA.json')).toBe(true);
    const next = new Date('2026-12-30T21:30:00Z');
    const order: string[] = [];
    const s2: BackupStorage = { ...f.s, readLive: async (p) => (order.push(p), f.live.get(p) ?? null) };
    const m2 = await runBackup(s2, { now: next });
    expect(order.filter((p) => p.startsWith('trees/'))).toEqual(['trees/keyB/s/71.json', 'trees/keyC/s/1.json', 'trees/keyA/s/2.json']);
    expect(m2.complete).toBe(true);
    expect(manifestOf(f.backup, '2026-12-30').trees.inBackup).toBe(3);
  });

  it('never writes when the backup bucket is public', async () => {
    const f = fakeStorage({ publicBucket: true });
    seed(f.live);
    const res = await backupRequest(get(`Bearer ${SECRET}`), ENV, () => f.s, { now: NOW });
    expect(res.status).toBe(500);
    expect(f.backup.size).toBe(0);
  });
});

/** The Supabase adapter's bucket handling, on a fake fetch (never the network). */
describe('supabase backup storage', () => {
  function fakeFetch(bucket: { public: boolean } | null) {
    const calls: { method: string; url: string; body?: string }[] = [];
    let state = bucket;
    const fn = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
      const url = String(input);
      const method = (init.method ?? 'GET').toUpperCase();
      calls.push({ method, url, body: init.body as string | undefined });
      if (url.endsWith('/bucket/veedu-backups')) {
        return state ? new Response(JSON.stringify({ id: 'veedu-backups', public: state.public }), { status: 200 }) : new Response('{"statusCode":"404","error":"Bucket not found"}', { status: 400 });
      }
      if (url.endsWith('/bucket') && method === 'POST') {
        state = { public: JSON.parse(init.body as string).public };
        return new Response('{}', { status: 200 });
      }
      if (url.includes('/object/veedu-backups/')) return new Response('{}', { status: 200 });
      return new Response('nope', { status: 500 });
    }) as typeof fetch;
    return { fn, calls };
  }
  const cfg = (fetch: typeof globalThis.fetch): SupabaseConfig => ({ url: 'https://ref.supabase.co', key: 'sb_secret_test', bucket: 'veedu', fetch });

  it('creates the bucket as private when it is missing', async () => {
    const ff = fakeFetch(null);
    await supabaseBackupStorage(cfg(ff.fn), 'veedu-backups').ensurePrivateBucket();
    const create = ff.calls.find((c) => c.method === 'POST' && c.url.endsWith('/bucket'))!;
    expect(JSON.parse(create.body!)).toEqual({ id: 'veedu-backups', name: 'veedu-backups', public: false });
  });

  it('refuses a public backup bucket', async () => {
    const ff = fakeFetch({ public: true });
    await expect(supabaseBackupStorage(cfg(ff.fn), 'veedu-backups').ensurePrivateBucket()).rejects.toThrow(/public/);
    expect(ff.calls.some((c) => c.method === 'POST')).toBe(false);
  });

  it('refuses the live bucket as the backup bucket', () => {
    expect(() => supabaseBackupStorage(cfg(fakeFetch(null).fn), 'veedu')).toThrow();
  });

  it('writes only to the backup bucket, with upsert', async () => {
    const ff = fakeFetch({ public: false });
    await supabaseBackupStorage(cfg(ff.fn), 'veedu-backups').writeBackup('2026-12-29/trees/k.json', '{}');
    expect(ff.calls.map((c) => `${c.method} ${c.url}`)).toEqual(['POST https://ref.supabase.co/storage/v1/object/veedu-backups/2026-12-29/trees/k.json']);
  });
});

// ---------------------------------------------------------------- fix round (backup-code-review.md)

describe('retention safety and failure status', () => {
  const oldFolders = (backup: Map<string, string>, days: string[]) => {
    for (const d of days) {
      backup.set(`${d}/manifest.json`, '{"complete":true}');
      backup.set(`${d}/trees/keyA.json`, 'x');
    }
  };

  it('deletes nothing when today\'s run is incomplete', async () => {
    const f = fakeStorage({ failRead: (p) => p.startsWith('trees/') });
    seed(f.live);
    oldFolders(f.backup, ['2026-10-01', '2026-10-02']);
    const m = await runBackup(f.s, { now: NOW });
    expect(m.complete).toBe(false);
    expect(f.calls.deletes).toEqual([]);
    expect(f.backup.has('2026-10-01/trees/keyA.json')).toBe(true);
    expect(m.retention.deletedFolders).toBe(0);
  });

  it('deletes at most 5 old folders in one run', async () => {
    const f = fakeStorage();
    seed(f.live);
    const old = ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05', '2026-10-06', '2026-10-07', '2026-10-08'];
    oldFolders(f.backup, old);
    const m = await runBackup(f.s, { now: NOW });
    expect(m.retention.deletedFolders).toBe(5);
    const left = old.filter((d) => f.backup.has(`${d}/manifest.json`));
    expect(left).toEqual(['2026-10-06', '2026-10-07', '2026-10-08']);
  });

  it('never deletes today\'s folder, the newest complete one', async () => {
    const f = fakeStorage();
    seed(f.live);
    oldFolders(f.backup, ['2026-10-01']);
    await runBackup(f.s, { now: NOW });
    expect(f.calls.deletes.some((p) => p.startsWith('2026-12-29/'))).toBe(false);
    expect(f.backup.has('2026-12-29/manifest.json')).toBe(true);
  });

  it('answers 500 with the counts when the run is incomplete, so the cron log shows it', async () => {
    const f = fakeStorage({ failRead: (p) => p.startsWith('trees/keyB/') });
    seed(f.live);
    const res = await backupRequest(get(`Bearer ${SECRET}`), ENV, () => f.s, { now: NOW });
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ complete: false, trees: { failed: 1 } });
  });

  it('answers 500 when every tree failed', async () => {
    const f = fakeStorage({ failRead: (p) => p.startsWith('trees/') });
    seed(f.live);
    const res = await backupRequest(get(`Bearer ${SECRET}`), ENV, () => f.s, { now: NOW });
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ trees: { live: 3, inBackup: 0, copied: 0 } });
  });

  it('answers 200 for a second complete run that copies nothing new', async () => {
    const f = fakeStorage();
    seed(f.live);
    await backupRequest(get(`Bearer ${SECRET}`), ENV, () => f.s, { now: NOW });
    const res = await backupRequest(get(`Bearer ${SECRET}`), ENV, () => f.s, { now: NOW });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ complete: true, trees: { copied: 0, inBackup: 3 } });
  });
});

describe('keeper resume', () => {
  it('continues the keepers where the time limit stopped them', async () => {
    const f = fakeStorage();
    seed(f.live);
    f.live.set('keepers/k3.json', '{"v":1,"data":"s3"}');
    f.live.set('keepers/k4.json', '{"v":1,"data":"s4"}');
    let t = 0;
    // One clock read per item, 10 ms each: three trees and one keeper fit in 45 ms.
    const m1 = await runBackup(f.s, { now: NOW, clock: () => (t += 10), budgetMs: 45 });
    expect(m1).toMatchObject({ complete: false, trees: { inBackup: 3 }, keepers: { copied: 1 }, keeperNext: 1 });
    expect(m1.nextIndex).toBeUndefined();
    const order: string[] = [];
    const s2: BackupStorage = { ...f.s, readLive: async (p) => (order.push(p), f.live.get(p) ?? null) };
    const m2 = await runBackup(s2, { now: new Date('2026-12-30T21:30:00Z') });
    expect(order.filter((p) => p.startsWith('keepers/'))).toEqual(['keepers/k2.json', 'keepers/k3.json', 'keepers/k4.json', 'keepers/k1.json']);
    expect(m2).toMatchObject({ complete: true, keepers: { live: 4, inBackup: 4 } });
    expect(m2.keeperNext).toBeUndefined();
  });

  it('a second run the same day copies the keepers that were left', async () => {
    const f = fakeStorage();
    seed(f.live);
    f.live.set('keepers/k3.json', '{"v":1,"data":"s3"}');
    let t = 0;
    await runBackup(f.s, { now: NOW, clock: () => (t += 10), budgetMs: 45 });
    const m2 = await runBackup(f.s, { now: NOW });
    expect(m2).toMatchObject({ complete: true, keepers: { live: 3, inBackup: 3, copied: 2 } });
  });
});

describe('bucket names', () => {
  const run = async (env: Record<string, string | undefined>) => {
    const f = fakeStorage();
    seed(f.live);
    const res = await backupRequest(get(`Bearer ${SECRET}`), { ...ENV, ...env }, () => f.s, { now: NOW });
    return { status: res.status, touched: f.calls.bucketChecks > 0 };
  };

  it('refuses the live bucket written with spaces', async () => {
    expect(await run({ BACKUP_BUCKET: ' veedu ' })).toEqual({ status: 500, touched: false });
  });

  it('refuses a name with capitals, or too short', async () => {
    expect(await run({ BACKUP_BUCKET: 'Veedu' })).toEqual({ status: 500, touched: false });
    expect(await run({ BACKUP_BUCKET: 'a' })).toEqual({ status: 500, touched: false });
  });

  it('an empty name falls back to veedu-backups', async () => {
    let bucket = '';
    const f = fakeStorage();
    seed(f.live);
    const res = await backupRequest(get(`Bearer ${SECRET}`), { ...ENV, BACKUP_BUCKET: '' }, (_c, b) => ((bucket = b), f.s), { now: NOW });
    expect(res.status).toBe(200);
    expect(bucket).toBe('veedu-backups');
  });

  it('refuses a backup bucket equal to a custom live bucket', async () => {
    expect(await run({ SUPABASE_BUCKET: 'family-live', BACKUP_BUCKET: 'family-live' })).toEqual({ status: 500, touched: false });
    expect(await run({ SUPABASE_BUCKET: 'veedu-backups' })).toEqual({ status: 500, touched: false });
    expect((await run({ SUPABASE_BUCKET: 'family-live' })).status).toBe(200);
  });
});

/**
 * A recording fake of the Supabase Storage REST endpoints the backup uses, with list paging that
 * honours limit and offset (and an optional lower server cap). No network.
 */
function fakeSupabaseServer(opts: { pageCap?: number } = {}) {
  const objects = new Map<string, string>(); // `${bucket}/${path}`
  const buckets = new Map<string, { public: boolean }>([['veedu', { public: true }]]);
  const calls: { method: string; path: string; body?: string; signal: boolean }[] = [];
  const BASE = 'https://ref.supabase.co/storage/v1';
  const fn = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const method = (init.method ?? 'GET').toUpperCase();
    const path = url.slice(BASE.length);
    calls.push({ method, path, body: typeof init.body === 'string' ? init.body : undefined, signal: init.signal instanceof AbortSignal });
    if (new Headers(init.headers).get('apikey') !== 'sb_secret_test') return new Response('{}', { status: 403 });
    const notFound = () => new Response('{"statusCode":"404","error":"not_found"}', { status: 400 });
    let m: RegExpMatchArray | null;
    if ((m = path.match(/^\/bucket\/([^/]+)$/)) && method === 'GET') {
      const b = buckets.get(m[1]);
      return b ? new Response(JSON.stringify({ id: m[1], public: b.public }), { status: 200 }) : notFound();
    }
    if (path === '/bucket' && method === 'POST') {
      const b = JSON.parse(String(init.body)) as { id: string; public: boolean };
      if (buckets.has(b.id)) return new Response('{"statusCode":"409"}', { status: 400 });
      buckets.set(b.id, { public: b.public });
      return new Response('{}', { status: 200 });
    }
    if ((m = path.match(/^\/object\/list\/([^/]+)$/)) && method === 'POST') {
      const q = JSON.parse(String(init.body)) as { prefix: string; limit: number; offset: number };
      const pre = `${m[1]}/${q.prefix ? `${q.prefix}/` : ''}`;
      const names = new Map<string, boolean>();
      for (const k of objects.keys()) {
        if (!k.startsWith(pre)) continue;
        const rest = k.slice(pre.length);
        const i = rest.indexOf('/');
        names.set(i < 0 ? rest : rest.slice(0, i), i >= 0);
      }
      const all = [...names].sort(([a], [b]) => (a < b ? -1 : 1));
      const size = Math.min(q.limit, opts.pageCap ?? Infinity);
      const page = all.slice(q.offset, q.offset + size).map(([name, folder]) => ({ name, id: folder ? null : `id-${name}` }));
      return new Response(JSON.stringify(page), { status: 200 });
    }
    if ((m = path.match(/^\/object\/authenticated\/([^/]+)\/(.+)$/)) && method === 'GET') {
      const body = objects.get(`${m[1]}/${decodeURIComponent(m[2])}`);
      return body === undefined ? notFound() : new Response(body, { status: 200 });
    }
    if ((m = path.match(/^\/object\/([^/]+)\/(.+)$/)) && method === 'POST') {
      objects.set(`${m[1]}/${decodeURIComponent(m[2])}`, String(init.body));
      return new Response('{}', { status: 200 });
    }
    if ((m = path.match(/^\/object\/([^/]+)$/)) && method === 'DELETE') {
      for (const p of (JSON.parse(String(init.body)) as { prefixes: string[] }).prefixes) objects.delete(`${m[1]}/${p}`);
      return new Response('[]', { status: 200 });
    }
    return new Response('unexpected', { status: 500 });
  }) as typeof fetch;
  return { fn, objects, buckets, calls };
}

describe('the real Supabase adapter end to end (recorded fetch)', () => {
  const seedLive = (objects: Map<string, string>) => {
    const tmp = new Map<string, string>();
    seed(tmp);
    for (const [k, v] of tmp) objects.set(`veedu/${k}`, v);
  };

  it('reads the live bucket only and writes and deletes only in veedu-backups', async () => {
    const srv = fakeSupabaseServer();
    seedLive(srv.objects);
    srv.objects.set('veedu-backups/2026-10-01/manifest.json', '{}');
    srv.objects.set('veedu-backups/2026-10-01/trees/keyA.json', 'old');
    srv.objects.set('veedu-backups/2026-10-01/keepers/k1.json', 'old');
    const liveBefore = [...srv.objects].filter(([k]) => k.startsWith('veedu/'));
    const res = await backupRequest(get(`Bearer ${SECRET}`), ENV, (cfg, b) => supabaseBackupStorage({ ...cfg, fetch: srv.fn }, b), { now: NOW });
    expect(res.status).toBe(200);
    expect(srv.buckets.get('veedu-backups')).toEqual({ public: false });

    for (const c of srv.calls) {
      const touchesLive = /^\/(object(\/list|\/authenticated)?|bucket)\/veedu(\/|$)/.test(c.path);
      if (touchesLive) expect((c.method === 'POST' && c.path === '/object/list/veedu') || (c.method === 'GET' && c.path.startsWith('/object/authenticated/veedu/'))).toBe(true);
      if (c.method === 'DELETE' || (c.method === 'POST' && /^\/object\/(?!list\/)/.test(c.path))) expect(c.path).toMatch(/^\/object\/veedu-backups(\/|$)/);
    }
    expect([...srv.objects].filter(([k]) => k.startsWith('veedu/'))).toEqual(liveBefore);
    expect(srv.objects.get('veedu-backups/2026-12-29/trees/keyB.json')).toBe(doc('keyB', 71, 1));
    expect(srv.objects.has('veedu-backups/2026-12-29/keepers/k2.json')).toBe(true);
    expect(srv.objects.has('veedu-backups/2026-12-29/manifest.json')).toBe(true);
  });

  it('deletes old folders with one call to the backup bucket\'s address', async () => {
    const srv = fakeSupabaseServer();
    seedLive(srv.objects);
    srv.buckets.set('veedu-backups', { public: false });
    srv.objects.set('veedu-backups/2026-10-01/manifest.json', '{}');
    srv.objects.set('veedu-backups/2026-10-01/trees/keyA.json', 'old');
    await runBackup(supabaseBackupStorage({ url: 'https://ref.supabase.co', key: 'sb_secret_test', bucket: 'veedu', fetch: srv.fn }, 'veedu-backups'), { now: NOW });
    const deletes = srv.calls.filter((c) => c.method === 'DELETE');
    expect(deletes.map((c) => c.path)).toEqual(['/object/veedu-backups']);
    expect(JSON.parse(deletes[0].body!).prefixes.sort()).toEqual(['2026-10-01/manifest.json', '2026-10-01/trees/keyA.json']);
    expect([...srv.objects.keys()].some((k) => k.startsWith('veedu-backups/2026-10-01/'))).toBe(false);
  });

  it('gives every Supabase call a time limit', async () => {
    const srv = fakeSupabaseServer();
    seedLive(srv.objects);
    await runBackup(supabaseBackupStorage({ url: 'https://ref.supabase.co', key: 'sb_secret_test', bucket: 'veedu', fetch: srv.fn }, 'veedu-backups'), { now: NOW });
    expect(srv.calls.length).toBeGreaterThan(10);
    expect(srv.calls.filter((c) => !c.signal)).toEqual([]);
  });

  it('lists past 1000 items, and past a server that caps pages lower', async () => {
    for (const pageCap of [undefined, 100]) {
      const srv = fakeSupabaseServer({ pageCap });
      for (let i = 0; i < 2345; i++) srv.objects.set(`veedu/keepers/k${String(i).padStart(4, '0')}.json`, '{}');
      const s = supabaseBackupStorage({ url: 'https://ref.supabase.co', key: 'sb_secret_test', bucket: 'veedu', fetch: srv.fn }, 'veedu-backups');
      const names = await s.listLive('keepers');
      expect(names).toHaveLength(2345);
      expect(new Set(names.map((n) => n.name)).size).toBe(2345);
      const offsets = srv.calls.map((c) => JSON.parse(c.body!).offset as number);
      expect(offsets[offsets.length - 1]).toBe(2345); // the last call is the empty page
    }
  });
});

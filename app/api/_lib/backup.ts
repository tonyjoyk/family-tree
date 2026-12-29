import { createHash, timingSafeEqual } from 'node:crypto';
import { photoIds } from './applyEdits';
import { error, json } from './http';
import { treeNumber } from './metrics';
import { addDays, rollUp, type RollupResult, type TreeRow, treeRow } from './rollup';
import { type SupabaseConfig, supabaseConfigFromEnv } from './supabaseStore';
import type { TreeDoc } from './types';

/**
 * Daily backup of every family tree (owner approved, 29 Dec 2026). A Vercel cron calls GET /api/backup
 * with `Authorization: Bearer <CRON_SECRET>`. The run copies into a PRIVATE bucket (default
 * `veedu-backups`), under `YYYY-MM-DD/` (UTC date of the run):
 * - `trees/<key>.json`: the latest version file of each tree (`trees/<key>/s/<seq>.json` in the live
 *   bucket; the doc's `version` is the seq);
 * - `keepers/<name>.json`: the keeper files, copied as they are (already sealed);
 * - `manifest.json`: counts, bytes, duration and errors only (no names, keys or numbers).
 * Photos are not copied (size and budget); only their count is recorded.
 *
 * Safety: the live side is read-only by construction (BackupStorage has no live write or delete).
 * Files already in today's folder are skipped, so a second run in a day copies only what is new and
 * is cheap. The run stops before `budgetMs`; an unfinished run records where it stopped
 * (`nextIndex` for trees, `keeperNext` for keepers), and the next run starts there. A failing tree
 * is counted and the run goes on. Every Supabase call has a 10 s time limit. Folders older than 30
 * days are deleted, only after a complete run today (so failing runs never eat the last good
 * backups). An incomplete run answers 500, so the Vercel cron log shows it. Restore is by hand
 * (WAYS-OF-WORKING.md, "Daily backups and restoring a tree").
 *
 * Usage counts (success-metrics.md section 7): with `metricsSecret`, each tree copied also gives a
 * row of counts (`rollup.ts`), kept by tree number in `<day>/tree-stats.json`; after a complete run
 * the roll-up writes `stats/<day>.json` from the rows and the phone's event files, and deletes raw
 * each day's raw events once its summary is written. All of it stays in the backup bucket.
 */

export interface Entry {
  name: string;
  folder: boolean;
}

/** The storage the backup needs. No call writes or deletes in the live bucket. */
export interface BackupStorage {
  /** Creates the backup bucket as private if missing; throws if it exists and is public. */
  ensurePrivateBucket(): Promise<void>;
  /** Direct children of a folder of the live bucket. */
  listLive(prefix: string): Promise<Entry[]>;
  /** Null when missing. */
  readLive(path: string): Promise<string | null>;
  listBackup(prefix: string): Promise<Entry[]>;
  readBackup(path: string): Promise<string | null>;
  /** Overwrites (a second run the same day is safe). */
  writeBackup(path: string, body: string): Promise<void>;
  deleteBackup(paths: string[]): Promise<void>;
}

export const BACKUP = {
  bucket: 'veedu-backups',
  keepDays: 30,
  /** Stop starting new work after this long (the function may run 60 s; vercel.json). */
  budgetMs: 40_000,
  /** Time limit of each Supabase call, so one stalled request cannot outrun the function. */
  callTimeoutMs: 10_000,
  /** Old folders deleted per run at most, so retention cannot eat the time budget. */
  maxFoldersDeletedPerRun: 5,
  maxErrorsRecorded: 20,
} as const;

export interface Manifest {
  v: 1;
  day: string;
  startedAt: string;
  durationMs: number;
  /** Every live tree and keeper is in today's folder. */
  complete: boolean;
  /** Runs today (a manual run after the cron adds one). */
  runs: number;
  trees: { live: number; inBackup: number; copied: number; failed: number };
  keepers: { live: number; inBackup: number; copied: number; failed: number };
  bytesCopied: number;
  /** Photos referenced by the trees copied in this run; the files themselves are not copied. */
  photos: number;
  retention: { deletedFolders: number; deletedFiles: number; folders: number };
  /** Where an unfinished run stopped, in sorted tree order; the next day's run starts here. */
  nextIndex?: number;
  /** Where an unfinished run stopped in the sorted keepers; the next run starts there. */
  keeperNext?: number;
  errors: { step: string; message: string }[];
  /** The usage roll-up; missing when counting is not set up. */
  metrics?: RollupResult;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const SEQ = /^(\d{1,9})\.json$/;
const dayOf = (d: Date) => d.toISOString().slice(0, 10);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
/** Error text without anything that could be a key or a file name. */
const clean = (e: unknown) =>
  String(e instanceof Error ? e.message : e)
    .replace(/[A-Za-z0-9_-]{12,}/g, '…')
    .slice(0, 80);

export interface RunOptions {
  now: Date;
  /** Milliseconds; defaults to Date.now. Tests move it to exercise the time budget. */
  clock?: () => number;
  budgetMs?: number;
  /** TREE_KEY_SECRET: turns on the usage roll-up (tree numbers are made with it). */
  metricsSecret?: string;
  log?: (msg: string, extra?: Record<string, unknown>) => void;
}

export async function runBackup(s: BackupStorage, o: RunOptions): Promise<Manifest> {
  const clock = o.clock ?? Date.now;
  const t0 = clock();
  const budget = o.budgetMs ?? BACKUP.budgetMs;
  const late = () => clock() - t0 > budget;
  const day = dayOf(o.now);
  const errors: Manifest['errors'] = [];
  const fail = (step: string, e: unknown) => {
    if (errors.length < BACKUP.maxErrorsRecorded) errors.push({ step, message: clean(e) });
  };

  await s.ensurePrivateBucket();
  const keys = (await s.listLive('trees')).filter((e) => e.folder).map((e) => e.name).sort();
  const filesIn = async (prefix: string, ext = '.json') =>
    new Set((await s.listBackup(prefix)).filter((e) => !e.folder && e.name.endsWith(ext)).map((e) => e.name));
  const doneTrees = await filesIn(`${day}/trees`);
  const today = await readManifest(s, `${day}/manifest.json`);

  // An unfinished run (today's, else yesterday's): start where it stopped, so the tail of a list
  // is not always last.
  const prev = today ?? (await readManifest(s, `${dayOf(new Date(o.now.getTime() - 86_400_000))}/manifest.json`));
  const resumeAt = (v: unknown, n: number) => (prev && !prev.complete && typeof v === 'number' && Number.isInteger(v) && v > 0 && v < n ? v : 0);
  const start = resumeAt(prev?.nextIndex, keys.length);

  const secret = o.metricsSecret && o.metricsSecret.length >= 16 ? o.metricsSecret : null;
  const rowDay = addDays(day, -1);
  const month = day.slice(0, 7);
  const rows = new Map<string, TreeRow>();
  /** Trees whose file could not be read as a tree: left out of the counts, not a reason to stop them. */
  const noRow = new Set<string>();
  const addRow = (key: string, body: string) => {
    if (!secret) return;
    try {
      rows.set(key, treeRow(body, key, secret, rowDay, month));
    } catch {
      noRow.add(key);
      fail('tree-row', 'tree file is not valid JSON');
    }
  };

  const trees = { live: keys.length, inBackup: 0, copied: 0, failed: 0 };
  let bytes = 0;
  let photos = 0;
  let nextIndex: number | undefined;
  for (let n = 0; n < keys.length; n++) {
    const i = (start + n) % keys.length;
    const key = keys[i];
    if (doneTrees.has(`${key}.json`)) continue;
    if (late()) {
      nextIndex = i;
      break;
    }
    try {
      const seqs = (await s.listLive(`trees/${key}/s`)).flatMap((e) => {
        const m = !e.folder && e.name.match(SEQ);
        return m ? [Number(m[1])] : [];
      });
      if (!seqs.length) throw new Error('no version files');
      const body = await s.readLive(`trees/${key}/s/${Math.max(...seqs)}.json`);
      if (body === null) throw new Error('version file missing');
      try {
        photos += photoIds(JSON.parse(body) as Pick<TreeDoc, 'people'>).size;
      } catch {
        fail('photo-count', 'tree file is not valid JSON');
      }
      await s.writeBackup(`${day}/trees/${key}.json`, body);
      doneTrees.add(`${key}.json`);
      addRow(key, body);
      trees.copied++;
      bytes += Buffer.byteLength(body, 'utf8');
    } catch (e) {
      trees.failed++;
      fail('tree', e);
    }
  }
  trees.inBackup = keys.filter((k) => doneTrees.has(`${k}.json`)).length;

  const keepers = { live: 0, inBackup: 0, copied: 0, failed: 0 };
  let keepersListed = false;
  let keeperNext: number | undefined;
  if (nextIndex === undefined) {
    try {
      const names = (await s.listLive('keepers')).filter((e) => !e.folder && e.name.endsWith('.json')).map((e) => e.name).sort();
      keepersListed = true;
      keepers.live = names.length;
      const done = await filesIn(`${day}/keepers`);
      const kStart = resumeAt(prev?.keeperNext, names.length);
      for (let n = 0; n < names.length; n++) {
        const i = (kStart + n) % names.length;
        const name = names[i];
        if (done.has(name)) continue;
        if (late()) {
          keeperNext = i;
          break;
        }
        try {
          const body = await s.readLive(`keepers/${name}`);
          if (body === null) throw new Error('keeper file missing');
          await s.writeBackup(`${day}/keepers/${name}`, body);
          done.add(name);
          keepers.copied++;
          bytes += Buffer.byteLength(body, 'utf8');
        } catch (e) {
          keepers.failed++;
          fail('keeper', e);
        }
      }
      keepers.inBackup = names.filter((n) => done.has(n)).length;
    } catch (e) {
      fail('keepers-list', e);
    }
  }

  const complete =
    nextIndex === undefined && keeperNext === undefined && keepersListed && trees.inBackup === trees.live && keepers.inBackup === keepers.live;

  // Tree rows: this run's, the earlier runs' today (by tree number), and any still missing from today's copies.
  let rowsComplete = false;
  if (secret) {
    try {
      const saved = new Map<string, TreeRow>();
      try {
        const body = await s.readBackup(`${day}/tree-stats.json`);
        for (const r of body ? ((JSON.parse(body) as { rows?: TreeRow[] }).rows ?? []) : []) if (r && typeof r.tree === 'string') saved.set(r.tree, r);
      } catch {
        // Unreadable: worked out again below.
      }
      rowsComplete = true;
      for (const key of keys) {
        if (rows.has(key) || noRow.has(key) || !doneTrees.has(`${key}.json`)) continue;
        const kept = saved.get(treeNumber(secret, key));
        if (kept) {
          rows.set(key, kept);
          continue;
        }
        if (late()) {
          rowsComplete = false;
          break;
        }
        const body = await s.readBackup(`${day}/trees/${key}.json`);
        if (body) addRow(key, body);
      }
      await s.writeBackup(`${day}/tree-stats.json`, JSON.stringify({ v: 1, day, rows: keys.flatMap((k) => (rows.has(k) ? [rows.get(k)!] : [])) }));
    } catch (e) {
      rowsComplete = false;
      fail('tree-stats', e);
    }
  }

  const retention = { deletedFolders: 0, deletedFiles: 0, folders: 0 };
  // Only after a complete run today: today's folder is then the newest complete backup, and it is
  // never deleted (only folders before today are). A failing run deletes nothing.
  if (complete && !late()) {
    try {
      const days = (await s.listBackup('')).filter((e) => e.folder && DAY.test(e.name)).map((e) => e.name).sort();
      const old = days.filter((d) => d < day && daysBetween(d, day) > BACKUP.keepDays);
      retention.folders = days.length;
      for (const d of old.slice(0, BACKUP.maxFoldersDeletedPerRun)) {
        if (late()) break;
        const files = await filesUnder(s, d, 3);
        if (files.length) await s.deleteBackup(files);
        retention.deletedFolders++;
        retention.deletedFiles += files.length;
        retention.folders--;
      }
    } catch (e) {
      fail('retention', e);
    }
  }

  let metrics: RollupResult | undefined;
  if (secret) {
    const blank: RollupResult = { ok: false, rows: rows.size, eventFiles: 0, statsWritten: [], deletedEventDays: 0, deletedStats: 0 };
    if (!complete) metrics = { ...blank, error: 'backup incomplete' };
    else if (!rowsComplete || rows.size + noRow.size !== keys.length) metrics = { ...blank, error: 'tree rows incomplete' };
    else if (late()) metrics = { ...blank, error: 'out of time' };
    else {
      try {
        metrics = await rollUp({
          storage: s,
          day,
          rows: [...rows.values()],
          backupComplete: complete,
          late,
          completeOn: async (d) => (await readManifest(s, `${d}/manifest.json`))?.complete === true,
        });
      } catch (e) {
        metrics = { ...blank, error: clean(e) };
      }
    }
  }

  const manifest: Manifest = {
    v: 1,
    day,
    startedAt: o.now.toISOString(),
    durationMs: clock() - t0,
    complete,
    runs: (today?.runs ?? 0) + 1,
    trees,
    keepers,
    bytesCopied: bytes,
    photos,
    retention,
    ...(nextIndex !== undefined ? { nextIndex } : {}),
    ...(keeperNext !== undefined ? { keeperNext } : {}),
    errors,
    ...(metrics ? { metrics } : {}),
  };
  await s.writeBackup(`${day}/manifest.json`, JSON.stringify(manifest, null, 1));
  o.log?.('backup', {
    complete,
    trees: trees.inBackup,
    treesLive: trees.live,
    treesCopied: trees.copied,
    treesFailed: trees.failed,
    keepers: keepers.inBackup,
    keepersFailed: keepers.failed,
    photos,
    bytes,
    deletedFolders: retention.deletedFolders,
    errors: errors.length,
    metrics: metrics ? (metrics.ok ? 'ok' : metrics.error) : 'off',
    ms: manifest.durationMs,
  });
  return manifest;
}

async function readManifest(s: BackupStorage, path: string): Promise<Manifest | null> {
  try {
    const body = await s.readBackup(path);
    return body ? (JSON.parse(body) as Manifest) : null;
  } catch {
    return null;
  }
}

/** Every file under a backup folder, at most `depth` levels down (a day folder is two deep). */
async function filesUnder(s: BackupStorage, prefix: string, depth: number): Promise<string[]> {
  const out: string[] = [];
  for (const e of await s.listBackup(prefix)) {
    const p = `${prefix}/${e.name}`;
    if (!e.folder) out.push(p);
    else if (depth > 1) out.push(...(await filesUnder(s, p, depth - 1)));
  }
  return out;
}

// ---------------------------------------------------------------- the request

/** True only for exactly `Bearer <CRON_SECRET>`, compared in constant time; never when the secret is unset or short. */
export function cronAuthorized(header: string | null, secret: string | undefined): boolean {
  const want = secret?.trim();
  if (!want || want.length < 16) return false;
  const a = createHash('sha256').update(header ?? '', 'utf8').digest();
  const b = createHash('sha256').update(`Bearer ${want}`, 'utf8').digest();
  return timingSafeEqual(a, b);
}

const BUCKET_NAME = /^[a-z0-9][a-z0-9_-]{2,62}$/;

export async function backupRequest(
  req: Request,
  env: Record<string, string | undefined>,
  storageFor: (cfg: SupabaseConfig, backupBucket: string) => BackupStorage = supabaseBackupStorage,
  opts: Omit<RunOptions, 'now'> & { now?: Date } = {},
): Promise<Response> {
  if (!cronAuthorized(req.headers.get('authorization'), env.CRON_SECRET)) return error(401, 'unauthorized', 'Not allowed.');
  const store = env.TREE_STORE ?? 'blob';
  if (store !== 'blob' || env.STORE_BACKEND !== 'supabase') return json(200, { skipped: true, reason: 'storage is not Supabase' });
  const cfg = supabaseConfigFromEnv(env);
  const bucket = env.BACKUP_BUCKET?.trim() || BACKUP.bucket;
  if (!cfg || !BUCKET_NAME.test(bucket) || bucket === cfg.bucket) return error(500, 'not-configured', 'Backup is not set up.');
  try {
    const manifest = await runBackup(storageFor(cfg, bucket), { metricsSecret: env.TREE_KEY_SECRET, ...opts, now: opts.now ?? new Date() });
    // An incomplete run (a failing tree or keeper, or out of time), or a roll-up that did not finish,
    // answers 500 with the same counts, so the Vercel cron log shows it.
    const ok = manifest.complete && (!manifest.metrics || manifest.metrics.ok);
    return json(ok ? 200 : 500, manifest, { 'Cache-Control': 'no-store' });
  } catch (e) {
    opts.log?.('backup failed', { err: clean(e) });
    return error(500, 'backup-failed', clean(e));
  }
}

// ---------------------------------------------------------------- Supabase

const enc = (path: string) => path.split('/').map(encodeURIComponent).join('/');
const missing = (status: number, text = '') => status === 404 || (status === 400 && /not.?found|NoSuchKey|"statusCode"\s*:\s*"404"/i.test(text));

/** BackupStorage on Supabase Storage (REST, the service key the store already uses). */
export function supabaseBackupStorage(cfg: SupabaseConfig, backupBucket: string): BackupStorage {
  if (backupBucket === cfg.bucket) throw new Error('the backup bucket must not be the live bucket');
  const fetchFn = cfg.fetch ?? fetch;
  // Every call has a time limit: undici would otherwise wait minutes for a stalled answer.
  const f = (url: string, init: RequestInit = {}) => fetchFn(url, { ...init, signal: AbortSignal.timeout(BACKUP.callTimeoutMs) });
  const base = `${cfg.url}/storage/v1`;
  const auth: Record<string, string> = cfg.key.startsWith('sb_') ? { apikey: cfg.key } : { authorization: `Bearer ${cfg.key}`, apikey: cfg.key };
  const jsonHeaders = { ...auth, 'content-type': 'application/json' };

  async function list(bucket: string, prefix: string): Promise<Entry[]> {
    const out: Entry[] = [];
    // Stop only on an empty page: a server that caps pages below 1000 must not end the listing early.
    for (let offset = 0; ; ) {
      const res = await f(`${base}/object/list/${bucket}`, {
        method: 'POST',
        headers: jsonHeaders,
        body: JSON.stringify({ prefix, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }),
      });
      if (!res.ok) throw new Error(`list failed: ${res.status}`);
      const items = (await res.json()) as { name: string; id: string | null }[];
      if (!items.length) return out;
      for (const it of items) out.push({ name: it.name, folder: !it.id });
      offset += items.length;
    }
  }

  async function read(bucket: string, path: string): Promise<string | null> {
    const res = await f(`${base}/object/authenticated/${bucket}/${enc(path)}`, { headers: auth, cache: 'no-store' as RequestCache });
    if (res.ok) return res.text();
    if (missing(res.status, await res.text())) return null;
    throw new Error(`read failed: ${res.status}`);
  }

  async function bucketInfo(): Promise<{ public: boolean } | null> {
    const res = await f(`${base}/bucket/${backupBucket}`, { headers: auth });
    if (res.ok) return (await res.json()) as { public: boolean };
    if (missing(res.status, await res.text())) return null;
    throw new Error(`bucket check failed: ${res.status}`);
  }

  return {
    async ensurePrivateBucket() {
      let info = await bucketInfo();
      if (!info) {
        const res = await f(`${base}/bucket`, {
          method: 'POST',
          headers: jsonHeaders,
          body: JSON.stringify({ id: backupBucket, name: backupBucket, public: false }),
        });
        // A run in parallel may have made it first; the check below decides.
        if (!res.ok && res.status !== 409 && res.status !== 400) throw new Error(`bucket create failed: ${res.status}`);
        info = await bucketInfo();
      }
      if (!info) throw new Error('backup bucket missing after create');
      if (info.public !== false) throw new Error('backup bucket is public; refusing to write');
    },
    listLive: (prefix) => list(cfg.bucket, prefix),
    readLive: (path) => read(cfg.bucket, path),
    listBackup: (prefix) => list(backupBucket, prefix),
    readBackup: (path) => read(backupBucket, path),
    async writeBackup(path, body) {
      const res = await f(`${base}/object/${backupBucket}/${enc(path)}`, {
        method: 'POST',
        headers: { ...auth, 'content-type': 'application/json', 'x-upsert': 'true', 'cache-control': 'no-store' },
        body,
      });
      if (!res.ok) throw new Error(`write failed: ${res.status}`);
    },
    async deleteBackup(paths) {
      for (let i = 0; i < paths.length; i += 1000) {
        const res = await f(`${base}/object/${backupBucket}`, {
          method: 'DELETE',
          headers: jsonHeaders,
          body: JSON.stringify({ prefixes: paths.slice(i, i + 1000) }),
        });
        if (!res.ok && !missing(res.status)) throw new Error(`delete failed: ${res.status}`);
      }
    },
  };
}

import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';

import { type BackupStorage, BACKUP, type Entry, supabaseBackupStorage } from './backup';
import { clientAddress, Limiter } from './directory';
import { empty, error, readJson } from './http';
import { verifyKey } from './keys';
import { supabaseConfigFromEnv } from './supabaseStore';

/**
 * Usage counting (success-metrics.md sections 4, 5 and 7). The phone sends `POST /api/m` with
 * `{ c: { <event>: n }, phone?: { back } }`, or `{ opened: <tree key> }` in a call of its own: counts
 * of fixed event names, never anything typed, no names, no person ids, no phone id. A tree is never
 * in the same call as counts or the phone's note, so no record ties a tree to what a visit did. The
 * tree key travels in the body (never the address) and is turned at once into a 12-character tree
 * number that cannot be turned back without the server secret (pseudonymous, not anonymous).
 * Each accepted call is one small file in the PRIVATE backup bucket, `events/<UTC day>/<uuid>.json`,
 * holding `{ c, phone? }` or `{ tree }`: no address, no browser, no time of day in it (storage stamps
 * the object with its write time, so the nightly roll-up deletes a day's files once it is summed).
 * Nothing is logged.
 */

/** The 21 flow events, in the doc's order. Nothing else is accepted. */
export const EVENT_NAMES = [
  // Add a family member
  'add_find_open',
  'add_linked',
  'add_form_open',
  'add_saved',
  'add_failed',
  // Start a tree
  'start_open',
  'start_code_step',
  'start_done',
  'start_refused',
  // Join a tree
  'join_open',
  'join_noresult',
  'join_pick',
  'join_wrongcode',
  'join_done',
  // "Which one is you?"
  'who_shown',
  'who_answered',
  'who_notnow',
  // Share
  'share_open',
  'share_whatsapp',
  'share_copy',
  // Health
  'save_failed',
] as const;
export type EventName = (typeof EVENT_NAMES)[number];
const NAMES = new Set<string>(EVENT_NAMES);

export const METRICS = {
  maxBodyBytes: 1024,
  maxCount: 50,
  /** Event files a day, across the store: each instance counts again from storage every `recountEvery` writes. The real guard. */
  maxFilesPerDay: 2000,
  recountEvery: 100,
  /**
   * Calls per address per window, in memory only (the address is never stored). Loose: many phones
   * share one mobile carrier address (carrier-grade NAT), so this only stops one runaway sender.
   */
  perAddress: { max: 600, windowMs: 10 * 60_000 },
  treeNumberLength: 12,
  /** At roll-up, no event name counts more than this a day; anything above is held to it and the day marked capped. */
  maxPerNamePerDay: 500,
  /** Raw files of a day whose roll-up keeps failing are deleted after this many days regardless (summed first if possible). */
  keepRawDays: 7,
  /** Daily stats files are kept this long (13 months). */
  keepStatsDays: 396,
  /** Tree rows at or over this many of the monthly writes are "near the limit" (of 1,500). */
  nearLimitWrites: 1200,
} as const;

/** What one event file holds. */
export interface EventFile {
  c?: Partial<Record<EventName, number>>;
  phone?: { back: boolean };
  tree?: string;
}

/**
 * The tree number: base64url HMAC-SHA256(secret, `metrics-tree:<key>`), first 12 characters. Its own
 * label, so it matches no other tag made from the key (photo folder, keeper, search entry).
 */
export function treeNumber(secret: string, key: string): string {
  if (!secret || secret.length < 16) throw new Error('TREE_KEY_SECRET is missing or too short');
  return createHmac('sha256', secret).update(`metrics-tree:${key}`).digest('base64url').slice(0, METRICS.treeNumberLength);
}

const plain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v) && Object.getPrototypeOf(v) === Object.prototype;
/** A whole number from 1; anything over 50 is held to 50 (a phone sends at most 50 of a name at once). */
const count = (v: unknown): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v >= 1;

export type Checked = { ok: true; c: EventFile['c']; back?: boolean; key?: string } | { ok: false; why: string };

/**
 * The allow-list: only the 21 names with whole counts (over 50 held to 50), `phone.back` as true/false,
 * or a valid tree key alone. Anything else is refused, and so is a tree with counts or the phone's note.
 */
export function checkEvents(body: unknown, secret: string): Checked {
  if (!plain(body)) return { ok: false, why: 'not an object' };
  for (const k of Object.keys(body)) if (k !== 'c' && k !== 'phone' && k !== 'opened') return { ok: false, why: 'unknown field' };
  const c: EventFile['c'] = {};
  if (body.c !== undefined) {
    if (!plain(body.c)) return { ok: false, why: 'c is not an object' };
    for (const [name, n] of Object.entries(body.c)) {
      if (!NAMES.has(name)) return { ok: false, why: 'unknown event' };
      if (!count(n)) return { ok: false, why: 'bad count' };
      c[name as EventName] = Math.min(n, METRICS.maxCount);
    }
  }
  let back: boolean | undefined;
  if (body.phone !== undefined) {
    if (!plain(body.phone) || Object.keys(body.phone).length !== 1 || typeof body.phone.back !== 'boolean') return { ok: false, why: 'bad phone' };
    back = body.phone.back;
  }
  let key: string | undefined;
  if (body.opened !== undefined) {
    if (body.c !== undefined || body.phone !== undefined) return { ok: false, why: 'tree with counts' };
    if (!verifyKey(secret, body.opened)) return { ok: false, why: 'bad tree' };
    key = body.opened;
  }
  if (!Object.keys(c).length && back === undefined && key === undefined) return { ok: false, why: 'empty' };
  return { ok: true, c, ...(back !== undefined ? { back } : {}), ...(key ? { key } : {}) };
}

/** The file stored for a checked call: counts and the phone's note, or a tree number alone (never the key). */
export function eventFile(ok: Extract<Checked, { ok: true }>, secret: string): EventFile {
  if (ok.key) return { tree: treeNumber(secret, ok.key) };
  return { c: ok.c, ...(ok.back !== undefined ? { phone: { back: ok.back } } : {}) };
}

// ---------------------------------------------------------------- where events go

/** Only the backup side of BackupStorage: the metrics code has no way to reach the live bucket. */
export type PrivateStorage = Pick<BackupStorage, 'ensurePrivateBucket' | 'listBackup' | 'readBackup' | 'writeBackup' | 'deleteBackup'>;

/**
 * The private storage for counts: the backup bucket on Supabase; on the local dev server, the folder
 * in METRICS_DIR. Null when neither is set up (counts are then dropped).
 */
export function privateStorageFromEnv(env: Record<string, string | undefined>): PrivateStorage | null {
  if ((env.TREE_STORE ?? 'blob') === 'blob' && env.STORE_BACKEND === 'supabase') {
    const cfg = supabaseConfigFromEnv(env);
    const bucket = env.BACKUP_BUCKET?.trim() || BACKUP.bucket;
    if (!cfg || bucket === cfg.bucket) return null;
    const s = supabaseBackupStorage(cfg, bucket);
    return { ensurePrivateBucket: s.ensurePrivateBucket, listBackup: s.listBackup, readBackup: s.readBackup, writeBackup: s.writeBackup, deleteBackup: s.deleteBackup };
  }
  if (env.TREE_STORE === 'files' && env.METRICS_DIR) return fileStorage(env.METRICS_DIR);
  return null;
}

/** A folder on disk with the same listing shape as Supabase (local dev server and tests). */
export function fileStorage(root: string): PrivateStorage {
  const base = resolve(root);
  const at = (p: string) => {
    const f = resolve(base, p);
    if (f !== base && !f.startsWith(base + sep)) throw new Error('outside the metrics folder');
    return f;
  };
  return {
    async ensurePrivateBucket() {
      await mkdir(base, { recursive: true });
    },
    async listBackup(prefix) {
      try {
        const items = await readdir(at(prefix), { withFileTypes: true });
        return items.map((d): Entry => ({ name: d.name, folder: d.isDirectory() })).sort((a, b) => (a.name < b.name ? -1 : 1));
      } catch {
        return [];
      }
    },
    async readBackup(p) {
      try {
        return await readFile(at(p), 'utf8');
      } catch {
        return null;
      }
    },
    async writeBackup(p, body) {
      const f = at(p);
      await mkdir(dirname(f), { recursive: true });
      await writeFile(f, body);
    },
    async deleteBackup(paths) {
      for (const p of paths) await rm(at(p), { force: true });
    },
  };
}

// ---------------------------------------------------------------- POST /api/m

export interface IngestState {
  limiter: Limiter;
  /** Event files written on a day (only today's is kept), seeded from a listing on the first call of the day. */
  daily: Map<string, number>;
  /** The private-bucket check, made once per warm instance. */
  bucketOk: Promise<void> | null;
}

export const newIngestState = (): IngestState => ({ limiter: new Limiter(METRICS.perAddress.max, METRICS.perAddress.windowMs), daily: new Map(), bucketOk: null });
const instanceState = newIngestState();

export interface IngestDeps {
  storage: PrivateStorage | null;
  secret: string;
  now?: () => Date;
  state?: IngestState;
}

export async function ingest(req: Request, deps: IngestDeps): Promise<Response> {
  const now = (deps.now ?? (() => new Date()))();
  const st = deps.state ?? instanceState;
  const addr = clientAddress(req);
  if (addr) {
    if (st.limiter.wait(addr, now.getTime()) > 0) return error(429, 'slow-down', 'Too many.');
    st.limiter.hit(addr, now.getTime());
  }
  const body = await readJson(req, METRICS.maxBodyBytes);
  if (!body.ok) return body.response;
  const checked = checkEvents(body.value, deps.secret);
  if (!checked.ok) return error(400, 'bad-request', 'Not accepted.');
  if (!deps.storage) return error(503, 'not-configured', 'Counting is off.');
  const storage = deps.storage;
  const day = now.toISOString().slice(0, 10);
  try {
    // Never write unless the bucket is private (checked once per warm instance; a failure is checked again next time).
    st.bucketOk ??= storage.ensurePrivateBucket().catch((e) => {
      st.bucketOk = null;
      throw e;
    });
    await st.bucketOk;
    // Counted from storage on the first call of the day and every 100 writes after, so instances can't add up past the cap.
    const known = st.daily.get(day);
    if (known === undefined || known % METRICS.recountEvery === 0) {
      if (known === undefined) st.daily.clear();
      st.daily.set(day, Math.max(known ?? 0, (await storage.listBackup(`events/${day}`)).filter((e) => !e.folder).length));
    }
    const n = st.daily.get(day)!;
    if (n >= METRICS.maxFilesPerDay) return error(429, 'full', 'Enough for today.');
    st.daily.set(day, n + 1);
    await storage.writeBackup(`events/${day}/${randomUUID()}.json`, JSON.stringify(eventFile(checked, deps.secret)));
  } catch {
    return error(503, 'not-saved', 'Not saved.');
  }
  return empty(204);
}

// ---------------------------------------------------------------- GET /api/stats auth

/** True only for exactly `Bearer <STATS_SECRET>`, compared in constant time; never when the secret is unset or under 32 characters. */
export function statsAuthorized(header: string | null, secret: string | undefined): boolean {
  const want = secret?.trim();
  if (!want || want.length < 32) return false;
  const a = createHash('sha256').update(header ?? '', 'utf8').digest();
  const b = createHash('sha256').update(`Bearer ${want}`, 'utf8').digest();
  return timingSafeEqual(a, b);
}

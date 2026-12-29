import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { FindEntry } from './familyCode';
import { LIMITS } from './limits';
import type { FileStore, TreeStore } from './store';

/**
 * Storage layout for many family trees (multi-tree-mvp-plan.md section 5). Every folder name is
 * derived from TREE_KEY_SECRET, so the public bucket leaks nothing by path.
 *
 * - Search entry: `find/<secret folder>/<base64url name>.<YYYYMM>.<findId>[.<base64url startedBy>]`,
 *   a tiny create-only file. One list() of the folder answers every search (cached for a minute).
 *   Entries written before starters have three parts and still parse.
 * - findId -> key: `find-ids/<secret name>.json` = {"key": ...}, create-only.
 * - Wrong codes per tree: `guard/<secret folder>/w.<ms>.<random>` per wrong try and `p.<ms>` when
 *   joining by code pauses. Create-only files counted with one list(): the Supabase store has no
 *   compare-and-swap for plain files, and at most 20 are written per tree per hour.
 */

const tag = (secret: string, label: string, n: number) => createHmac('sha256', secret).update(label).digest('base64url').slice(0, n);

export const FIND_ID_PATTERN = /^[A-Za-z0-9_-]{16}$/;
export const mintFindId = () => randomBytes(12).toString('base64url');

export const findFolder = (secret: string) => `find/${tag(secret, 'find-folder', 22)}/`;
export const findIdPath = (secret: string, findId: string) => `find-ids/${tag(secret, `find-id:${findId}`, 32)}.json`;
/** The starter's sealed number (keeper.ts), one file per tree, outside the tree's folder. */
export const keeperPath = (secret: string, key: string) => `keepers/${tag(secret, `keeper:${key}`, 32)}.json`;
export const guardFolder = (secret: string, key: string) => `guard/${tag(secret, `guard:${key}`, 22)}/`;
/**
 * One small file per tree made since many family trees (with a code or not), so one list counts the
 * trees for MAX_TREES. Its body is {findId?}, so a tree that can no longer be read can still be taken
 * out of search when it is deleted.
 */
export const treeMarkFolder = (secret: string) => `tree-marks/${tag(secret, 'tree-marks', 22)}/`;
export const treeMarkPath = (secret: string, key: string) => `${treeMarkFolder(secret)}${tag(secret, `tree-mark:${key}`, 22)}`;

/** The search entry of a tree. The name is base64url so any script is a safe storage path. */
export function entryPath(secret: string, e: FindEntry): string {
  const name = Buffer.from([...e.name].slice(0, LIMITS.findNameLength).join(''), 'utf8').toString('base64url');
  const by = e.startedBy ? `.${Buffer.from(e.startedBy, 'utf8').toString('base64url')}` : '';
  return `${findFolder(secret)}${name}.${e.month.replace('-', '')}.${e.findId}${by}`;
}

/** A search entry of either shape: three parts (before starters) or four (with the starter's name). */
export function parseEntry(path: string): FindEntry | null {
  const m = path.match(/([A-Za-z0-9_-]+)\.(\d{4})(\d{2})\.([A-Za-z0-9_-]{16})(?:\.([A-Za-z0-9_-]+))?$/);
  if (!m) return null;
  const name = Buffer.from(m[1], 'base64url').toString('utf8');
  if (!name) return null;
  const startedBy = m[5] ? Buffer.from(m[5], 'base64url').toString('utf8') : '';
  return { name, month: `${m[2]}-${m[3]}`, findId: m[4], ...(startedBy ? { startedBy } : {}) };
}

export function codesMatch(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Lists a folder with whichever store can (the same store that writes the entries, when it can list). */
export function listFiles(deps: { store: TreeStore; files?: FileStore }, prefix: string): Promise<string[]> {
  const s = (typeof (deps.store as Partial<FileStore>).list === 'function' ? deps.store : deps.files) as Partial<FileStore> | undefined;
  if (!s?.list) return Promise.reject(new Error('this store cannot list'));
  return s.list.call(s, prefix);
}

// ---------------------------------------------------------------- per-address limits

/**
 * In-function counters per client address: best effort (each warm instance counts on its own), and
 * the first layer only (the per-tree pause is the one that holds across instances).
 * With `blockMs`, reaching `max` blocks for that long; without, `max` per sliding window.
 */
export class Limiter {
  private hits = new Map<string, number[]>();
  private blocked = new Map<string, number>();
  /** The hits before the one that set a block, so `undo` can lift it. */
  private beforeBlock = new Map<string, number[]>();
  readonly max: number;
  readonly windowMs: number;
  readonly blockMs: number;
  // Plain fields, not parameter properties: the dev server runs this file with Node's type stripping.
  constructor(max: number, windowMs: number, blockMs = 0) {
    this.max = max;
    this.windowMs = windowMs;
    this.blockMs = blockMs;
  }

  private recent(key: string, now: number): number[] {
    return (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
  }

  /** Seconds to wait before trying again; 0 when allowed now. */
  wait(key: string, now: number): number {
    const until = this.blocked.get(key);
    if (until !== undefined) {
      if (until > now) return Math.ceil((until - now) / 1000);
      this.blocked.delete(key);
      this.beforeBlock.delete(key);
    }
    if (this.blockMs) return 0;
    const h = this.recent(key, now);
    return h.length >= this.max ? Math.max(1, Math.ceil((h[0] + this.windowMs - now) / 1000)) : 0;
  }

  /**
   * Gives back the latest hit: an attempt is counted before any storage call (so parallel requests
   * cannot all pass the check), then given back when it should not count (a right code, a refused create).
   */
  undo(key: string): void {
    const before = this.beforeBlock.get(key);
    if (this.blocked.has(key) && before) {
      this.blocked.delete(key);
      this.beforeBlock.delete(key);
      this.hits.set(key, before);
      return;
    }
    const h = this.hits.get(key);
    if (h?.length) h.pop();
  }

  hit(key: string, now: number): void {
    const h = this.recent(key, now);
    h.push(now);
    if (this.blockMs && h.length >= this.max) {
      this.blocked.set(key, now + this.blockMs);
      this.beforeBlock.set(key, h.slice(0, -1));
      this.hits.delete(key);
    } else this.hits.set(key, h);
    if (this.hits.size > 10_000) {
      for (const [k, v] of this.hits) if (!v.length || now - v[v.length - 1] >= this.windowMs) this.hits.delete(k);
    }
  }
}

export interface Limiters {
  find: Limiter;
  create: Limiter;
  joinWrong: Limiter;
}

export const newLimiters = (): Limiters => ({
  find: new Limiter(LIMITS.findPerAddress.max, LIMITS.findPerAddress.windowMs),
  create: new Limiter(LIMITS.createPerAddress.max, LIMITS.createPerAddress.windowMs),
  joinWrong: new Limiter(LIMITS.joinWrongPerAddress.max, LIMITS.joinWrongPerAddress.windowMs, LIMITS.joinWrongPerAddress.blockMs),
});

/** One set per function instance. */
export const instanceLimiters = newLimiters();

/**
 * The caller's address, as Vercel sets it (x-forwarded-for, first entry; else x-real-ip). Null when
 * neither is there, which only happens off Vercel (the local dev server): address limits are skipped.
 */
export function clientAddress(req: Request): string | null {
  const fwd = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = fwd || req.headers.get('x-real-ip')?.trim();
  return ip ? ip.slice(0, 64) : null;
}

/** A short tag of an address for logs, so tries from one place can be grouped without logging the address. */
export const addressTag = (secret: string, addr: string | null) => (addr ? tag(secret, `addr:${addr}`, 8) : 'none');

// ---------------------------------------------------------------- search folder cache

export type FindCache = Map<string, { at: number; paths: string[] }>;
export const instanceFindCache: FindCache = new Map();

// ---------------------------------------------------------------- per-tree pause

/** What the guard folder says now: whether joining by code is paused (ms left), recent wrong tries, and files to clear. */
export function guardState(paths: string[], now: number): { pausedMs: number; recentWrong: number; stale: string[] } {
  const { windowMs, pauseMs } = LIMITS.joinWrongPerTree;
  let pausedMs = 0;
  let recentWrong = 0;
  const stale: string[] = [];
  for (const p of paths) {
    const name = p.slice(p.lastIndexOf('/') + 1);
    const m = name.match(/^([wp])\.(\d{1,15})/);
    if (!m) continue;
    const age = now - Number(m[2]);
    if (m[1] === 'p') {
      if (age < pauseMs) pausedMs = Math.max(pausedMs, pauseMs - age);
      else stale.push(p);
    } else if (age < windowMs) recentWrong++;
    else stale.push(p);
  }
  return { pausedMs, recentWrong, stale };
}

export const wrongTryPath = (folder: string, now: number) => `${folder}w.${now}.${randomBytes(4).toString('hex')}`;
export const pausePath = (folder: string, now: number) => `${folder}p.${now}`;

import { BlobError, BlobNotFoundError, BlobPreconditionFailedError, del, get, head, put } from '@vercel/blob';
import { AlreadyExistsError, PreconditionFailedError, type ReadOptions, type ReadResult, type TreeStore, type WriteOptions } from './store';

/**
 * Production TreeStore on Vercel Blob (`@vercel/blob@^3`). Never calls list().
 *
 * Why versioned paths on the public store: in production (26 Dec 2026) the public store's CDN kept
 * serving the old copy of an overwritten blob for about 5 minutes, whatever its max-age, and query
 * strings did not bypass it. A read-then-`ifMatch` write on one path therefore failed every retry
 * after the first write. head() goes to the Blob API and is always current, and a path that has
 * never been read is never in the CDN.
 *
 * Public layout (default): the logical `trees/<key>/tree.json` is stored as immutable files
 * `trees/<key>/s/<seq>.json`, seq = 1, 2, 3, ...
 * - Compare-and-swap = put `s/<seq+1>.json` with allowOverwrite:false; "already exists" means
 *   someone else wrote first.
 * - The latest seq is found with head() probes forward from a hint: this instance's memory, the
 *   client's ETag (`"s<seq>"`) or baseVersion, or 1. Up to date: one head() (a simple op) that
 *   answers 404. Polls within 20 s of the last check on the same warm instance cost nothing.
 * - Content is read through the CDN; files never change, so a cached copy is always right.
 * Old versions are kept (they double as history); a tree of 300 people is about 90 KB a version.
 *
 * Private layout (TREE_BLOB_ACCESS=private, for a private store): one path, read from origin with
 * useCache:false, written with ifMatch, as in the original architecture.
 */

export interface BlobApi {
  head(path: string): Promise<{ etag: string } | null>;
  /** CDN read, or an origin read for a private store when `fresh`. */
  get(
    path: string,
    opts: { access: 'public' | 'private'; fresh?: boolean; ifNoneMatch?: string },
  ): Promise<{ status: 200; body: string; etag: string } | { status: 304; etag: string } | null>;
  put(path: string, body: string, opts: { access: 'public' | 'private'; createOnly: boolean; ifMatch?: string; cacheMaxAge?: number }): Promise<{ etag: string }>;
  del(paths: string[]): Promise<void>;
}

/** The real SDK calls, with errors mapped to the store's own error types. */
export function sdkBlobApi(token = process.env.BLOB_READ_WRITE_TOKEN): BlobApi {
  return {
    async head(path) {
      try {
        const h = await head(path, { token });
        return { etag: h.etag };
      } catch (err) {
        if (err instanceof BlobNotFoundError) return null;
        throw err;
      }
    },
    async get(path, opts) {
      const res = await get(path, {
        access: opts.access,
        token,
        useCache: opts.access === 'private' && opts.fresh ? false : undefined,
        ifNoneMatch: opts.ifNoneMatch,
      });
      if (!res) return null;
      if (res.statusCode === 304) return { status: 304, etag: res.blob.etag };
      return { status: 200, body: await new Response(res.stream).text(), etag: res.blob.etag };
    },
    async put(path, body, opts) {
      try {
        const res = await put(path, body, {
          access: opts.access,
          token,
          contentType: 'application/json',
          addRandomSuffix: false,
          allowOverwrite: !opts.createOnly,
          ...(opts.ifMatch !== undefined ? { ifMatch: opts.ifMatch } : {}),
          ...(opts.cacheMaxAge !== undefined ? { cacheControlMaxAge: opts.cacheMaxAge } : {}),
        });
        return { etag: res.etag };
      } catch (err) {
        if (err instanceof BlobPreconditionFailedError) throw new PreconditionFailedError();
        if (opts.createOnly && err instanceof BlobError && /already exists/i.test(err.message)) throw new AlreadyExistsError();
        throw err;
      }
    },
    async del(paths) {
      for (let i = 0; i < paths.length; i += 500) await del(paths.slice(i, i + 500), { token });
    },
  };
}

const TREE_FILE = /^(.*)\/tree\.json$/;
const seqPath = (dir: string, seq: number) => `${dir}/s/${seq}.json`;
export const seqEtag = (seq: number) => `"s${seq}"`;
function seqFromEtag(etag: string | undefined): number | null {
  const m = etag?.match(/^(?:W\/)?"s(\d{1,9})"$/);
  return m ? Number(m[1]) : null;
}

export class BlobTreeStore implements TreeStore {
  private api: BlobApi;
  private access: 'public' | 'private';
  /** Latest seq seen per tree in this function instance (warm instances serve many requests). */
  private latest = new Map<string, number>();
  /** When this instance last confirmed `latest` with head(), per tree. */
  private checkedAt = new Map<string, number>();
  /**
   * Polls (non-fresh reads with an If-None-Match) trust a confirmation younger than this and skip
   * head(), so viewers served by one warm instance share one probe per window. First loads and
   * writes always probe.
   */
  pollWindowMs = 20_000;
  now: () => number = () => Date.now();
  /** Counts head() probes (simple ops), for tests and logs. */
  probes = 0;

  constructor(api: BlobApi = sdkBlobApi(), access: 'public' | 'private' = process.env.TREE_BLOB_ACCESS === 'private' ? 'private' : 'public') {
    this.api = api;
    this.access = access;
  }

  private async exists(dir: string, seq: number): Promise<boolean> {
    this.probes++;
    return (await this.api.head(seqPath(dir, seq))) !== null;
  }

  /** The highest seq that exists, or 0 when the tree does not exist. Seqs are contiguous from 1. */
  private async findLatest(dir: string, hint: number | null, maxAgeMs = 0): Promise<number> {
    // This instance's memory is trusted (seqs only grow); a client's hint is checked first.
    let lo = this.latest.get(dir) ?? 0;
    if (lo && maxAgeMs > 0 && this.now() - (this.checkedAt.get(dir) ?? 0) < maxAgeMs && (!hint || hint <= lo)) return lo;
    if (hint && hint > lo && (await this.exists(dir, hint))) lo = hint;
    if (lo === 0) {
      if (!(await this.exists(dir, 1))) return 0;
      lo = 1;
    }
    // Gallop forward, then binary search between the last seq seen and the first one missing.
    let step = 1;
    let hi = lo + 1;
    while (await this.exists(dir, hi)) {
      lo = hi;
      step *= 2;
      hi = lo + step;
    }
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (await this.exists(dir, mid)) lo = mid;
      else hi = mid;
    }
    this.remember(dir, lo);
    this.checkedAt.set(dir, this.now());
    return lo;
  }

  private remember(dir: string, seq: number) {
    if ((this.latest.get(dir) ?? 0) < seq) this.latest.set(dir, seq);
  }

  async read(path: string, opts: ReadOptions): Promise<ReadResult | null> {
    const m = path.match(TREE_FILE);
    if (!m || this.access === 'private') {
      return this.api.get(path, { access: this.access, fresh: opts.fresh, ifNoneMatch: opts.ifNoneMatch });
    }
    const dir = m[1];
    const hint = seqFromEtag(opts.ifNoneMatch) ?? opts.versionHint ?? null;
    // Only polls (a GET carrying the client's ETag) may use the window; a first load always probes.
    const seq = await this.findLatest(dir, hint, !opts.fresh && opts.ifNoneMatch ? this.pollWindowMs : 0);
    if (seq === 0) return null;
    if (opts.ifNoneMatch && seqFromEtag(opts.ifNoneMatch) === seq) return { status: 304, etag: seqEtag(seq) };
    const res = await this.api.get(seqPath(dir, seq), { access: 'public' });
    if (!res || res.status !== 200) {
      // Remembered seq is gone (the tree was deleted): forget it and look again from scratch.
      this.latest.delete(dir);
      this.checkedAt.delete(dir);
      const again = await this.findLatest(dir, null);
      if (again === 0) return null;
      const retry = await this.api.get(seqPath(dir, again), { access: 'public' });
      if (!retry || retry.status !== 200) throw new Error(`version file ${again} could not be read`);
      return { status: 200, body: retry.body, etag: seqEtag(again) };
    }
    return { status: 200, body: res.body, etag: seqEtag(seq) };
  }

  async write(path: string, body: string, opts: WriteOptions): Promise<{ etag: string }> {
    const m = path.match(TREE_FILE);
    if (!m || this.access === 'private') {
      return this.api.put(path, body, { access: this.access, createOnly: !!opts.createOnly, ifMatch: opts.ifMatch, cacheMaxAge: opts.cacheMaxAge });
    }
    const dir = m[1];
    let next: number;
    if (opts.createOnly) next = 1;
    else {
      const base = seqFromEtag(opts.ifMatch);
      if (base === null) throw new PreconditionFailedError();
      next = base + 1;
    }
    try {
      // Immutable, so the CDN may keep it as long as it likes.
      await this.api.put(seqPath(dir, next), body, { access: 'public', createOnly: true, cacheMaxAge: 31536000 });
    } catch (err) {
      if (err instanceof AlreadyExistsError) {
        if (opts.createOnly) throw err;
        this.remember(dir, next);
        throw new PreconditionFailedError();
      }
      throw err;
    }
    this.remember(dir, next);
    this.checkedAt.set(dir, this.now());
    return { etag: seqEtag(next) };
  }

  async delete(paths: string[]): Promise<void> {
    const plain: string[] = [];
    for (const p of paths) {
      const m = p.match(TREE_FILE);
      if (!m || this.access === 'private') {
        plain.push(p);
        continue;
      }
      const latest = await this.findLatest(m[1], null);
      for (let s = 1; s <= latest; s++) plain.push(seqPath(m[1], s));
      this.latest.delete(m[1]);
      this.checkedAt.delete(m[1]);
    }
    if (plain.length) await this.api.del(plain);
  }
}

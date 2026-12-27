import { BlobError, BlobNotFoundError, BlobPreconditionFailedError, del, get, head, list, put } from '@vercel/blob';
import { afterResponse } from './http';
import { AlreadyExistsError, type FileStore, PhotosOffError, PreconditionFailedError, type ReadOptions, type ReadResult, type TreeStore, type WriteOptions } from './store';

/**
 * Production TreeStore on Vercel Blob (`@vercel/blob@^3`). Calls list() only to empty a deleted tree's
 * photo folder (photos-architecture.md section 3); never in normal use.
 *
 * Why versioned paths on the public store: in production (26 Dec 2026) the public store's CDN kept
 * serving the old copy of an overwritten blob for about 5 minutes, whatever its max-age, and query
 * strings did not bypass it. head() goes to the Blob API and is always current, and a path that has
 * never been read is never in the CDN.
 *
 * Public layout (default): the logical `trees/<key>/tree.json` is stored as immutable files
 * `trees/<key>/s/<seq>.json`, seq = 1, 2, 3, ... (seq equals the tree's version).
 * - Compare-and-swap = put `s/<seq+1>.json` with allowOverwrite:false; "already exists" means
 *   someone else wrote first. Verified atomic on production on 26 Dec 2026: 3 rounds of 10
 *   parallel creates on one path, exactly 1 success each (code review M5).
 * - Retention (code review M7): every multiple of 50 is kept for good (these are the backups);
 *   other versions more than 20 behind the latest are deleted, in one batched del() every 10
 *   writes, after the response. So the files that exist are always
 *   {50, 100, ...} ∪ [F, latest] with F <= latest - 19.
 * - Finding the latest seq costs head() probes (simple ops), so it starts from a hint: this
 *   instance's memory, the client's ETag (`"s<seq>"`) or version, or baseVersion. In steady state a
 *   poll costs one head() (seq+1 answers 404) or none (checked within `pollWindowMs` on this warm
 *   instance). With no hint at all (a phone opening the tree for the first time on a cold instance)
 *   it gallops over the multiples of 50, which always exist, then looks inside the last window of 50.
 * - Content is read through the CDN; files never change, so a cached copy is always right.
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
  /** Photo files: public, never overwritten; "already exists" is success. Returns the file's public URL. */
  putFile?(path: string, bytes: Uint8Array, opts: { contentType: string; cacheMaxAge: number }): Promise<{ url: string | null }>;
  list?(prefix: string): Promise<string[]>;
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
    async putFile(path, bytes, opts) {
      try {
        const res = await put(path, Buffer.from(bytes), {
          access: 'public',
          token,
          contentType: opts.contentType,
          addRandomSuffix: false,
          allowOverwrite: false,
          cacheControlMaxAge: opts.cacheMaxAge,
        });
        return { url: res.url };
      } catch (err) {
        if (err instanceof BlobError && /already exists/i.test(err.message)) return { url: null };
        throw err;
      }
    },
    async list(prefix) {
      const out: string[] = [];
      let cursor: string | undefined;
      do {
        const page = await list({ prefix, cursor, token, limit: 1000 });
        for (const b of page.blobs) out.push(b.pathname);
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);
      return out;
    },
  };
}

/** The public store's address, from BLOB_PUBLIC_BASE (for example https://<store>.public.blob.vercel-storage.com). */
export function blobPublicBase(env: string | undefined = process.env.BLOB_PUBLIC_BASE): string | null {
  const v = env?.trim();
  if (!v || !/^https:\/\/[a-z0-9.-]+(\/[^\s?#]*)?$/i.test(v)) return null;
  return v.endsWith('/') ? v : `${v}/`;
}

const TREE_FILE = /^(.*)\/tree\.json$/;
const BACKUP_FILE = /^(.*)\/backup\/(\d+)\.json$/;
const seqPath = (dir: string, seq: number) => `${dir}/s/${seq}.json`;
export const seqEtag = (seq: number) => `"s${seq}"`;
export function seqFromEtag(etag: string | undefined | null): number | null {
  const m = etag?.match(/^(?:W\/)?"s(\d{1,9})"$/);
  return m ? Number(m[1]) : null;
}

/** Retention (code review M7). */
export const RETENTION = {
  /** Versions that are multiples of this are kept for good; they are the backups. */
  anchorEvery: 50,
  /** The latest this many versions are always kept. */
  keepLatest: 20,
  /** Old versions are deleted in one batched del() when the new seq is a multiple of this. */
  pruneEvery: 10,
  /** CDN lifetime of a version file. Files never change; this only bounds how long a deleted one lingers. */
  versionMaxAge: 86_400,
} as const;

const isAnchor = (seq: number) => seq > 0 && seq % RETENTION.anchorEvery === 0;

/** The version files to delete once `seq` is written: everything 21 to 40 behind that is not a backup. */
export function prunePaths(dir: string, seq: number): string[] {
  if (seq % RETENTION.pruneEvery !== 0) return [];
  const out: string[] = [];
  const top = seq - RETENTION.keepLatest - 1;
  // Two prune windows, so a del() that failed last time is tried once more.
  for (let s = Math.max(1, top - 2 * RETENTION.pruneEvery + 1); s <= top; s++) if (!isAnchor(s)) out.push(seqPath(dir, s));
  return out;
}

export class BlobTreeStore implements TreeStore, FileStore {
  private api: BlobApi;
  private access: 'public' | 'private';
  /** Latest seq seen per tree in this function instance (warm instances serve many requests). */
  private latest = new Map<string, number>();
  /** When this instance last confirmed `latest` with head(), per tree. */
  private checkedAt = new Map<string, number>();
  /** When this instance last saw `latest` itself exist (not only seq+1 missing), per tree. */
  private verifiedAt = new Map<string, number>();
  /**
   * Reads that carry a hint (the client's ETag or version) trust a confirmation younger than this
   * and skip head(), so viewers served by one warm instance share one probe per window. It is at
   * least the client's 60 s poll, so one viewer costs at most one head() per poll. Writes always probe.
   */
  pollWindowMs = 60_000;
  /** Memory older than this is re-verified (one extra head()), so a pruned memory cannot stick. */
  verifyEveryMs = 10 * 60_000;
  now: () => number = () => Date.now();
  /** Counts head() probes (simple ops), for tests and logs. */
  probes = 0;
  /** Where background work (pruning) goes. Tests replace it to await the work. */
  defer: (p: Promise<unknown>) => void = afterResponse;

  constructor(api: BlobApi = sdkBlobApi(), access: 'public' | 'private' = process.env.TREE_BLOB_ACCESS === 'private' ? 'private' : 'public') {
    this.api = api;
    this.access = access;
  }

  private async exists(dir: string, seq: number): Promise<boolean> {
    this.probes++;
    return (await this.api.head(seqPath(dir, seq))) !== null;
  }

  /** From a seq known to be in the unbroken run [F, latest], find latest. Gallop, then bisect. */
  private async gallop(dir: string, from: number): Promise<number> {
    let lo = from;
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
    return lo;
  }

  /**
   * From a backup seq known to exist (or 0), find latest: move up over the backups (which always
   * exist up to latest), then look inside the last window of 50. Inside it, a seq exists only in the
   * kept run of at least 20, so probing at offsets 1, 21 and 41 always lands in that run if latest
   * is above the backup.
   */
  private async fromAnchor(dir: string, anchor: number): Promise<number> {
    const A = RETENTION.anchorEvery;
    let lo = anchor;
    let step = A;
    let hi = lo + step;
    while (await this.exists(dir, hi)) {
      lo = hi;
      step *= 2;
      hi = lo + step;
    }
    while (hi - lo > A) {
      const mid = lo + Math.floor((hi - lo) / A / 2) * A;
      if (await this.exists(dir, mid)) lo = mid;
      else hi = mid;
    }
    for (let off = 1; off < A; off += RETENTION.keepLatest) {
      if (await this.exists(dir, lo + off)) return this.gallop(dir, lo + off);
    }
    return lo;
  }

  /**
   * The highest seq that exists, or 0 when the tree does not exist.
   * `hint` comes from the client and is checked; this instance's memory is trusted for reads.
   */
  private async findLatest(dir: string, hint: number | null, opts: { maxAgeMs: number; write: boolean }): Promise<number> {
    const t = this.now();
    const mem = this.latest.get(dir) ?? 0;
    if (mem && opts.maxAgeMs > 0 && t - (this.checkedAt.get(dir) ?? 0) < opts.maxAgeMs && (!hint || hint <= mem)) return mem;
    const fromHint = !!hint && hint > mem;
    const base = fromHint ? hint! : mem;
    let found: number;
    if (base === 0) found = await this.fromAnchor(dir, 0);
    else if (await this.exists(dir, base + 1)) {
      // base+1 exists: if it is not a backup it is in the kept run, which is unbroken up to latest.
      found = isAnchor(base + 1) ? await this.fromAnchor(dir, base + 1) : await this.gallop(dir, base + 1);
    } else {
      const trustMemory = !fromHint && !opts.write && t - (this.verifiedAt.get(dir) ?? 0) < this.verifyEveryMs;
      if (trustMemory) found = base;
      else if (await this.exists(dir, base)) {
        this.verifiedAt.set(dir, t);
        // An existing non-backup seq is in the kept run, and seq+1 is missing: it is the latest.
        found = isAnchor(base) ? await this.fromAnchor(dir, base) : base;
      } else {
        // base was pruned (a phone that was away for a while) or never existed (a forged hint).
        // Backups at or below this instance's memory always exist.
        found = await this.fromAnchor(dir, Math.floor(mem / RETENTION.anchorEvery) * RETENTION.anchorEvery);
      }
    }
    if (found > 0) {
      if (found !== mem || fromHint) this.verifiedAt.set(dir, t);
      this.latest.set(dir, found);
      this.checkedAt.set(dir, t);
    }
    return found;
  }

  private forget(dir: string) {
    this.latest.delete(dir);
    this.checkedAt.delete(dir);
    this.verifiedAt.delete(dir);
  }

  async read(path: string, opts: ReadOptions): Promise<ReadResult | null> {
    const m = path.match(TREE_FILE);
    if (!m || this.access === 'private') {
      return this.api.get(path, { access: this.access, fresh: opts.fresh, ifNoneMatch: opts.ifNoneMatch });
    }
    const dir = m[1];
    const etagSeq = seqFromEtag(opts.ifNoneMatch);
    const hint = etagSeq ?? opts.versionHint ?? null;
    // Reads with a hint may use the window; writes and hint-less first loads always probe.
    const seq = await this.findLatest(dir, hint, { maxAgeMs: !opts.fresh && hint ? this.pollWindowMs : 0, write: opts.fresh });
    if (seq === 0) return null;
    if (etagSeq !== null && etagSeq === seq) return { status: 304, etag: seqEtag(seq) };
    const res = await this.api.get(seqPath(dir, seq), { access: 'public' });
    if (!res || res.status !== 200) {
      // The remembered seq is gone (the tree was deleted): forget it and look again from scratch.
      this.forget(dir);
      const again = await this.findLatest(dir, null, { maxAgeMs: 0, write: true });
      if (again === 0) return null;
      const retry = await this.api.get(seqPath(dir, again), { access: 'public' });
      if (!retry || retry.status !== 200) throw new Error(`version file ${again} could not be read`);
      return { status: 200, body: retry.body, etag: seqEtag(again) };
    }
    return { status: 200, body: res.body, etag: seqEtag(seq) };
  }

  async write(path: string, body: string, opts: WriteOptions): Promise<{ etag: string }> {
    const backup = this.access === 'public' ? path.match(BACKUP_FILE) : null;
    // In the public layout every 50th version file is kept for good, so it is the backup already.
    if (backup && isAnchor(Number(backup[2]))) return { etag: seqEtag(Number(backup[2])) };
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
      await this.api.put(seqPath(dir, next), body, { access: 'public', createOnly: true, cacheMaxAge: RETENTION.versionMaxAge });
    } catch (err) {
      if (err instanceof AlreadyExistsError) {
        if (opts.createOnly) throw err;
        if ((this.latest.get(dir) ?? 0) < next) this.latest.set(dir, next);
        throw new PreconditionFailedError();
      }
      throw err;
    }
    const t = this.now();
    this.latest.set(dir, Math.max(next, this.latest.get(dir) ?? 0));
    this.checkedAt.set(dir, t);
    this.verifiedAt.set(dir, t);
    const old = prunePaths(dir, next);
    if (old.length) this.defer(this.api.del(old).catch(() => undefined));
    return { etag: seqEtag(next) };
  }

  /** Set once a put shows that BLOB_PUBLIC_BASE names another store: photos stay off on this instance. */
  private wrongBase = false;

  /**
   * Photo links need a public store: with TREE_BLOB_ACCESS=private, or once BLOB_PUBLIC_BASE is seen
   * to be wrong, there is no base and photos are off (the upload answers 503 photos-off, which the
   * phone does not retry).
   */
  publicBase(): string | null {
    if (this.access === 'private' || this.wrongBase) return null;
    return blobPublicBase();
  }

  async putFile(path: string, bytes: Uint8Array, opts: { contentType: string; cacheMaxAge: number }): Promise<void> {
    if (!this.api.putFile) throw new Error('this Blob API cannot put files');
    const base = this.publicBase();
    if (!base) throw new PhotosOffError('no public base for photos');
    const { url } = await this.api.putFile(path, bytes, opts);
    // BLOB_PUBLIC_BASE must name this store (architecture section 6), or every photo link is broken.
    if (url && url !== `${base}${path}`) {
      this.wrongBase = true;
      console.log(JSON.stringify({ msg: 'photo url does not match BLOB_PUBLIC_BASE; photos are off', path }));
      throw new PhotosOffError('BLOB_PUBLIC_BASE does not match the store');
    }
  }

  list(prefix: string): Promise<string[]> {
    if (!this.api.list) throw new Error('this Blob API cannot list');
    return this.api.list(prefix);
  }

  async delete(paths: string[]): Promise<void> {
    const plain: string[] = [];
    for (const p of paths) {
      const m = p.match(TREE_FILE);
      if (!m || this.access === 'private') {
        plain.push(p);
        continue;
      }
      const latest = await this.findLatest(m[1], null, { maxAgeMs: 0, write: true });
      for (let s = 1; s <= latest; s++) plain.push(seqPath(m[1], s));
      this.forget(m[1]);
    }
    if (plain.length) await this.api.del(plain);
  }
}

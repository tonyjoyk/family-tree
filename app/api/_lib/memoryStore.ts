import { AlreadyExistsError, emptyCounters, type FileStore, PreconditionFailedError, type ReadOptions, type ReadResult, type TreeStore, type WriteOptions } from './store';

/**
 * In-memory TreeStore for tests. Every call yields to the event loop (optionally after a delay),
 * so parallel requests interleave the way they would against Blob.
 */
export class MemoryTreeStore implements TreeStore, FileStore {
  readonly files = new Map<string, { body: string; etag: string }>();
  readonly counters = emptyCounters();
  private seq = 0;
  /** Photo files, by path. */
  readonly blobs = new Map<string, { bytes: Uint8Array; contentType: string; cacheMaxAge: number }>();
  readonly fileCounters = { puts: 0, lists: 0, deletes: 0 };
  /** Set to make the next file calls fail (tests of best-effort deletes). */
  failFiles = false;
  base: string | null = 'https://blob.test/';
  /** Milliseconds each read waits before returning, to force read/read/write/write interleaving. */
  readDelayMs = 0;

  async read(path: string, opts: ReadOptions): Promise<ReadResult | null> {
    this.counters.reads++;
    if (opts.fresh) this.counters.freshReads++;
    const snap = this.files.get(path);
    await new Promise((r) => setTimeout(r, this.readDelayMs));
    if (!snap) return null;
    if (opts.ifNoneMatch && opts.ifNoneMatch === snap.etag) return { status: 304, etag: snap.etag };
    return { status: 200, body: snap.body, etag: snap.etag };
  }

  async write(path: string, body: string, opts: WriteOptions): Promise<{ etag: string }> {
    await Promise.resolve();
    this.counters.writes++;
    const cur = this.files.get(path);
    if (opts.createOnly && cur) throw new AlreadyExistsError();
    if (opts.ifMatch !== undefined && cur?.etag !== opts.ifMatch) {
      this.counters.preconditionFailures++;
      throw new PreconditionFailedError();
    }
    const etag = `"m${++this.seq}"`;
    this.files.set(path, { body, etag });
    return { etag };
  }

  async delete(paths: string[]): Promise<void> {
    if (this.failFiles && paths.some((p) => this.blobs.has(p))) throw new Error('blob delete failed');
    for (const p of paths) {
      if (this.blobs.delete(p)) this.fileCounters.deletes++;
      else {
        this.counters.deletes++;
        this.files.delete(p);
      }
    }
  }

  publicBase(): string | null {
    return this.base;
  }

  async putFile(path: string, bytes: Uint8Array, opts: { contentType: string; cacheMaxAge: number }): Promise<void> {
    await Promise.resolve();
    if (this.failFiles) throw new Error('blob put failed');
    this.fileCounters.puts++;
    if (!this.blobs.has(path)) this.blobs.set(path, { bytes, contentType: opts.contentType, cacheMaxAge: opts.cacheMaxAge });
  }

  async list(prefix: string): Promise<string[]> {
    this.fileCounters.lists++;
    // Photo files and small JSON files (search entries, wrong-try counts) alike.
    return [...this.blobs.keys(), ...this.files.keys()].filter((p) => p.startsWith(prefix));
  }
}

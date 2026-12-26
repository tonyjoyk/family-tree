import { AlreadyExistsError, emptyCounters, PreconditionFailedError, type ReadOptions, type ReadResult, type TreeStore, type WriteOptions } from './store';

/**
 * In-memory TreeStore for tests. Every call yields to the event loop (optionally after a delay),
 * so parallel requests interleave the way they would against Blob.
 */
export class MemoryTreeStore implements TreeStore {
  readonly files = new Map<string, { body: string; etag: string }>();
  readonly counters = emptyCounters();
  private seq = 0;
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
    this.counters.deletes += paths.length;
    for (const p of paths) this.files.delete(p);
  }
}

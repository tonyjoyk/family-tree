import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { AlreadyExistsError, type FileStore, PreconditionFailedError, type ReadOptions, type ReadResult, type TreeStore, type WriteOptions } from './store';

/**
 * Local-files TreeStore for the dev server. Uses synchronous fs calls, so a compare-and-swap is
 * atomic inside one Node process. Not for production. Photo files go under the same root and the
 * dev server serves them at `/_blob/` (the local stand-in for the public Blob address).
 */
export class FileTreeStore implements TreeStore, FileStore {
  private root: string;

  constructor(root: string) {
    this.root = resolve(root);
  }

  private file(path: string): string {
    const full = resolve(join(this.root, path));
    if (!full.startsWith(this.root + '/')) throw new Error('path escapes the store');
    return full;
  }

  private static etagOf(body: string): string {
    return `"${createHash('sha1').update(body).digest('hex').slice(0, 20)}"`;
  }

  async read(path: string, opts: ReadOptions): Promise<ReadResult | null> {
    const f = this.file(path);
    if (!existsSync(f)) return null;
    const body = readFileSync(f, 'utf8');
    const etag = FileTreeStore.etagOf(body);
    if (opts.ifNoneMatch && opts.ifNoneMatch === etag) return { status: 304, etag };
    return { status: 200, body, etag };
  }

  async write(path: string, body: string, opts: WriteOptions): Promise<{ etag: string }> {
    const f = this.file(path);
    const exists = existsSync(f);
    if (opts.createOnly && exists) throw new AlreadyExistsError();
    if (opts.ifMatch !== undefined) {
      const cur = exists ? FileTreeStore.etagOf(readFileSync(f, 'utf8')) : undefined;
      if (cur !== opts.ifMatch) throw new PreconditionFailedError();
    }
    mkdirSync(dirname(f), { recursive: true });
    const tmp = `${f}.${process.pid}.tmp`;
    writeFileSync(tmp, body);
    renameSync(tmp, f);
    return { etag: FileTreeStore.etagOf(body) };
  }

  async delete(paths: string[]): Promise<void> {
    for (const p of paths) rmSync(this.file(p), { force: true });
  }

  publicBase(): string | null {
    return '/_blob/';
  }

  async putFile(path: string, bytes: Uint8Array): Promise<void> {
    const f = this.file(path);
    if (existsSync(f)) return;
    mkdirSync(dirname(f), { recursive: true });
    const tmp = `${f}.${process.pid}.tmp`;
    writeFileSync(tmp, bytes);
    renameSync(tmp, f);
  }

  async list(prefix: string): Promise<string[]> {
    const rel = prefix.replace(/\/$/, '');
    const folder = this.file(rel);
    if (!existsSync(folder)) return [];
    return readdirSync(folder)
      .filter((n) => !n.endsWith('.tmp'))
      .map((n) => `${rel}/${n}`);
  }
}

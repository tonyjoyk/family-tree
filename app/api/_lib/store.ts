/**
 * TreeStore: the storage port. Implementations: BlobTreeStore (production, @vercel/blob),
 * MemoryTreeStore (tests) and FileTreeStore (local dev server).
 */

export type ReadResult = { status: 200; body: string; etag: string } | { status: 304; etag: string };

export interface ReadOptions {
  /** Bypass any cache and read the latest stored copy (needed before a conditional write). */
  fresh: boolean;
  /** Return status 304 when the stored ETag equals this. */
  ifNoneMatch?: string;
  /** The tree version the caller last saw (a hint; stores may ignore it). */
  versionHint?: number;
}

export interface WriteOptions {
  /** Write only if the stored ETag still equals this (compare-and-swap). */
  ifMatch?: string;
  /** Fail with AlreadyExistsError if the path exists. */
  createOnly?: boolean;
  /** CDN cache lifetime in seconds for public reads. */
  cacheMaxAge?: number;
}

export interface TreeStore {
  /** Null when the path does not exist. */
  read(path: string, opts: ReadOptions): Promise<ReadResult | null>;
  write(path: string, body: string, opts: WriteOptions): Promise<{ etag: string }>;
  delete(paths: string[]): Promise<void>;
}

/** The stored ETag changed between read and write. */
export class PreconditionFailedError extends Error {
  constructor() {
    super('precondition failed');
    this.name = 'PreconditionFailedError';
  }
}

/** The photo store is set up wrongly (for example BLOB_PUBLIC_BASE names another store): photos are off. */
export class PhotosOffError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = 'PhotosOffError';
  }
}

export class AlreadyExistsError extends Error {
  constructor() {
    super('already exists');
    this.name = 'AlreadyExistsError';
  }
}

export const treePath = (key: string) => `trees/${key}/tree.json`;
export const backupPath = (key: string, version: number) => `trees/${key}/backup/${version}.json`;

/** Counts calls per kind so tests can prove, for example, that forged keys cost nothing. */
export interface StoreCounters {
  reads: number;
  freshReads: number;
  writes: number;
  preconditionFailures: number;
  deletes: number;
}

export const emptyCounters = (): StoreCounters => ({ reads: 0, freshReads: 0, writes: 0, preconditionFailures: 0, deletes: 0 });

/**
 * FileStore: the photo files port (photos-architecture.md). The same three stores implement it: Blob
 * in production, memory in tests, local files on the dev server.
 */
export interface FileStore {
  /** The public address of the store's root, ending in '/', or null when files cannot be served. */
  publicBase(): string | null;
  /** Put bytes at `path`, never overwriting. A file already there counts as success, so a retry is safe. */
  putFile(path: string, bytes: Uint8Array, opts: { contentType: string; cacheMaxAge: number }): Promise<void>;
  /** Every path under `prefix`. Costs one advanced operation per 1,000 on Blob: tree delete only. */
  list(prefix: string): Promise<string[]>;
  delete(paths: string[]): Promise<void>;
}

/** A tree's photo folder and its two files per photo. */
export const photoFolder = (dir: string) => `photos/${dir}/`;
export const photoFiles = (dir: string, id: string) => [`photos/${dir}/${id}.webp`, `photos/${dir}/${id}.t.webp`];

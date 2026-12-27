/**
 * The photo queue (photos-architecture.md section 5): one job per person, holding both files and the
 * photo fields, kept on the phone until the server says yes. In the browser the jobs live in
 * IndexedDB (photo bytes are too big for the tree cache in localStorage); tests use the memory store.
 */

export interface PhotoJob {
  treeKey: string;
  person: string;
  id: string;
  hash: string;
  w: number;
  photo: Blob;
  thumb: Blob;
  /** When the photo was chosen: jobs go in this order. */
  at: number;
}

export interface PhotoJobStore {
  list(treeKey: string): Promise<PhotoJob[]>;
  /** Saves the job, replacing any job waiting for the same person (a newer photo wins). */
  put(job: PhotoJob): Promise<void>;
  /** Deletes the person's job; with `id`, only while the waiting job is still that photo. */
  remove(treeKey: string, person: string, id?: string): Promise<void>;
}

const jobKey = (treeKey: string, person: string) => `${treeKey}|${person}`;

export class MemoryPhotoJobs implements PhotoJobStore {
  readonly jobs = new Map<string, PhotoJob>();
  async list(treeKey: string) {
    return [...this.jobs.values()].filter((j) => j.treeKey === treeKey).sort((a, b) => a.at - b.at);
  }
  async put(job: PhotoJob) {
    this.jobs.set(jobKey(job.treeKey, job.person), job);
  }
  async remove(treeKey: string, person: string, id?: string) {
    const k = jobKey(treeKey, person);
    if (id === undefined || this.jobs.get(k)?.id === id) this.jobs.delete(k);
  }
}

const DB = 'veedu-photos';
const STORE = 'jobs';

/** IndexedDB, opened on first use. Every call fails quietly to "no jobs" when IndexedDB is missing. */
export class IdbPhotoJobs implements PhotoJobStore {
  private db: Promise<IDBDatabase> | null = null;

  private open(): Promise<IDBDatabase> {
    this.db ??= new Promise((resolve, reject) => {
      const req = indexedDB.open(DB, 1);
      req.onupgradeneeded = () => req.result.createObjectStore(STORE);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return this.db;
  }

  private async run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
    const db = await this.open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req ? req.result : undefined);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }

  async list(treeKey: string): Promise<PhotoJob[]> {
    const all = ((await this.run('readonly', (s) => s.getAll())) ?? []) as PhotoJob[];
    return all.filter((j) => j && j.treeKey === treeKey).sort((a, b) => a.at - b.at);
  }

  async put(job: PhotoJob): Promise<void> {
    await this.run('readwrite', (s) => s.put(job, jobKey(job.treeKey, job.person)));
  }

  async remove(treeKey: string, person: string, id?: string): Promise<void> {
    const k = jobKey(treeKey, person);
    await this.run('readwrite', (s) => {
      if (id === undefined) return s.delete(k);
      const get = s.get(k);
      get.onsuccess = () => {
        if ((get.result as PhotoJob | undefined)?.id === id) s.delete(k);
      };
      return get;
    });
  }
}

/** The browser's store, or none (native, or a browser with no IndexedDB). */
export function browserPhotoJobs(): PhotoJobStore | null {
  return typeof indexedDB !== 'undefined' ? new IdbPhotoJobs() : null;
}

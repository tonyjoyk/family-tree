import type { Edit, Family, Person, Snapshot } from '@/beta/model/types';

/**
 * The HTTP API (architecture-beta-shared-tree.md, "Wire contract (refined)").
 * Same origin by default; EXPO_PUBLIC_API_BASE points elsewhere.
 */

export const API_BASE = (process.env.EXPO_PUBLIC_API_BASE ?? '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    /** The server's own error code (`bad-request`, `not-found`, ...) when the body was ours. */
    public code: string | null = null,
  ) {
    super(message);
  }
}

/** True for a network failure (no response at all). */
export function isNetworkError(e: unknown): boolean {
  return !(e instanceof ApiError);
}

/** Tolerant reading of a wire person: null name for placeholders, missing arrays, older field names. */
export function personFromWire(raw: Record<string, unknown>): Person {
  const p = { ...raw } as unknown as Person & { placeholder?: boolean };
  if (p.calledName == null) p.calledName = '';
  if (!Array.isArray(p.spouseIds)) p.spouseIds = [];
  if (p.familyId === undefined) p.familyId = null;
  if (typeof p.inMemory !== 'boolean') p.inMemory = !!p.inMemory;
  if (p.isPlaceholder == null && p.placeholder != null) p.isPlaceholder = p.placeholder;
  return p;
}

export function snapshotFromWire(raw: unknown): Snapshot {
  const r = raw as { tree: Snapshot['tree']; version: number; families?: Family[]; people?: Record<string, unknown>[] };
  if (!r || typeof r !== 'object' || !r.tree || typeof r.version !== 'number') throw new ApiError(0, 'Bad snapshot');
  return {
    tree: r.tree,
    version: r.version,
    families: Array.isArray(r.families) ? r.families : [],
    people: Array.isArray(r.people) ? r.people.map(personFromWire) : [],
    ...((raw as { readOnly?: boolean }).readOnly ? { readOnly: true } : {}),
    ...(typeof (raw as { photoBase?: unknown }).photoBase === 'string' ? { photoBase: (raw as { photoBase: string }).photoBase } : {}),
  };
}

/** A placeholder goes on the wire with a null name (inside an Undo too). */
function editToWire(e: Edit): Edit {
  if (e.op === 'putPerson' && e.person.isPlaceholder && e.person.calledName === '') {
    return { ...e, person: { ...e.person, calledName: null as unknown as string } };
  }
  if (e.op === 'undo') return { ...e, edits: e.edits.map(editToWire) };
  return e;
}

type FetchLike = typeof fetch;

async function call(f: FetchLike, path: string, init: RequestInit = {}): Promise<Response> {
  const res = await f(`${API_BASE}${path}`, {
    ...init,
    headers: { Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers ?? {}) },
  });
  return res;
}

async function readError(res: Response): Promise<ApiError> {
  let msg = res.statusText;
  let code: string | null = null;
  try {
    const j = await res.json();
    msg = j?.message ?? j?.error ?? msg;
    code = typeof j?.error === 'string' ? j.error : null;
  } catch {
    // not JSON: a platform page (Vercel protection, firewall, a bad deploy), never our server
  }
  return new ApiError(res.status, String(msg), code);
}

export interface Rejected {
  index: number;
  reason: string;
}

/** One photo upload: both files and the fields the server checks (photos-architecture.md section 2). */
export interface PhotoUpload {
  person: string;
  id: string;
  hash: string;
  w: number;
  photo: Blob;
  thumb: Blob;
}

export interface Api {
  createTree(familyName: string): Promise<{ key: string; snapshot: Snapshot }>;
  /** `version` is the version this phone already has: a hint so the server finds the latest cheaply. */
  getTree(key: string, etag?: string | null, version?: number | null): Promise<{ notModified: true } | { notModified: false; snapshot: Snapshot; etag: string | null }>;
  postEdits(key: string, baseVersion: number, edits: Edit[], counts?: Record<'newPerson' | 'link' | 'undo', number> | null): Promise<{ snapshot: Snapshot; etag: string | null; overwritten: string[]; rejected: Rejected[] }>;
  /** POST /api/trees/:key/photos: puts both files and sets the person's photo in one request. */
  postPhoto?(key: string, upload: PhotoUpload): Promise<{ snapshot: Snapshot; etag: string | null }>;
}

export function createApi(f: FetchLike = (...a) => globalThis.fetch(...a)): Api {
  return {
    async createTree(familyName) {
      const res = await call(f, '/api/trees', { method: 'POST', body: JSON.stringify({ name: familyName, familyName }) });
      if (!res.ok) throw await readError(res);
      const j = await res.json();
      return { key: String(j.key), snapshot: snapshotFromWire(j.snapshot) };
    },
    async getTree(key, etag, version) {
      const q = version ? `?v=${version}` : '';
      const res = await call(f, `/api/trees/${encodeURIComponent(key)}${q}`, {
        method: 'GET',
        headers: etag ? { 'If-None-Match': etag } : {},
        cache: 'no-store',
      });
      if (res.status === 304) return { notModified: true };
      if (!res.ok) throw await readError(res);
      return { notModified: false, snapshot: snapshotFromWire(await res.json()), etag: res.headers.get('ETag') };
    },
    async postEdits(key, baseVersion, edits, counts) {
      const res = await call(f, `/api/trees/${encodeURIComponent(key)}/edits`, {
        method: 'POST',
        // Counts of kinds of change, no names (audit B-req 27); the server ignores a bad report.
        body: JSON.stringify({ baseVersion, edits: edits.map(editToWire), ...(counts ? { counts } : {}) }),
      });
      if (!res.ok) throw await readError(res);
      const j = await res.json();
      // The refined contract wraps the snapshot; the first draft returned it bare.
      const snap = j && j.snapshot ? j.snapshot : j;
      return {
        snapshot: snapshotFromWire(snap),
        etag: res.headers.get('ETag'),
        overwritten: Array.isArray(j?.overwritten) ? j.overwritten : [],
        rejected: Array.isArray(j?.rejected) ? j.rejected : [],
      };
    },
    async postPhoto(key, u) {
      const form = new FormData();
      form.set('person', u.person);
      form.set('id', u.id);
      form.set('hash', u.hash);
      form.set('w', String(u.w));
      form.set('photo', u.photo, 'photo.webp');
      form.set('thumb', u.thumb, 'thumb.webp');
      // No Content-Type header: the browser writes the multipart boundary itself.
      const res = await f(`${API_BASE}/api/trees/${encodeURIComponent(key)}/photos`, { method: 'POST', body: form, headers: { Accept: 'application/json' } });
      if (!res.ok) throw await readError(res);
      const j = await res.json();
      return { snapshot: snapshotFromWire(j.snapshot), etag: res.headers.get('ETag') };
    },
  };
}

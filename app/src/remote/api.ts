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
  };
}

/** A placeholder goes on the wire with a null name. */
function editToWire(e: Edit): Edit {
  if (e.op === 'putPerson' && e.person.isPlaceholder && e.person.calledName === '') {
    return { ...e, person: { ...e.person, calledName: null as unknown as string } };
  }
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
  try {
    const j = await res.json();
    msg = j?.error ?? j?.message ?? msg;
  } catch {
    // not JSON
  }
  return new ApiError(res.status, String(msg));
}

export interface Api {
  createTree(familyName: string): Promise<{ key: string; snapshot: Snapshot }>;
  getTree(key: string, etag?: string | null): Promise<{ notModified: true } | { notModified: false; snapshot: Snapshot; etag: string | null }>;
  postEdits(key: string, baseVersion: number, edits: Edit[]): Promise<{ snapshot: Snapshot; overwritten: string[]; rejected: { index: number; reason: string }[] }>;
}

export function createApi(f: FetchLike = (...a) => globalThis.fetch(...a)): Api {
  return {
    async createTree(familyName) {
      const res = await call(f, '/api/trees', { method: 'POST', body: JSON.stringify({ name: familyName, familyName }) });
      if (!res.ok) throw await readError(res);
      const j = await res.json();
      return { key: String(j.key), snapshot: snapshotFromWire(j.snapshot) };
    },
    async getTree(key, etag) {
      const res = await call(f, `/api/trees/${encodeURIComponent(key)}`, {
        method: 'GET',
        headers: etag ? { 'If-None-Match': etag } : {},
        cache: 'no-store',
      });
      if (res.status === 304) return { notModified: true };
      if (!res.ok) throw await readError(res);
      return { notModified: false, snapshot: snapshotFromWire(await res.json()), etag: res.headers.get('ETag') };
    },
    async postEdits(key, baseVersion, edits) {
      const res = await call(f, `/api/trees/${encodeURIComponent(key)}/edits`, {
        method: 'POST',
        body: JSON.stringify({ baseVersion, edits: edits.map(editToWire) }),
      });
      if (!res.ok) throw await readError(res);
      const j = await res.json();
      // The refined contract wraps the snapshot; the first draft returned it bare.
      const snap = j && j.snapshot ? j.snapshot : j;
      return {
        snapshot: snapshotFromWire(snap),
        overwritten: Array.isArray(j?.overwritten) ? j.overwritten : [],
        rejected: Array.isArray(j?.rejected) ? j.rejected : [],
      };
    },
  };
}

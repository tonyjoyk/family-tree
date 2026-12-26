import { mergePerson } from '@/beta/model/edits';
import type { Edit, Family, Person, Snapshot } from '@/beta/model/types';

/**
 * An in-memory stand-in for the Veedu API, following the refined wire
 * contract (architecture-beta-shared-tree.md). Used by the tests and, with
 * EXPO_PUBLIC_MOCK_API=1, by the web build so the app runs with no server.
 * It is not the real server: it has no keys HMAC, no Blob and no limits.
 */

interface StoredTree extends Snapshot {
  deleted: Record<string, string>;
}

export interface MockDb {
  trees: Record<string, StoredTree>;
}

export interface MockResponse {
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
}

const iso = () => new Date().toISOString();

function randomKey(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let s = '';
  for (let i = 0; i < 27; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

const publicSnapshot = (t: StoredTree): Snapshot => ({ tree: t.tree, version: t.version, families: t.families, people: t.people });
const etagOf = (t: StoredTree) => `"v${t.version}"`;

export class MockServer {
  constructor(
    public db: MockDb = { trees: {} },
    private onChange: (db: MockDb) => void = () => undefined,
  ) {}

  /** Tree creation can be switched off, as ALLOW_TREE_CREATE=0 does on the server. */
  allowCreate = true;
  readOnly = false;

  handle(method: string, url: string, body?: unknown, headers: Record<string, string> = {}): MockResponse {
    const path = url.split('?')[0];
    let m: RegExpExecArray | null;
    if (method === 'POST' && path === '/api/trees') return this.create(body as { name?: string; familyName?: string });
    if (method === 'GET' && (m = /^\/api\/trees\/([^/]+)$/.exec(path))) return this.get(decodeURIComponent(m[1]), headers['if-none-match'] ?? headers['If-None-Match']);
    if (method === 'POST' && (m = /^\/api\/trees\/([^/]+)\/edits$/.exec(path))) return this.edits(decodeURIComponent(m[1]), body as { baseVersion: number; edits: Edit[] });
    return { status: 404, body: { error: 'Not found' } };
  }

  private create(body: { name?: string; familyName?: string }): MockResponse {
    if (!this.allowCreate) return { status: 403, body: { error: 'Tree creation is off' } };
    const familyName = String(body?.familyName ?? body?.name ?? '').trim();
    if (!familyName) return { status: 400, body: { error: 'name is needed' } };
    const key = randomKey();
    const family: Family = { id: `fam-${key.slice(0, 8)}`, name: familyName, updatedAt: iso() };
    const tree: StoredTree = {
      tree: { key, name: String(body?.name ?? familyName), createdAt: iso() },
      version: 1,
      families: [family],
      people: [],
      deleted: {},
    };
    this.db.trees[key] = tree;
    this.onChange(this.db);
    return { status: 201, body: { key, snapshot: publicSnapshot(tree) } };
  }

  private get(key: string, ifNoneMatch?: string): MockResponse {
    const t = this.db.trees[key];
    if (!t) return { status: 404, body: { error: 'Not found' } };
    if (ifNoneMatch && ifNoneMatch === etagOf(t)) return { status: 304, headers: { ETag: etagOf(t) } };
    return { status: 200, body: publicSnapshot(t), headers: { ETag: etagOf(t) } };
  }

  private edits(key: string, body: { baseVersion: number; edits: Edit[] }): MockResponse {
    const t = this.db.trees[key];
    if (!t) return { status: 404, body: { error: 'Not found' } };
    if (this.readOnly) return { status: 423, body: { error: 'Read only' } };
    if (!body || !Array.isArray(body.edits)) return { status: 400, body: { error: 'edits are needed' } };
    const overwritten: string[] = [];
    const rejected: { index: number; reason: string }[] = [];
    let people = t.people.slice();
    let families = t.families.slice();
    const find = (id: string) => people.find((p) => p.id === id);
    const replace = (p: Person) => {
      people = people.some((x) => x.id === p.id) ? people.map((x) => (x.id === p.id ? p : x)) : [...people, p];
    };
    body.edits.forEach((e, index) => {
      switch (e.op) {
        case 'putPerson': {
          const patch = e.person;
          if (t.deleted[patch.id]) {
            rejected.push({ index, reason: 'deleted' });
            return;
          }
          const old = find(patch.id);
          if (old && e.baseUpdatedAt && e.baseUpdatedAt !== old.updatedAt) overwritten.push(patch.id);
          const base: Person = old ?? { id: patch.id, familyId: null, calledName: '', inMemory: false, spouseIds: [], updatedAt: '' };
          const next = mergePerson(base, { ...patch, updatedAt: iso() });
          // Parent links to missing people or to oneself are dropped.
          for (const k of ['fatherId', 'motherId'] as const) if (next[k] && (next[k] === next.id || !find(next[k]!))) next[k] = null;
          // Spouse links are kept two-way: the written side wins.
          const before = new Set(old?.spouseIds ?? []);
          const after = new Set(next.spouseIds.filter((id) => id !== next.id && !!find(id)));
          next.spouseIds = [...after];
          replace(next);
          for (const id of after) {
            const s = find(id)!;
            if (!s.spouseIds.includes(next.id)) replace({ ...s, spouseIds: [...s.spouseIds, next.id] });
          }
          for (const id of before) {
            if (after.has(id)) continue;
            const s = find(id);
            if (s) replace({ ...s, spouseIds: s.spouseIds.filter((x) => x !== next.id) });
          }
          return;
        }
        case 'deletePerson': {
          if (!find(e.id)) return;
          people = people
            .filter((p) => p.id !== e.id)
            .map((p) =>
              p.fatherId === e.id || p.motherId === e.id || p.spouseIds.includes(e.id)
                ? { ...p, fatherId: p.fatherId === e.id ? null : p.fatherId, motherId: p.motherId === e.id ? null : p.motherId, spouseIds: p.spouseIds.filter((x) => x !== e.id) }
                : p,
            );
          t.deleted[e.id] = iso();
          return;
        }
        case 'putFamily': {
          const f = { ...e.family, updatedAt: iso() };
          families = families.some((x) => x.id === f.id) ? families.map((x) => (x.id === f.id ? f : x)) : [...families, f];
          return;
        }
        case 'deleteFamily': {
          if (people.some((p) => p.familyId === e.id)) {
            rejected.push({ index, reason: 'family not empty' });
            return;
          }
          families = families.filter((f) => f.id !== e.id);
          return;
        }
        case 'renameTree':
          t.tree = { ...t.tree, name: e.name };
          return;
        default:
          rejected.push({ index, reason: 'unknown op' });
      }
    });
    t.people = people;
    t.families = families;
    t.version += 1;
    this.onChange(this.db);
    return { status: 200, body: { snapshot: publicSnapshot(t), overwritten, rejected } };
  }

  /** A fetch that answers /api/* from this mock and passes anything else through. */
  fetch(passThrough?: typeof fetch, opts: { latencyMs?: number; offline?: () => boolean } = {}): typeof fetch {
    const self = this;
    return async function mockFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      const u = new URL(url, 'http://local');
      if (!u.pathname.startsWith('/api/')) {
        if (!passThrough) throw new TypeError('No network');
        return passThrough(input, init);
      }
      if (opts.latencyMs) await new Promise((r) => setTimeout(r, opts.latencyMs));
      if (opts.offline?.()) throw new TypeError('Failed to fetch');
      const headers: Record<string, string> = {};
      new Headers(init?.headers).forEach((v, k) => (headers[k.toLowerCase()] = v));
      const body = init?.body ? JSON.parse(String(init.body)) : undefined;
      const r = self.handle((init?.method ?? 'GET').toUpperCase(), u.pathname, body, headers);
      return new Response(r.status === 304 || r.body === undefined ? null : JSON.stringify(r.body), {
        status: r.status,
        headers: { 'Content-Type': 'application/json', ...(r.headers ?? {}) },
      });
    };
  }
}

const MOCK_DB_KEY = 'veedu-mock-db';

/**
 * Web only, EXPO_PUBLIC_MOCK_API=1: answer /api/* in the page, with the data
 * in localStorage so a reload, a second tab, or a deep link sees the same tree.
 */
export function installBrowserMock(): MockServer | null {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') return null;
  let db: MockDb = { trees: {} };
  try {
    db = JSON.parse(localStorage.getItem(MOCK_DB_KEY) ?? '') as MockDb;
  } catch {
    // empty
  }
  if (!db || typeof db !== 'object' || !db.trees) db = { trees: {} };
  const server = new MockServer(db, (d) => localStorage.setItem(MOCK_DB_KEY, JSON.stringify(d)));
  const readDb = () => {
    try {
      const fresh = JSON.parse(localStorage.getItem(MOCK_DB_KEY) ?? '') as MockDb;
      if (fresh?.trees) server.db = fresh;
    } catch {
      // keep
    }
  };
  const original = window.fetch.bind(window);
  const mocked = server.fetch(original, { latencyMs: 120, offline: () => navigator.onLine === false });
  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    readDb();
    return mocked(input, init);
  }) as typeof fetch;
  return server;
}

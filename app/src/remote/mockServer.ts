import type { Edit, Family, Snapshot } from '@/beta/model/types';

import { applyEdits as serverApplyEdits } from '../../api/_lib/applyEdits';
import type { TreeDoc } from '../../api/_lib/types';
import { checkEditsRequest } from '../../api/_lib/validate';
import { personFromWire } from './api';

/**
 * An in-memory stand-in for the Veedu API, following the refined wire
 * contract (architecture-beta-shared-tree.md). Used by the tests and, with
 * EXPO_PUBLIC_MOCK_API=1, by the web build so the app runs with no server.
 * It uses the real server's merge (`api/_lib/applyEdits`) but has no key HMAC and no Blob.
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
/** The same ETag form as the real server. */
const etagOf = (t: StoredTree) => `"s${t.version}"`;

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
    return { status: 404, body: { error: 'not-found' } };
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
    if (!t) return { status: 404, body: { error: 'not-found' } };
    if (ifNoneMatch && ifNoneMatch === etagOf(t)) return { status: 304, headers: { ETag: etagOf(t) } };
    return { status: 200, body: publicSnapshot(t), headers: { ETag: etagOf(t) } };
  }

  private edits(key: string, body: { baseVersion: number; edits: Edit[] }): MockResponse {
    const t = this.db.trees[key];
    if (!t) return { status: 404, body: { error: 'not-found' } };
    if (this.readOnly) return { status: 423, body: { error: 'read-only' } };
    const checked = checkEditsRequest(body);
    if (!checked.ok) return { status: 400, body: { error: 'bad-request', message: checked.reason } };
    // The real server's merge, so the mock never drifts from it (code review V4).
    const doc: TreeDoc = {
      schemaVersion: 1,
      tree: t.tree,
      version: t.version,
      families: t.families as TreeDoc['families'],
      people: t.people as unknown as TreeDoc['people'],
      deleted: t.deleted,
      stats: { month: '', writes: 0 },
    };
    const r = serverApplyEdits(doc, checked.value.edits, iso());
    if (r.changed) {
      t.tree = r.doc.tree;
      t.people = r.doc.people.map((p) => personFromWire(p as unknown as Record<string, unknown>));
      t.families = r.doc.families;
      t.deleted = r.doc.deleted;
      t.version += 1;
      this.onChange(this.db);
    }
    return { status: 200, body: { snapshot: publicSnapshot(t), overwritten: r.overwritten, rejected: r.rejected }, headers: { ETag: etagOf(t) } };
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

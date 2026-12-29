import type { Edit, Family, Snapshot } from '@/beta/model/types';

import { applyEdits as serverApplyEdits, setPhoto } from '../../api/_lib/applyEdits';
import { cleanCode, matchEntries, normaliseName, weakCode } from '../../api/_lib/familyCode';
import { LIMITS } from '../../api/_lib/limits';
import { checkStarter, STARTER_NEEDED_MESSAGE } from '../../api/_lib/starter';
import type { TreeDoc } from '../../api/_lib/types';
import { checkEditsRequest, checkPhotoFields } from '../../api/_lib/validate';
import { personFromWire } from './api';

/**
 * An in-memory stand-in for the Veedu API, following the refined wire
 * contract (architecture-beta-shared-tree.md). Used by the tests and, with
 * EXPO_PUBLIC_MOCK_API=1, by the web build so the app runs with no server.
 * It uses the real server's merge (`api/_lib/applyEdits`) but has no key HMAC and no Blob.
 * Photos are off (503 photos-off) unless a test sets `photoBase`: the page has no file host to show them.
 */

interface StoredTree extends Snapshot {
  deleted: Record<string, string>;
  /** Set when the tree was made with a family code: then it can be found by name. */
  findId?: string;
  /** The starter's name. The mock never keeps the number (the server seals it in a keeper file). */
  startedBy?: string;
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

const publicSnapshot = (t: StoredTree, photoBase?: string | null): Snapshot => ({
  tree: t.tree,
  version: t.version,
  families: t.families,
  people: t.people,
  ...(photoBase ? { photoBase } : {}),
  findable: !!t.findId,
  ...(t.code ? { code: t.code } : {}),
  ...(t.startedBy ? { startedBy: t.startedBy } : {}),
  ...(t.findId ? { findId: t.findId } : {}),
});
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
  /** Tests: where photo files would be served. Null: photo uploads answer 503 photos-off. */
  photoBase: string | null = null;
  /** Tests: the next photo uploads answer this refusal instead. */
  photoRefusal: { status: number; error: string } | null = null;
  /** Tests: this many next requests are handled, but their replies are lost on the way back (a network failure). */
  loseReplies = 0;
  /** Every request, as "METHOD /path", in order (tests check that edits go before photos). */
  readonly requests: string[] = [];
  /** Trees allowed, as MAX_TREES on the server. */
  maxTrees: number = LIMITS.maxTrees;
  /** Tests and screenshots: the next joins answer this refusal instead (429 too-many-tries, 503 join-paused). */
  joinRefusal: { status: number; error: string } | null = null;
  /** As REQUIRE_STARTER=1 on the server: a create with no starter answers 400 starter-needed. */
  requireStarter = false;

  handle(method: string, url: string, body?: unknown, headers: Record<string, string> = {}): MockResponse {
    const path = url.split('?')[0];
    this.requests.push(`${method} ${path}`);
    let m: RegExpExecArray | null;
    if (method === 'POST' && path === '/api/trees' && /[?&]check=1/.test(url)) return this.check();
    if (method === 'POST' && path === '/api/trees') return this.create(body as { name?: string; familyName?: string; code?: unknown; starter?: unknown });
    if (method === 'GET' && path === '/api/find') {
      const params = new URL(url, 'http://local').searchParams;
      return this.find(params.get('q') ?? '', params.get('fuzzy') === '1');
    }
    if (method === 'POST' && path === '/api/join') return this.join(body as { id?: unknown; code?: unknown });
    if (method === 'GET' && (m = /^\/api\/trees\/([^/]+)$/.exec(path))) return this.get(decodeURIComponent(m[1]), headers['if-none-match'] ?? headers['If-None-Match']);
    if (method === 'POST' && (m = /^\/api\/trees\/([^/]+)\/edits$/.exec(path))) return this.edits(decodeURIComponent(m[1]), body as { baseVersion: number; edits: Edit[] });
    if (method === 'POST' && (m = /^\/api\/trees\/([^/]+)\/photos$/.exec(path))) return this.photo(decodeURIComponent(m[1]), body as FormData);
    return { status: 404, body: { error: 'not-found' } };
  }

  private photo(key: string, form: FormData): MockResponse {
    const t = this.db.trees[key];
    if (!t) return { status: 404, body: { error: 'not-found' } };
    if (!this.photoBase) return { status: 503, body: { error: 'photos-off', message: "Photos can't be added right now." } };
    if (this.photoRefusal) return { status: this.photoRefusal.status, body: { error: this.photoRefusal.error } };
    const field = (k: string) => (typeof form?.get?.(k) === 'string' ? (form.get(k) as string) : undefined);
    const checked = checkPhotoFields({ person: field('person'), id: field('id'), hash: field('hash'), w: field('w') });
    if (!checked.ok) return { status: 400, body: { error: 'bad-request', message: checked.reason } };
    const doc = { schemaVersion: 1, tree: t.tree, version: t.version, families: t.families, people: t.people, deleted: t.deleted, stats: { month: '', writes: 0 } } as unknown as TreeDoc;
    const set = setPhoto(doc, checked.value.person, checked.value.photo, iso());
    if (!set) return { status: 409, body: { error: 'person-removed' } };
    if (set.changed) {
      t.people = set.doc.people.map((p) => personFromWire(p as unknown as Record<string, unknown>));
      t.version += 1;
      this.onChange(this.db);
    }
    return { status: 200, body: { snapshot: publicSnapshot(t, this.photoBase), overwritten: [], rejected: [] }, headers: { ETag: etagOf(t) } };
  }

  /** The same rules as GET /api/find: 4 letters from the start of the name, or a shorter whole name, and close spellings with fuzzy; never a key or code. */
  private find(q: string, fuzzy = false): MockResponse {
    const norm = normaliseName(q);
    if (norm.length < LIMITS.findMinLetters) return { status: 400, body: { error: 'too-short', message: 'Type the first 4 letters of the family name.' } };
    const entries = Object.values(this.db.trees)
      .filter((t) => t.findId)
      .map((t) => ({ findId: t.findId!, name: t.tree.name, month: t.tree.createdAt.slice(0, 7), ...(t.startedBy ? { startedBy: t.startedBy } : {}) }));
    return { status: 200, body: matchEntries(entries, norm, { fuzzy, typed: q }) };
  }

  private join(body: { id?: unknown; code?: unknown }): MockResponse {
    if (typeof body?.id !== 'string' || !body.id) return { status: 400, body: { error: 'bad-request', message: 'Choose a family tree first.' } };
    const code = cleanCode(body.code);
    if (!code) return { status: 400, body: { error: 'bad-code', message: 'Type all 5 numbers.' } };
    if (this.joinRefusal) return { status: this.joinRefusal.status, body: { error: this.joinRefusal.error } };
    const t = Object.values(this.db.trees).find((x) => x.findId === body.id);
    if (!t || !t.code) return { status: 404, body: { error: 'not-found' } };
    if (t.code !== code) return { status: 403, body: { error: 'wrong-code', message: "That code doesn't match. Check the numbers and try again." } };
    return { status: 200, body: { key: t.tree.key } };
  }

  /** As POST /api/trees?check=1: could a tree with a code be started now? */
  private check(): MockResponse {
    if (!this.allowCreate) return { status: 403, body: { error: 'create-disabled' } };
    if (Object.keys(this.db.trees).length >= this.maxTrees) return { status: 403, body: { error: 'tree-cap' } };
    return { status: 200, body: { ok: true } };
  }

  private create(body: { name?: string; familyName?: string; code?: unknown; starter?: unknown }): MockResponse {
    if (!this.allowCreate) return { status: 403, body: { error: 'Tree creation is off' } };
    const familyName = String(body?.familyName ?? body?.name ?? '').trim();
    if (!familyName) return { status: 400, body: { error: 'name is needed' } };
    let code: string | null = null;
    if (body?.code !== undefined && body.code !== null) {
      code = cleanCode(body.code);
      if (!code) return { status: 400, body: { error: 'bad-code', message: 'The family code must be 5 numbers.' } };
      if (weakCode(code)) return { status: 400, body: { error: 'weak-code', message: 'Pick numbers that are harder to guess.' } };
    }
    // As the server: a starter goes with a code; only the name is kept.
    let startedBy: string | null = null;
    if (body?.starter !== undefined && body.starter !== null) {
      if (!code) return { status: 400, body: { error: 'bad-request', message: 'A starter needs a family code.' } };
      const s = checkStarter(body.starter);
      if (!s.ok) return { status: 400, body: { error: s.error, message: s.message } };
      startedBy = s.value.name;
    } else if (this.requireStarter) return { status: 400, body: { error: 'starter-needed', message: STARTER_NEEDED_MESSAGE } };
    // As the server: every tree counts toward the cap; a name with under 2 letters cannot be searched.
    if (Object.keys(this.db.trees).length >= this.maxTrees) {
      return { status: 403, body: { error: 'tree-cap', message: "Veedu can't take new family trees right now. Try again later." } };
    }
    if (code && normaliseName(String(body?.name ?? familyName)).length < LIMITS.findMinLetters) code = null;
    const key = randomKey();
    const family: Family = { id: `fam-${key.slice(0, 8)}`, name: familyName, updatedAt: iso() };
    const tree: StoredTree = {
      tree: { key, name: String(body?.name ?? familyName), createdAt: iso() },
      version: 1,
      families: [family],
      people: [],
      deleted: {},
      ...(code ? { code, findId: randomKey().slice(0, 16) } : {}),
      ...(startedBy ? { startedBy } : {}),
    };
    this.db.trees[key] = tree;
    this.onChange(this.db);
    return { status: 201, body: { key, snapshot: publicSnapshot(tree) } };
  }

  private get(key: string, ifNoneMatch?: string): MockResponse {
    const t = this.db.trees[key];
    if (!t) return { status: 404, body: { error: 'not-found' } };
    if (ifNoneMatch && ifNoneMatch === etagOf(t)) return { status: 304, headers: { ETag: etagOf(t) } };
    return { status: 200, body: publicSnapshot(t, this.photoBase), headers: { ETag: etagOf(t) } };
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
    return { status: 200, body: { snapshot: publicSnapshot(t, this.photoBase), overwritten: r.overwritten, rejected: r.rejected }, headers: { ETag: etagOf(t) } };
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
      const body = typeof FormData !== 'undefined' && init?.body instanceof FormData ? init.body : init?.body ? JSON.parse(String(init.body)) : undefined;
      const r = self.handle((init?.method ?? 'GET').toUpperCase(), u.pathname + u.search, body, headers);
      if (self.loseReplies > 0) {
        self.loseReplies--;
        throw new TypeError('Failed to fetch');
      }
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

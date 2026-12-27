import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FileTreeStore } from '../_lib/fileStore';
import { mintKey } from '../_lib/keys';
import { LIMITS } from '../_lib/limits';
import { MemoryTreeStore } from '../_lib/memoryStore';
import { createTree, deleteTree, type Deps, getStats, getTree, postEdits } from '../_lib/service';
import { backupPath, treePath } from '../_lib/store';
import type { TreeDoc } from '../_lib/types';

const SECRET = 'test-secret-0123456789abcdef';
const BASE = 'https://veedu.test';
const FIXED = new Date('2026-12-26T10:00:00.000Z');

let store: MemoryTreeStore;
let deps: Deps;

beforeEach(() => {
  store = new MemoryTreeStore();
  deps = { store, secret: SECRET, allowCreate: true, now: () => FIXED, sleep: async () => {} };
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });

async function create(name = 'Kokkad tree', familyName = 'Kokkad family') {
  const res = await createTree(post('/api/trees', { name, familyName }), deps);
  expect(res.status).toBe(201);
  return (await res.json()) as { key: string; adminToken: string; snapshot: { version: number; families: { id: string }[] } };
}

const edits = (key: string, list: unknown[], baseVersion = 1) => postEdits(post(`/api/trees/${key}/edits`, { baseVersion, edits: list }), deps);
const read = (key: string, headers: Record<string, string> = {}) => getTree(new Request(`${BASE}/api/trees/${key}`, { headers }), deps);

function expectPrivacyHeaders(res: Response) {
  expect(res.headers.get('x-robots-tag')).toBe('noindex, nofollow');
  expect(res.headers.get('referrer-policy')).toBe('no-referrer');
  expect(res.headers.get('cache-control')).toMatch(/private|no-store/);
}

describe('POST /api/trees', () => {
  it('creates a tree with its first family', async () => {
    const res = await createTree(post('/api/trees', { name: 'Kokkad tree', familyName: 'Kokkad family' }), deps);
    expect(res.status).toBe(201);
    expectPrivacyHeaders(res);
    const body = await res.json();
    expect(body.key).toMatch(/^[A-Za-z0-9_-]{27}$/);
    expect(body.adminToken).toBeTruthy();
    expect(body.snapshot).toMatchObject({ tree: { key: body.key, name: 'Kokkad tree', createdAt: FIXED.toISOString() }, version: 1, people: [], readOnly: false });
    expect(body.snapshot.families).toHaveLength(1);
    expect(body.snapshot.families[0].name).toBe('Kokkad family');
    expect(body.snapshot.deleted).toBeUndefined();
    expect(body.snapshot.stats).toBeUndefined();
    const stored = JSON.parse(store.files.get(treePath(body.key))!.body) as TreeDoc;
    expect(stored.stats).toEqual({ month: '2026-12', writes: 1 });
  });

  it('is refused when ALLOW_TREE_CREATE is off', async () => {
    const res = await createTree(post('/api/trees', { name: 'a', familyName: 'b' }), { ...deps, allowCreate: false });
    expect(res.status).toBe(403);
    expect(store.counters.writes).toBe(0);
  });

  it.each([[{}], [{ name: 'x' }], [{ name: '', familyName: 'y' }], [{ name: 'x'.repeat(201), familyName: 'y' }], ['not json']])('400 for bad input %j', async (body) => {
    const res = await createTree(post('/api/trees', body), deps);
    expect(res.status).toBe(400);
    expectPrivacyHeaders(res);
  });

  it('405 for GET', async () => {
    const res = await createTree(new Request(BASE + '/api/trees'), deps);
    expect(res.status).toBe(405);
  });

  it('500 when the secret is missing', async () => {
    const res = await createTree(post('/api/trees', { name: 'a', familyName: 'b' }), { ...deps, secret: '' });
    expect(res.status).toBe(500);
  });
});

describe('GET /api/trees/:key', () => {
  it('returns the snapshot with an ETag, then 304 for the same ETag', async () => {
    const { key } = await create();
    const res = await read(key);
    expect(res.status).toBe(200);
    expectPrivacyHeaders(res);
    const etag = res.headers.get('etag')!;
    expect(etag).toBeTruthy();
    const body = await res.json();
    expect(body).toMatchObject({ tree: { key }, version: 1, readOnly: false });
    const again = await read(key, { 'if-none-match': etag });
    expect(again.status).toBe(304);
    expect(again.headers.get('etag')).toBe(etag);
  });

  it('uses the cached read path, not a fresh read', async () => {
    const { key } = await create();
    await read(key);
    expect(store.counters.freshReads).toBe(0);
  });

  it('404 for a well-formed key that was never created', async () => {
    const res = await read(mintKey(SECRET));
    expect(res.status).toBe(404);
    expectPrivacyHeaders(res);
  });

  it('404 for forged keys without touching storage', async () => {
    for (const k of ['AAAAAAAAAAAAAAAAAAAAAAAAAAA', mintKey('some-other-secret-123456'), 'short', '%2e%2e%2f']) {
      expect((await read(k)).status).toBe(404);
      expect((await edits(k, [{ op: 'renameTree', name: 'x' }])).status).toBe(404);
    }
    expect(store.counters).toEqual({ reads: 0, freshReads: 0, writes: 0, preconditionFailures: 0, deletes: 0 });
  });

  it('500 and no write for an unreadable blob', async () => {
    const { key } = await create();
    store.files.set(treePath(key), { body: '{broken', etag: '"x"' });
    expect((await read(key)).status).toBe(500);
    const writesBefore = store.counters.writes;
    expect((await edits(key, [{ op: 'renameTree', name: 'x' }])).status).toBe(500);
    expect(store.counters.writes).toBe(writesBefore);
  });
});

describe('POST /api/trees/:key/edits', () => {
  it('applies edits and returns the new snapshot, overwritten and rejected', async () => {
    const { key, snapshot } = await create();
    const fid = snapshot.families[0].id;
    const res = await edits(key, [
      { op: 'putPerson', person: { id: 'joy', calledName: 'Joy', gender: 'm', familyId: fid } },
      { op: 'putPerson', person: { id: 'mini', calledName: 'Mini', gender: 'f', spouseIds: ['joy'] } },
      { op: 'putPerson', person: { id: 'appu', calledName: 'Appu', fatherId: 'joy', motherId: 'ghost' } },
    ]);
    expect(res.status).toBe(200);
    expectPrivacyHeaders(res);
    const body = await res.json();
    expect(body.snapshot.version).toBe(2);
    expect(body.overwritten).toEqual([]);
    expect(body.rejected).toEqual([{ index: 2, reason: 'motherId: no such person' }]);
    const joy = body.snapshot.people.find((p: { id: string }) => p.id === 'joy');
    expect(joy.spouseIds).toEqual(['mini']);
    expect(res.headers.get('etag')).toBe(store.files.get(treePath(key))!.etag);
  });

  it('skips the write when nothing applies', async () => {
    const { key } = await create();
    const before = store.counters.writes;
    const res = await edits(key, [{ op: 'deletePerson', id: 'nobody' }]);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.snapshot.version).toBe(1);
    expect(body.rejected).toHaveLength(1);
    expect(store.counters.writes).toBe(before);
  });

  it.each([
    ['not json', 400],
    [{ edits: 'x' }, 400],
    [{ edits: [] }, 400],
    [{ baseVersion: 'x', edits: [{ op: 'renameTree', name: 'a' }] }, 400],
    [{ edits: Array.from({ length: 201 }, () => ({ op: 'renameTree', name: 'a' })) }, 400],
  ])('rejects bad envelope %#', async (body, status) => {
    const { key } = await create();
    const res = await postEdits(post(`/api/trees/${key}/edits`, body), deps);
    expect(res.status).toBe(status);
    expectPrivacyHeaders(res);
  });

  it('413 for a body over 256 KB', async () => {
    const { key } = await create();
    const big = { edits: [{ op: 'renameTree', name: 'a' }], pad: 'x'.repeat(LIMITS.maxBodyBytes) };
    const res = await postEdits(post(`/api/trees/${key}/edits`, big), deps);
    expect(res.status).toBe(413);
  });

  it('reports a stale baseUpdatedAt as overwritten', async () => {
    const { key } = await create();
    const first = await (await edits(key, [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy' } }])).json();
    const base = first.snapshot.people[0].updatedAt;
    deps.now = () => new Date('2026-12-26T11:00:00.000Z');
    await edits(key, [{ op: 'putPerson', person: { id: 'joy', legalName: 'Joseph' }, baseUpdatedAt: base }]);
    const third = await (await edits(key, [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy K' }, baseUpdatedAt: base }])).json();
    expect(third.overwritten).toEqual(['joy']);
    expect(third.snapshot.people[0]).toMatchObject({ calledName: 'Joy K', legalName: 'Joseph' });
  });
});

describe('concurrency', () => {
  it('two parallel batches both land after an ETag conflict', async () => {
    const { key } = await create();
    store.readDelayMs = 5; // Both requests read version 1 before either writes.
    const [a, b] = await Promise.all([
      edits(key, [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy' } }]),
      edits(key, [{ op: 'putPerson', person: { id: 'mini', calledName: 'Mini' } }]),
    ]);
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
    expect(store.counters.preconditionFailures).toBeGreaterThanOrEqual(1);
    store.readDelayMs = 0;
    const final = await (await read(key)).json();
    expect(final.version).toBe(3);
    expect(final.people.map((p: { id: string }) => p.id).sort()).toEqual(['joy', 'mini']);
  });

  it('five parallel batches all land', async () => {
    const { key } = await create();
    store.readDelayMs = 2;
    const results = await Promise.all(Array.from({ length: 5 }, (_, i) => edits(key, [{ op: 'putPerson', person: { id: `p${i}`, calledName: `P${i}` } }])));
    // With 5 CAS attempts each, at most a pathological schedule returns 503; here every one must succeed.
    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    store.readDelayMs = 0;
    const final = await (await read(key)).json();
    expect(final.people).toHaveLength(5);
    expect(final.version).toBe(6);
  });

  it('503 with Retry-After after 5 failed compare-and-swaps', async () => {
    const { key } = await create();
    const realWrite = store.write.bind(store);
    let attempts = 0;
    store.write = async (path, body, opts) => {
      attempts++;
      // Another writer always gets in first.
      const cur = store.files.get(path)!;
      store.files.set(path, { ...cur, etag: `"other${attempts}"` });
      return realWrite(path, body, opts);
    };
    const res = await edits(key, [{ op: 'renameTree', name: 'x' }]);
    expect(res.status).toBe(503);
    expect(res.headers.get('retry-after')).toBe('2');
    expect(attempts).toBe(LIMITS.casAttempts);
  });
});

describe('monthly write cap', () => {
  function setStats(key: string, stats: { month: string; writes: number }) {
    const f = store.files.get(treePath(key))!;
    const doc = JSON.parse(f.body) as TreeDoc;
    doc.stats = stats;
    store.files.set(treePath(key), { body: JSON.stringify(doc), etag: f.etag });
  }

  it('allows the write that reaches the cap, then answers 423 without writing', async () => {
    const { key } = await create();
    setStats(key, { month: '2026-12', writes: LIMITS.monthlyWriteCap - 1 });
    const ok = await edits(key, [{ op: 'renameTree', name: 'last' }]);
    expect(ok.status).toBe(200);
    expect((await ok.json()).snapshot.readOnly).toBe(true);
    const writes = store.counters.writes;
    const res = await edits(key, [{ op: 'renameTree', name: 'too many' }]);
    expect(res.status).toBe(423);
    expectPrivacyHeaders(res);
    const body = await res.json();
    expect(body.error).toBe('read-only');
    expect(body.snapshot.tree.name).toBe('last');
    expect(store.counters.writes).toBe(writes);
    expect((await (await read(key)).json()).readOnly).toBe(true);
  });

  it('resets in a new month', async () => {
    const { key } = await create();
    setStats(key, { month: '2026-11', writes: LIMITS.monthlyWriteCap });
    const res = await edits(key, [{ op: 'renameTree', name: 'new month' }]);
    expect(res.status).toBe(200);
    const stored = JSON.parse(store.files.get(treePath(key))!.body) as TreeDoc;
    expect(stored.stats).toEqual({ month: '2026-12', writes: 1 });
  });
});

describe('backups', () => {
  it('writes a backup every 50 versions and counts it', async () => {
    const { key } = await create();
    const f = store.files.get(treePath(key))!;
    const doc = JSON.parse(f.body) as TreeDoc;
    doc.version = 49;
    store.files.set(treePath(key), { body: JSON.stringify(doc), etag: f.etag });
    const res = await edits(key, [{ op: 'renameTree', name: 'v50' }]);
    expect((await res.json()).snapshot.version).toBe(50);
    const backup = store.files.get(backupPath(key, 50));
    expect(backup).toBeDefined();
    expect(JSON.parse(backup!.body).tree.name).toBe('v50');
    expect(JSON.parse(store.files.get(treePath(key))!.body).stats.writes).toBe(3);
    await edits(key, [{ op: 'renameTree', name: 'v51' }]);
    expect(store.files.has(backupPath(key, 51))).toBe(false);
  });
});

describe('DELETE /api/trees/:key (admin clean-up)', () => {
  it('needs the admin token from create, then removes the tree and backups', async () => {
    const { key, adminToken } = await create();
    store.files.set(backupPath(key, 50), { body: '{}', etag: '"b"' });
    const f = store.files.get(treePath(key))!;
    const doc = JSON.parse(f.body) as TreeDoc;
    doc.version = 60;
    store.files.set(treePath(key), { body: JSON.stringify(doc), etag: f.etag });

    const del = (token: string) => deleteTree(new Request(`${BASE}/api/trees/${key}`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } }), deps);
    expect((await del('wrong')).status).toBe(403);
    expect(store.files.has(treePath(key))).toBe(true);
    const ok = await del(adminToken);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ deleted: 2, photos: 0 });
    expect(store.files.size).toBe(0);
    expect((await read(key)).status).toBe(404);
  });
});

describe('FileTreeStore (dev server)', () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'veedu-'));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('runs the full flow with compare-and-swap', async () => {
    deps = { ...deps, store: new FileTreeStore(dir) };
    const { key } = await create();
    const [a, b] = await Promise.all([
      edits(key, [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy' } }]),
      edits(key, [{ op: 'putPerson', person: { id: 'mini', calledName: 'Mini' } }]),
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
    const res = await read(key);
    const body = await res.json();
    expect(body.people).toHaveLength(2);
    expect((await read(key, { 'if-none-match': res.headers.get('etag')! })).status).toBe(304);
    await expect(deps.store.write(treePath(key), '{}', { ifMatch: '"stale"' })).rejects.toThrow(/precondition/);
  });
});


describe('counts of kinds of change (no names)', () => {
  it('adds each batch\'s counts to the month, and only the admin can read them', async () => {
    const { key, adminToken } = await create();
    const send = (counts: unknown, id: string) => postEdits(post(`/api/trees/${key}/edits`, { baseVersion: 1, edits: [{ op: 'putPerson', person: { id, calledName: 'Joy' } }], counts }), deps);
    expect((await send({ newPerson: 1, link: 0, undo: 0 }, 'joy')).status).toBe(200);
    expect((await send({ newPerson: 0, link: 2, undo: 1 }, 'mini')).status).toBe(200);
    // A bad report is ignored, never a reason to refuse the edits.
    expect((await send({ newPerson: 'x' }, 'tony')).status).toBe(200);
    const stats = (token: string) => getStats(new Request(`${BASE}/api/trees/${key}?stats=1`, { headers: { authorization: `Bearer ${token}` } }), deps);
    expect((await stats('wrong')).status).toBe(403);
    const res = await stats(adminToken);
    expect(res.status).toBe(200);
    const body = await res.json();
    // "link: 2" in a save of one edit counts once: never more than the save holds (code review minor 5).
    expect(body.counts).toEqual({ '2026-12': { newPerson: 1, link: 1, undo: 1 } });
    expect(JSON.stringify(body)).not.toMatch(/Joy|Mini/);
    // The snapshot the family reads does not carry them.
    const snap = await (await read(key)).json();
    expect(snap.counts).toBeUndefined();
  });
});

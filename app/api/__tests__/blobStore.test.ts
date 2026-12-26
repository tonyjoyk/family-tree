import { beforeEach, describe, expect, it } from 'vitest';
import { type BlobApi, BlobTreeStore } from '../_lib/blobStore';
import { type Deps, createTree, getTree, postEdits } from '../_lib/service';
import { AlreadyExistsError, PreconditionFailedError, treePath } from '../_lib/store';

/**
 * A fake Blob store with the CDN behaviour seen in production: once a path has been read through
 * the CDN, later reads keep returning that copy even after an overwrite. head() is always current.
 */
class FakeBlob implements BlobApi {
  files = new Map<string, { body: string; etag: string }>();
  cdn = new Map<string, { body: string; etag: string }>();
  ops = { head: 0, get: 0, getMiss: 0, put: 0, del: 0 };
  private n = 0;

  async head(path: string) {
    this.ops.head++;
    await Promise.resolve();
    const f = this.files.get(path);
    return f ? { etag: f.etag } : null;
  }
  async get(path: string) {
    this.ops.get++;
    await new Promise((r) => setTimeout(r, 1));
    let f = this.cdn.get(path);
    if (!f) {
      this.ops.getMiss++;
      f = this.files.get(path);
      if (!f) return null;
      this.cdn.set(path, f);
    }
    return { status: 200 as const, body: f.body, etag: f.etag };
  }
  async put(path: string, body: string, opts: { createOnly: boolean }) {
    this.ops.put++;
    await Promise.resolve();
    if (opts.createOnly && this.files.has(path)) throw new AlreadyExistsError();
    const etag = `"b${++this.n}"`;
    this.files.set(path, { body, etag });
    return { etag };
  }
  async del(paths: string[]) {
    this.ops.del++;
    for (const p of paths) this.files.delete(p);
  }
}

const SECRET = 'test-secret-0123456789abcdef';
const BASE = 'https://veedu.test';
let blob: FakeBlob;
let store: BlobTreeStore;
let deps: Deps;

beforeEach(() => {
  blob = new FakeBlob();
  store = new BlobTreeStore(blob, 'public');
  deps = { store, secret: SECRET, allowCreate: true, sleep: async () => {} };
});

const post = (path: string, body: unknown) => new Request(BASE + path, { method: 'POST', body: JSON.stringify(body) });
const edits = (key: string, list: unknown[]) => postEdits(post(`/api/trees/${key}/edits`, { edits: list }), deps);
const read = (key: string, etag?: string) => getTree(new Request(`${BASE}/api/trees/${key}`, { headers: etag ? { 'if-none-match': etag } : {} }), deps);
async function create() {
  const res = await createTree(post('/api/trees', { name: 'T', familyName: 'F' }), deps);
  return (await res.json()).key as string;
}

describe('BlobTreeStore, public versioned layout', () => {
  it('sequential edits all land although the CDN never refreshes an overwritten path', async () => {
    const key = await create();
    for (let i = 0; i < 4; i++) {
      const res = await edits(key, [{ op: 'putPerson', person: { id: `p${i}`, calledName: `P${i}` } }]);
      expect(res.status).toBe(200);
    }
    const body = await (await read(key)).json();
    expect(body.version).toBe(5);
    expect(body.people).toHaveLength(4);
    expect([...blob.files.keys()].filter((p) => p.includes('/s/'))).toHaveLength(5);
  });

  it('parallel edit batches both land', async () => {
    const key = await create();
    const [a, b] = await Promise.all([
      edits(key, [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy' } }]),
      edits(key, [{ op: 'putPerson', person: { id: 'mini', calledName: 'Mini' } }]),
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
    const body = await (await read(key)).json();
    expect(body.people.map((p: { id: string }) => p.id).sort()).toEqual(['joy', 'mini']);
  });

  it('parallel batches from two function instances both land', async () => {
    store.pollWindowMs = 0; // read back without this instance's 20 s poll memory
    const key = await create();
    const other: Deps = { ...deps, store: new BlobTreeStore(blob, 'public') };
    const [a, b] = await Promise.all([
      edits(key, [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy' } }]),
      postEdits(post(`/api/trees/${key}/edits`, { edits: [{ op: 'putPerson', person: { id: 'mini', calledName: 'Mini' } }] }), other),
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect((await (await read(key)).json()).people).toHaveLength(2);
  });

  it('an up-to-date poll costs one head() and answers 304', async () => {
    store.pollWindowMs = 0;
    const key = await create();
    const first = await read(key);
    const etag = first.headers.get('etag')!;
    expect(etag).toBe('"s1"');
    const before = { ...blob.ops };
    const again = await read(key, etag);
    expect(again.status).toBe(304);
    expect(blob.ops.head - before.head).toBe(1);
    expect(blob.ops.get - before.get).toBe(0);
  });

  it('a cold instance finds the latest version from a client hint or by galloping', async () => {
    const key = await create();
    for (let i = 0; i < 36; i++) await edits(key, [{ op: 'renameTree', name: `n${i}` }]);
    const cold = new BlobTreeStore(blob, 'public');
    const hinted = await cold.read(treePath(key), { fresh: false, ifNoneMatch: '"s36"' });
    expect(hinted).toMatchObject({ status: 200, etag: '"s37"' });
    expect(cold.probes).toBe(4); // s36 yes, s37 yes, s39 no, s38 no

    const blind = new BlobTreeStore(blob, 'public');
    const found = await blind.read(treePath(key), { fresh: true });
    expect(found?.etag).toBe('"s37"');
    expect(blind.probes).toBeLessThanOrEqual(14);
    expect(JSON.parse((found as { body: string }).body).tree.name).toBe('n35');
  });

  it('ignores a forged hint', async () => {
    const key = await create();
    const cold = new BlobTreeStore(blob, 'public');
    const res = await cold.read(treePath(key), { fresh: false, ifNoneMatch: '"s999"' });
    expect(res).toMatchObject({ status: 200, etag: '"s1"' });
  });

  it('a stale ifMatch is a precondition failure, a duplicate create is AlreadyExists', async () => {
    const key = await create();
    await expect(store.write(treePath(key), '{}', { ifMatch: '"s0"' })).rejects.toBeInstanceOf(PreconditionFailedError);
    await expect(store.write(treePath(key), '{}', { ifMatch: 'garbage' })).rejects.toBeInstanceOf(PreconditionFailedError);
    await expect(store.write(treePath(key), '{}', { createOnly: true })).rejects.toBeInstanceOf(AlreadyExistsError);
  });

  it('an unknown tree reads as null after one head()', async () => {
    const res = await store.read('trees/nope/tree.json', { fresh: true });
    expect(res).toBeNull();
    expect(blob.ops.head).toBe(1);
  });

  it('delete removes every version and the tree then reads as not found', async () => {
    const key = await create();
    await edits(key, [{ op: 'renameTree', name: 'x' }]);
    await store.delete([treePath(key), `trees/${key}/backup/50.json`]);
    expect(blob.files.size).toBe(0);
    expect((await read(key)).status).toBe(404);
  });

  it('other paths (backups) are plain files', async () => {
    await store.write('trees/k/backup/50.json', '{"a":1}', { createOnly: true });
    expect(blob.files.has('trees/k/backup/50.json')).toBe(true);
  });

  it('polls on a warm instance share one head() per window; writes always probe', async () => {
    let t = 1_000_000;
    store.now = () => t;
    const key = await create();
    const other = new BlobTreeStore(blob, 'public');
    const otherDeps: Deps = { ...deps, store: other };

    const before = blob.ops.head;
    expect((await read(key, '"s1"')).status).toBe(304);
    expect((await read(key, '"s1"')).status).toBe(304);
    expect(blob.ops.head - before).toBe(0); // the create on this instance confirmed s1 just now

    // Another instance writes s2. Within the window this instance still answers s1.
    await postEdits(post(`/api/trees/${key}/edits`, { baseVersion: 1, edits: [{ op: 'renameTree', name: 'v2' }] }), otherDeps);
    t += 5_000;
    expect((await read(key, '"s1"')).status).toBe(304);
    // A client that already has s2 forces a probe instead of being sent back to s1.
    const ahead = await read(key, '"s2"');
    expect(ahead.status).toBe(304);
    t += 25_000;
    const later = await read(key, '"s1"');
    expect(later.status).toBe(200);
    expect(later.headers.get('etag')).toBe('"s2"');

    // A first load (no ETag) always probes, so a reload never shows an older tree.
    await postEdits(post(`/api/trees/${key}/edits`, { baseVersion: 2, edits: [{ op: 'renameTree', name: 'v3' }] }), otherDeps);
    const firstLoad = await read(key);
    expect(firstLoad.headers.get('etag')).toBe('"s3"');

    // A write on this instance probes even inside the window, so it never starts from a stale seq.
    const probes = store.probes;
    await edits(key, [{ op: 'renameTree', name: 'v4' }]);
    expect(store.probes).toBeGreaterThan(probes);
  });
});

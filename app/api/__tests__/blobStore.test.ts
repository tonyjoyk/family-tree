import { beforeEach, describe, expect, it, vi } from 'vitest';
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
  async putFile(path: string, bytes: Uint8Array) {
    this.ops.put++;
    if (!this.files.has(path)) this.files.set(path, { body: Buffer.from(bytes).toString('base64'), etag: `"b${++this.n}"` });
    return { url: `https://store.public.blob.test/${path}` };
  }
  async list(prefix: string) {
    return [...this.files.keys()].filter((p) => p.startsWith(prefix));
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
    store.pollWindowMs = 0; // read back without this instance's poll memory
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
    expect(cold.probes).toBe(2); // s37 yes, s38 no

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

  it('an unknown tree reads as null after at most four head() calls', async () => {
    const res = await store.read('trees/nope/tree.json', { fresh: true });
    expect(res).toBeNull();
    expect(blob.ops.head).toBe(4); // s50, s1, s21, s41
  });

  it('delete removes every version and the tree then reads as not found', async () => {
    const key = await create();
    await edits(key, [{ op: 'renameTree', name: 'x' }]);
    await store.delete([treePath(key), `trees/${key}/backup/50.json`]);
    // Only the tree's count mark is left (deleteTree removes it; this test deletes the tree files alone).
    expect([...blob.files.keys()].filter((p) => !p.startsWith('tree-marks/'))).toEqual([]);
    expect((await read(key)).status).toBe(404);
  });

  it('every 50th version is the backup: no extra put; other paths are plain files', async () => {
    await store.write('trees/k/backup/50.json', '{"a":1}', { createOnly: true });
    expect(blob.files.has('trees/k/backup/50.json')).toBe(false);
    expect(blob.ops.put).toBe(0);
    await store.write('trees/k/backup/7.json', '{"a":1}', { createOnly: true });
    expect(blob.files.has('trees/k/backup/7.json')).toBe(true);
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
    t += 60_000;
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

describe('BlobTreeStore retention and probe budget (code review C1, M7)', () => {
  /** Writes versions 1..n straight through the store, awaiting the background pruning. */
  async function grow(n: number, s = store) {
    const bg: Promise<unknown>[] = [];
    s.defer = (p) => bg.push(p);
    await s.write('trees/t/tree.json', '{"v":1}', { createOnly: true });
    for (let v = 2; v <= n; v++) await s.write('trees/t/tree.json', `{"v":${v}}`, { ifMatch: `"s${v - 1}"` });
    await Promise.all(bg);
  }
  const seqs = () =>
    [...blob.files.keys()]
      .filter((p) => p.startsWith('trees/t/s/'))
      .map((p) => Number(p.match(/(\d+)\.json$/)![1]))
      .sort((a, b) => a - b);

  it('keeps the latest 20 and every 50th version, and deletes the rest', async () => {
    await grow(137);
    const kept = seqs();
    for (let v = 118; v <= 137; v++) expect(kept).toContain(v);
    expect(kept).toEqual(expect.arrayContaining([50, 100]));
    expect(kept.filter((v) => v % 50 !== 0 && v < 137 - 29)).toEqual([]);
    expect(kept.length).toBeLessThanOrEqual(2 + 30);
    // One batched del() every 10 writes.
    expect(blob.ops.del).toBe(11); // at 30, 40, ..., 130 (nothing is old enough at 10 and 20)
  });

  it('version files are cached for a day, not a year', async () => {
    const seen: (number | undefined)[] = [];
    const api: BlobApi = { ...blob, head: blob.head.bind(blob), get: blob.get.bind(blob), del: blob.del.bind(blob), put: (p, b, o) => (seen.push(o.cacheMaxAge), blob.put(p, b, o)) };
    const s = new BlobTreeStore(api, 'public');
    await s.write('trees/t/tree.json', '{}', { createOnly: true, cacheMaxAge: 60 });
    expect(seen).toEqual([86_400]);
  });

  it('after pruning, a cold instance finds the latest from every possible hint, a forged hint, and no hint', async () => {
    await grow(173);
    for (let hint = 1; hint <= 180; hint++) {
      const cold = new BlobTreeStore(blob, 'public');
      const res = await cold.read('trees/t/tree.json', { fresh: false, ifNoneMatch: `"s${hint}"` });
      expect(res?.etag, `hint ${hint}`).toBe('"s173"');
      const writer = new BlobTreeStore(blob, 'public');
      const w = await writer.read('trees/t/tree.json', { fresh: true, versionHint: hint });
      expect(w?.etag, `baseVersion ${hint}`).toBe('"s173"');
    }
    const blind = new BlobTreeStore(blob, 'public');
    expect((await blind.read('trees/t/tree.json', { fresh: true }))?.etag).toBe('"s173"');
    expect(blind.probes).toBeLessThanOrEqual(16);
  });

  it('a writer whose memory was pruned away by other instances still finds the latest', async () => {
    const a = new BlobTreeStore(blob, 'public');
    await grow(12, a);
    const b = new BlobTreeStore(blob, 'public');
    b.defer = (p) => void p;
    await b.read('trees/t/tree.json', { fresh: true, versionHint: 12 });
    for (let v = 13; v <= 70; v++) await b.write('trees/t/tree.json', '{}', { ifMatch: `"s${v - 1}"` });
    await new Promise((r) => setTimeout(r, 5));
    const r = await a.read('trees/t/tree.json', { fresh: true });
    expect(r?.etag).toBe('"s70"');
  });

  it('a hinted poll costs at most one head() in steady state and two on a cold instance', async () => {
    let t = 0;
    await grow(40);
    const warm = new BlobTreeStore(blob, 'public');
    warm.now = () => t;
    const counts: number[] = [];
    for (let i = 0; i < 30; i++) {
      const before = warm.probes;
      const r = await warm.read('trees/t/tree.json', { fresh: false, ifNoneMatch: '"s40"' });
      expect(r?.status).toBe(304);
      counts.push(warm.probes - before);
      t += 60_000 + Math.floor(Math.random() * 5000);
    }
    expect(counts[0]).toBe(2); // cold: s41 missing, s40 there
    expect(counts.slice(1).filter((c) => c > 1).length).toBeLessThanOrEqual(3);
    // About one per 10 minutes re-verifies the remembered seq (one extra head).
    expect(counts.slice(1).reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(29 + 3);
  });

  it('three viewers on one warm instance polling every 60 s for an hour cost about 60 head() calls, not 180', async () => {
    let t = 0;
    await grow(5);
    const warm = new BlobTreeStore(blob, 'public');
    warm.now = () => t;
    const offsets = [0, 20_000, 40_000];
    const events = offsets.flatMap((o) => Array.from({ length: 60 }, (_, i) => o + i * 60_000)).sort((a, b) => a - b);
    for (const at of events) {
      t = at;
      await warm.read('trees/t/tree.json', { fresh: false, ifNoneMatch: '"s5"' });
    }
    expect(warm.probes).toBeLessThanOrEqual(70);
  });
});

describe('sdkBlobApi error mapping (code review V2)', () => {
  it('maps the SDK "already exists" error to AlreadyExistsError and a precondition failure to PreconditionFailedError', async () => {
    vi.resetModules();
    vi.doMock('@vercel/blob', async (orig) => {
      const real = await orig<typeof import('@vercel/blob')>();
      let n = 0;
      return {
        ...real,
        put: vi.fn(async () => {
          n++;
          if (n === 1) throw new real.BlobError('This blob already exists, use `allowOverwrite: true` if you want to overwrite it.');
          if (n === 2) throw new real.BlobPreconditionFailedError();
          throw new real.BlobError('Something else');
        }),
        head: vi.fn(async () => {
          throw new real.BlobNotFoundError();
        }),
      };
    });
    const mod = await import('../_lib/blobStore');
    const storeMod = await import('../_lib/store');
    const api = mod.sdkBlobApi('token');
    await expect(api.put('a', '{}', { access: 'public', createOnly: true })).rejects.toBeInstanceOf(storeMod.AlreadyExistsError);
    await expect(api.put('a', '{}', { access: 'public', createOnly: false, ifMatch: 'x' })).rejects.toBeInstanceOf(storeMod.PreconditionFailedError);
    await expect(api.put('a', '{}', { access: 'public', createOnly: true })).rejects.not.toBeInstanceOf(storeMod.AlreadyExistsError);
    expect(await api.head('a')).toBeNull();
    vi.doUnmock('@vercel/blob');
  });
});

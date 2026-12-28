import { describe, expect, it } from 'vitest';

import { addFamilyEdit, addPersonEdits, removePersonEdits } from '@/beta/model/edits';

import { type BlobApi, BlobTreeStore } from '../../../api/_lib/blobStore';
import { MemoryTreeStore } from '../../../api/_lib/memoryStore';
import { createTree, type Deps, getTree, postEdits } from '../../../api/_lib/service';
import { AlreadyExistsError, type TreeStore } from '../../../api/_lib/store';
import { createApi } from '../api';
import { RemoteTreeStore, type KeyValue } from '../RemoteTreeStore';

/**
 * Code review V4: the client store against the real server code (`api/_lib/service.ts`), not the
 * mock. Runs on the in-memory store, and on BlobTreeStore over a fake Blob API so the number of
 * head() calls per poll (the simple-operation budget, C1) is measured end to end.
 */

class FakeBlob implements BlobApi {
  files = new Map<string, { body: string; etag: string }>();
  heads = 0;
  private n = 0;
  async head(path: string) {
    this.heads++;
    const f = this.files.get(path);
    return f ? { etag: f.etag } : null;
  }
  async get(path: string) {
    const f = this.files.get(path);
    return f ? { status: 200 as const, body: f.body, etag: f.etag } : null;
  }
  async put(path: string, body: string, opts: { createOnly: boolean }) {
    if (opts.createOnly && this.files.has(path)) throw new AlreadyExistsError();
    const etag = `"b${++this.n}"`;
    this.files.set(path, { body, etag });
    return { etag };
  }
  async del(paths: string[]) {
    for (const p of paths) this.files.delete(p);
  }
  /** Create counts the trees with one list (MAX_TREES), as every real store can. */
  async list(prefix: string) {
    return [...this.files.keys()].filter((p) => p.startsWith(prefix));
  }
}

function memoryStorage(): KeyValue {
  const data = new Map<string, string>();
  return { getItem: async (k) => data.get(k) ?? null, setItem: async (k, v) => void data.set(k, v), removeItem: async (k) => void data.delete(k) };
}

function manualTimers() {
  let now = 1_000_000;
  let seq = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const flush = async () => {
    for (let i = 0; i < 30; i++) await Promise.resolve();
    await new Promise((r) => setTimeout(r, 0));
  };
  return {
    now: () => now,
    setTimeout: (fn: () => void, ms: number) => (timers.set(++seq, { at: now + ms, fn }), seq),
    clearTimeout: (id: unknown) => void timers.delete(id as number),
    async advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const next = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        timers.delete(next[0]);
        now = next[1].at;
        next[1].fn();
        await flush();
      }
      now = end;
      await flush();
    },
  };
}

/** A fetch that runs the real handlers, as Vercel's rewrites would route them. */
function serverFetch(deps: Deps): typeof fetch {
  return async (input, init) => {
    const url = new URL(String(input), 'https://veedu.test');
    const req = new Request(url, init as RequestInit);
    if (url.pathname === '/api/trees') return createTree(req, deps);
    if (/^\/api\/trees\/[^/]+\/edits$/.test(url.pathname)) return postEdits(req, deps);
    if (/^\/api\/trees\/[^/]+$/.test(url.pathname)) return getTree(req, deps);
    return new Response('not found', { status: 404 });
  };
}

const fields = (calledName: string, gender: 'm' | 'f' = 'm') => ({ calledName, gender, inMemory: false, familyId: null });

async function world(store: TreeStore) {
  const deps: Deps = { store, secret: 'test-secret-0123456789abcdef', allowCreate: true, sleep: async () => {} };
  const api = createApi(serverFetch(deps));
  const created = await api.createTree('Kokkad');
  const timers = manualTimers();
  const phone = (seed = false) => {
    const s = new RemoteTreeStore(created.key, { api, storage: memoryStorage(), ...timers });
    return { s, start: () => s.start(seed ? created.snapshot : undefined) };
  };
  return { api, key: created.key, timers, phone };
}

for (const kind of ['memory', 'blob'] as const) {
  describe(`client + real service.ts on the ${kind} store`, () => {
    it('two phones: additions and concurrent husband-and-wife links from both land; removals do not undo them', async () => {
      const store = kind === 'memory' ? new MemoryTreeStore() : new BlobTreeStore(new FakeBlob(), 'public');
      const { timers, phone } = await world(store);
      const A = phone(true);
      const B = phone();
      await A.start();
      await B.start();
      A.s.apply(addPersonEdits(A.s.getState().view!, fields('Joy')).edits);
      A.s.apply(addPersonEdits(A.s.getState().view!, fields('Z', 'f')).edits);
      await timers.advance(1000);
      await B.s.refresh(true);
      const joy = B.s.getState().view!.people.find((p) => p.calledName === 'Joy')!;
      const z = B.s.getState().view!.people.find((p) => p.calledName === 'Z')!;
      // A links Mini as Joy's wife; B, not yet updated, removes Z (who is not linked to Joy) and adds a son.
      A.s.apply(addPersonEdits(A.s.getState().view!, fields('Mini', 'f'), joy.id, 'wife').edits);
      B.s.apply(removePersonEdits(B.s.getState().view!, z.id));
      B.s.apply(addPersonEdits(B.s.getState().view!, fields('Tony'), joy.id, 'son').edits);
      await timers.advance(1000);
      A.s.touch();
      B.s.touch();
      await timers.advance(60000);
      for (const ph of [A, B]) {
        const v = ph.s.getState().view!;
        const j = v.people.find((p) => p.id === joy.id)!;
        const mini = v.people.find((p) => p.calledName === 'Mini')!;
        expect(j.spouseIds).toEqual([mini.id]);
        expect(v.people.find((p) => p.calledName === 'Tony')!.fatherId).toBe(joy.id);
        expect(v.people.some((p) => p.calledName === 'Z')).toBe(false);
        expect(ph.s.getState().pendingCount).toBe(0);
      }
    });

    it('a rejected edit (the person was removed on another phone) is named, not "Saved"', async () => {
      const store = kind === 'memory' ? new MemoryTreeStore() : new BlobTreeStore(new FakeBlob(), 'public');
      const { timers, phone, api, key } = await world(store);
      const A = phone(true);
      await A.start();
      A.s.apply(addPersonEdits(A.s.getState().view!, fields('Joy')).edits);
      await timers.advance(1000);
      const joy = A.s.getState().view!.people[0];
      await api.postEdits(key, A.s.getState().view!.version, [{ op: 'deletePerson', id: joy.id }]);
      A.s.apply(addPersonEdits(A.s.getState().view!, fields('Appu'), joy.id, 'son').edits);
      await timers.advance(1000);
      expect(A.s.getState().flash).toMatchObject({ kind: 'warn', text: "Couldn't link Appu to Joy: someone removed Joy." });
    });

    it('code review 4: a family removed meanwhile drops only joinedFamilyId; the phone says she was saved', async () => {
      const store = kind === 'memory' ? new MemoryTreeStore() : new BlobTreeStore(new FakeBlob(), 'public');
      const { timers, phone, api, key } = await world(store);
      const A = phone(true);
      await A.start();
      const che = addFamilyEdit('Chempakamattom');
      A.s.apply([che.edit]);
      await timers.advance(1000);
      await api.postEdits(key, A.s.getState().view!.version, [{ op: 'deleteFamily', id: che.family.id }]);
      A.s.apply(addPersonEdits(A.s.getState().view!, { ...fields('Mini', 'f'), joinedFamilyId: che.family.id }).edits);
      await timers.advance(1000);
      expect(A.s.getState().flash).toMatchObject({ kind: 'warn', text: 'Saved Mini, but someone removed the Chempakamattom family, so Mini is not shown there.' });
      const mini = A.s.getState().view!.people.find((p) => p.calledName === 'Mini')!;
      expect(mini).toBeTruthy();
      expect(mini.joinedFamilyId).toBeUndefined();
    });
  });
}

describe('C1 end to end: head() calls per poll on the real server code', () => {
  it('a viewer polling for 20 minutes costs at most one head() per poll in steady state', async () => {
    const blob = new FakeBlob();
    const store = new BlobTreeStore(blob, 'public');
    let t = 0;
    store.now = () => t;
    const { timers, phone } = await world(store);
    const A = phone(true);
    await A.start();
    const counts: number[] = [];
    for (let i = 0; i < 20; i++) {
      A.s.touch();
      t += 61_000;
      const before = blob.heads;
      await timers.advance(60_000);
      counts.push(blob.heads - before);
    }
    expect(Math.max(...counts)).toBeLessThanOrEqual(2);
    expect(counts.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(20 + 2);
  });

  it('the tree creator, after their own save, polls conditionally (one head(), 304) instead of a full read', async () => {
    const blob = new FakeBlob();
    const store = new BlobTreeStore(blob, 'public');
    let t = 0;
    store.now = () => t;
    const { timers, phone } = await world(store);
    const A = phone(true);
    await A.start();
    A.s.apply(addPersonEdits(A.s.getState().view!, fields('Joy')).edits);
    await timers.advance(1000);
    t += 61_000;
    const before = blob.heads;
    A.s.touch();
    await timers.advance(60_000);
    expect(blob.heads - before).toBe(1);
  });

  it('a cold instance answering a phone that has a version costs two head() calls, not a scan from 1', async () => {
    const blob = new FakeBlob();
    const warm = new BlobTreeStore(blob, 'public');
    const { phone, timers } = await world(warm);
    const A = phone(true);
    await A.start();
    for (let i = 0; i < 30; i++) {
      A.s.apply(addPersonEdits(A.s.getState().view!, fields(`P${i}`)).edits);
      await timers.advance(1000);
    }
    const cold = new BlobTreeStore(blob, 'public');
    const res = await getTree(new Request(`https://veedu.test/api/trees/${A.s.key}?v=31`, { headers: { 'if-none-match': '"s31"' } }), {
      store: cold,
      secret: 'test-secret-0123456789abcdef',
      allowCreate: false,
    });
    expect(res.status).toBe(304);
    expect(cold.probes).toBe(2);
  });
});

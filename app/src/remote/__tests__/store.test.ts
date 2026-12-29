import { describe, expect, it } from 'vitest';

import { addPersonEdits, updatePersonEdits } from '@/beta/model/edits';

import { createApi } from '../api';
import { MockServer } from '../mockServer';
import { cacheKey, rejectedMessage, RemoteTreeStore, takeBatches, type KeyValue } from '../RemoteTreeStore';

function memoryStorage(): KeyValue & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: async (k) => data.get(k) ?? null,
    setItem: async (k, v) => void data.set(k, v),
    removeItem: async (k) => void data.delete(k),
  };
}

/** Manual timers so the test decides when debounce, retry and poll fire. */
function manualTimers() {
  let now = 1_000_000;
  let seq = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  return {
    now: () => now,
    setTimeout: (fn: () => void, ms: number) => {
      const id = ++seq;
      timers.set(id, { at: now + ms, fn });
      return id;
    },
    clearTimeout: (id: unknown) => void timers.delete(id as number),
    async advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const next = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
        if (!next) break;
        timers.delete(next[0]);
        now = next[1].at;
        next[1].fn();
        await flushPromises();
      }
      now = end;
      await flushPromises();
    },
  };
}

const flushPromises = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
};

const fields = (calledName: string) => ({ calledName, gender: 'm' as const, inMemory: false, familyId: null });

async function setup() {
  const server = new MockServer();
  let offline = false;
  const api = createApi(server.fetch(undefined, { offline: () => offline }));
  const { key } = await api.createTree('Kokkad');
  const timers = manualTimers();
  const make = (storage = memoryStorage()) => new RemoteTreeStore(key, { api, storage, ...timers });
  return { server, api, key, timers, make, setOffline: (v: boolean) => (offline = v) };
}

describe('RemoteTreeStore', () => {
  it('creates, loads and shows the first family', async () => {
    const { make } = await setup();
    const store = make();
    await store.start();
    const s = store.getState();
    expect(s.phase).toBe('ready');
    expect(s.view!.families.map((f) => f.name)).toEqual(['Kokkad']);
  });

  it('knows whether the tree was on this phone before this visit (your-families step 1, rules 4 and 5)', async () => {
    const { make } = await setup();
    const storage = memoryStorage();
    const first = make(storage);
    expect(first.wasOnPhone()).toBe(false);
    await first.start();
    expect(first.wasOnPhone()).toBe(false);
    await first.settled();
    first.stop();
    const again = make(storage);
    await again.start();
    expect(again.wasOnPhone()).toBe(true);
    again.stop();
  });

  it('an unknown key is "not found"', async () => {
    const { api, timers } = await setup();
    const store = new RemoteTreeStore('nope', { api, storage: memoryStorage(), ...timers });
    await store.start();
    expect(store.getState().phase).toBe('notFound');
  });

  it('changes show at once and are sent after 1 second', async () => {
    const { make, server, key, timers } = await setup();
    const store = make();
    await store.start();
    const fam = store.getState().view!.families[0].id;
    const r = addPersonEdits(store.getState().view!, { ...fields('Joy'), familyId: fam });
    store.apply(r.edits);
    expect(store.getState().view!.people.map((p) => p.calledName)).toEqual(['Joy']);
    expect(store.getState().pendingCount).toBe(1);
    expect(server.db.trees[key].people).toHaveLength(0);
    await timers.advance(1000);
    expect(server.db.trees[key].people.map((p) => p.calledName)).toEqual(['Joy']);
    expect(store.getState().pendingCount).toBe(0);
    expect(store.getState().lastSavedAt).not.toBeNull();
    expect(store.getState().sync).toBe('idle');
  });

  it('offline: keeps the change, shows offline, retries every 10 s and sends when back (acceptance 14)', async () => {
    const { make, server, key, timers, setOffline } = await setup();
    const store = make();
    await store.start();
    setOffline(true);
    store.apply(addPersonEdits(store.getState().view!, fields('Mini')).edits);
    await timers.advance(1000);
    expect(['failed', 'offline']).toContain(store.getState().sync);
    expect(store.getState().view!.people).toHaveLength(1);
    expect(server.db.trees[key].people).toHaveLength(0);
    setOffline(false);
    await timers.advance(10000);
    expect(server.db.trees[key].people).toHaveLength(1);
    expect(store.getState().sync).toBe('idle');
  });

  it('pending edits survive a reload of the page', async () => {
    const { make, server, key, timers, setOffline } = await setup();
    const storage = memoryStorage();
    const a = make(storage);
    await a.start();
    setOffline(true);
    a.apply(addPersonEdits(a.getState().view!, fields('Tina')).edits);
    await timers.advance(1000);
    a.stop();
    expect(JSON.parse(storage.data.get(cacheKey(key))!).pending).toHaveLength(1);
    setOffline(false);
    const b = make(storage);
    await b.start();
    expect(b.getState().view!.people.map((p) => p.calledName)).toEqual(['Tina']);
    await timers.advance(10);
    expect(server.db.trees[key].people).toHaveLength(1);
  });

  it('a change on phone A reaches phone B on the next poll; older snapshots are ignored', async () => {
    const { make, timers } = await setup();
    const a = make();
    const b = make();
    await a.start();
    await b.start();
    a.apply(addPersonEdits(a.getState().view!, fields('Tony')).edits);
    await timers.advance(1000);
    expect(b.getState().view!.people).toHaveLength(0);
    b.touch();
    await timers.advance(60000);
    expect(b.getState().view!.people.map((p) => p.calledName)).toEqual(['Tony']);
    expect(b.getState().lastRemoteChangeAt).not.toBeNull();
  });

  it('does not poll when nobody touched the page for 5 minutes', async () => {
    const { make, timers } = await setup();
    const a = make();
    const b = make();
    await a.start();
    await b.start();
    await timers.advance(6 * 60 * 1000);
    a.apply(addPersonEdits(a.getState().view!, fields('Late')).edits);
    await timers.advance(61000);
    expect(b.getState().view!.people).toHaveLength(0);
    b.touch();
    await timers.advance(60000);
    expect(b.getState().view!.people).toHaveLength(1);
  });

  it('two phones editing different fields of one person both land', async () => {
    const { make, timers, server, key } = await setup();
    const a = make();
    await a.start();
    const r = addPersonEdits(a.getState().view!, fields('Joy'));
    a.apply(r.edits);
    await timers.advance(1000);
    const b = make();
    await b.start();
    const joy = a.getState().view!.people[0];
    a.apply(updatePersonEdits(a.getState().view!, joy.id, { ...fields('Joy'), legalName: 'Joseph Mathew' }));
    b.apply(updatePersonEdits(b.getState().view!, joy.id, { ...fields('Joy'), birthDate: '1964-08-14' }));
    await timers.advance(1000);
    const stored = server.db.trees[key].people[0];
    expect(stored.legalName).toBe('Joseph Mathew');
    expect(stored.birthDate).toBe('1964-08-14');
  });

  it('reports "someone else changed" from the server', async () => {
    const { make, timers } = await setup();
    const a = make();
    await a.start();
    const r = addPersonEdits(a.getState().view!, fields('Joy'));
    a.apply(r.edits);
    await timers.advance(1000);
    const joy = a.getState().view!.people[0];
    a.apply(updatePersonEdits(a.getState().view!, joy.id, { ...fields('Joy'), legalName: 'X' }, 'an-old-stamp'));
    await timers.advance(1000);
    expect(a.getState().overwritten).toEqual([joy.id]);
  });

  it('read-only mode (423) shows "readonly" and keeps the change on the phone', async () => {
    const { make, timers, server } = await setup();
    const a = make();
    await a.start();
    server.readOnly = true;
    a.apply(addPersonEdits(a.getState().view!, fields('Joy')).edits);
    await timers.advance(1000);
    expect(a.getState().sync).toBe('readonly');
    expect(a.getState().pendingCount).toBe(1);
  });

  it('sends at most 200 edits and 10 removals per request, oldest first', () => {
    const put = (n: number) => ({ edits: Array.from({ length: n }, (_, i) => ({ op: 'putFamily' as const, family: { id: `f${i}`, name: 'X' } })) });
    const del = (n: number) => ({ edits: Array.from({ length: n }, (_, i) => ({ op: 'deletePerson' as const, id: `p${i}` })) });
    expect(takeBatches([put(150), put(60), put(1)])).toHaveLength(1);
    expect(takeBatches([put(100), put(100), put(1)])).toHaveLength(2);
    expect(takeBatches([del(6), del(6)])).toHaveLength(1);
    expect(takeBatches([put(300)])).toHaveLength(1); // one big save still goes on its own
  });

  it('a refused save is dropped on its own; the saves around it still land', async () => {
    const server = new MockServer();
    const inner = server.fetch();
    const refuseBad: typeof fetch = async (input, init) => {
      if (typeof init?.body === 'string' && init.body.includes('"calledName":"Bad"')) return new Response('{"error":"bad-request","message":"bad"}', { status: 400 });
      return inner(input, init);
    };
    const api = createApi(refuseBad);
    const { key } = await api.createTree('Kokkad');
    const timers = manualTimers();
    const store = new RemoteTreeStore(key, { api, storage: memoryStorage(), ...timers });
    await store.start();
    store.apply(addPersonEdits(store.getState().view!, fields('Joy')).edits);
    store.apply(addPersonEdits(store.getState().view!, fields('Bad')).edits);
    store.apply(addPersonEdits(store.getState().view!, fields('Mini')).edits);
    await timers.advance(5000);
    expect(server.db.trees[key].people.map((p) => p.calledName).sort()).toEqual(['Joy', 'Mini']);
    expect(store.getState().pendingCount).toBe(0);
  });
});

/** A fetch around a MockServer that records each request's method, path and If-None-Match. */
function recording(server: MockServer, override?: (method: string, path: string, init?: RequestInit) => Response | null) {
  const inner = server.fetch();
  const calls: { method: string; path: string; ifNoneMatch: string | null }[] = [];
  const f: typeof fetch = async (input, init) => {
    const url = new URL(String(input), 'http://local');
    const method = (init?.method ?? 'GET').toUpperCase();
    calls.push({ method, path: url.pathname + url.search, ifNoneMatch: new Headers(init?.headers).get('if-none-match') });
    const o = override?.(method, url.pathname, init);
    return o ?? inner(input, init);
  };
  return { f, calls };
}

describe('RemoteTreeStore after the code review', () => {
  it('V1: keeps the ETag after start(seed) and after its own save, so every later poll is conditional', async () => {
    const server = new MockServer();
    const rec = recording(server);
    const api = createApi(rec.f);
    const created = await api.createTree('Kokkad');
    const timers = manualTimers();
    const store = new RemoteTreeStore(created.key, { api, storage: memoryStorage(), ...timers });
    await store.start(created.snapshot);
    // The first GET carries the version hint even without an ETag.
    expect(rec.calls.filter((c) => c.method === 'GET')[0].path).toContain('?v=1');
    store.touch();
    await timers.advance(60000);
    const polls = rec.calls.filter((c) => c.method === 'GET');
    expect(polls.at(-1)!.ifNoneMatch).toBe('"s1"');
    store.apply(addPersonEdits(store.getState().view!, fields('Joy')).edits);
    await timers.advance(1000);
    store.touch();
    await timers.advance(60000);
    const after = rec.calls.filter((c) => c.method === 'GET').at(-1)!;
    expect(after.ifNoneMatch).toBe('"s2"');
    expect(after.path).toContain('?v=2');
  });

  it('C1: polls every 60 s while touched, and a focus with a visibility change sends one GET', async () => {
    const server = new MockServer();
    const rec = recording(server);
    const api = createApi(rec.f);
    const { key } = await api.createTree('Kokkad');
    const timers = manualTimers();
    const store = new RemoteTreeStore(key, { api, storage: memoryStorage(), ...timers });
    await store.start();
    const gets = () => rec.calls.filter((c) => c.method === 'GET').length;
    const g0 = gets();
    store.touch();
    await timers.advance(59000);
    expect(gets()).toBe(g0);
    await timers.advance(1000);
    expect(gets()).toBe(g0 + 1);
    await timers.advance(3000);
    await Promise.all([store.refresh(), store.refresh()]);
    expect(gets()).toBe(g0 + 2);
  });

  it('M1/V3: an edit the server rejects is named on screen, never shown as saved, and the tree is refreshed', async () => {
    const { make, timers, api, key } = await setup();
    const a = make();
    const b = make();
    await a.start();
    await b.start();
    a.apply(addPersonEdits(a.getState().view!, fields('Joy')).edits);
    await timers.advance(1000);
    b.touch();
    await b.refresh(true);
    const joy = b.getState().view!.people[0];
    // Phone A removes Joy; phone B, not yet updated, edits Joy's birthday.
    await api.postEdits(key, 2, [{ op: 'deletePerson', id: joy.id }]);
    b.apply(updatePersonEdits(b.getState().view!, joy.id, { ...fields('Joy'), birthDate: '1964-08-14' }));
    const savedBefore = b.getState().lastSavedAt;
    await timers.advance(1000);
    const s = b.getState();
    expect(s.flash?.text).toBe("Couldn't save the change to Joy: someone removed them.");
    expect(s.flash?.kind).toBe('warn');
    expect(s.lastSavedAt).toBe(savedBefore);
    expect(s.pendingCount).toBe(0);
    expect(s.view!.people).toHaveLength(0);
  });

  it('M1: a child linked to a parent someone removed names the parent', async () => {
    const { make, timers, api, key } = await setup();
    const b = make();
    await b.start();
    b.apply(addPersonEdits(b.getState().view!, fields('Joy')).edits);
    await timers.advance(1000);
    const joy = b.getState().view!.people[0];
    await api.postEdits(key, 2, [{ op: 'deletePerson', id: joy.id }]);
    b.apply(addPersonEdits(b.getState().view!, fields('Appu'), joy.id, 'son').edits);
    await timers.advance(1000);
    expect(b.getState().flash?.text).toBe("Couldn't link Appu to Joy: someone removed Joy.");
  });

  for (const status of [401, 403, 404, 405, 429]) {
    it(`M2/V3: a ${status} from the platform keeps every queued change, says "Couldn't save", and backs off`, async () => {
      const server = new MockServer();
      let block = true;
      const rec = recording(server, (method) => (block && method === 'POST' && server.db.trees ? new Response('<html>blocked</html>', { status, headers: { 'Content-Type': 'text/html' } }) : null));
      const api = createApi(rec.f);
      const { key } = await createApi(server.fetch()).createTree('Kokkad');
      const timers = manualTimers();
      const store = new RemoteTreeStore(key, { api, storage: memoryStorage(), ...timers });
      await store.start();
      store.apply(addPersonEdits(store.getState().view!, fields('Joy')).edits);
      store.apply(addPersonEdits(store.getState().view!, fields('Mini')).edits);
      await timers.advance(1000);
      expect(store.getState().pendingCount).toBe(2);
      expect(store.getState().sync).toBe('failed');
      const posts = () => rec.calls.filter((c) => c.method === 'POST').length;
      const p1 = posts();
      await timers.advance(10000);
      expect(posts()).toBe(p1 + 1); // first retry after 10 s
      await timers.advance(10000);
      expect(posts()).toBe(p1 + 1); // then 20 s
      await timers.advance(10000);
      expect(posts()).toBe(p1 + 2);
      block = false;
      await timers.advance(40000);
      expect(server.db.trees[key].people.map((p) => p.calledName).sort()).toEqual(['Joy', 'Mini']);
      expect(store.getState().pendingCount).toBe(0);
    });
  }

  it('M4: two tabs offline at once both keep their changes, even after one tab closes', async () => {
    const { make, timers, setOffline, server, key } = await setup();
    const storage = memoryStorage();
    const a = make(storage);
    const b = make(storage);
    await a.start();
    await b.start();
    setOffline(true);
    a.apply(addPersonEdits(a.getState().view!, fields('Joy')).edits);
    a.apply(addPersonEdits(a.getState().view!, fields('Mini')).edits);
    a.apply(addPersonEdits(a.getState().view!, fields('Tony')).edits);
    await a.settled();
    b.apply(addPersonEdits(b.getState().view!, fields('Tina')).edits);
    await b.settled();
    a.stop();
    b.stop();
    expect(JSON.parse(storage.data.get(cacheKey(key))!).pending).toHaveLength(4);
    setOffline(false);
    const c = make(storage);
    await c.start();
    await timers.advance(10);
    expect(server.db.trees[key].people.map((p) => p.calledName).sort()).toEqual(['Joy', 'Mini', 'Tina', 'Tony']);
    await c.settled();
    expect(JSON.parse(storage.data.get(cacheKey(key))!).pending).toHaveLength(0);
  });

  it('M8: add a wife, then edit the husband from a form opened before that save landed: no "someone else changed"', async () => {
    const { make, timers } = await setup();
    const a = make();
    await a.start();
    a.apply(addPersonEdits(a.getState().view!, fields('Joy')).edits);
    await timers.advance(1000);
    const joy = a.getState().view!.people[0];
    // Add Mini as Joy's wife; the form for Joy opens while that save is still pending.
    a.apply(addPersonEdits(a.getState().view!, { ...fields('Mini'), gender: 'f' }, joy.id, 'wife').edits);
    const base = a.serverPerson(joy.id)!.updatedAt;
    expect(a.getState().view!.people.find((p) => p.id === joy.id)!.updatedAt).toBe(base); // no client stamp
    await timers.advance(1000);
    // The form compares against our own save's stamp, not the old one.
    expect(a.ownStamp(joy.id, base)).toBe(a.serverPerson(joy.id)!.updatedAt);
    a.apply(updatePersonEdits(a.getState().view!, joy.id, { ...fields('Joy'), legalName: 'Joseph' }, base));
    await timers.advance(1000);
    expect(a.getState().overwritten).toEqual([]);
  });

  it('M8: offline, the same flow sends both saves in one request and the server reports no conflict', async () => {
    const { make, timers, setOffline } = await setup();
    const a = make();
    await a.start();
    a.apply(addPersonEdits(a.getState().view!, fields('Joy')).edits);
    await timers.advance(1000);
    const joy = a.getState().view!.people[0];
    setOffline(true);
    a.apply(addPersonEdits(a.getState().view!, { ...fields('Mini'), gender: 'f' }, joy.id, 'wife').edits);
    const base = a.serverPerson(joy.id)!.updatedAt;
    a.apply(updatePersonEdits(a.getState().view!, joy.id, { ...fields('Joy'), legalName: 'Joseph' }, base));
    await timers.advance(1000);
    setOffline(false);
    await timers.advance(10000);
    expect(a.getState().pendingCount).toBe(0);
    expect(a.getState().overwritten).toEqual([]);
  });
});

describe('rejectedMessage', () => {
  it('code review 4: only joinedFamilyId refused says she was saved, not "Couldn\'t save"', () => {
    const before = {
      tree: { key: 'k', name: 'Kokkad', createdAt: '' },
      version: 1,
      families: [{ id: 'kok', name: 'Kokkad' }],
      people: [],
    };
    const edits = [{ op: 'putPerson' as const, person: { id: 'mini', calledName: 'Mini', familyId: null, joinedFamilyId: 'kok' } }];
    const text = rejectedMessage(edits, [{ index: 0, reason: 'joinedFamilyId: no such family' }], before, { ...before, families: [] });
    expect(text).toBe('Saved Mini, but someone removed the Kokkad family, so Mini is not shown there.');
    expect(rejectedMessage(edits, [{ index: 0, reason: 'joinedFamilyId: no such family' }], null)).toBe('Saved Mini, but someone removed that family, so Mini is not shown there.');
  });
  it('server rule 9: a real father is kept, and the line says so', () => {
    const before = {
      tree: { key: 'k', name: 'Kokkad', createdAt: '' },
      version: 1,
      families: [],
      people: [{ id: 'jojy', calledName: 'Jojy', familyId: null, inMemory: false, spouseIds: [], updatedAt: '' }],
    };
    const edits = [{ op: 'putPerson' as const, person: { id: 'jojy', fatherId: 'ouseph' } }];
    expect(rejectedMessage(edits, [{ index: 0, reason: 'fatherId: would replace a real father or mother' }], before)).toBe("Someone else added Jojy's father first. Nothing was changed.");
  });
});

describe('Undo and counts (search first)', () => {
  it('withdraws a save that has not been sent (offline Undo); nothing reaches the server', async () => {
    const { make, server, key, timers, setOffline } = await setup();
    const store = make();
    await store.start();
    setOffline(true);
    const id = store.apply(addPersonEdits(store.getState().view!, fields('Jojy')).edits, 'link')!;
    expect(store.getState().view!.people).toHaveLength(1);
    expect(store.withdraw(id)).toBe(true);
    expect(store.getState().view!.people).toHaveLength(0);
    expect(store.getState().pendingCount).toBe(0);
    setOffline(false);
    await timers.advance(10000);
    expect(server.db.trees[key].people).toHaveLength(0);
    // Once sent, it can no longer be withdrawn.
    const sent = store.apply(addPersonEdits(store.getState().view!, fields('Joy')).edits)!;
    await timers.advance(1000);
    expect(store.withdraw(sent)).toBe(false);
  });

  it('the Undo line clears on the next change, on leaving its page, and runs once', async () => {
    const { make } = await setup();
    const store = make();
    await store.start();
    let runs = 0;
    store.showUndo({ text: 'Linked Jojy as Joy\'s brother.', label: 'Undo linking Jojy as Joy\'s brother', page: 'person-joy' }, () => runs++);
    expect(store.getState().undo?.text).toBe("Linked Jojy as Joy's brother.");
    store.clearUndo('family-kok');
    expect(store.getState().undo).not.toBeNull();
    store.runUndo();
    store.runUndo();
    expect(runs).toBe(1);
    expect(store.getState().undo).toBeNull();
    store.showUndo({ text: 'x', label: 'x', page: 'p' }, () => runs++);
    store.apply(addPersonEdits(store.getState().view!, fields('Tina')).edits);
    expect(store.getState().undo).toBeNull();
    store.showUndo({ text: 'x', label: 'x', page: 'p' }, () => runs++);
    store.clearUndo('p');
    expect(store.getState().undo).toBeNull();
    expect(runs).toBe(1);
  });

  it('remembers when this phone last made a change, for "Saved" on that screen only (code review minor 1)', async () => {
    const { make, timers } = await setup();
    const store = make();
    await store.start();
    expect(store.getState().lastAppliedAt).toBeNull();
    store.apply(addPersonEdits(store.getState().view!, fields('Jojy')).edits);
    expect(store.getState().lastAppliedAt).toBe(timers.now());
  });

  it('a change left unsent before a reload belongs to the screen that opens after it, so "Saved" shows there', async () => {
    const { make, timers, setOffline } = await setup();
    const storage = memoryStorage();
    const first = make(storage);
    await first.start();
    setOffline(true);
    first.apply(addPersonEdits(first.getState().view!, fields('Jojy')).edits);
    await timers.advance(1000);
    first.stop();
    await timers.advance(5000);
    setOffline(false);
    const again = make(storage);
    const opened = timers.now();
    await again.start();
    await timers.advance(1000);
    expect(again.getState().pendingCount).toBe(0);
    expect(again.getState().lastAppliedAt).toBeGreaterThanOrEqual(opened);
  });

  it('sends the kinds of change with the save, no names', async () => {
    const server = new MockServer();
    const bodies: string[] = [];
    const inner = server.fetch();
    const spy: typeof fetch = (input, init) => {
      if (init?.body) bodies.push(String(init.body));
      return inner(input, init);
    };
    const api = createApi(spy);
    const { key } = await api.createTree('Kokkad');
    const timers = manualTimers();
    const store = new RemoteTreeStore(key, { api, storage: memoryStorage(), ...timers });
    await store.start();
    store.apply(addPersonEdits(store.getState().view!, fields('Jojy')).edits, 'newPerson');
    store.apply(addPersonEdits(store.getState().view!, fields('Joy')).edits, 'link');
    await timers.advance(1000);
    const last = JSON.parse(bodies[bodies.length - 1]);
    expect(last.counts).toEqual({ newPerson: 1, link: 1, undo: 0 });
  });
});

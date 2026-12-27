import { describe, expect, it } from 'vitest';

import { linkWithUndo } from '@/beta/linking';
import { linkExistingEdits, removePersonEdits } from '@/beta/model/edits';
import type { Relation } from '@/beta/model/types';

import { createApi } from '../api';
import { MockServer } from '../mockServer';
import { RemoteTreeStore, type KeyValue } from '../RemoteTreeStore';

/**
 * Code review M1 (search-first build): Undo must never clear a father, mother, husband or wife
 * that someone else set meanwhile. The reverse edits only apply while the server still holds what
 * the link set; otherwise the whole Undo is refused and the phone says so. Also: Undo waits for a
 * save on its way, a refused link loses its Undo line, and a save that may have reached the server
 * is undone with reverse edits, never withdrawn (minor 6, 7).
 */

function memoryStorage(): KeyValue {
  const data = new Map<string, string>();
  return { getItem: async (k) => data.get(k) ?? null, setItem: async (k, v) => void data.set(k, v), removeItem: async (k) => void data.delete(k) };
}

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

/** A server, a seeded tree (Jojy, Ouseph, Thomas) and phones that share it. Saves can be held or lose their reply. */
async function setup() {
  const server = new MockServer();
  const net = { offline: false, hold: false, loseReply: false, held: [] as (() => void)[] };
  const inner = server.fetch(undefined, { offline: () => net.offline });
  const f: typeof fetch = async (input, init) => {
    const isSave = (init?.method ?? 'GET').toUpperCase() === 'POST' && String(input).includes('/edits');
    if (isSave && net.hold) await new Promise<void>((r) => net.held.push(r));
    const res = await inner(input, init);
    if (isSave && net.loseReply) throw new TypeError('Failed to fetch');
    return res;
  };
  const api = createApi(f);
  const { key, snapshot } = await api.createTree('Kokkad');
  const fam = snapshot.families[0].id;
  const man = (id: string, calledName: string) => ({ op: 'putPerson' as const, person: { id, calledName, gender: 'm' as const, familyId: fam, inMemory: false } });
  await api.postEdits(key, snapshot.version, [man('jojy', 'Jojy'), man('ouseph', 'Ouseph'), man('thomas', 'Thomas')]);
  const timers = manualTimers();
  const phone = async () => {
    const s = new RemoteTreeStore(key, { api, storage: memoryStorage(), ...timers });
    await s.start();
    return s;
  };
  const stored = (id: string) => server.db.trees[key].people.find((p) => p.id === id);
  const release = () => {
    const h = net.held.splice(0);
    net.hold = false;
    for (const r of h) r();
  };
  return { net, timers, phone, stored, release };
}

function link(store: RemoteTreeStore, targetId: string, anchorId: string, relation: Relation) {
  const view = store.getState().view!;
  const anchor = view.people.find((p) => p.id === anchorId)!;
  const target = view.people.find((p) => p.id === targetId)!;
  return linkWithUndo({ store, view, anchor, target, relation, word: relation, page: 'person-jojy' });
}

describe('Undo is conditional on the server (code review M1)', () => {
  it('server state moved on: another phone removed the father and set a new one; Undo changes nothing and says so', async () => {
    const { timers, phone, stored } = await setup();
    const a = await phone();
    const b = await phone();
    expect(link(a, 'ouseph', 'jojy', 'father')).toBe('linked');
    await timers.advance(1000);
    expect(stored('jojy')!.fatherId).toBe('ouseph');
    // Phone B sees the link, removes Ouseph and sets Thomas as Jojy's father.
    await b.refresh(true);
    b.apply(removePersonEdits(b.getState().view!, 'ouseph'));
    b.apply(linkExistingEdits(b.getState().view!, 'thomas', 'jojy', 'father'));
    await timers.advance(1000);
    expect(stored('jojy')!.fatherId).toBe('thomas');
    // Phone A has not polled: it still shows Ouseph. Undo.
    expect(a.getState().undo).not.toBeNull();
    a.runUndo();
    await flushPromises();
    await timers.advance(2000);
    expect(stored('jojy')!.fatherId).toBe('thomas');
    expect(a.getState().flash?.text).toBe("Couldn't undo. Jojy's family was changed.");
    expect(a.getState().flash?.kind).toBe('warn');
    // A has caught up with the server.
    expect(a.getState().view!.people.find((p) => p.id === 'jojy')!.fatherId).toBe('thomas');
  });

  it('Undo while the save is on its way waits for it; a link the server refused is not undone', async () => {
    const { net, timers, phone, stored, release } = await setup();
    const a = await phone();
    const b = await phone();
    // B sets Thomas first; A has not seen it.
    b.apply(linkExistingEdits(b.getState().view!, 'thomas', 'jojy', 'father'));
    await timers.advance(1000);
    net.hold = true;
    expect(link(a, 'ouseph', 'jojy', 'father')).toBe('linked');
    await timers.advance(1000); // A's save is sent and held on the way.
    expect(net.held).toHaveLength(1);
    a.runUndo();
    await flushPromises();
    release();
    await timers.advance(1000);
    await timers.advance(1000);
    expect(stored('jojy')!.fatherId).toBe('thomas');
    expect(a.getState().flash?.text).not.toMatch(/Undone|Couldn't undo/);
    expect(a.getState().view!.people.find((p) => p.id === 'jojy')!.fatherId).toBe('thomas');
  });

  it('Undo while the save is on its way, and the save goes through: the link is undone after it lands', async () => {
    const { net, timers, phone, stored, release } = await setup();
    const a = await phone();
    net.hold = true;
    link(a, 'ouseph', 'jojy', 'father');
    await timers.advance(1000);
    a.runUndo();
    await flushPromises();
    release();
    await timers.advance(1000);
    await timers.advance(1000);
    expect(stored('jojy')!.fatherId ?? null).toBeNull();
    expect(a.getState().flash?.text).toBe('Undone. Ouseph is not Jojy\'s father now.');
    expect(a.getState().pendingCount).toBe(0);
  });

  it('after the server refused the link, the Undo line goes (no "Couldn\'t undo")', async () => {
    const { timers, phone, stored } = await setup();
    const a = await phone();
    const b = await phone();
    b.apply(linkExistingEdits(b.getState().view!, 'thomas', 'jojy', 'father'));
    await timers.advance(1000);
    link(a, 'ouseph', 'jojy', 'father');
    expect(a.getState().undo).not.toBeNull();
    await timers.advance(1000);
    expect(a.getState().undo).toBeNull();
    expect(a.getState().flash?.text).toBe("Someone else added Jojy's father first. Nothing was changed.");
    expect(stored('jojy')!.fatherId).toBe('thomas');
  });

  it('offline Undo after a lost reply: the save may have landed, so it is undone with reverse edits, not withdrawn (minor 6)', async () => {
    const { net, timers, phone, stored } = await setup();
    const a = await phone();
    link(a, 'ouseph', 'jojy', 'father');
    net.loseReply = true;
    await timers.advance(1000);
    // The server has it; the phone does not know.
    expect(stored('jojy')!.fatherId).toBe('ouseph');
    expect(a.getState().pendingCount).toBe(1);
    net.loseReply = false;
    net.offline = true;
    a.runUndo();
    await flushPromises();
    await timers.advance(100);
    expect(a.getState().view!.people.find((p) => p.id === 'jojy')!.fatherId ?? null).toBeNull();
    net.offline = false;
    await timers.advance(60000);
    expect(stored('jojy')!.fatherId ?? null).toBeNull();
    expect(a.getState().pendingCount).toBe(0);
  });

  it('a save never sent is still withdrawn offline; nothing reaches the server', async () => {
    const { net, timers, phone, stored } = await setup();
    const a = await phone();
    net.offline = true;
    link(a, 'ouseph', 'jojy', 'father');
    a.runUndo();
    await flushPromises();
    await timers.advance(100);
    expect(a.getState().pendingCount).toBe(0);
    net.offline = false;
    await timers.advance(60000);
    expect(stored('jojy')!.fatherId ?? null).toBeNull();
    expect(a.getState().flash?.text).toBe("Undone. Ouseph is not Jojy's father now.");
  });
});

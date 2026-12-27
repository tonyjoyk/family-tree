import { describe, expect, it } from 'vitest';

import { addPersonEdits } from '@/beta/model/edits';

import { createApi } from '../api';
import { MockServer } from '../mockServer';
import { MemoryPhotoJobs } from '../photoJobs';
import { RemoteTreeStore, type KeyValue } from '../RemoteTreeStore';

/** The photo queue (photos-architecture.md section 5): order, replacing, cancelling, refusals. */

function memoryStorage(): KeyValue {
  const data = new Map<string, string>();
  return { getItem: async (k) => data.get(k) ?? null, setItem: async (k, v) => void data.set(k, v), removeItem: async (k) => void data.delete(k) };
}

const flushPromises = async () => {
  for (let i = 0; i < 20; i++) await Promise.resolve();
  await new Promise((r) => setTimeout(r, 0));
};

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

const ID1 = 'aaaaaaaaaaaaaaaaaaaaa1';
const ID2 = 'bbbbbbbbbbbbbbbbbbbbb2';
const HASH = 'YJqGPQw7sFlslqhFafSE+Q6oJ1h2iHB2Rw';
const pic = (id: string) => ({ id, hash: HASH, w: 512, photo: new Blob(['p']), thumb: new Blob(['t']) });

async function setup(latencyMs = 0) {
  const server = new MockServer();
  server.photoBase = 'https://blob.test/photos/dir/';
  let offline = false;
  const api = createApi(server.fetch(undefined, { offline: () => offline, latencyMs }));
  const { key } = await api.createTree('Kokkad');
  const timers = manualTimers();
  const jobs = new MemoryPhotoJobs();
  let urls = 0;
  const revoked: string[] = [];
  const make = () => new RemoteTreeStore(key, { api, storage: memoryStorage(), photoJobs: jobs, objectUrls: { create: () => `blob:local/${++urls}`, revoke: (u) => void revoked.push(u) }, ...timers });
  return { server, key, timers, jobs, make, revoked, setOffline: (v: boolean) => (offline = v) };
}

const joyOf = (store: RemoteTreeStore) => store.getState().view!.people.find((p) => p.calledName === 'Joy')!;

describe('photo queue', () => {
  it('a person added offline is saved first, then the photo; the job goes only after the server says yes', async () => {
    const { server, timers, jobs, make, setOffline } = await setup();
    const store = make();
    await store.start();
    setOffline(true);
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await store.addPhoto(id, pic(ID1));
    // Shown at once from this phone's copy, with the blur preview fields.
    expect(joyOf(store).photo).toEqual({ id: ID1, hash: HASH, w: 512, local: 'blob:local/1' });
    expect(store.getState().photoPending).toBe(1);
    await timers.advance(2000);
    expect(jobs.jobs.size).toBe(1);
    expect(server.requests.filter((r) => r.startsWith('POST'))).not.toContain(expect.stringMatching(/photos$/));
    setOffline(false);
    await timers.advance(60_000);
    const posts = server.requests.filter((r) => r.startsWith('POST /api/trees/') && !r.endsWith('/api/trees'));
    const firstEdit = posts.findIndex((r) => r.endsWith('/edits'));
    const firstPhoto = posts.findIndex((r) => r.endsWith('/photos'));
    expect(firstEdit).toBeGreaterThanOrEqual(0);
    expect(firstPhoto).toBeGreaterThan(firstEdit);
    expect(jobs.jobs.size).toBe(0);
    expect(store.getState().photoPending).toBe(0);
    expect(store.getState().flash).toMatchObject({ text: "Saved Joy's photo.", kind: 'ok' });
    // On the server, and this phone keeps showing its own copy (no download for the one who chose it).
    expect(store.getState().view!.photoBase).toBe('https://blob.test/photos/dir/');
    expect(joyOf(store).photo).toMatchObject({ id: ID1, local: 'blob:local/1' });
  });

  it('a newer photo replaces a job still waiting; only the newer one is sent', async () => {
    const { server, timers, jobs, make, setOffline, revoked } = await setup();
    const store = make();
    await store.start();
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await timers.advance(2000);
    setOffline(true);
    await store.addPhoto(id, pic(ID1));
    await store.addPhoto(id, pic(ID2));
    expect(jobs.jobs.size).toBe(1);
    expect([...jobs.jobs.values()][0].id).toBe(ID2);
    expect(revoked).toEqual(['blob:local/1']);
    setOffline(false);
    await store.flush();
    await timers.advance(60_000);
    expect(server.requests.filter((r) => r.endsWith('/photos')).length).toBeGreaterThanOrEqual(1);
    expect(server.db.trees[Object.keys(server.db.trees)[0]].people.find((p) => p.id === id)!.photo).toMatchObject({ id: ID2 });
  });

  it('"Remove photo" cancels a waiting job and sends nothing when the server has no photo', async () => {
    const { server, timers, jobs, make, setOffline } = await setup();
    const store = make();
    await store.start();
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await timers.advance(2000);
    setOffline(true);
    await store.addPhoto(id, pic(ID1));
    await flushPromises();
    expect(store.removePhoto(id)).toBeNull();
    expect(jobs.jobs.size).toBe(0);
    expect(joyOf(store).photo).toBeUndefined();
    setOffline(false);
    await timers.advance(60_000);
    expect(server.requests.some((r) => r.endsWith('/photos'))).toBe(false);
  });

  it('"Remove photo" on a saved photo sends photo: null, and the view clears at once', async () => {
    const { server, timers, make } = await setup();
    const store = make();
    await store.start();
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await timers.advance(2000);
    await store.addPhoto(id, pic(ID1));
    await timers.advance(2000);
    expect(server.db.trees[Object.keys(server.db.trees)[0]].people[0].photo).toMatchObject({ id: ID1 });
    expect(store.removePhoto(id)).not.toBeNull();
    expect(joyOf(store).photo).toBeUndefined();
    await timers.advance(2000);
    expect(server.db.trees[Object.keys(server.db.trees)[0]].people[0].photo).toBeUndefined();
  });

  it('jobs survive a reload: a new store on the same phone sends them', async () => {
    const { server, timers, jobs, make, setOffline } = await setup();
    const first = make();
    await first.start();
    const { edits, personId: id } = addPersonEdits(first.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    first.apply(edits);
    await timers.advance(2000);
    setOffline(true);
    await first.addPhoto(id, pic(ID1));
    first.stop();
    expect(jobs.jobs.size).toBe(1);
    setOffline(false);
    const second = make();
    await second.start();
    await timers.advance(1000);
    expect(jobs.jobs.size).toBe(0);
    expect(server.db.trees[Object.keys(server.db.trees)[0]].people[0].photo).toMatchObject({ id: ID1 });
  });

  it.each([
    [415, 'bad-photo', "Joy's photo couldn't be saved. Try another one."],
    [413, 'too-large', "Joy's photo couldn't be saved. Try another one."],
    [400, 'bad-request', "Joy's photo couldn't be saved. Try another one."],
    [409, 'person-removed', 'Joy was removed, so the photo was not saved.'],
    [429, 'photo-limit', "Joy's photo was not saved. This month's photo limit is reached."],
    [503, 'photos-off', "Joy's photo was not saved. Photos can't be added right now."],
  ])('a %i %s refusal drops the job and says so, naming whose photo', async (status, error, text) => {
    const { server, timers, jobs, make } = await setup();
    const store = make();
    await store.start();
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await timers.advance(2000);
    server.photoRefusal = { status, error };
    await store.addPhoto(id, pic(ID1));
    await timers.advance(1000);
    expect(jobs.jobs.size).toBe(0);
    expect(store.getState().flash).toMatchObject({ text, kind: 'warn' });
    expect(joyOf(store).photo).toBeUndefined();
  });

  it('a busy server keeps the job and tries again later', async () => {
    const { server, timers, jobs, make } = await setup();
    const store = make();
    await store.start();
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await timers.advance(2000);
    server.photoRefusal = { status: 503, error: 'busy' };
    await store.addPhoto(id, pic(ID1));
    await timers.advance(1000);
    expect(jobs.jobs.size).toBe(1);
    expect(store.getState().sync).toBe('failed');
    server.photoRefusal = null;
    await timers.advance(15_000);
    expect(jobs.jobs.size).toBe(0);
  });

  it('an edit made while a photo is on its way waits for it', async () => {
    const { server, timers, make } = await setup(30);
    const store = make();
    await store.start();
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await timers.advance(1000);
    await new Promise((r) => setTimeout(r, 60));
    await store.addPhoto(id, pic(ID1)); // the upload is now on its way (30 ms)
    expect(store.removePhoto(id)).not.toBeNull();
    await timers.advance(1000); // the debounced flush finds the photo on its way and waits
    await new Promise((r) => setTimeout(r, 120));
    await timers.advance(1000);
    const tail = server.requests.filter((r) => r.endsWith('/photos') || r.endsWith('/edits')).slice(-2);
    expect(tail).toEqual([expect.stringMatching(/photos$/), expect.stringMatching(/edits$/)]);
    expect(server.db.trees[Object.keys(server.db.trees)[0]].people[0].photo).toBeUndefined();
  });

  it('a 423 (read-only month) drops the job and shows the read-only line, not a retry', async () => {
    const { server, timers, jobs, make } = await setup();
    const store = make();
    await store.start();
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await timers.advance(2000);
    server.photoRefusal = { status: 423, error: 'read-only' };
    await store.addPhoto(id, pic(ID1));
    await timers.advance(1000);
    expect(jobs.jobs.size).toBe(0);
    expect(store.getState().sync).toBe('readonly');
    expect(joyOf(store).photo).toBeUndefined();
    const sent = server.requests.filter((r) => r.endsWith('/photos')).length;
    await timers.advance(120_000);
    expect(server.requests.filter((r) => r.endsWith('/photos')).length).toBe(sent);
  });

  it('photos off (503 photos-off) is not retried', async () => {
    const { server, timers, jobs, make } = await setup();
    const store = make();
    await store.start();
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await timers.advance(2000);
    server.photoBase = null;
    await store.addPhoto(id, pic(ID1));
    await timers.advance(120_000);
    expect(jobs.jobs.size).toBe(0);
    expect(server.requests.filter((r) => r.endsWith('/photos')).length).toBe(1);
  });

  it('a lost reply: the photo was saved, the phone sends it again, the server says yes once, nothing doubles', async () => {
    const { server, timers, jobs, make } = await setup();
    const store = make();
    await store.start();
    const { edits, personId: id } = addPersonEdits(store.getState().view!, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: null });
    store.apply(edits);
    await timers.advance(2000);
    const tree = () => server.db.trees[Object.keys(server.db.trees)[0]];
    server.loseReplies = 1;
    await store.addPhoto(id, pic(ID1));
    await timers.advance(1000);
    // Saved on the server, but the phone heard nothing: the job is kept.
    expect(tree().people[0].photo).toMatchObject({ id: ID1 });
    expect(jobs.jobs.size).toBe(1);
    const version = tree().version;
    await timers.advance(60_000);
    expect(jobs.jobs.size).toBe(0);
    expect(server.requests.filter((r) => r.endsWith('/photos')).length).toBe(2);
    expect(tree().version).toBe(version);
    expect(store.getState().flash).toMatchObject({ text: "Saved Joy's photo." });
  });
});

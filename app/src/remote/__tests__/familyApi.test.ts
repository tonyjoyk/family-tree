import { describe, expect, it } from 'vitest';

import { ApiError, createApi, snapshotFromWire } from '../api';
import { MockServer } from '../mockServer';

/** The client calls for many family trees, against the mock server (the same rules as the real one). */
function setup() {
  const server = new MockServer();
  return { server, api: createApi(server.fetch()) };
}
const fails = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as ApiError;
  }
  throw new Error('expected a refusal');
};

describe('family API (client + mock)', () => {
  it('createTree without a code: as before, not findable, no code', async () => {
    const { api, server } = setup();
    const { snapshot } = await api.createTree('Kokkad');
    expect(snapshot.findable).toBeUndefined();
    expect(snapshot.code).toBeUndefined();
    expect(server.requests).toEqual(['POST /api/trees']);
    expect((await api.findTrees('kokkad')).results).toEqual([]);
  });

  it('create with a code, find by name, join with the code', async () => {
    const { api } = setup();
    const { key, snapshot } = await api.createTree('The Kokkad family', '48 291');
    expect(snapshot).toMatchObject({ findable: true, code: '48291' });
    const found = await api.findTrees('Kokk');
    expect(found.more).toBe(false);
    expect(found.results).toHaveLength(1);
    expect(found.results[0].name).toBe('The Kokkad family');
    expect(JSON.stringify(found)).not.toContain(key);
    expect(await api.joinTree(found.results[0].id, '48291')).toEqual({ key });
    const tree = await api.getTree(key);
    expect(tree.notModified ? null : tree.snapshot.code).toBe('48291');
  });

  it('refusals carry the server code', async () => {
    const { api, server } = setup();
    expect((await fails(api.createTree('Kokkad', '12345'))).code).toBe('weak-code');
    expect((await fails(api.createTree('Kokkad', '1234'))).code).toBe('bad-code');
    expect((await fails(api.findTrees('k'))).code).toBe('too-short');
    await api.createTree('Kokkad', '48291');
    const id = (await api.findTrees('kokkad')).results[0].id;
    const wrong = await fails(api.joinTree(id, '48290'));
    expect([wrong.status, wrong.code]).toEqual([403, 'wrong-code']);
    expect((await fails(api.joinTree(id, '482'))).code).toBe('bad-code');
    expect((await fails(api.joinTree('nope', '48291'))).status).toBe(404);
    server.joinRefusal = { status: 503, error: 'join-paused' };
    expect((await fails(api.joinTree(id, '48291'))).code).toBe('join-paused');
    server.maxTrees = 1;
    expect((await fails(api.createTree('Chiramel', '48291'))).code).toBe('tree-cap');
  });
});

describe('the starter and the search id are kept when the app reads a tree (your-families step 1)', () => {
  const wire = { tree: { key: 'k', name: 'Parambil', createdAt: '2026-12-01' }, version: 3, families: [], people: [], findable: true, code: '48291', startedBy: 'Elsa', findId: 'f1x2' };

  it('snapshotFromWire keeps startedBy and findId, and leaves them out when missing or not text', () => {
    expect(snapshotFromWire(wire)).toMatchObject({ startedBy: 'Elsa', findId: 'f1x2', code: '48291', findable: true });
    const bare = snapshotFromWire({ ...wire, startedBy: undefined, findId: 7 });
    expect('startedBy' in bare).toBe(false);
    expect('findId' in bare).toBe(false);
  });

  it('getTree and the find results keep them', async () => {
    const reply = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    const api = createApi(async (input) => (String(input).includes('/api/find') ? reply({ results: [{ id: 'f1x2', name: 'Parambil', startedBy: 'Elsa' }, { id: 'f9', name: 'Gomez', startedBy: 5 }] }) : reply(wire)));
    const got = await api.getTree('k');
    expect(got.notModified ? null : got.snapshot).toMatchObject({ startedBy: 'Elsa', findId: 'f1x2' });
    expect((await api.findTrees('Para')).results).toEqual([{ id: 'f1x2', name: 'Parambil', startedBy: 'Elsa' }, { id: 'f9', name: 'Gomez' }]);
  });

  it('the mock server sends both, as the real one does', async () => {
    const { api } = setup();
    const { key } = await api.createTree('Parambil', '48291');
    const got = await api.getTree(key);
    expect(got.notModified ? null : typeof got.snapshot.findId).toBe('string');
  });
});

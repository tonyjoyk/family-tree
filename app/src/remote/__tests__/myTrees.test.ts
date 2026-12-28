import { describe, expect, it } from 'vitest';

import { forgetMyTree, listMyTrees, MY_TREES_KEY, MY_TREES_MAX, noteMyTree } from '../myTrees';

function memoryStorage() {
  const data = new Map<string, string>();
  return { data, getItem: async (k: string) => data.get(k) ?? null, setItem: async (k: string, v: string) => void data.set(k, v) };
}
const at = (min: number) => new Date(Date.UTC(2026, 11, 28, 10, min));

describe('"Your family trees" on this phone', () => {
  it('starts empty, also when storage holds rubbish or fails', async () => {
    const s = memoryStorage();
    expect(await listMyTrees(s)).toEqual([]);
    s.data.set(MY_TREES_KEY, '{not json');
    expect(await listMyTrees(s)).toEqual([]);
    s.data.set(MY_TREES_KEY, JSON.stringify([{ key: 'a' }, null, { key: 'b', name: 'B', lastOpened: '2026-12-28T10:00:00.000Z' }]));
    expect((await listMyTrees(s)).map((t) => t.key)).toEqual(['b']);
    expect(await listMyTrees({ getItem: async () => Promise.reject(new Error('off')), setItem: async () => undefined })).toEqual([]);
  });

  it('most recently opened first, one row per tree', async () => {
    const s = memoryStorage();
    await noteMyTree(s, { key: 'k1', name: 'Kokkad' }, at(1));
    await noteMyTree(s, { key: 'k2', name: 'Chiramel' }, at(2));
    await noteMyTree(s, { key: 'k1', name: 'Kokkad' }, at(3));
    expect(await listMyTrees(s)).toEqual([
      { key: 'k1', name: 'Kokkad', lastOpened: at(3).toISOString() },
      { key: 'k2', name: 'Chiramel', lastOpened: at(2).toISOString() },
    ]);
  });

  it('keeps the current name; a blank name keeps the stored one', async () => {
    const s = memoryStorage();
    await noteMyTree(s, { key: 'k1', name: 'Kokkad' }, at(1));
    await noteMyTree(s, { key: 'k1', name: 'Kokkattu' }, at(2));
    expect((await listMyTrees(s))[0].name).toBe('Kokkattu');
    await noteMyTree(s, { key: 'k1', name: '  ' }, at(3));
    expect((await listMyTrees(s))[0]).toEqual({ key: 'k1', name: 'Kokkattu', lastOpened: at(3).toISOString() });
  });

  it('a tree that is gone (404) is removed', async () => {
    const s = memoryStorage();
    await noteMyTree(s, { key: 'k1', name: 'Kokkad' }, at(1));
    await noteMyTree(s, { key: 'k2', name: 'Chiramel' }, at(2));
    await forgetMyTree(s, 'k1');
    expect((await listMyTrees(s)).map((t) => t.key)).toEqual(['k2']);
    await forgetMyTree(s, 'missing');
    expect((await listMyTrees(s)).map((t) => t.key)).toEqual(['k2']);
  });

  it('two notes at once both land', async () => {
    const s = memoryStorage();
    await Promise.all([noteMyTree(s, { key: 'k1', name: 'A' }, at(1)), noteMyTree(s, { key: 'k2', name: 'B' }, at(2)), forgetMyTree(s, 'k0')]);
    expect((await listMyTrees(s)).map((t) => t.key)).toEqual(['k2', 'k1']);
  });

  it(`keeps at most ${MY_TREES_MAX}, dropping the oldest`, async () => {
    const s = memoryStorage();
    for (let i = 0; i < MY_TREES_MAX + 3; i++) await noteMyTree(s, { key: `k${i}`, name: `T${i}` }, at(i));
    const list = await listMyTrees(s);
    expect(list).toHaveLength(MY_TREES_MAX);
    expect(list[0].key).toBe(`k${MY_TREES_MAX + 2}`);
    expect(list.some((t) => t.key === 'k0')).toBe(false);
  });
});

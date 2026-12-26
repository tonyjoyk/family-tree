import { describe, expect, it } from 'vitest';
import { createSeedData } from '../../model/seed';
import { FAMILY_STORAGE_KEY, MemoryFamilyRepository } from '../memoryRepository';
import { MemoryKeyValueStore } from '../repository';
import { loadSettings, saveSettings, withViewer } from '../settings';

describe('MemoryFamilyRepository', () => {
  it('a fresh install starts empty: no sample family', async () => {
    const repo = new MemoryFamilyRepository(new MemoryKeyValueStore());
    await repo.load();
    expect(repo.getData().people).toEqual([]);
    expect(repo.getData().houses).toEqual([]);
  });

  it('starts from the seed fixture when nothing is saved', async () => {
    const repo = new MemoryFamilyRepository(new MemoryKeyValueStore(), createSeedData);
    await repo.load();
    expect(repo.getData().people.length).toBe(35);
  });

  it('saves every change and reads it back on the next start', async () => {
    const store = new MemoryKeyValueStore();
    const repo = new MemoryFamilyRepository(store, createSeedData);
    await repo.load();
    const seen: number[] = [];
    repo.subscribe((d) => seen.push(d.people.length));
    const id = await repo.addRelative('annu', 'daughter', { calledName: 'Molu' });
    await repo.updatePerson('ammachi', { calledName: 'Rosamma' });
    expect(seen).toEqual([36, 36]);
    expect(await store.getItem(FAMILY_STORAGE_KEY)).toContain('Molu');

    const again = new MemoryFamilyRepository(store, createSeedData);
    await again.load();
    expect(again.getData().people.find((p) => p.id === id)?.calledName).toBe('Molu');
    expect(again.getData().people.find((p) => p.id === 'ammachi')?.calledName).toBe('Rosamma');
  });

  it('falls back to the seed if saved data is unreadable', async () => {
    const store = new MemoryKeyValueStore();
    await store.setItem(FAMILY_STORAGE_KEY, '{not json');
    const repo = new MemoryFamilyRepository(store, createSeedData);
    await repo.load();
    expect(repo.getData().people.length).toBe(35);
  });

  it('resets to the seed', async () => {
    const repo = new MemoryFamilyRepository(new MemoryKeyValueStore(), createSeedData);
    await repo.load();
    await repo.removePerson('chikku');
    await repo.resetToSeed();
    expect(repo.getData().people.find((p) => p.id === 'chikku')?.deletedAt).toBeUndefined();
  });

  it('works with no storage at all', async () => {
    const repo = new MemoryFamilyRepository(null, createSeedData);
    await repo.load();
    await repo.updatePerson('tony', { legalName: 'Tony Joy Kokkad' });
    expect(repo.getData().people.find((p) => p.id === 'tony')?.legalName).toBe('Tony Joy Kokkad');
  });
});

describe('phone settings', () => {
  it('remembers the viewer and keeps recent viewers, newest first, at most 7', async () => {
    const store = new MemoryKeyValueStore();
    const defaults = { viewerId: 'tony', recentViewerIds: ['tony', 'mini'] };
    expect(await loadSettings(store, defaults)).toEqual(defaults);
    let s = withViewer(defaults, 'mariakutty');
    expect(s).toEqual({ viewerId: 'mariakutty', recentViewerIds: ['mariakutty', 'tony', 'mini'] });
    for (const id of ['a', 'b', 'c', 'd', 'e', 'f']) s = withViewer(s, id);
    expect(s.recentViewerIds).toHaveLength(7);
    await saveSettings(store, s);
    expect(await loadSettings(store, defaults)).toEqual(s);
  });
  it('remembers the words for relatives, and keeps them when the viewer changes', async () => {
    const store = new MemoryKeyValueStore();
    const defaults = { viewerId: 'tony', recentViewerIds: ['tony'] };
    const s = withViewer({ ...defaults, termPackId: 'en' }, 'mini');
    expect(s.termPackId).toBe('en');
    await saveSettings(store, s);
    expect((await loadSettings(store, defaults)).termPackId).toBe('en');
  });
});

describe('seed family', () => {
  it('uses the Malayalam pack by default and has no "main family"', async () => {
    const repo = new MemoryFamilyRepository(null, createSeedData);
    await repo.load();
    expect(repo.getData().meta).toEqual({ defaultTermPackId: 'ml-christian' });
    expect(repo.getData().houses.map((h) => h.name)).toContain('Chempakamattom');
  });
});

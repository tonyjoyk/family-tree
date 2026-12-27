import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';

import { browserPhotoJobs, IdbPhotoJobs, type PhotoJob } from '../photoJobs';

/** The photo jobs in IndexedDB (photos-architecture.md section 5), on fake-indexeddb. */

const job = (person: string, id: string, at: number, treeKey = 'tree-a'): PhotoJob => ({
  treeKey,
  person,
  id,
  hash: 'YJqGPQw7sFlslqhFafSE+Q6oJ1h2iHB2Rw',
  w: 512,
  photo: new Blob([`photo ${id}`], { type: 'image/webp' }),
  thumb: new Blob([`thumb ${id}`], { type: 'image/webp' }),
  at,
});

describe('IdbPhotoJobs', () => {
  it('the browser store is IndexedDB when it exists', () => {
    expect(browserPhotoJobs()).toBeInstanceOf(IdbPhotoJobs);
  });

  it('keeps jobs per tree, oldest first, with their files', async () => {
    const jobs = new IdbPhotoJobs();
    await jobs.put(job('mini', 'id-mini', 20));
    await jobs.put(job('joy', 'id-joy', 10));
    await jobs.put(job('anna', 'id-anna', 5, 'tree-b'));
    const list = await jobs.list('tree-a');
    expect(list.map((j) => j.person)).toEqual(['joy', 'mini']);
    expect(list[0].photo.size).toBeGreaterThan(0);
    expect((await jobs.list('tree-b')).map((j) => j.person)).toEqual(['anna']);
  });

  it('a newer photo for the same person replaces the waiting one', async () => {
    const jobs = new IdbPhotoJobs();
    await jobs.put(job('joy', 'first', 10, 'tree-c'));
    await jobs.put(job('joy', 'second', 11, 'tree-c'));
    expect((await jobs.list('tree-c')).map((j) => j.id)).toEqual(['second']);
  });

  it('remove with an id deletes only while that photo is still the one waiting', async () => {
    const jobs = new IdbPhotoJobs();
    await jobs.put(job('joy', 'second', 11, 'tree-d'));
    await jobs.remove('tree-d', 'joy', 'first');
    expect((await jobs.list('tree-d')).map((j) => j.id)).toEqual(['second']);
    await jobs.remove('tree-d', 'joy', 'second');
    expect(await jobs.list('tree-d')).toEqual([]);
  });

  it('remove without an id deletes the person\'s job', async () => {
    const jobs = new IdbPhotoJobs();
    await jobs.put(job('joy', 'x', 1, 'tree-e'));
    await jobs.remove('tree-e', 'joy');
    expect(await jobs.list('tree-e')).toEqual([]);
  });

  it('a second store on the same phone (a reload) sees the jobs', async () => {
    await new IdbPhotoJobs().put(job('joy', 'kept', 1, 'tree-f'));
    expect((await new IdbPhotoJobs().list('tree-f')).map((j) => j.id)).toEqual(['kept']);
  });
});

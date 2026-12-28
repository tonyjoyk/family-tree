import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import { photoDir } from '../_lib/keys';
import { LIMITS } from '../_lib/limits';
import { MemoryTreeStore } from '../_lib/memoryStore';
import { createTree, deleteTree, type Deps, getTree, postEdits, postPhoto } from '../_lib/service';
import { PhotosOffError, photoFiles, treePath } from '../_lib/store';
import type { TreeDoc } from '../_lib/types';
import { checkEdit, checkPhotoFields } from '../_lib/validate';
import { readWebp } from '../_lib/webp';

/** Profile photos, server side (photos-architecture.md sections 1 to 4). */

const SECRET = 'test-secret-0123456789abcdef';
const BASE = 'https://veedu.test';
const FIXED = new Date('2026-12-27T10:00:00.000Z');

let store: MemoryTreeStore;
let deps: Deps;
let deferred: Promise<unknown>[];
let logs: { msg: string; extra?: Record<string, unknown> }[];

beforeEach(() => {
  store = new MemoryTreeStore();
  deferred = [];
  logs = [];
  deps = { store, files: store, secret: SECRET, allowCreate: true, now: () => FIXED, sleep: async () => {}, defer: (p) => void deferred.push(p), log: (msg, extra) => void logs.push({ msg, extra }) };
});

/**
 * A simple lossy WebP header around filler bytes: what the server reads (RIFF, WEBP, one VP8 chunk,
 * a key frame, the start code and the size). `total` is the whole file's length (even).
 */
function webp(w: number, h: number, total = 400, opts: { chunk?: string; keyframe?: boolean; riffDelta?: number; firstPart?: number } = {}): Uint8Array {
  const b = new Uint8Array(total);
  const put = (at: number, s: string) => [...s].forEach((c, i) => (b[at + i] = c.charCodeAt(0)));
  const u32 = (at: number, v: number) => new DataView(b.buffer).setUint32(at, v, true);
  put(0, 'RIFF');
  u32(4, total - 8 + (opts.riffDelta ?? 0));
  put(8, 'WEBP');
  put(12, opts.chunk ?? 'VP8 ');
  u32(16, total - 20);
  // Frame tag: key frame bit, show-frame bit, then the first partition's size in the top 19 bits.
  const tag = (opts.keyframe === false ? 0x01 : 0x10) | ((opts.firstPart ?? Math.max(1, total - 40)) << 5);
  b[20] = tag & 0xff;
  b[21] = (tag >> 8) & 0xff;
  b[22] = (tag >> 16) & 0xff;
  b[23] = 0x9d;
  b[24] = 0x01;
  b[25] = 0x2a;
  new DataView(b.buffer).setUint16(26, w, true);
  new DataView(b.buffer).setUint16(28, h, true);
  return b;
}

const PHOTO_ID = 'AbCdEfGhIjKlMnOpQrStUv';
const PHOTO_ID_2 = 'zzzzzzzzzzzzzzzzzzzzz2';
const HASH = 'YJqGPQw7sFlslqhFafSE+Q6oJ1h2iHB2Rw';

async function create() {
  const res = await createTree(new Request(`${BASE}/api/trees`, { method: 'POST', body: JSON.stringify({ name: 'Kokkad', familyName: 'Kokkad' }) }), deps);
  const j = (await res.json()) as { key: string; adminToken: string; snapshot: { families: { id: string }[] } };
  const ed = await postEdits(new Request(`${BASE}/api/trees/${j.key}/edits`, { method: 'POST', body: JSON.stringify({ edits: [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy', familyId: j.snapshot.families[0].id } }] }) }), deps);
  expect(ed.status).toBe(200);
  return j;
}

function upload(key: string, fields: Partial<Record<'person' | 'id' | 'hash' | 'w', string>> = {}, files: { photo?: Uint8Array | null; thumb?: Uint8Array | null } = {}, using: Deps = deps) {
  const form = new FormData();
  const f = { person: 'joy', id: PHOTO_ID, hash: HASH, w: '512', ...fields };
  for (const [k, v] of Object.entries(f)) form.set(k, v);
  const photo = files.photo === undefined ? webp(512, 512, 30_000) : files.photo;
  const thumb = files.thumb === undefined ? webp(128, 128, 3_000) : files.thumb;
  if (photo) form.set('photo', new Blob([photo as BlobPart], { type: 'image/webp' }), 'photo.webp');
  if (thumb) form.set('thumb', new Blob([thumb as BlobPart], { type: 'image/webp' }), 'thumb.webp');
  return postPhoto(new Request(`${BASE}/api/trees/${key}/photos`, { method: 'POST', body: form }), using);
}

const stored = (key: string) => JSON.parse(store.files.get(treePath(key))!.body) as TreeDoc;
const edits = (key: string, list: unknown[]) => postEdits(new Request(`${BASE}/api/trees/${key}/edits`, { method: 'POST', body: JSON.stringify({ edits: list }) }), deps);

describe('WebP header checks', () => {
  it('reads the size of a simple lossy WebP', () => {
    expect(readWebp(webp(512, 512))).toEqual({ ok: true, width: 512, height: 512 });
  });
  it.each([
    ['a JPEG', Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, ...new Array(40).fill(0)])],
    ['a PNG', Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(40).fill(0)])],
    ['lossless WebP', webp(64, 64, 400, { chunk: 'VP8L' })],
    ['extended WebP (room for EXIF, alpha, animation)', webp(64, 64, 400, { chunk: 'VP8X' })],
    ['a length that does not match', webp(64, 64, 400, { riffDelta: 2 })],
    ['not a key frame', webp(64, 64, 400, { keyframe: false })],
    ['a first partition of size 0', webp(64, 64, 400, { firstPart: 0 })],
    ['a first partition larger than the chunk', webp(64, 64, 400, { firstPart: 400 })],
    ['too short', new Uint8Array(10)],
  ])('refuses %s', (_what, bytes) => {
    expect(readWebp(bytes).ok).toBe(false);
  });
  it('refuses a WebP with a chunk after the picture (EXIF or XMP)', () => {
    const pic = webp(64, 64, 400);
    const extra = new Uint8Array(pic.length + 16);
    extra.set(pic);
    new DataView(extra.buffer).setUint32(4, extra.length - 8, true);
    [...'EXIF'].forEach((c, i) => (extra[400 + i] = c.charCodeAt(0)));
    expect(readWebp(extra).ok).toBe(false);
  });

  it('the encoder the app uses (@jsquash/webp, quality 70) writes files that pass', async () => {
    const require = createRequire(import.meta.url);
    const root = join(__dirname, '..', '..');
    const encodeMod = await import(pathToFileURL(require.resolve('@jsquash/webp/encode.js', { paths: [root] })).href);
    const { simd } = await import('wasm-feature-detect');
    const wasm = join(root, 'node_modules', '@jsquash/webp/codec/enc', (await simd()) ? 'webp_enc_simd.wasm' : 'webp_enc.wasm');
    await encodeMod.init(await WebAssembly.compile(readFileSync(wasm)));
    const side = 128;
    const data = new Uint8ClampedArray(side * side * 4);
    for (let i = 0; i < side * side; i++) data.set([(i * 7) % 256, (i * 3) % 256, 140, 255], i * 4);
    const out = new Uint8Array(await encodeMod.default({ data, width: side, height: side, colorSpace: 'srgb' }, { quality: 70 }));
    expect(readWebp(out)).toEqual({ ok: true, width: side, height: side });
  }, 20_000);
});

describe('validation', () => {
  it('putPerson accepts photo: null only', () => {
    expect(checkEdit({ op: 'putPerson', person: { id: 'joy', photo: null } })).toEqual({ ok: true, value: { op: 'putPerson', person: { id: 'joy', photo: null } } });
    expect(checkEdit({ op: 'putPerson', person: { id: 'joy', photo: { id: PHOTO_ID, hash: HASH, w: 512 } } }).ok).toBe(false);
    expect(checkEdit({ op: 'putPerson', person: { id: 'joy', photo: 'https://evil.test/x.webp' } }).ok).toBe(false);
  });
  it.each(['photoUrl', 'avatar', 'image', 'picture', 'thumbnailUrl', 'profilePhoto'])('still refuses the photo-like key %s', (key) => {
    expect(checkEdit({ op: 'putPerson', person: { id: 'joy', [key]: 'https://x.test/a.webp' } }).ok).toBe(false);
    expect(checkEdit({ op: 'putPerson', person: { id: 'joy', [key]: null } }).ok).toBe(false);
  });
  it('checks the photo fields', () => {
    expect(checkPhotoFields({ person: 'joy', id: PHOTO_ID, hash: HASH, w: '512' })).toEqual({ ok: true, value: { person: 'joy', photo: { id: PHOTO_ID, hash: HASH, w: 512 } } });
    expect(checkPhotoFields({ person: 'joy', id: 'short', hash: HASH, w: '512' }).ok).toBe(false);
    expect(checkPhotoFields({ person: 'joy', id: `${PHOTO_ID.slice(0, 21)}/`, hash: HASH, w: '512' }).ok).toBe(false);
    expect(checkPhotoFields({ person: 'joy', id: PHOTO_ID, hash: 'x'.repeat(41), w: '512' }).ok).toBe(false);
    expect(checkPhotoFields({ person: 'joy', id: PHOTO_ID, hash: 'not base64!', w: '512' }).ok).toBe(false);
    expect(checkPhotoFields({ person: 'joy', id: PHOTO_ID, hash: HASH, w: '513' }).ok).toBe(false);
    expect(checkPhotoFields({ person: 'joy', id: PHOTO_ID, hash: HASH, w: '127' }).ok).toBe(false);
    expect(checkPhotoFields({ person: '../x', id: PHOTO_ID, hash: HASH, w: '512' }).ok).toBe(false);
  });
});

describe('POST /api/trees/:key/photos', () => {
  it('puts both files, sets the photo, counts 3 saves and 1 photo, and answers like edits', async () => {
    const { key } = await create();
    const before = stored(key).stats.writes;
    const res = await upload(key);
    expect(res.status).toBe(200);
    expect(res.headers.get('etag')).toBeTruthy();
    const body = await res.json();
    const dir = photoDir(SECRET, key);
    expect(body.snapshot.photoBase).toBe(`https://blob.test/photos/${dir}/`);
    expect(body.snapshot.photoBase).not.toContain(key);
    expect(body.snapshot.people.find((p: { id: string }) => p.id === 'joy').photo).toEqual({ id: PHOTO_ID, hash: HASH, w: 512 });
    expect(body).toMatchObject({ overwritten: [], rejected: [] });
    const [profile, thumb] = photoFiles(dir, PHOTO_ID);
    expect(store.blobs.get(profile)).toMatchObject({ contentType: 'image/webp', cacheMaxAge: 30 * 24 * 3600 });
    expect(store.blobs.has(thumb)).toBe(true);
    expect(stored(key).stats).toMatchObject({ writes: before + 3, photos: 1 });
  });

  it('the snapshot from GET carries photoBase; with photos off it has none and upload is 503', async () => {
    const { key } = await create();
    const got = await (await getTree(new Request(`${BASE}/api/trees/${key}`), deps)).json();
    expect(got.photoBase).toMatch(/^https:\/\/blob\.test\/photos\/[A-Za-z0-9_-]{22}\/$/);
    store.base = null;
    const off = await (await getTree(new Request(`${BASE}/api/trees/${key}`), deps)).json();
    expect(off.photoBase).toBeUndefined();
    expect((await upload(key)).status).toBe(503);
  });

  it('a forged key costs no storage call', async () => {
    const res = await upload('A'.repeat(27));
    expect(res.status).toBe(404);
    expect(store.counters.reads + store.fileCounters.puts).toBe(0);
  });

  it.each([
    ['a JPEG as the photo', { photo: Uint8Array.from([0xff, 0xd8, 0xff, ...new Array(100).fill(1)]) }],
    ['a profile that is not square', { photo: webp(512, 500, 30_000) }],
    ['a profile whose side is not w', { photo: webp(256, 256, 30_000) }],
    ['a profile over 200 KB', { photo: webp(512, 512, LIMITS.photoMaxBytes + 2) }],
    ['a thumb that is not 128', { thumb: webp(64, 64, 2_000) }],
    ['a thumb over 20 KB', { thumb: webp(128, 128, LIMITS.thumbMaxBytes + 2) }],
    ['lossless WebP', { photo: webp(512, 512, 30_000, { chunk: 'VP8L' }) }],
  ])('415 for %s, and nothing is stored', async (_what, files) => {
    const { key } = await create();
    const res = await upload(key, {}, files);
    expect(res.status).toBe(415);
    expect(store.blobs.size).toBe(0);
    expect(stored(key).people[0].photo).toBeUndefined();
  });

  it('413 for a body over 256 KB', async () => {
    const { key } = await create();
    const res = await upload(key, {}, { photo: webp(512, 512, 270_000) });
    expect(res.status).toBe(413);
    expect(store.blobs.size).toBe(0);
  });

  it('400 when a file or field is missing', async () => {
    const { key } = await create();
    expect((await upload(key, {}, { thumb: null })).status).toBe(400);
    expect((await upload(key, { id: 'bad' })).status).toBe(400);
  });

  it('409 when the person was removed, and no file is put', async () => {
    const { key } = await create();
    await edits(key, [{ op: 'deletePerson', id: 'joy' }]);
    const res = await upload(key);
    expect(res.status).toBe(409);
    expect(store.blobs.size).toBe(0);
    expect((await upload(key, { person: 'nobody' })).status).toBe(409);
  });

  it('423 when the month\'s saves + 3 would pass 1,500', async () => {
    const { key } = await create();
    const doc = stored(key);
    doc.stats = { month: '2026-12', writes: LIMITS.monthlyWriteCap - 2 };
    store.files.set(treePath(key), { body: JSON.stringify(doc), etag: '"x1"' });
    const res = await upload(key);
    expect(res.status).toBe(423);
    expect((await res.json()).error).toBe('read-only');
    expect(store.blobs.size).toBe(0);
  });

  it('429 photo-limit at 200 photos this month, with a friendly message; a new month starts again', async () => {
    const { key } = await create();
    const doc = stored(key);
    doc.stats = { month: '2026-12', writes: 10, photos: LIMITS.monthlyPhotoCap };
    store.files.set(treePath(key), { body: JSON.stringify(doc), etag: '"x1"' });
    const res = await upload(key);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: 'photo-limit', message: "This month's photo limit is reached. Add more next month." });
    deps.now = () => new Date('2027-01-02T10:00:00.000Z');
    expect((await upload(key)).status).toBe(200);
    expect(stored(key).stats).toEqual({ month: '2027-01', writes: 3, photos: 1 });
  });

  it('429 photo-total-limit when the tree holds 200 photos; replacing a photo is still allowed', async () => {
    const { key } = await create();
    const doc = stored(key);
    const familyId = doc.families[0].id;
    for (let i = 0; i < LIMITS.maxPhotosPerTree; i++) {
      doc.people.push({ id: `p${i}`, familyId, calledName: `P${i}`, inMemory: false, spouseIds: [], updatedAt: FIXED.toISOString(), photo: { id: `photo${String(i).padStart(17, '0')}`, hash: HASH, w: 512 } });
    }
    store.files.set(treePath(key), { body: JSON.stringify(doc), etag: '"x1"' });
    const res = await upload(key);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: 'photo-total-limit', message: "This family tree can't hold more photos." });
    expect(store.blobs.size).toBe(0);
    expect((await upload(key, { person: 'p0' })).status).toBe(200);
  });

  it('a retry with the same id saves nothing and puts nothing', async () => {
    const { key } = await create();
    expect((await upload(key)).status).toBe(200);
    const writes = store.counters.writes;
    const puts = store.fileCounters.puts;
    const again = await upload(key);
    expect(again.status).toBe(200);
    expect((await again.json()).snapshot.people[0].photo.id).toBe(PHOTO_ID);
    expect(store.counters.writes).toBe(writes);
    expect(store.fileCounters.puts).toBe(puts);
  });

  it('files already there (a retry after a lost save) count as success', async () => {
    const { key } = await create();
    const [profile] = photoFiles(photoDir(SECRET, key), PHOTO_ID);
    store.blobs.set(profile, { bytes: new Uint8Array(1), contentType: 'image/webp', cacheMaxAge: 1 });
    expect((await upload(key)).status).toBe(200);
  });
});

describe('deleting files no one uses', () => {
  async function withPhoto() {
    const t = await create();
    expect((await upload(t.key)).status).toBe(200);
    return t;
  }

  it('Change: the old files go after the save, the new ones stay', async () => {
    const { key } = await withPhoto();
    const dir = photoDir(SECRET, key);
    expect((await upload(key, { id: PHOTO_ID_2 })).status).toBe(200);
    await Promise.all(deferred);
    for (const p of photoFiles(dir, PHOTO_ID)) expect(store.blobs.has(p)).toBe(false);
    for (const p of photoFiles(dir, PHOTO_ID_2)) expect(store.blobs.has(p)).toBe(true);
  });

  it('Remove (photo: null through edits) deletes both files', async () => {
    const { key } = await withPhoto();
    const res = await edits(key, [{ op: 'putPerson', person: { id: 'joy', photo: null } }]);
    expect(res.status).toBe(200);
    expect((await res.json()).snapshot.people[0].photo).toBeUndefined();
    await Promise.all(deferred);
    expect(store.blobs.size).toBe(0);
  });

  it('removing the person deletes their photo files', async () => {
    const { key } = await withPhoto();
    await edits(key, [{ op: 'deletePerson', id: 'joy' }]);
    await Promise.all(deferred);
    expect(store.blobs.size).toBe(0);
  });

  it('an edit that does not touch photos deletes nothing', async () => {
    const { key } = await withPhoto();
    await edits(key, [{ op: 'putPerson', person: { id: 'joy', legalName: 'Joseph' } }]);
    expect(deferred).toHaveLength(0);
    expect(store.blobs.size).toBe(2);
  });

  it('a failed delete is logged and the save still answers 200', async () => {
    const { key } = await withPhoto();
    store.failFiles = true;
    const res = await edits(key, [{ op: 'putPerson', person: { id: 'joy', photo: null } }]);
    expect(res.status).toBe(200);
    await Promise.all(deferred);
    expect(logs.some((l) => l.msg === 'photo delete failed')).toBe(true);
  });

  it('two phones change one photo at once: the losing photo is deleted, the winner stays', async () => {
    const { key } = await withPhoto();
    const dir = photoDir(SECRET, key);
    store.readDelayMs = 5;
    const [a, b] = await Promise.all([upload(key, { id: PHOTO_ID_2 }), upload(key, { id: 'yyyyyyyyyyyyyyyyyyyyy3' })]);
    expect([a.status, b.status]).toEqual([200, 200]);
    await Promise.all(deferred);
    const winner = (stored(key).people[0].photo as { id: string }).id;
    for (const p of photoFiles(dir, winner)) expect(store.blobs.has(p)).toBe(true);
    for (const p of photoFiles(dir, PHOTO_ID)) expect(store.blobs.has(p)).toBe(false);
    // The other new photo was put and then replaced by the save after it: deleted too.
    const loser = winner === PHOTO_ID_2 ? 'yyyyyyyyyyyyyyyyyyyyy3' : PHOTO_ID_2;
    for (const p of photoFiles(dir, loser)) expect(store.blobs.has(p)).toBe(false);
  });

  it('deleting the tree empties its photo folder with one list(), and says how many', async () => {
    const { key, adminToken } = await withPhoto();
    const orphan = `photos/${photoDir(SECRET, key)}/never-linked.webp`;
    store.blobs.set(orphan, { bytes: new Uint8Array(1), contentType: 'image/webp', cacheMaxAge: 1 });
    const other = await create();
    expect((await upload(other.key)).status).toBe(200);
    const lists = store.fileCounters.lists; // creates list the tree count marks
    const res = await deleteTree(new Request(`${BASE}/api/trees/${key}`, { method: 'DELETE', headers: { authorization: `Bearer ${adminToken}` } }), deps);
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ photos: 3 });
    expect(store.fileCounters.lists).toBe(lists + 1);
    expect([...store.blobs.keys()].every((p) => p.includes(photoDir(SECRET, other.key)))).toBe(true);
    expect(store.blobs.size).toBe(2);
  });
});

describe('parallel uploads and failures after the files are put (code review M1)', () => {
  const id = (i: number) => `p${String(i).padStart(3, '0')}`.padEnd(22, 'x');
  /** Every put is counted in stats.writes: in the photo's save, or in a save of the counts alone when the photo is refused or its save is lost. */
  function expectCounted(key: string, before: { writes: number; treeWrites: number; puts: number }, statuses: number[]) {
    const doc = stored(key);
    const puts = store.fileCounters.puts - before.puts;
    const treeWrites = store.counters.writes - store.counters.preconditionFailures - before.treeWrites;
    // Only when even the save of the counts alone lost every try (logged); never in the 200s.
    const lost = logs.filter((l) => l.msg === 'photo puts not counted').length * 2;
    expect(lost / 2).toBeLessThanOrEqual(statuses.filter((s) => s === 503).length);
    expect(doc.stats.writes - before.writes).toBe(treeWrites + puts - lost);
  }
  const snapshot = (key: string) => ({ writes: stored(key).stats.writes, treeWrites: store.counters.writes - store.counters.preconditionFailures, puts: store.fileCounters.puts });

  it('20 uploads at once on one instance go one at a time: all saved and counted, only the last photo has files', async () => {
    const { key } = await create();
    const before = snapshot(key);
    store.readDelayMs = 2;
    const res = await Promise.all(Array.from({ length: 20 }, (_, i) => upload(key, { id: id(i) })));
    await Promise.all(deferred);
    const statuses = res.map((r) => r.status);
    expect(statuses.every((s) => s === 200)).toBe(true);
    expect(stored(key).stats.photos).toBe(20);
    expectCounted(key, before, statuses);
    const winner = (stored(key).people[0].photo as { id: string }).id;
    expect([...store.blobs.keys()].sort()).toEqual(photoFiles(photoDir(SECRET, key), winner).sort());
  });

  it('20 uploads at once from 20 instances: every put that was saved is counted, no file is left without a person', async () => {
    const { key } = await create();
    const before = snapshot(key);
    store.readDelayMs = 2;
    const res = await Promise.all(Array.from({ length: 20 }, (_, i) => upload(key, { id: id(i) }, {}, { ...deps, uploads: new Map() })));
    await Promise.all(deferred);
    const statuses = res.map((r) => r.status);
    expect(statuses.every((s) => s === 200 || s === 503)).toBe(true);
    expectCounted(key, before, statuses);
    const winner = (stored(key).people[0].photo as { id: string }).id;
    expect([...store.blobs.keys()].sort()).toEqual(photoFiles(photoDir(SECRET, key), winner).sort());
  });

  it('the person is removed while the files are put: 409, the files are deleted, the puts are counted', async () => {
    const { key } = await create();
    const before = snapshot(key);
    const put = store.putFile.bind(store);
    let removed = false;
    store.putFile = async (path, bytes, opts) => {
      if (!removed) {
        removed = true;
        expect((await edits(key, [{ op: 'deletePerson', id: 'joy' }])).status).toBe(200);
      }
      return put(path, bytes, opts);
    };
    const res = await upload(key);
    await Promise.all(deferred);
    expect(res.status).toBe(409);
    expect((await res.json()).error).toBe('person-removed');
    expect(store.blobs.size).toBe(0);
    // The puts and the save of the counts, on top of the deletePerson edit's own write.
    expect(stored(key).stats.writes - before.writes).toBe(1 + 2 + 1);
    expect(stored(key).stats.photos ?? 0).toBe(0);
  });

  it('the month fills up while the files are put: 429, the files are deleted', async () => {
    const { key } = await create();
    const put = store.putFile.bind(store);
    let filled = false;
    store.putFile = async (path, bytes, opts) => {
      if (!filled) {
        filled = true;
        const doc = stored(key);
        doc.stats.photos = LIMITS.monthlyPhotoCap;
        const cur = store.files.get(treePath(key))!;
        store.files.set(treePath(key), { body: JSON.stringify(doc), etag: `${cur.etag}-filled` });
      }
      return put(path, bytes, opts);
    };
    const res = await upload(key);
    await Promise.all(deferred);
    expect(res.status).toBe(429);
    expect(store.blobs.size).toBe(0);
  });

  it('a put that fails: 503, the other file is deleted, nothing is saved', async () => {
    const { key } = await create();
    const before = stored(key).version;
    const put = store.putFile.bind(store);
    store.putFile = async (path, bytes, opts) => {
      if (path.endsWith('.t.webp')) throw new Error('blob put failed');
      return put(path, bytes, opts);
    };
    const res = await upload(key);
    await Promise.all(deferred);
    expect(res.status).toBe(503);
    expect(store.blobs.size).toBe(0);
    expect(stored(key).version).toBe(before);
  });

  it('a photo store that turns out to be set up wrongly: 503 photos-off, the files are deleted', async () => {
    const { key } = await create();
    const put = store.putFile.bind(store);
    store.putFile = async (path, bytes, opts) => {
      await put(path, bytes, opts);
      throw new PhotosOffError('BLOB_PUBLIC_BASE does not match the store');
    };
    const res = await upload(key);
    await Promise.all(deferred);
    expect(res.status).toBe(503);
    expect((await res.json()).error).toBe('photos-off');
    expect(store.blobs.size).toBe(0);
  });

  it('the same photo sent twice at once (a retry after a lost reply): both 200, saved once, files kept', async () => {
    const { key } = await create();
    const res = await Promise.all([upload(key, {}, {}, { ...deps, uploads: new Map() }), upload(key, {}, {}, { ...deps, uploads: new Map() })]);
    await Promise.all(deferred);
    expect(res.map((r) => r.status)).toEqual([200, 200]);
    expect(stored(key).stats.photos).toBe(1);
    expect([...store.blobs.keys()].sort()).toEqual(photoFiles(photoDir(SECRET, key), PHOTO_ID).sort());
  });

  it('deleting the tree: the photos go first; if that fails, the tree stays and the answer says so', async () => {
    const { key, adminToken } = await create();
    expect((await upload(key)).status).toBe(200);
    const del = () => deleteTree(new Request(`${BASE}/api/trees/${key}`, { method: 'DELETE', headers: { authorization: `Bearer ${adminToken}` } }), deps);
    store.failFiles = true;
    const failed = await del();
    expect(failed.status).toBe(503);
    expect((await failed.json()).error).toBe('photos-not-deleted');
    expect(store.files.has(treePath(key))).toBe(true);
    store.failFiles = false;
    const ok = await del();
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ photos: 2 });
    expect(store.files.has(treePath(key))).toBe(false);
  });
});

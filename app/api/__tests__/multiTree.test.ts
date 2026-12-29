import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { cleanFamilyName } from '@/beta/model/labels';
import { type FindCache, findFolder, findIdPath, guardFolder, newLimiters, parseEntry, treeMarkFolder, treeMarkPath } from '../_lib/directory';
import { maxTreesFromEnv } from '../_lib/env';
import { cleanCode, coreFamilyName, normaliseName, weakCode } from '../_lib/familyCode';
import { FileTreeStore } from '../_lib/fileStore';
import { findTrees, joinTree } from '../_lib/findJoin';
import { LIMITS } from '../_lib/limits';
import { MemoryTreeStore } from '../_lib/memoryStore';
import { createTree, deleteTree, type Deps, getTree, postEdits, setTreeCode } from '../_lib/service';
import { treePath } from '../_lib/store';
import type { TreeDoc } from '../_lib/types';

/** Many family trees: family codes, search by name, join, limits (multi-tree-mvp-plan.md sections 3 to 5). */

const SECRET = 'test-secret-0123456789abcdef';
const BASE = 'https://veedu.test';
const START = new Date('2026-12-28T10:00:00.000Z').getTime();

let store: MemoryTreeStore;
let deps: Deps;
let clock: number;
let logs: { msg: string; extra?: Record<string, unknown> }[];
let deferred: Promise<unknown>[];
let cache: FindCache;

beforeEach(() => {
  store = new MemoryTreeStore();
  clock = START;
  logs = [];
  deferred = [];
  cache = new Map();
  deps = {
    store,
    files: store,
    secret: SECRET,
    allowCreate: true,
    now: () => new Date(clock),
    sleep: async () => {},
    log: (msg, extra) => void logs.push({ msg, extra }),
    defer: (p) => void deferred.push(p),
    limiters: newLimiters(),
    findCache: cache,
  };
});

const from = (ip: string | null): Record<string, string> => (ip ? { 'x-forwarded-for': `${ip}, 10.0.0.1` } : {});
const post = (path: string, body: unknown, ip: string | null = null) =>
  new Request(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...from(ip) }, body: typeof body === 'string' ? body : JSON.stringify(body) });

async function make(name: string, code?: unknown, ip: string | null = null, using: Deps = deps) {
  const res = await createTree(post('/api/trees', { name, familyName: name, ...(code !== undefined ? { code } : {}) }, ip), using);
  return { res, body: (await res.json()) as { key: string; adminToken: string; snapshot: Record<string, unknown>; error?: string } };
}
async function made(name: string, code?: string) {
  const { res, body } = await make(name, code);
  expect(res.status).toBe(201);
  return body;
}

const find = (q: string, ip: string | null = null, using: Deps = deps) => findTrees(new Request(`${BASE}/api/find?q=${encodeURIComponent(q)}`, { headers: from(ip) }), using);
async function found(q: string) {
  const res = await find(q);
  expect(res.status).toBe(200);
  return (await res.json()) as { results: { id: string; name: string; started?: string }[]; more: boolean };
}
const joinWith = (id: unknown, code: unknown, ip: string | null = '203.0.113.9', using: Deps = deps) => joinTree(post('/api/join', { id, code }, ip), using);
const idOf = async (name: string) => (await found(name)).results.find((r) => r.name === name)!.id;
const stored = (key: string) => JSON.parse(store.files.get(treePath(key))!.body) as TreeDoc;
const storageCalls = () => store.counters.reads + store.counters.writes + store.counters.deletes + store.fileCounters.lists + store.fileCounters.puts;

describe('family code rules', () => {
  it.each(['11111', '00000', '99999', '12345', '54321', '34567', '76543', '01234', '98765', '56789', '43210'])('%s is refused as too easy', (c) => {
    expect(weakCode(c)).toBe(true);
  });
  it.each(['48291', '89012', '90123', '21098', '13579', '12346', '11112', '24680'])('%s is accepted', (c) => {
    expect(weakCode(c)).toBe(false);
  });
  it('drops pasted spaces and dashes; anything but exactly 5 numbers is no code', () => {
    expect(cleanCode('48 291')).toBe('48291');
    expect(cleanCode(' 48-291 ')).toBe('48291');
    expect(cleanCode('4829')).toBeNull();
    expect(cleanCode('482911')).toBeNull();
    expect(cleanCode('abcde')).toBeNull();
    expect(cleanCode(48291)).toBeNull();
    expect(cleanCode('')).toBeNull();
  });
  it('MAX_TREES: a whole number, else 50 (blank too)', () => {
    expect(maxTreesFromEnv(undefined)).toBe(50);
    expect(maxTreesFromEnv('')).toBe(50);
    expect(maxTreesFromEnv(' ')).toBe(50);
    expect(maxTreesFromEnv('0')).toBe(0);
    expect(maxTreesFromEnv('7')).toBe(7);
    expect(maxTreesFromEnv('x')).toBe(50);
    expect(maxTreesFromEnv('-1')).toBe(50);
  });
});

describe('name normalising for search', () => {
  it.each(['The Kokkad family', 'Kokkad Family', 'kokkad', '  THE  kokkad   FAMILY ', 'Kokkad'])('%j -> "kokkad"', (n) => {
    expect(normaliseName(n)).toBe('kokkad');
  });
  it('keeps other words, drops capitals, accents and punctuation', () => {
    expect(normaliseName('  Kokkad-House ')).toBe('kokkadhouse');
    expect(normaliseName("O'Brien")).toBe('obrien');
    expect(normaliseName('Chérian')).toBe('cherian');
    expect(normaliseName('Theodore')).toBe('theodore');
    expect(normaliseName('Family')).toBe('family');
    expect(normaliseName('The Family')).toBe('family');
  });
  it('strips a trailing "family" exactly as the app does (cleanFamilyName)', () => {
    for (const n of ['Kokkad family', 'Kokkad Family', 'Kokkad  FAMILY', 'Kok\u00ADkad family', 'Kokkad', 'family', 'Kokkad families', ' Kokkad family ']) {
      expect(coreFamilyName(n)).toBe(cleanFamilyName(n));
    }
  });
});

describe('create', () => {
  it('without a code: no code, not findable, no search files; only the count mark is added', async () => {
    const { res, body } = await make('Kokkad');
    expect(res.status).toBe(201);
    expect(body.snapshot.findable).toBe(false);
    expect(body.snapshot.code).toBeUndefined();
    const doc = stored(body.key);
    expect(doc.code).toBeUndefined();
    expect(doc.findId).toBeUndefined();
    expect([...store.files.keys()].sort()).toEqual([treeMarkPath(SECRET, body.key), treePath(body.key)].sort());
    expect(JSON.parse(store.files.get(treeMarkPath(SECRET, body.key))!.body)).toEqual({});
    expect(store.counters.writes).toBe(2);
    expect((await found('kokkad')).results).toEqual([]);
  });

  it('MAX_TREES counts every tree, with a code or not: a curl loop without codes is capped too', async () => {
    const capped = { ...deps, maxTrees: 2 };
    expect((await make('Aaaa', undefined, null, capped)).res.status).toBe(201);
    expect((await make('Bbbb', undefined, null, capped)).res.status).toBe(201);
    expect((await make('Cccc', undefined, null, capped)).body.error).toBe('tree-cap');
    expect((await make('Dddd', '48291', null, capped)).body.error).toBe('tree-cap');
  });

  it('a name with fewer than 2 letters or numbers is made, but not findable and with no code', async () => {
    for (const n of ['王', '!!']) {
      const { res, body } = await make(n, '48291');
      expect(res.status).toBe(201);
      expect(body.snapshot.findable).toBe(false);
      expect(body.snapshot.code).toBeUndefined();
    }
    expect([...store.files.keys()].some((p) => p.startsWith(findFolder(SECRET)))).toBe(false);
  });

  it('20 creates at once from one address: at most 3 (the address limit)', async () => {
    const all = await Promise.all(Array.from({ length: 20 }, (_, i) => make(`Para${i}xx`, '48291', '198.51.100.20')));
    expect(all.filter((r) => r.res.status === 201).length).toBeLessThanOrEqual(3);
    expect(all.filter((r) => r.res.status === 429).length).toBeGreaterThanOrEqual(17);
  });

  it('20 creates at once from 20 addresses against a cap of 5: never more than 5 trees stay', async () => {
    store.readDelayMs = 1;
    const capped = { ...deps, maxTrees: 5 };
    const all = await Promise.all(Array.from({ length: 20 }, (_, i) => make(`Para${i}xx`, i % 2 ? '48291' : undefined, `198.51.101.${i}`, capped)));
    const made = all.filter((r) => r.res.status === 201);
    expect(made.length).toBeLessThanOrEqual(5);
    expect(all.every((r) => r.res.status === 201 || r.body.error === 'tree-cap')).toBe(true);
    expect((await store.list(treeMarkFolder(SECRET))).length).toBe(made.length);
    const trees = [...store.files.keys()].filter((p) => p.startsWith('trees/'));
    expect(trees.length).toBe(made.length);
  });

  it('with a code: stores the code and a search id, writes the search entry and the id file', async () => {
    const { res, body } = await make('Kokkad', '48 2-91');
    expect(res.status).toBe(201);
    expect(body.snapshot).toMatchObject({ findable: true, code: '48291' });
    const doc = stored(body.key);
    expect(doc.code).toBe('48291');
    expect(doc.findId).toMatch(/^[A-Za-z0-9_-]{16}$/);
    const entries = [...store.files.keys()].filter((p) => p.startsWith(findFolder(SECRET)));
    expect(entries).toHaveLength(1);
    expect(parseEntry(entries[0])).toEqual({ findId: doc.findId, name: 'Kokkad', month: '2026-12' });
    expect(JSON.parse(store.files.get(findIdPath(SECRET, doc.findId!))!.body)).toEqual({ key: body.key });
    // No path but the tree's own holds the key, and none holds the code.
    for (const p of store.files.keys()) if (p !== treePath(body.key)) expect(p.includes(body.key) || p.includes('48291')).toBe(false);
  });

  it.each([['1234'], ['123456'], ['abcde'], [48291], [''], [{}]])('a malformed code %j: 400 bad-code, nothing written', async (code) => {
    const { res, body } = await make('Kokkad', code);
    expect(res.status).toBe(400);
    expect(body.error).toBe('bad-code');
    expect(store.counters.writes).toBe(0);
  });

  it.each(['11111', '12345', '54321', '34567', '76543'])('a weak code %s: 400 weak-code, nothing written', async (code) => {
    const { res, body } = await make('Kokkad', code);
    expect(res.status).toBe(400);
    expect(body.error).toBe('weak-code');
    expect(store.counters.writes).toBe(0);
  });

  it('ALLOW_TREE_CREATE off still refuses, with a code too', async () => {
    const { res } = await make('Kokkad', '48291', null, { ...deps, allowCreate: false });
    expect(res.status).toBe(403);
    expect(storageCalls()).toBe(0);
  });

  it('caps findable trees at MAX_TREES: the next one with a code is refused (403 tree-cap)', async () => {
    const capped = { ...deps, maxTrees: 3 };
    for (const n of ['Aaaa', 'Bbbb', 'Cccc']) expect((await make(n, '48291', null, capped)).res.status).toBe(201);
    const over = await make('Dddd', '48291', null, capped);
    expect(over.res.status).toBe(403);
    expect(over.body.error).toBe('tree-cap');
    expect(logs.some((l) => l.msg === 'tree cap reached')).toBe(true);
  });

  it('tree 51 is refused at the default cap of 50', async () => {
    expect(LIMITS.maxTrees).toBe(50);
    for (let i = 0; i < 50; i++) expect((await make(`Family ${i}`, '48291')).res.status).toBe(201);
    expect((await make('Family 50', '48291')).body.error).toBe('tree-cap');
  });

  it('3 new trees a day per address; the 4th is 429 create-limit; another address or no address is not limited', async () => {
    for (let i = 0; i < 3; i++) expect((await make(`T${i}aaa`, '48291', '198.51.100.1')).res.status).toBe(201);
    const r = await make('T3aaa', '48291', '198.51.100.1');
    expect(r.res.status).toBe(429);
    expect(r.body.error).toBe('create-limit');
    expect(r.res.headers.get('retry-after')).toBeTruthy();
    expect((await make('Other', '48291', '198.51.100.2')).res.status).toBe(201);
    expect((await make('Local', '48291', null)).res.status).toBe(201);
    clock += 24 * 60 * 60_000;
    expect((await make('T4aaa', '48291', '198.51.100.1')).res.status).toBe(201);
  });

  it('?check=1 says whether a tree could be started now, writing nothing', async () => {
    const check = (using: Deps, ip: string | null = null) => createTree(new Request(`${BASE}/api/trees?check=1`, { method: 'POST', headers: from(ip) }), using);
    const ok = await check(deps);
    expect(ok.status).toBe(200);
    expect(await ok.json()).toEqual({ ok: true });
    expect((await (await check({ ...deps, allowCreate: false })).json()).error).toBe('create-disabled');
    await made('Kokkad', '48291');
    expect((await (await check({ ...deps, maxTrees: 1 })).json()).error).toBe('tree-cap');
    for (let i = 0; i < 3; i++) await make(`T${i}aaa`, '48291', '198.51.100.3');
    expect((await check(deps, '198.51.100.3')).status).toBe(429);
    expect(store.counters.writes).toBe(4 * 4);
    // Counted with the searches per address, and answered from the cached count.
    const lists = store.fileCounters.lists;
    await check(deps, '198.51.100.4');
    await check(deps, '198.51.100.4');
    expect(store.fileCounters.lists).toBe(lists);
  });

  it('if the search files cannot be written, the tree is taken back (503)', async () => {
    const write = store.write.bind(store);
    store.write = async (path, body, opts) => {
      if (path.startsWith('find')) throw new Error('down');
      return write(path, body, opts);
    };
    const { res } = await make('Kokkad', '48291');
    expect(res.status).toBe(503);
    expect([...store.files.keys()]).toEqual([]);
  });
});

describe('GET /api/find', () => {
  it('under 2 letters (after normalising): 400 too-short with no storage call', async () => {
    for (const q of ['', 'k', ' - k . ', 'The k family']) {
      const res = await find(q);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe('too-short');
    }
    expect(storageCalls()).toBe(0);
  });

  it('matches from the start of the name from 4 letters, ignoring capitals, spaces and punctuation', async () => {
    await made('Kokkad', '48291');
    await made('Kokkadan House', '48291');
    await made('Chiramel', '48291');
    expect((await found('kokk')).results.map((r) => r.name)).toEqual(['Kokkad', 'Kokkadan House']);
    expect((await found('KOK-KA')).results.map((r) => r.name)).toEqual(['Kokkad', 'Kokkadan House']);
    expect((await found('kokkadanh')).results.map((r) => r.name)).toEqual(['Kokkadan House']);
    expect((await found('okka')).results).toEqual([]);
    expect((await found('kok')).results).toEqual([]);
  });

  it('"The Kokkad family" is found by "Kokk", "kokkad", "Kokkad Family" and "the kokkad"; its name is shown as stored', async () => {
    await made('The Kokkad family', '48291');
    for (const q of ['Kokk', 'kokkad', 'Kokkad Family', 'the kokkad', 'The Kokkad family']) {
      expect((await found(q)).results.map((r) => r.name)).toEqual(['The Kokkad family']);
    }
  });

  it('a name shorter than 4 letters is found only when typed in full', async () => {
    await made('Roy', '48291');
    await made('Royston', '48291');
    expect((await found('roy')).results.map((r) => r.name)).toEqual(['Roy']);
    expect((await found('Roy family')).results.map((r) => r.name)).toEqual(['Roy']);
    expect((await found('ro')).results).toEqual([]);
    expect((await found('roys')).results.map((r) => r.name)).toEqual(['Royston']);
  });

  it('at most 5 results, exact name first; `more` when there were others', async () => {
    for (const n of ['Kokkad A', 'Kokkad B', 'Kokkad C', 'Kokkad D', 'Kokkad E', 'Kokkad F']) await made(n, '48291');
    const r = await found('kokkad');
    expect(r.results).toHaveLength(5);
    expect(r.more).toBe(true);
    await made('Kokkad', '48291');
    const r2 = await found('kokkad');
    expect(r2.results[0].name).toBe('Kokkad');
    expect((await found('kokkadf')).more).toBe(false);
  });

  it('shows the month started only when two results share a name', async () => {
    await made('Kokkad', '48291');
    clock = new Date('2027-02-03T10:00:00Z').getTime();
    await made('The kokkad family', '73019');
    await made('Kokkadan', '48291');
    const r = await found('kokk');
    expect(r.results.filter((x) => x.started).map((x) => x.started).sort()).toEqual(['2026-12', '2027-02']);
    expect(r.results.find((x) => x.name === 'Kokkadan')!.started).toBeUndefined();
  });

  it('never returns a tree key or a code', async () => {
    const t = await made('Kokkad', '48291');
    const res = await find('kokkad');
    const text = await res.text();
    expect(text).not.toContain(t.key);
    expect(text).not.toContain('48291');
    expect(text).not.toMatch(/"key"|"code"/);
    expect(Object.keys(JSON.parse(text).results[0]).sort()).toEqual(['id', 'name']);
  });

  it('a tree just started on another instance is found at once: a cached no-match lists again', async () => {
    const other: Deps = { ...deps, findCache: new Map() };
    expect((await found('kokkad')).results).toEqual([]); // this instance caches an empty folder
    await make('Kokkad', '48291', null, other);
    expect((await found('kokkad')).results.map((r) => r.name)).toEqual(['Kokkad']);
  });

  it('fuzzy=1 finds close spellings and tags each result; without the flag, only the start of the name', async () => {
    await made('Parambil', '48291');
    await made('The Gomez family', '48291');
    const fuzzyFind = async (q: string) => {
      const res = await findTrees(new Request(`${BASE}/api/find?q=${encodeURIComponent(q)}&fuzzy=1`), deps);
      expect(res.status).toBe(200);
      return (await res.json()) as { results: { id: string; name: string; match?: string }[]; more: boolean };
    };
    expect((await found('Parampil')).results).toEqual([]);
    expect((await found('Gomes')).results).toEqual([]);
    expect((await fuzzyFind('Parampil')).results.map((r) => [r.name, r.match])).toEqual([['Parambil', 'close']]);
    expect((await fuzzyFind('Gómes')).results.map((r) => [r.name, r.match])).toEqual([['The Gomez family', 'close']]);
    expect((await fuzzyFind('Gómez')).results.map((r) => [r.name, r.match])).toEqual([['The Gomez family', 'exact']]);
    expect((await fuzzyFind('Param')).results.map((r) => [r.name, r.match])).toEqual([['Parambil', 'start']]);
    expect((await fuzzyFind('Paul')).results).toEqual([]);
    expect(Object.keys((await found('Parambil')).results[0]).sort()).toEqual(['id', 'name']);
    const tooShort = await findTrees(new Request(`${BASE}/api/find?q=p&fuzzy=1`), deps);
    expect(tooShort.status).toBe(400);
    expect(JSON.stringify(logs)).not.toMatch(/param|gom|paul/i); // the query is never logged
    expect((await fuzzyFind('Parambil House')).results.map((r) => [r.name, r.match])).toEqual([['Parambil', 'close']]);
  });

  it('fuzzy=1 logs counts per match type only, never the query; plain search logs nothing', async () => {
    await made('Parambil', '48291');
    await made('Parambil House', '48291');
    await made('Parampil', '48291');
    logs = [];
    await found('Parambil');
    expect(logs).toEqual([]);
    await findTrees(new Request(`${BASE}/api/find?q=Parambil&fuzzy=1`), deps);
    await findTrees(new Request(`${BASE}/api/find?q=Gomezz&fuzzy=1`), deps);
    expect(logs).toEqual([
      { msg: 'find fuzzy', extra: { exact: 1, start: 1, close: 1 } },
      { msg: 'find fuzzy', extra: { exact: 0, start: 0, close: 0 } },
    ]);
    expect(JSON.stringify(logs)).not.toMatch(/param|gom/i);
  });

  it('fuzzy=1: a cached no-match lists again too', async () => {
    const other: Deps = { ...deps, findCache: new Map() };
    const fuzzyNames = async (q: string) => ((await (await findTrees(new Request(`${BASE}/api/find?q=${q}&fuzzy=1`), deps)).json()) as { results: { name: string }[] }).results.map((r) => r.name);
    expect(await fuzzyNames('Parampil')).toEqual([]);
    await make('Parambil', '48291', null, other);
    expect(await fuzzyNames('Parampil')).toEqual(['Parambil']);
  });

  it('trees made without a code are not found', async () => {
    await made('Kokkad');
    expect((await found('kokkad')).results).toEqual([]);
  });

  it('keeps the folder listing for a minute on this instance; a new tree on this instance shows at once', async () => {
    await made('Kokkad', '48291');
    const lists = store.fileCounters.lists;
    await found('kokkad');
    await found('kokkad');
    expect(store.fileCounters.lists).toBe(lists + 1);
    clock += LIMITS.findCacheMs + 1;
    await found('kokkad');
    expect(store.fileCounters.lists).toBe(lists + 2);
    await made('Kokkadan', '48291');
    expect((await found('kokkad')).results).toHaveLength(2);
  });

  it('30 searches per 10 minutes per address, then 429 find-limit', async () => {
    for (let i = 0; i < 30; i++) expect((await find('kokkad', '198.51.100.7')).status).toBe(200);
    const r = await find('kokkad', '198.51.100.7');
    expect(r.status).toBe(429);
    expect((await r.json()).error).toBe('find-limit');
    expect((await find('kokkad', '198.51.100.8')).status).toBe(200);
    clock += 10 * 60_000;
    expect((await find('kokkad', '198.51.100.7')).status).toBe(200);
  });

  it('405 for POST', async () => {
    expect((await findTrees(post('/api/find', {}), deps)).status).toBe(405);
  });
});

describe('POST /api/join', () => {
  it('the right code returns the key; a pasted code with spaces works', async () => {
    const t = await made('Kokkad', '48291');
    const id = await idOf('Kokkad');
    const res = await joinWith(id, '48291');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ key: t.key });
    expect((await (await joinWith(id, ' 48 291 ')).json()).key).toBe(t.key);
  });

  it('a wrong code: 403 wrong-code, logged without the code or the address', async () => {
    await made('Kokkad', '48291');
    const id = await idOf('Kokkad');
    const res = await joinWith(id, '48290');
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('wrong-code');
    const log = logs.find((l) => l.msg === 'join wrong code')!;
    expect(log.extra).toMatchObject({ tree: id, wrongThisHour: 1, paused: false });
    const all = JSON.stringify(logs);
    expect(all).not.toContain('48290');
    expect(all).not.toContain('48291');
    expect(all).not.toContain('203.0.113.9');
  });

  it('malformed id or code: 400 before any storage call', async () => {
    const before = storageCalls();
    for (const [id, code, err] of [
      ['short', '48291', 'bad-request'],
      [123, '48291', 'bad-request'],
      ['AAAAAAAAAAAAAAAA', '4829', 'bad-code'],
      ['AAAAAAAAAAAAAAAA', 48291, 'bad-code'],
      ['AAAAAAAAAAAAAAAA', 'abcde', 'bad-code'],
    ] as const) {
      const res = await joinWith(id, code);
      expect(res.status).toBe(400);
      expect((await res.json()).error).toBe(err);
    }
    expect((await joinTree(post('/api/join', '{bad'), deps)).status).toBe(400);
    expect(storageCalls()).toBe(before);
  });

  it('an unknown id: 404, and it counts toward the address limit', async () => {
    for (let i = 0; i < 5; i++) expect((await joinWith('AAAAAAAAAAAAAAAA', '48291')).status).toBe(404);
    expect((await joinWith('AAAAAAAAAAAAAAAA', '48291')).status).toBe(429);
  });

  it('200 tries at once from one address: at most 5 codes are compared, the rest 429', async () => {
    await made('Kokkad', '48291');
    const id = await idOf('Kokkad');
    const all = await Promise.all(Array.from({ length: 200 }, (_, i) => joinWith(id, String(48200 + i))));
    const compared = all.filter((r) => r.status === 200 || r.status === 403).length;
    expect(compared).toBeLessThanOrEqual(5);
    expect(all.filter((r) => r.status === 429).length).toBeGreaterThanOrEqual(195);
  });

  it('30 wrong codes at once from 30 addresses: at most 20 compared, the tree pauses, and the right code then gets 503', async () => {
    store.readDelayMs = 1;
    await made('Kokkad', '48291');
    const id = await idOf('Kokkad');
    const all = await Promise.all(Array.from({ length: 30 }, (_, i) => joinWith(id, '10000', `198.18.9.${i}`)));
    expect(all.filter((r) => r.status === 403).length).toBeLessThanOrEqual(20);
    expect(all.filter((r) => r.status === 503).length).toBeGreaterThanOrEqual(10);
    const next = await joinWith(id, '48291', '198.18.10.1');
    expect(next.status).toBe(503);
    expect((await next.json()).error).toBe('join-paused');
  });

  it('if the try cannot be written down, nothing is compared (503)', async () => {
    await made('Kokkad', '48291');
    const id = await idOf('Kokkad');
    const write = store.write.bind(store);
    store.write = async (path, body, opts) => {
      if (path.startsWith('guard/')) throw new Error('down');
      return write(path, body, opts);
    };
    const reads = store.counters.reads;
    const res = await joinWith(id, '48291');
    expect(res.status).toBe(503);
    expect(store.counters.reads).toBe(reads + 1); // the search id file only, never the tree
  });

  it('two trees with the same code: each joins its own tree', async () => {
    const a = await made('Kokkad', '48291');
    const b = await made('Chiramel', '48291');
    expect((await (await joinWith(await idOf('Kokkad'), '48291')).json()).key).toBe(a.key);
    expect((await (await joinWith(await idOf('Chiramel'), '48291')).json()).key).toBe(b.key);
  });

  it('per address: 5 wrong codes, then the 6th try is 429 even with the right code; right codes never count', async () => {
    const t = await made('Kokkad', '48291');
    const id = await idOf('Kokkad');
    for (let i = 0; i < 4; i++) expect((await joinWith(id, '10000')).status).toBe(403);
    expect((await joinWith(id, '48291')).status).toBe(200);
    expect((await joinWith(id, '48291')).status).toBe(200);
    expect((await joinWith(id, '10000')).status).toBe(403);
    const blocked = await joinWith(id, '48291');
    expect(blocked.status).toBe(429);
    expect((await blocked.json()).error).toBe('too-many-tries');
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(800);
    // Another address is not blocked; after 15 minutes this one may try again.
    expect((await joinWith(id, '48291', '203.0.113.10')).status).toBe(200);
    clock += 15 * 60_000;
    expect((await (await joinWith(id, '48291')).json()).key).toBe(t.key);
  });

  it('per tree: 20 wrong codes in an hour pause joining by code for an hour (503), then it clears', async () => {
    const t = await made('Kokkad', '48291');
    const other = await made('Chiramel', '73019');
    const id = await idOf('Kokkad');
    for (let i = 0; i < 20; i++) {
      clock += 60_000;
      expect((await joinWith(id, '10000', `198.18.0.${i}`)).status).toBe(403);
    }
    expect(logs.filter((l) => l.msg === 'join wrong code').at(-1)!.extra).toMatchObject({ wrongThisHour: 20, paused: true });
    const paused = await joinWith(id, '48291', '198.18.1.1');
    expect(paused.status).toBe(503);
    expect((await paused.json()).error).toBe('join-paused');
    // Another tree is not paused, and the tree itself still opens by its link.
    expect((await (await joinWith(await idOf('Chiramel'), '73019', '198.18.1.1')).json()).key).toBe(other.key);
    expect((await getTree(new Request(`${BASE}/api/trees/${t.key}`), deps)).status).toBe(200);
    clock += 59 * 60_000;
    expect((await joinWith(id, '48291', '198.18.1.1')).status).toBe(503);
    clock += 2 * 60_000;
    expect((await joinWith(id, '48291', '198.18.1.1')).status).toBe(200);
    // Old wrong-try files and the pause are cleared after the hour.
    await Promise.all(deferred);
    expect((await store.list(guardFolder(SECRET, t.key))).length).toBe(0);
  });

  it('wrong codes spread over more than an hour do not pause', async () => {
    await made('Kokkad', '48291');
    const id = await idOf('Kokkad');
    for (let i = 0; i < 30; i++) {
      clock += 4 * 60_000;
      expect((await joinWith(id, '10000', `198.18.2.${i}`)).status).toBe(403);
    }
    expect((await joinWith(id, '48291', '198.18.3.1')).status).toBe(200);
  });
});

describe('a findable tree in use', () => {
  it('snapshot gives people in the tree the code and findable; trees without a code say findable false', async () => {
    const t = await made('Kokkad', '48291');
    const old = await made('Chiramel');
    const snap = await (await getTree(new Request(`${BASE}/api/trees/${t.key}`), deps)).json();
    expect(snap).toMatchObject({ findable: true, code: '48291' });
    const oldSnap = await (await getTree(new Request(`${BASE}/api/trees/${old.key}`), deps)).json();
    expect(oldSnap.findable).toBe(false);
    expect(oldSnap.code).toBeUndefined();
  });

  it('edits keep the code; a rename moves the search entry to the new name', async () => {
    const t = await made('Kokkad', '48291');
    const id = await idOf('Kokkad');
    const res = await postEdits(post(`/api/trees/${t.key}/edits`, { baseVersion: 1, edits: [{ op: 'renameTree', name: 'Kokkattu' }] }), deps);
    expect(res.status).toBe(200);
    expect((await res.json()).snapshot).toMatchObject({ code: '48291', findable: true });
    await Promise.all(deferred);
    expect((await found('kokkattu')).results).toEqual([{ id, name: 'Kokkattu' }]);
    expect((await found('kokkad')).results).toEqual([]);
    expect((await (await joinWith(id, '48291')).json()).key).toBe(t.key);
  });

  it('deleting a tree that cannot be read still takes it out of search (its mark holds the search id)', async () => {
    const t = await made('Kokkad', '48291');
    const id = await idOf('Kokkad');
    store.files.set(treePath(t.key), { body: 'not json', etag: '"bad"' });
    const del = await deleteTree(new Request(`${BASE}/api/trees/${t.key}`, { method: 'DELETE', headers: { authorization: `Bearer ${t.adminToken}` } }), deps);
    expect(del.status).toBe(200);
    expect([...store.files.keys()]).toEqual([]);
    expect((await joinWith(id, '48291', '203.0.113.77')).status).toBe(404);
  });

  it('delete removes the search entry, the id file and the wrong-try counts', async () => {
    const t = await made('Kokkad', '48291');
    const keep = await made('Chiramel', '73019');
    const id = await idOf('Kokkad');
    expect((await joinWith(id, '10000')).status).toBe(403);
    expect((await store.list(guardFolder(SECRET, t.key))).length).toBe(1);
    const del = await deleteTree(new Request(`${BASE}/api/trees/${t.key}`, { method: 'DELETE', headers: { authorization: `Bearer ${t.adminToken}` } }), deps);
    expect(del.status).toBe(200);
    const left = [...store.files.keys()];
    expect(left.filter((p) => p.startsWith(findFolder(SECRET))).map((p) => parseEntry(p)!.findId)).toEqual([stored(keep.key).findId]);
    expect(left).not.toContain(findIdPath(SECRET, id));
    expect((await store.list(guardFolder(SECRET, t.key))).length).toBe(0);
    expect((await found('kokkad')).results).toEqual([]);
    expect((await joinWith(id, '48291', '203.0.113.50')).status).toBe(404);
  });
});

describe('on the local dev server store (files)', () => {
  it('create with a code, find, join and delete', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'veedu-multi-'));
    try {
      const files = new FileTreeStore(dir);
      const d: Deps = { ...deps, store: files, files, findCache: new Map(), limiters: newLimiters() };
      const { res, body } = await make('Kokkad', '48291', null, d);
      expect(res.status).toBe(201);
      const r = await (await find('kokkad', null, d)).json();
      expect(r.results).toHaveLength(1);
      expect((await (await joinWith(r.results[0].id, '48291', null, d)).json()).key).toBe(body.key);
      expect((await joinWith(r.results[0].id, '48290', null, d)).status).toBe(403);
      const del = await deleteTree(new Request(`${BASE}/api/trees/${body.key}`, { method: 'DELETE', headers: { authorization: `Bearer ${body.adminToken}` } }), d);
      expect(del.status).toBe(200);
      expect((await files.list(findFolder(SECRET))).length).toBe(0);
      expect((await files.list(guardFolder(SECRET, body.key))).length).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('POST /api/trees/:key/code (owner only)', () => {
  const setCode = (key: string, code: unknown, token?: string) =>
    setTreeCode(new Request(`${BASE}/api/trees/${key}/code`, { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ code }) }), deps);

  it('gives a tree made without a code a code: then it is found and joined, and not counted toward MAX_TREES', async () => {
    const t = await made('Parambil');
    const marks = (await store.list(treeMarkFolder(SECRET))).length;
    const res = await setCode(t.key, '48 291', t.adminToken);
    expect(res.status).toBe(200);
    expect((await res.json()).snapshot).toMatchObject({ findable: true, code: '48291' });
    const id = await idOf('Parambil');
    expect((await (await joinWith(id, '48291')).json()).key).toBe(t.key);
    expect((await store.list(treeMarkFolder(SECRET))).length).toBe(marks);
  });

  it('needs the admin token: missing or wrong is 403, nothing changes', async () => {
    const t = await made('Parambil');
    const other = await made('Gomez');
    for (const token of [undefined, 'nope', other.adminToken]) {
      const res = await setCode(t.key, '48291', token);
      expect(res.status).toBe(403);
    }
    expect(stored(t.key).code).toBeUndefined();
    expect((await found('parambil')).results).toEqual([]);
  });

  it('refuses weak and malformed codes like create', async () => {
    const t = await made('Parambil');
    expect((await (await setCode(t.key, '12345', t.adminToken)).json()).error).toBe('weak-code');
    expect((await (await setCode(t.key, '1234', t.adminToken)).json()).error).toBe('bad-code');
    expect((await (await setCode(t.key, 48291, t.adminToken)).json()).error).toBe('bad-code');
    expect(stored(t.key).code).toBeUndefined();
  });

  it('replacing a code keeps the search id and one search entry; the old code stops working', async () => {
    const t = await made('Parambil', '48291');
    const id = await idOf('Parambil');
    expect((await setCode(t.key, '73019', t.adminToken)).status).toBe(200);
    expect(stored(t.key).findId).toBe(id);
    expect([...store.files.keys()].filter((p) => p.startsWith(findFolder(SECRET)))).toHaveLength(1);
    expect((await joinWith(id, '48291')).status).toBe(403);
    expect((await (await joinWith(id, '73019')).json()).key).toBe(t.key);
  });

  it('delete afterwards removes the search entry and the id file', async () => {
    const t = await made('Parambil');
    expect((await setCode(t.key, '48291', t.adminToken)).status).toBe(200);
    const id = await idOf('Parambil');
    const del = await deleteTree(new Request(`${BASE}/api/trees/${t.key}`, { method: 'DELETE', headers: { authorization: `Bearer ${t.adminToken}` } }), deps);
    expect(del.status).toBe(200);
    expect([...store.files.keys()]).toEqual([]);
    expect((await joinWith(id, '48291', '203.0.113.88')).status).toBe(404);
  });

  it('an unknown or forged key is 404', async () => {
    expect((await setCode('AAAAAAAAAAAAAAAAAAAAAAAAAAA', '48291', 'x')).status).toBe(404);
  });

  it('join reads the tree fresh: a code just set (or changed) works at once, even where reads are cached', async () => {
    const t = await made('Parambil');
    // A store whose cached reads still serve the tree from before the code (the public CDN copy).
    const before = store.files.get(treePath(t.key))!;
    const read = store.read.bind(store);
    store.read = async (path, opts) => (!opts.fresh && path === treePath(t.key) ? { status: 200, body: before.body, etag: before.etag } : read(path, opts));
    expect((await setCode(t.key, '48291', t.adminToken)).status).toBe(200);
    const id = await idOf('Parambil');
    expect((await (await joinWith(id, '48291')).json()).key).toBe(t.key);
    expect((await setCode(t.key, '73019', t.adminToken)).status).toBe(200);
    expect((await joinWith(id, '48291', '203.0.113.90')).status).toBe(403);
    expect((await joinWith(id, '73019', '203.0.113.90')).status).toBe(200);
  });
});

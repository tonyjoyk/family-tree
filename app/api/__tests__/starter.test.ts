import { beforeEach, describe, expect, it } from 'vitest';
import { entryPath, findFolder, keeperPath, newLimiters, parseEntry } from '../_lib/directory';
import { matchEntries, normaliseName } from '../_lib/familyCode';
import { findTrees } from '../_lib/findJoin';
import { mintKey } from '../_lib/keys';
import { openKeeper, sealKeeper } from '../_lib/keeper';
import { MemoryTreeStore } from '../_lib/memoryStore';
import { createTree, deleteTree, type Deps, getTree, postEdits, setStarter } from '../_lib/service';
import { checkStarter, cleanPhone, cleanStarterName } from '../_lib/starter';
import { treePath } from '../_lib/store';
import type { TreeDoc } from '../_lib/types';
import { MockServer } from '../../src/remote/mockServer';

/** Story 5 (sharing v3): a tree has a starter. Name shown, number kept safe. Sample names only. */

const SECRET = 'test-secret-0123456789abcdef';
const BASE = 'https://veedu.test';
const START = new Date('2026-12-29T10:00:00.000Z').getTime();
const PHONE = '+91 98765 43210';
const DIGITS = '919876543210';
const ELSA = { name: 'Elsa Parambil', phone: PHONE };

let store: MemoryTreeStore;
let deps: Deps;
let logs: string[];
let deferred: Promise<unknown>[];

beforeEach(() => {
  store = new MemoryTreeStore();
  logs = [];
  deferred = [];
  deps = {
    store,
    files: store,
    secret: SECRET,
    allowCreate: true,
    now: () => new Date(START),
    sleep: async () => {},
    log: (msg, extra) => void logs.push(JSON.stringify({ msg, ...extra })),
    defer: (p) => void deferred.push(p),
    limiters: newLimiters(),
    findCache: new Map(),
  };
});

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(BASE + path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const create = (body: Record<string, unknown>) => createTree(post('/api/trees', { name: 'Parambil', familyName: 'Parambil', ...body }), deps);
async function made(body: Record<string, unknown> = { code: '48291', starter: ELSA }) {
  const res = await create(body);
  const text = await res.text();
  expect(res.status, text).toBe(201);
  return { text, ...(JSON.parse(text) as { key: string; adminToken: string; snapshot: Record<string, unknown> }) };
}
const stored = (key: string) => JSON.parse(store.files.get(treePath(key))!.body) as TreeDoc;
const allStored = () => [...store.files.entries()].map(([p, f]) => `${p}\n${f.body}`).join('\n');
const setStarterCall = (key: string, token: string, body: unknown) => setStarter(post(`/api/trees/${key}/starter?op=starter&key=${key}`, body, { authorization: `Bearer ${token}` }), deps);
const del = (key: string, token: string) => deleteTree(new Request(`${BASE}/api/trees/${key}`, { method: 'DELETE', headers: { authorization: `Bearer ${token}` } }), deps);
const found = async (q: string) => (await (await findTrees(new Request(`${BASE}/api/find?q=${encodeURIComponent(q)}&fuzzy=1`), deps)).json()) as { results: { id: string; name: string; startedBy?: string }[] };
/** The number in any of the forms it could leak in. */
const expectNoNumber = (text: string) => {
  expect(text).not.toContain(DIGITS);
  expect(text).not.toContain('98765');
  expect(text).not.toContain('43210');
};

describe('starter checks', () => {
  it.each([
    ['+91 98765 43210', '+919876543210'],
    ['9876543210', '9876543210'],
    ['(0484) 123-4567', '04841234567'],
    ['+1 555 123 4567', '+15551234567'],
    ['0091 98470 12345', '+919847012345'],
    ['00 1 555 123 4567', '+15551234567'],
  ])('number %s is kept as %s', (typed, kept) => expect(cleanPhone(typed)).toBe(kept));

  it.each(['1234567', '+1234567', '1234567890123456', '98765abc10', '++919876543210', '91+9876543210', '+0091 98470 12345', '001234567', '', 12345678, null])('number %s is refused', (typed) => {
    expect(cleanPhone(typed)).toBeNull();
  });

  it.each([
    ['Elsa Parambil', 'Elsa Parambil'],
    ['  Jacob   Gomez ', 'Jacob Gomez'],
    ['K. J. Thomas', 'K. J. Thomas'],
    ["Mary O'Brien-Gomez", "Mary O'Brien-Gomez"],
    ['എൽസ പറമ്പിൽ', 'എൽസ പറമ്പിൽ'],
    ['x'.repeat(60), 'x'.repeat(60)],
    // Malayalam joiners: an old-style chillu (virama + ZWJ) and a ZWNJ that breaks a conjunct.
    ['അവന്\u200D', 'അവന്\u200D'],
    ['ശ്രീ\u200Cകുമാർ', 'ശ്രീ\u200Cകുമാർ'],
    ['അവന്\u200D Parambil', 'അവന്\u200D Parambil'],
    // Initials, with or without a space; a dot after a word is fine.
    ['C. T. Mary', 'C. T. Mary'],
    ['C.T. Mary', 'C.T. Mary'],
    ['J.R.R. Gomez', 'J.R.R. Gomez'],
    ['Dr. Elsa Gomez', 'Dr. Elsa Gomez'],
    ['കെ.ജെ. തോമസ്', 'കെ.ജെ. തോമസ്'],
    // Four combining marks in a row is the most allowed.
    ['Elsa\u0336\u0336\u0336\u0336', 'Elsa\u0336\u0336\u0336\u0336'],
  ])('name %s is kept as %s', (typed, kept) => expect(cleanStarterName(typed)).toBe(kept));

  it.each(['Elsa 2', 'https://veedu.test', 'x'.repeat(61), 'E', '..', '', 'Elsa_Parambil', 'Elsa@home', 42, null,
    // Links: a dot between letters that does not end an initial.
    'scamsite.com', 'Visit scamsite.com', 'bit.ly', 't.co', 'a.b.com', 'Elsa www.gomez',
    // Five or more combining marks in a row (stacked text).
    'Elsa\u0336\u0336\u0336\u0336\u0336', 'ab' + '\u0301'.repeat(58),
    // Joiners anywhere but straight after a letter or mark.
    '\u200DElsa', 'Elsa \u200DGomez', 'El\u200D\u200Dsa', 'Elsa.\u200CGomez', '\u200C\u200D'])('name %j is refused', (typed) => {
    expect(cleanStarterName(typed)).toBeNull();
  });

  it('checkStarter says which part is wrong', () => {
    expect(checkStarter({ name: 'Elsa', phone: PHONE })).toEqual({ ok: true, value: { name: 'Elsa', phone: '+919876543210' } });
    expect(checkStarter({ name: 'Elsa 2', phone: PHONE })).toMatchObject({ ok: false, error: 'bad-starter-name' });
    expect(checkStarter({ name: 'Elsa', phone: '12' })).toMatchObject({ ok: false, error: 'bad-phone' });
    expect(checkStarter('Elsa')).toMatchObject({ ok: false, error: 'bad-request' });
  });
});

describe('keeper file: sealed and bound to its tree', () => {
  const record = { fullName: 'Elsa Parambil', phone: '+919876543210', phoneConfirmed: false as const, createdAt: new Date(START).toISOString() };

  it('seals and opens (round trip), with a fresh iv each time and no number in the file', () => {
    const key = mintKey(SECRET);
    const a = sealKeeper(SECRET, key, record);
    const b = sealKeeper(SECRET, key, record);
    expect(JSON.parse(a)).toMatchObject({ v: 1 });
    expect(JSON.parse(a).iv).not.toBe(JSON.parse(b).iv);
    expectNoNumber(a);
    expect(a).not.toContain('Elsa');
    expect(openKeeper(SECRET, key, a)).toEqual(record);
    expect(openKeeper(SECRET, key, b)).toEqual(record);
  });

  it('a changed byte is caught (tamper detection)', () => {
    const key = mintKey(SECRET);
    const sealed = JSON.parse(sealKeeper(SECRET, key, record)) as { v: number; iv: string; data: string };
    const bytes = Buffer.from(sealed.data, 'base64url');
    bytes[3] ^= 1;
    expect(openKeeper(SECRET, key, JSON.stringify({ ...sealed, data: bytes.toString('base64url') }))).toBeNull();
    const iv = Buffer.from(sealed.iv, 'base64url');
    iv[0] ^= 1;
    expect(openKeeper(SECRET, key, JSON.stringify({ ...sealed, iv: iv.toString('base64url') }))).toBeNull();
    expect(openKeeper(SECRET, key, JSON.stringify({ ...sealed, v: 2 }))).toBeNull();
    expect(openKeeper(SECRET, key, 'not json')).toBeNull();
  });

  it("one tree's keeper file does not open as another's, nor with another secret", () => {
    const a = mintKey(SECRET);
    const b = mintKey(SECRET);
    const sealed = sealKeeper(SECRET, a, record);
    expect(openKeeper(SECRET, b, sealed)).toBeNull();
    expect(openKeeper('another-secret-0123456789', a, sealed)).toBeNull();
  });

  it('the path comes from the secret and the key, and holds neither', () => {
    const key = mintKey(SECRET);
    const p = keeperPath(SECRET, key);
    expect(p).toMatch(/^keepers\/[A-Za-z0-9_-]{32}\.json$/);
    expect(p).not.toContain(key);
    expect(keeperPath(SECRET, key)).toBe(p);
    expect(keeperPath('another-secret-0123456789', key)).not.toBe(p);
    expect(keeperPath(SECRET, mintKey(SECRET))).not.toBe(p);
  });
});

describe('POST /api/trees with a starter', () => {
  it('writes 5 files; the number only in the keeper file, sealed; the name in the tree, snapshot and search', async () => {
    const t = await made();
    expect(store.files.size).toBe(5);
    const doc = stored(t.key);
    expect(doc.startedBy).toBe('Elsa Parambil');
    expect(t.snapshot).toMatchObject({ startedBy: 'Elsa Parambil', findId: doc.findId, findable: true });
    const keeper = store.files.get(keeperPath(SECRET, t.key))!.body;
    expect(openKeeper(SECRET, t.key, keeper)).toEqual({ fullName: 'Elsa Parambil', phone: '+919876543210', phoneConfirmed: false, createdAt: new Date(START).toISOString() });
    // The number is nowhere in storage in the clear, and nowhere in the answer.
    expectNoNumber(allStored());
    expectNoNumber(t.text);
    expect(t.text).not.toContain('phoneConfirmed');
    expect(t.text).not.toContain('keepers/');
    const entry = [...store.files.keys()].find((p) => p.startsWith(findFolder(SECRET)))!;
    expect(parseEntry(entry)).toEqual({ name: 'Parambil', month: '2026-12', findId: doc.findId, startedBy: 'Elsa Parambil' });
  });

  it('GET returns startedBy and findId, never the number', async () => {
    const t = await made();
    const res = await getTree(new Request(`${BASE}/api/trees/${t.key}`), deps);
    const text = await res.text();
    expect(JSON.parse(text)).toMatchObject({ startedBy: 'Elsa Parambil', findId: stored(t.key).findId });
    expectNoNumber(text);
  });

  it('the log says {starter: true} and never holds the number or the name', async () => {
    await made({ code: '48291', starter: ELSA, copyIn: true });
    expect(logs.some((l) => /"starter":true/.test(l) && /"copyIn":true/.test(l))).toBe(true);
    for (const l of logs) {
      expectNoNumber(l);
      expect(l).not.toContain('Elsa');
    }
  });

  it('copyIn changes nothing but the log', async () => {
    const t = await made({ code: '48291', starter: ELSA, copyIn: true });
    expect(stored(t.key)).not.toHaveProperty('copyIn');
    expect(t.snapshot).not.toHaveProperty('copyIn');
  });

  it.each([
    [{ code: '48291', starter: { name: 'Elsa 2', phone: PHONE } }, 'bad-starter-name'],
    [{ code: '48291', starter: { name: 'Elsa', phone: '12345' } }, 'bad-phone'],
    [{ code: '48291', starter: { name: 'Elsa', phone: '98765abc10' } }, 'bad-phone'],
    [{ code: '48291', starter: 'Elsa' }, 'bad-request'],
    [{ starter: ELSA }, 'bad-request'],
  ])('refuses %j with %s before any storage call, and does not count the address', async (body, code) => {
    const ip = { 'x-forwarded-for': '203.0.113.7' };
    for (let i = 0; i < 5; i++) {
      const res = await createTree(post('/api/trees', { name: 'Parambil', familyName: 'Parambil', ...body }, ip), deps);
      expect(res.status).toBe(400);
      const text = await res.text();
      expect(JSON.parse(text).error).toBe(code);
      expectNoNumber(text);
    }
    expect(store.counters.reads + store.counters.writes + store.fileCounters.lists).toBe(0);
    // Five refusals later, this address can still start a tree (3 a day).
    expect((await createTree(post('/api/trees', { name: 'Parambil', familyName: 'Parambil', code: '48291', starter: ELSA }, ip), deps)).status).toBe(201);
    for (const l of logs) expectNoNumber(l);
  });

  it('a keeper write that fails takes the tree back and answers 503, with no number in the log', async () => {
    const write = store.write.bind(store);
    store.write = async (path, body, opts) => {
      if (path.startsWith('keepers/')) throw new Error(`storage refused ${path} ${body}`);
      return write(path, body, opts);
    };
    const res = await create({ code: '48291', starter: ELSA });
    expect(res.status).toBe(503);
    expectNoNumber(await res.text());
    expect(store.files.size).toBe(0);
    for (const l of logs) expectNoNumber(l);
  });

  it('keeper files are written with no cache lifetime, at create and from the admin route', async () => {
    const seen: (number | undefined)[] = [];
    const write = store.write.bind(store);
    store.write = async (path, body, opts) => {
      if (path.startsWith('keepers/')) seen.push(opts.cacheMaxAge);
      return write(path, body, opts);
    };
    const t = await made();
    expect((await setStarterCall(t.key, t.adminToken, { starter: ELSA })).status).toBe(200);
    expect(seen).toEqual([0, 0]);
  });

  it('a failed search entry write never leaves a keeper behind, even when the batch undo fails', async () => {
    const write = store.write.bind(store);
    const remove = store.delete.bind(store);
    store.write = async (path, body, opts) => {
      if (path.startsWith(findFolder(SECRET))) throw new Error('name too long');
      return write(path, body, opts);
    };
    // As the file store does with a name too long: a delete that includes the entry fails.
    store.delete = async (paths) => {
      if (paths.some((p) => p.startsWith(findFolder(SECRET)))) throw new Error('name too long');
      return remove(paths);
    };
    const res = await create({ code: '48291', starter: ELSA });
    expect(res.status).toBe(503);
    expect([...store.files.keys()].filter((p) => p.startsWith('keepers/'))).toEqual([]);
  });

  it('an old client (code and no starter) still works, and is counted in the log', async () => {
    const t = await made({ code: '48291' });
    expect(store.files.size).toBe(4);
    expect(stored(t.key).startedBy).toBeUndefined();
    expect(t.snapshot.startedBy).toBeUndefined();
    expect(store.files.has(keeperPath(SECRET, t.key))).toBe(false);
    expect(logs.some((l) => /"starter":false/.test(l))).toBe(true);
  });

  it('a create with neither code nor starter is as before', async () => {
    const t = await made({});
    expect(store.files.size).toBe(2);
    expect(t.snapshot.findable).toBe(false);
  });

  describe('REQUIRE_STARTER', () => {
    it('on: a create with no starter answers 400 starter-needed, before any storage call', async () => {
      deps.requireStarter = true;
      for (const body of [{ code: '48291' }, {}]) {
        const res = await create(body);
        expect(res.status).toBe(400);
        expect(await res.json()).toMatchObject({ error: 'starter-needed', message: 'Veedu has changed. Close this page and open it again.' });
      }
      expect(store.counters.reads + store.counters.writes + store.fileCounters.lists).toBe(0);
      expect((await create({ code: '48291', starter: ELSA })).status).toBe(201);
    });

    it('off (the default): a create with no starter works', async () => {
      expect(deps.requireStarter).toBeUndefined();
      expect((await create({ code: '48291' })).status).toBe(201);
    });
  });
});

describe('search and rename keep the starter', () => {
  it('find results carry startedBy; entries of both shapes parse', async () => {
    const t = await made();
    await made({ name: 'Gomez', familyName: 'Gomez', code: '48291' });
    const r = await found('Parambil');
    expect(r.results).toEqual([expect.objectContaining({ name: 'Parambil', startedBy: 'Elsa Parambil', id: stored(t.key).findId })]);
    expect((await found('Gomez')).results[0]).not.toHaveProperty('startedBy');
    const old = `${findFolder(SECRET)}${Buffer.from('Gomez').toString('base64url')}.202612.ABCDEFGHIJKLMNOP`;
    expect(parseEntry(old)).toEqual({ name: 'Gomez', month: '2026-12', findId: 'ABCDEFGHIJKLMNOP' });
    const neu = entryPath(SECRET, { name: 'Gomez', month: '2026-12', findId: 'ABCDEFGHIJKLMNOP', startedBy: 'Jacob Gomez' });
    expect(neu.startsWith(old + '.')).toBe(true);
    expect(parseEntry(neu)).toEqual({ name: 'Gomez', month: '2026-12', findId: 'ABCDEFGHIJKLMNOP', startedBy: 'Jacob Gomez' });
  });

  it('matchEntries passes startedBy through and leaves it out when there is none', () => {
    const entries = [
      { name: 'Parambil', month: '2026-12', findId: 'AAAAAAAAAAAAAAAA', startedBy: 'Elsa Parambil' },
      { name: 'Parambil', month: '2026-11', findId: 'BBBBBBBBBBBBBBBB' },
    ];
    const r = matchEntries(entries, normaliseName('Parambil')).results;
    expect(r.find((x) => x.id === 'AAAAAAAAAAAAAAAA')?.startedBy).toBe('Elsa Parambil');
    expect(r.find((x) => x.id === 'BBBBBBBBBBBBBBBB')).not.toHaveProperty('startedBy');
  });

  it('a rename keeps the starter in the tree and in the search entry', async () => {
    const t = await made();
    const res = await postEdits(post(`/api/trees/${t.key}/edits`, { baseVersion: 1, edits: [{ op: 'renameTree', name: 'Parambil House' }] }), deps);
    expect(res.status, await res.clone().text()).toBe(200);
    await Promise.all(deferred);
    expect(stored(t.key).startedBy).toBe('Elsa Parambil');
    const entries = [...store.files.keys()].filter((p) => p.startsWith(findFolder(SECRET))).map(parseEntry);
    expect(entries).toEqual([expect.objectContaining({ name: 'Parambil House', startedBy: 'Elsa Parambil' })]);
  });

  it('a rename removes every search entry of the tree, not only the one it expects', async () => {
    const t = await made();
    const findId = stored(t.key).findId!;
    // As after a starter whose search step failed: the tree has a starter, its entry still has 3 parts.
    const four = entryPath(SECRET, { findId, name: 'Parambil', month: '2026-12', startedBy: 'Elsa Parambil' });
    const three = entryPath(SECRET, { findId, name: 'Parambil', month: '2026-12' });
    await store.delete([four]);
    await store.write(three, '{}', { createOnly: true });
    const res = await postEdits(post(`/api/trees/${t.key}/edits`, { baseVersion: 1, edits: [{ op: 'renameTree', name: 'Parambil House' }] }), deps);
    expect(res.status).toBe(200);
    await Promise.all(deferred);
    const entries = [...store.files.keys()].filter((p) => p.startsWith(findFolder(SECRET)));
    expect(entries.map(parseEntry)).toEqual([{ name: 'Parambil House', month: '2026-12', findId, startedBy: 'Elsa Parambil' }]);
    expect((await found('Parambil')).results).toHaveLength(1);
  });
});

describe('POST /api/trees/:key/starter (admin)', () => {
  it('sets a starter on a tree made before, idempotently, without touching people or families', async () => {
    const t = await made({ code: '48291' });
    const put = await postEdits(post(`/api/trees/${t.key}/edits`, { baseVersion: 1, edits: [{ op: 'putPerson', person: { id: 'p-jacob', calledName: 'Jacob', gender: 'm', familyId: (t.snapshot.families as { id: string }[])[0].id } }] }), deps);
    expect(put.status).toBe(200);
    const before = stored(t.key);
    expect(before.people).toHaveLength(1);
    const res = await setStarterCall(t.key, t.adminToken, { starter: { name: 'Jacob Gomez', phone: '+1 555 123 4567' } });
    const text = await res.text();
    expect(res.status, text).toBe(200);
    expect(text).not.toContain('5551234567');
    expect(JSON.parse(text).snapshot.startedBy).toBe('Jacob Gomez');
    const after = stored(t.key);
    expect(after.people).toEqual(before.people);
    expect(after.families).toEqual(before.families);
    expect(after.deleted).toEqual(before.deleted);
    expect(after.startedBy).toBe('Jacob Gomez');
    expect(after.version).toBe(before.version + 1);
    const keeper = openKeeper(SECRET, t.key, store.files.get(keeperPath(SECRET, t.key))!.body);
    expect(keeper).toMatchObject({ fullName: 'Jacob Gomez', phone: '+15551234567', phoneConfirmed: false });
    expect((await found('Parambil')).results[0].startedBy).toBe('Jacob Gomez');
    expect([...store.files.keys()].filter((p) => p.startsWith(findFolder(SECRET)))).toHaveLength(1);

    // Again with the same starter: the keeper is written again (never compared against a cached read),
    // and nothing else is: the tree keeps its version and the search entry stays.
    const writes = store.counters.writes;
    const keeperBody = store.files.get(keeperPath(SECRET, t.key))!.body;
    const entries = [...store.files.keys()].filter((p) => p.startsWith(findFolder(SECRET)));
    const again = await setStarterCall(t.key, t.adminToken, { starter: { name: 'Jacob Gomez', phone: '+1 555 123 4567' } });
    expect(again.status).toBe(200);
    expect(store.counters.writes).toBe(writes + 1);
    expect(stored(t.key).version).toBe(after.version);
    expect(store.files.get(keeperPath(SECRET, t.key))!.body).not.toBe(keeperBody);
    expect(openKeeper(SECRET, t.key, store.files.get(keeperPath(SECRET, t.key))!.body)).toMatchObject({ fullName: 'Jacob Gomez', phone: '+15551234567', phoneConfirmed: false });
    expect([...store.files.keys()].filter((p) => p.startsWith(findFolder(SECRET)))).toEqual(entries);
    for (const l of logs) {
      expect(l).not.toContain('5551234567');
      expect(l).not.toContain('Jacob Gomez');
    }
  });

  it('works on a tree with no code (not findable): no search entry is made', async () => {
    const t = await made({});
    expect((await setStarterCall(t.key, t.adminToken, { starter: ELSA })).status).toBe(200);
    expect(stored(t.key).startedBy).toBe('Elsa Parambil');
    expect([...store.files.keys()].filter((p) => p.startsWith(findFolder(SECRET)))).toHaveLength(0);
    expect(store.files.has(keeperPath(SECRET, t.key))).toBe(true);
  });

  it('a corrected starter replaces the old one', async () => {
    const t = await made();
    expect((await setStarterCall(t.key, t.adminToken, { starter: { name: 'Elsa Thomas', phone: '9876543210' } })).status).toBe(200);
    expect(stored(t.key).startedBy).toBe('Elsa Thomas');
    expect(openKeeper(SECRET, t.key, store.files.get(keeperPath(SECRET, t.key))!.body)).toMatchObject({ fullName: 'Elsa Thomas', phone: '9876543210' });
    expect((await found('Parambil')).results.map((r) => r.startedBy)).toEqual(['Elsa Thomas']);
  });

  it('needs the admin token, a real key and a good starter; refusals write nothing and hold no number', async () => {
    const t = await made({ code: '48291' });
    const other = await made({ name: 'Gomez', familyName: 'Gomez', code: '48291' });
    const writes = store.counters.writes;
    const cases: [Response, number, string][] = [
      [await setStarterCall(t.key, other.adminToken, { starter: ELSA }), 403, 'forbidden'],
      [await setStarterCall(t.key, '', { starter: ELSA }), 403, 'forbidden'],
      [await setStarterCall(mintKey('another-secret-0123456789'), t.adminToken, { starter: ELSA }), 404, 'not-found'],
      [await setStarterCall(t.key, t.adminToken, { starter: { name: 'Elsa 2', phone: PHONE } }), 400, 'bad-starter-name'],
      [await setStarterCall(t.key, t.adminToken, { starter: { name: 'Elsa', phone: '12' } }), 400, 'bad-phone'],
      [await setStarterCall(t.key, t.adminToken, {}), 400, 'bad-request'],
    ];
    for (const [res, status, code] of cases) {
      expect(res.status).toBe(status);
      const text = await res.text();
      expect(JSON.parse(text).error).toBe(code);
      expectNoNumber(text);
    }
    expect(store.counters.writes).toBe(writes);
  });
});

describe('DELETE removes the keeper file', () => {
  it('a tree made with a starter leaves nothing behind', async () => {
    const t = await made();
    expect(store.files.has(keeperPath(SECRET, t.key))).toBe(true);
    const res = await del(t.key, t.adminToken);
    expect(res.status).toBe(200);
    expect(store.files.has(keeperPath(SECRET, t.key))).toBe(false);
    expect(store.files.size).toBe(0);
  });

  it('a starter set by the owner is removed too', async () => {
    const t = await made({});
    await setStarterCall(t.key, t.adminToken, { starter: ELSA });
    expect((await del(t.key, t.adminToken)).status).toBe(200);
    expect(store.files.size).toBe(0);
  });
});

describe('mock server follows the same rules', () => {
  it('keeps the name, never the number, and refuses bad starters', () => {
    const mock = new MockServer();
    const ok = mock.handle('POST', '/api/trees', { name: 'Parambil', familyName: 'Parambil', code: '48291', starter: ELSA });
    expect(ok.status).toBe(201);
    const text = JSON.stringify(ok.body) + JSON.stringify(mock.db);
    expectNoNumber(text);
    expect((ok.body as { snapshot: { startedBy?: string; findId?: string } }).snapshot.startedBy).toBe('Elsa Parambil');
    const find = mock.handle('GET', '/api/find?q=Parambil');
    expect((find.body as { results: { startedBy?: string }[] }).results[0].startedBy).toBe('Elsa Parambil');
    expect(mock.handle('POST', '/api/trees', { name: 'Gomez', familyName: 'Gomez', code: '48291', starter: { name: 'Jacob 2', phone: PHONE } }).body).toMatchObject({ error: 'bad-starter-name' });
    expect(mock.handle('POST', '/api/trees', { name: 'Gomez', familyName: 'Gomez', code: '48291', starter: { name: 'Jacob', phone: '1' } }).body).toMatchObject({ error: 'bad-phone' });
    expect(mock.handle('POST', '/api/trees', { name: 'Gomez', familyName: 'Gomez', starter: ELSA }).body).toMatchObject({ error: 'bad-request' });
    // An old client still works.
    expect(mock.handle('POST', '/api/trees', { name: 'Gomez', familyName: 'Gomez', code: '48291' }).status).toBe(201);
    mock.requireStarter = true;
    expect(mock.handle('POST', '/api/trees', { name: 'Gomez', familyName: 'Gomez', code: '48291' }).body).toMatchObject({ error: 'starter-needed' });
  });
});

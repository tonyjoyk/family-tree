'use strict';
/**
 * Suite 10: the HTTP API contract (architecture-beta-shared-tree.md, "Wire contract"):
 * status codes, privacy headers, merge semantics, tombstones, limits and parallel edit batches.
 * Plain fetch, no browser.
 */
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const h = require('./helpers');

let tree;
const T = { timeout: 120_000 };
const KEY_RE = /^[A-Za-z0-9_-]{27}$/;
const find = (snap, id) => snap.people.find((p) => p.id === id);
const privacy = (r, what) => {
  assert.match(r.headers.get('x-robots-tag') ?? '', /noindex/, `${what}: X-Robots-Tag noindex`);
  assert.equal(r.headers.get('referrer-policy'), 'no-referrer', `${what}: Referrer-Policy`);
  assert.match(r.headers.get('cache-control') ?? '', /private|no-store|no-cache/, `${what}: never cached publicly`);
  assert.doesNotMatch(r.headers.get('cache-control') ?? '', /public/, `${what}: not public`);
};

before(async () => {
  tree = await h.createTree('Kokkad', '10-api');
});

after(async () => {
  await h.cleanupTrees();
});

test('POST /api/trees → 201 with a 27-character key, the first family, an admin token and privacy headers', T, async () => {
  const r = await h.api('POST', '/api/trees', { name: 'Chiramel', familyName: 'Chiramel' });
  assert.equal(r.status, 201, r.text);
  h.track(r.json.key, r.json.adminToken, '10-api-create'); // deleted after the file, even if an assertion fails
  assert.match(r.json.key, KEY_RE);
  assert.equal(r.json.snapshot.version, 1);
  assert.equal(r.json.snapshot.tree.name, 'Chiramel');
  assert.deepEqual(r.json.snapshot.families.map((f) => f.name), ['Chiramel']);
  assert.deepEqual(r.json.snapshot.people, []);
  assert.ok(r.json.adminToken);
  privacy(r, 'POST /api/trees');
});

test('POST /api/trees with a starter: the name is read back, the number never; the owner can set a starter', T, async () => {
  const phone = '+91 98765 43210';
  const noNumber = (text, what) => assert.doesNotMatch(text, /98765|43210/, `${what}: no number`);
  const r = await h.api('POST', '/api/trees', { name: 'Parambil', familyName: 'Parambil', code: '48291', starter: { name: 'Elsa Parambil', phone } });
  assert.equal(r.status, 201, r.text);
  h.track(r.json.key, r.json.adminToken, '10-api-starter');
  noNumber(r.text, 'create');
  assert.equal(r.json.snapshot.startedBy, 'Elsa Parambil');
  assert.ok(r.json.snapshot.findId, 'findId in the snapshot');
  const g = await h.api('GET', `/api/trees/${r.json.key}`);
  assert.equal(g.json.startedBy, 'Elsa Parambil');
  noNumber(g.text, 'read');
  const f = await h.api('GET', '/api/find?q=Parambil&fuzzy=1');
  noNumber(f.text, 'find');
  assert.equal(f.json.results.find((x) => x.id === r.json.snapshot.findId)?.startedBy, 'Elsa Parambil');
  assert.equal((await h.api('POST', '/api/trees', { name: 'Gomez', familyName: 'Gomez', code: '48291', starter: { name: 'Jacob 2', phone } })).json.error, 'bad-starter-name');
  assert.equal((await h.api('POST', '/api/trees', { name: 'Gomez', familyName: 'Gomez', code: '48291', starter: { name: 'Jacob Gomez', phone: '12' } })).json.error, 'bad-phone');

  // The owner sets a starter on a tree made without one: admin token only, twice is the same as once.
  const t = await h.createTree('Gomez', '10-api-starter-set');
  const set = (token) => h.api('POST', `/api/trees/${t.key}/starter`, { starter: { name: 'Jacob Gomez', phone } }, { authorization: `Bearer ${token}` });
  assert.equal((await set(r.json.adminToken)).status, 403, "another tree's token");
  for (const n of [1, 2]) {
    const s = await set(t.adminToken);
    assert.equal(s.status, 200, `set ${n}: ${s.text}`);
    noNumber(s.text, `set ${n}`);
    assert.equal(s.json.snapshot.startedBy, 'Jacob Gomez');
    assert.equal(s.json.snapshot.version, 2, 'only the first call saves');
  }
});

test('POST /api/trees with a bad body → 400; invalid JSON → 400; wrong method → 405', T, async () => {
  assert.equal((await h.api('POST', '/api/trees', { name: 'X' })).status, 400, 'familyName missing');
  assert.equal((await h.api('POST', '/api/trees', { name: '  ', familyName: 'X' })).status, 400, 'blank name');
  assert.equal((await h.api('POST', '/api/trees', { name: 'x'.repeat(201), familyName: 'X' })).status, 400, 'name over 200 characters');
  assert.equal((await h.api('POST', '/api/trees', '{not json')).status, 400, 'invalid JSON');
  const g = await h.api('GET', '/api/trees');
  assert.equal(g.status, 405, `GET /api/trees: ${g.status}`);
});

test('GET /api/trees/:key → 200 with an ETag and privacy headers; If-None-Match → 304', T, async () => {
  const r = await h.api('GET', `/api/trees/${tree.key}`);
  assert.equal(r.status, 200);
  privacy(r, 'GET tree');
  const etag = r.headers.get('etag');
  assert.ok(etag, 'ETag');
  assert.equal(r.json.tree.key, tree.key);
  assert.equal(typeof r.json.version, 'number');
  assert.ok(Array.isArray(r.json.families) && Array.isArray(r.json.people));
  const r2 = await h.api('GET', `/api/trees/${tree.key}`, undefined, { 'if-none-match': etag });
  assert.equal(r2.status, 304);
  assert.equal(r2.text, '');
});

test('The 304 answer carries the same privacy headers (BUG-6 on production)', { ...T, todo: h.LIVE ? 'BUG-6: platform limit. The function sends these headers on its 304, but Vercel\'s edge strips every non-cache header from a 304 (even its own Strict-Transport-Security). A 304 has no body; the 200 it revalidates carries all of them.' : false }, async () => {
  const r = await h.api('GET', `/api/trees/${tree.key}`);
  const r2 = await h.api('GET', `/api/trees/${tree.key}`, undefined, { 'if-none-match': r.headers.get('etag') });
  assert.equal(r2.status, 304);
  const h304 = { 'x-robots-tag': r2.headers.get('x-robots-tag'), 'referrer-policy': r2.headers.get('referrer-policy') };
  assert.ok(/noindex/.test(h304['x-robots-tag'] ?? '') && h304['referrer-policy'] === 'no-referrer', `privacy headers on the 304: ${JSON.stringify(h304)}`);
});

test('A forged, malformed or unknown key → 404 (GET and POST edits)', T, async () => {
  const forged = tree.key.slice(0, -2) + (tree.key.endsWith('AA') ? 'BB' : 'AA');
  for (const k of [forged, 'AAAAAAAAAAAAAAAAAAAAAAAAAAA', 'short', `${tree.key}x`]) {
    const g = await h.api('GET', `/api/trees/${k}`);
    assert.equal(g.status, 404, `GET ${k}`);
    assert.match(g.headers.get('x-robots-tag') ?? '', /noindex/);
    const p = await h.postEdits(k, [{ op: 'renameTree', name: 'X' }]);
    assert.equal(p.status, 404, `POST edits ${k}`);
  }
});

test('Edits envelope: empty → 400, over 200 edits → 400, bad baseVersion → 400, invalid JSON → 400, over 256 KB → 413', T, async () => {
  const p = `/api/trees/${tree.key}/edits`;
  assert.equal((await h.api('POST', p, { edits: [] })).status, 400, 'empty');
  assert.equal((await h.api('POST', p, { edits: 'x' })).status, 400, 'not a list');
  assert.equal((await h.api('POST', p, { edits: Array.from({ length: 201 }, () => ({ op: 'renameTree', name: 'X' })) })).status, 400, '201 edits');
  assert.equal((await h.api('POST', p, { baseVersion: -1, edits: [{ op: 'renameTree', name: 'X' }] })).status, 400, 'baseVersion -1');
  assert.equal((await h.api('POST', p, '{"edits": [')).status, 400, 'invalid JSON');
  const big = await h.api('POST', p, { edits: [{ op: 'renameTree', name: 'x'.repeat(300 * 1024) }] });
  assert.equal(big.status, 413, `300 KB body: ${big.status}`);
});

test('Wrong methods → 405: PUT on a tree, POST on a tree, GET on edits', T, async () => {
  for (const [m, p] of [['PUT', `/api/trees/${tree.key}`], ['POST', `/api/trees/${tree.key}`], ['GET', `/api/trees/${tree.key}/edits`], ['PATCH', '/api/trees']]) {
    const r = await h.api(m, p, m === 'GET' ? undefined : {});
    assert.equal(r.status, 405, `${m} ${p}: ${r.status}`);
  }
});

test('putPerson merges: present fields replace, null clears, absent fields are kept; the server stamps updatedAt', T, async () => {
  const r1 = await h.postEdits(tree.key, [h.put(h.person({ id: 'joy', calledName: 'Joy', legalName: 'Joseph', gender: 'm', familyId: tree.familyId, birthDate: '1964-08-14', updatedAt: '1999-01-01T00:00:00Z' }))]);
  assert.equal(r1.status, 200, r1.text);
  privacy(r1, 'POST edits');
  const v1 = r1.json.snapshot.version;
  const joy1 = find(r1.json.snapshot, 'joy');
  assert.notEqual(joy1.updatedAt, '1999-01-01T00:00:00Z', 'updatedAt is the server\'s');
  const r2 = await h.postEdits(tree.key, [h.put({ id: 'joy', legalName: 'Joseph Mathew' })], v1);
  const joy2 = find(r2.json.snapshot, 'joy');
  assert.equal(r2.json.snapshot.version, v1 + 1);
  assert.equal(joy2.legalName, 'Joseph Mathew', 'present field replaced');
  assert.equal(joy2.calledName, 'Joy', 'absent field kept');
  assert.equal(joy2.birthDate, '1964-08-14', 'absent field kept');
  const r3 = await h.postEdits(tree.key, [h.put({ id: 'joy', legalName: null, birthDate: null })]);
  const joy3 = find(r3.json.snapshot, 'joy');
  assert.ok(joy3.legalName == null, 'null clears legalName');
  assert.ok(joy3.birthDate == null, 'null clears birthDate');
  assert.equal(joy3.gender, 'm');
});

test('Spouse links are made two-way, and removing one side removes both', T, async () => {
  const r = await h.postEdits(tree.key, [h.put(h.person({ id: 'mini', calledName: 'Mini', gender: 'f', spouseIds: ['joy'] }))]);
  assert.deepEqual(find(r.json.snapshot, 'joy').spouseIds, ['mini']);
  const r2 = await h.postEdits(tree.key, [h.put({ id: 'joy', spouseIds: [] })]);
  assert.deepEqual(find(r2.json.snapshot, 'mini').spouseIds, []);
  const r3 = await h.postEdits(tree.key, [h.put({ id: 'joy', spouseIds: ['mini'] })]);
  assert.deepEqual(find(r3.json.snapshot, 'mini').spouseIds, ['joy']);
});

test('A parent link to a missing person or one that makes a loop is rejected; the rest of the batch lands', T, async () => {
  const r = await h.postEdits(tree.key, [
    h.put(h.person({ id: 'appu', calledName: 'Appu', gender: 'm', fatherId: 'joy', motherId: 'nobody' })),
    h.put({ id: 'joy', fatherId: 'appu' }), // Appu is Joy's son: a loop
    h.put(h.person({ id: 'tina', calledName: 'Tina', gender: 'f', fatherId: 'joy' })),
    { op: 'bogus' },
    h.put(h.person({ id: 'pic', calledName: 'Pic', photoUrl: 'x' })),
  ]);
  assert.equal(r.status, 200, r.text);
  const reasons = Object.fromEntries(r.json.rejected.map((x) => [x.index, x.reason]));
  assert.match(reasons[0] ?? '', /motherId: no such person/);
  assert.match(reasons[1] ?? '', /loop/);
  assert.match(reasons[3] ?? '', /unknown op/);
  assert.match(reasons[4] ?? '', /photo/);
  assert.equal(reasons[2], undefined);
  const s = r.json.snapshot;
  assert.equal(find(s, 'appu').fatherId, 'joy');
  assert.ok(find(s, 'appu').motherId == null);
  assert.ok(find(s, 'joy').fatherId == null);
  assert.equal(find(s, 'tina').fatherId, 'joy');
  assert.ok(!find(s, 'pic'));
});

test('deletePerson clears links to the person and leaves a tombstone: the person cannot come back; a repeat delete is a no-op', T, async () => {
  const r = await h.postEdits(tree.key, [{ op: 'deletePerson', id: 'joy' }]);
  assert.equal(r.status, 200, r.text);
  const s = r.json.snapshot;
  assert.ok(!find(s, 'joy'));
  assert.ok(find(s, 'appu').fatherId == null, "Appu's father link cleared");
  assert.ok(find(s, 'tina').fatherId == null);
  assert.deepEqual(find(s, 'mini').spouseIds, []);
  const back = await h.postEdits(tree.key, [h.put(h.person({ id: 'joy', calledName: 'Joy again', gender: 'm' }))]);
  assert.equal(back.json.rejected.length, 1);
  assert.match(back.json.rejected[0].reason, /removed/);
  assert.ok(!find(back.json.snapshot, 'joy'));
  const again = await h.postEdits(tree.key, [{ op: 'deletePerson', id: 'joy' }]);
  assert.equal(again.status, 200);
  assert.deepEqual(again.json.rejected, []);
  const missing = await h.postEdits(tree.key, [{ op: 'deletePerson', id: 'never-was' }]);
  assert.match(missing.json.rejected[0]?.reason ?? '', /no such person/);
});

test('At most 10 removals per batch: the 11th is rejected', T, async () => {
  const ids = Array.from({ length: 11 }, (_, i) => `tmp${i}`);
  await h.seed(tree.key, ids.map((id) => h.put(h.person({ id, calledName: id }))));
  const r = await h.postEdits(tree.key, ids.map((id) => ({ op: 'deletePerson', id })));
  assert.equal(r.status, 200);
  assert.equal(r.json.rejected.length, 1);
  assert.equal(r.json.rejected[0].index, 10);
  assert.ok(find(r.json.snapshot, 'tmp10'), 'the 11th stays');
  await h.postEdits(tree.key, [{ op: 'deletePerson', id: 'tmp10' }]);
});

test('deleteFamily is refused while someone is in it, allowed once it is empty; renameTree and putFamily work', T, async () => {
  const fam = h.uid();
  const r = await h.postEdits(tree.key, [{ op: 'putFamily', family: { id: fam, name: 'Chiramel' } }, h.put({ id: 'mini', familyId: fam }), { op: 'renameTree', name: 'Kokkad and Chiramel' }]);
  assert.equal(r.json.snapshot.tree.name, 'Kokkad and Chiramel');
  const refused = await h.postEdits(tree.key, [{ op: 'deleteFamily', id: fam }]);
  assert.match(refused.json.rejected[0]?.reason ?? '', /still has people/);
  assert.ok(refused.json.snapshot.families.find((f) => f.id === fam));
  const ok = await h.postEdits(tree.key, [h.put({ id: 'mini', familyId: null }), { op: 'deleteFamily', id: fam }]);
  assert.deepEqual(ok.json.rejected, []);
  assert.ok(!ok.json.snapshot.families.find((f) => f.id === fam));
});

test('A stale baseUpdatedAt still applies and reports the person as overwritten', T, async () => {
  const s = (await h.getTree(tree.key)).people.find((p) => p.id === 'mini');
  const r1 = await h.postEdits(tree.key, [{ op: 'putPerson', person: { id: 'mini', legalName: 'Mini A' }, baseUpdatedAt: s.updatedAt }]);
  assert.deepEqual(r1.json.overwritten, [], 'fresh base: not overwritten');
  const r2 = await h.postEdits(tree.key, [{ op: 'putPerson', person: { id: 'mini', legalName: 'Mini B' }, baseUpdatedAt: s.updatedAt }]);
  assert.deepEqual(r2.json.overwritten, ['mini']);
  assert.equal(find(r2.json.snapshot, 'mini').legalName, 'Mini B');
});

test('Parallel edit batches from many phones all land (compare-and-swap); none is lost', T, async () => {
  const N = 8;
  const start = (await h.getTree(tree.key)).version;
  const one = async (i) => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const r = await h.postEdits(tree.key, [h.put(h.person({ id: `par${i}`, calledName: `Par ${i}` }))], start);
      if (r.status === 200) return { i, status: 200, attempts: attempt + 1 };
      if (r.status !== 503) return { i, status: r.status, text: r.text };
      await new Promise((res) => setTimeout(res, 500 + Math.random() * 1000)); // the client retries 503s
    }
    return { i, status: 503 };
  };
  const results = await Promise.all(Array.from({ length: N }, (_, i) => one(i)));
  const retried = results.filter((r) => r.attempts > 1).length;
  console.log(`# ${N} parallel batches: ${retried} needed a retry after 503`);
  assert.deepEqual(results.filter((r) => r.status !== 200), [], 'every batch was accepted');
  const snap = await h.getTree(tree.key, (s) => Array.from({ length: N }, (_, i) => `par${i}`).every((id) => find(s, id)));
  for (let i = 0; i < N; i++) assert.ok(find(snap, `par${i}`), `par${i} landed`);
  assert.ok(snap.version >= start + N, `version ${snap.version} >= ${start + N}`);
});

test('DELETE /api/trees/:key needs the admin token: none or wrong → 403; right → 200, then the tree is 404', T, async () => {
  const t = await h.createTree('Throwaway', '10-api-delete');
  assert.equal((await h.api('DELETE', `/api/trees/${t.key}`)).status, 403, 'no token');
  assert.equal((await h.api('DELETE', `/api/trees/${t.key}`, undefined, { authorization: 'Bearer nope' })).status, 403, 'wrong token');
  assert.equal((await h.api('DELETE', `/api/trees/${t.key}`, undefined, { authorization: `Bearer ${tree.adminToken}` })).status, 403, "another tree's token");
  const d = await h.deleteTree(t);
  assert.equal(d.status, 200);
  // Production reads go through a CDN: allow it a little while to forget.
  let status = 0;
  const end = Date.now() + (h.LIVE ? 120_000 : 5_000);
  while (Date.now() < end) {
    status = (await h.api('GET', `/api/trees/${t.key}`)).status;
    if (status === 404) break;
    await new Promise((r) => setTimeout(r, 3000));
  }
  assert.equal(status, 404, 'the tree is gone after delete');
});

test('POST /api/trees/:key/code: the owner gives a tree a family code with the admin token; without it, 403', T, async () => {
  const t = await h.createTree('Parambil', '10-api-code');
  const no = await h.api('POST', `/api/trees/${t.key}/code`, { code: '48291' });
  assert.equal(no.status, 403, no.text);
  const r = await h.api('POST', `/api/trees/${t.key}/code`, { code: '48291' }, { authorization: `Bearer ${t.adminToken}` });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.json.snapshot.code, '48291');
  assert.equal(r.json.snapshot.findable, true);
  privacy(r, 'POST code');
});

import { beforeEach, describe, expect, it } from 'vitest';
import { BlobTreeStore } from '../_lib/blobStore';
import { newLimiters } from '../_lib/directory';
import { findTrees, joinTree } from '../_lib/findJoin';
import { type Deps, createTree, deleteTree, getTree, postEdits } from '../_lib/service';
import { AlreadyExistsError } from '../_lib/store';
import { supabaseBlobApi, supabaseConfigFromEnv } from '../_lib/supabaseStore';

/**
 * A fake Supabase Storage REST server (the endpoints supabaseStore.ts uses). `oldDuplicate` makes a
 * duplicate upload answer like older servers: 400 with statusCode "409" in the body.
 */
function fakeSupabase(opts: { oldDuplicate?: boolean } = {}) {
  const files = new Map<string, { body: Uint8Array; type: string; etag: string }>();
  let n = 0;
  const calls: string[] = [];
  const PREFIX = 'https://ref.supabase.co/storage/v1';
  const fetchFn = (async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = String(input);
    const method = (init.method ?? 'GET').toUpperCase();
    const headers = new Headers(init.headers);
    calls.push(`${method} ${url.slice(PREFIX.length)}`);
    await new Promise((r) => setTimeout(r, 1));
    const key = headers.get('apikey');
    const authed = key === 'sb_secret_test' ? !headers.has('authorization') : key === 'service-key' && headers.get('authorization') === 'Bearer service-key';
    const path = (p: string) => decodeURIComponent(p);
    let m: RegExpMatchArray | null;
    if ((m = url.match(/\/object\/public\/veedu\/(.+)$/)) && method === 'GET') {
      const f = files.get(path(m[1]));
      if (!f) return new Response('{"statusCode":"404","error":"not_found","message":"Object not found","code":"NoSuchKey"}', { status: 400 });
      if (headers.get('if-none-match') === f.etag) return new Response(null, { status: 304, headers: { etag: f.etag } });
      return new Response(f.body as BodyInit, { status: 200, headers: { etag: f.etag, 'content-type': f.type } });
    }
    if (!authed) return new Response('{"error":"unauthorized"}', { status: 403 });
    if ((m = url.match(/\/object\/authenticated\/veedu\/(.+)$/))) {
      const f = files.get(path(m[1]));
      if (method === 'HEAD') return new Response(null, { status: f ? 200 : 400, headers: f ? { etag: f.etag } : {} });
      if (!f) return new Response('{"statusCode":"404","error":"not_found","message":"Object not found","code":"NoSuchKey"}', { status: 400 });
      return new Response(f.body as BodyInit, { status: 200, headers: { etag: f.etag } });
    }
    if ((m = url.match(/\/object\/list\/veedu$/)) && method === 'POST') {
      const { prefix } = JSON.parse(String(init.body));
      const items = [...files.keys()].filter((k) => k.startsWith(`${prefix}/`) && !k.slice(prefix.length + 1).includes('/')).map((k) => ({ name: k.slice(prefix.length + 1), id: k }));
      return Response.json(items);
    }
    if (url.endsWith('/object/veedu') && method === 'DELETE') {
      for (const p of JSON.parse(String(init.body)).prefixes as string[]) files.delete(p);
      return Response.json([]);
    }
    if ((m = url.match(/\/object\/veedu\/(.+)$/)) && method === 'POST') {
      const key = path(m[1]);
      const upsert = headers.get('x-upsert') === 'true';
      const body = new Uint8Array(await new Response(init.body as BodyInit).arrayBuffer());
      if (files.has(key) && !upsert) {
        return opts.oldDuplicate
          ? new Response('{"statusCode":"409","error":"Duplicate","message":"The resource already exists"}', { status: 400 })
          : new Response('{"statusCode":"409","error":"Duplicate"}', { status: 409 });
      }
      const etag = `"e${++n}"`;
      files.set(key, { body, type: headers.get('content-type') ?? '', etag });
      return Response.json({ Key: `veedu/${key}` }, { headers: { etag } });
    }
    return new Response('not handled', { status: 500 });
  }) as typeof fetch;
  return { files, calls, fetchFn };
}

const cfg = (fetchFn: typeof fetch) => ({ url: 'https://ref.supabase.co', key: 'service-key', bucket: 'veedu', fetch: fetchFn });

describe('supabaseBlobApi', () => {
  for (const oldDuplicate of [false, true]) {
    it(`two create-only saves of one version at once: one wins, the other is refused (${oldDuplicate ? '400 duplicate' : '409'})`, async () => {
      const sb = fakeSupabase({ oldDuplicate });
      const api = supabaseBlobApi(cfg(sb.fetchFn));
      const results = await Promise.allSettled([
        api.put('trees/k/s/2.json', '{"who":"a"}', { access: 'public', createOnly: true }),
        api.put('trees/k/s/2.json', '{"who":"b"}', { access: 'public', createOnly: true }),
      ]);
      expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
      const refused = results.filter((r) => r.status === 'rejected') as PromiseRejectedResult[];
      expect(refused).toHaveLength(1);
      expect(refused[0].reason).toBeInstanceOf(AlreadyExistsError);
      expect(sb.files.size).toBe(1);
    });
  }

  it('reads, heads, lists, deletes and stores photos', async () => {
    const sb = fakeSupabase();
    const api = supabaseBlobApi(cfg(sb.fetchFn));
    expect(await api.head('trees/k/s/1.json')).toBeNull();
    expect(await api.get('trees/k/s/1.json', { access: 'public' })).toBeNull();
    const { etag } = await api.put('trees/k/s/1.json', '{"v":1}', { access: 'public', createOnly: true, cacheMaxAge: 60 });
    expect(await api.head('trees/k/s/1.json')).toEqual({ etag });
    expect(await api.get('trees/k/s/1.json', { access: 'public' })).toEqual({ status: 200, body: '{"v":1}', etag });
    expect(await api.get('trees/k/s/1.json', { access: 'public', ifNoneMatch: etag })).toMatchObject({ status: 304 });
    expect(await api.get('trees/k/s/1.json', { access: 'public', fresh: true })).toMatchObject({ status: 200, body: '{"v":1}' });

    const photo = await api.putFile!('trees/k/photos/abc.webp', new Uint8Array([1, 2, 3]), { contentType: 'image/webp', cacheMaxAge: 2592000 });
    expect(photo.url).toBe('https://ref.supabase.co/storage/v1/object/public/veedu/trees/k/photos/abc.webp');
    expect(await api.putFile!('trees/k/photos/abc.webp', new Uint8Array([9]), { contentType: 'image/webp', cacheMaxAge: 1 })).toEqual({ url: null });
    expect(await api.list!('trees/k/photos/')).toEqual(['trees/k/photos/abc.webp']);

    await api.del(['trees/k/s/1.json', 'trees/k/photos/abc.webp']);
    expect(sb.files.size).toBe(0);
  });

  it('a new-style secret key is sent in apikey only', async () => {
    const sb = fakeSupabase();
    const api = supabaseBlobApi({ url: 'https://ref.supabase.co', key: 'sb_secret_test', bucket: 'veedu', fetch: sb.fetchFn });
    await api.put('trees/k/s/1.json', '{}', { access: 'public', createOnly: true });
    expect(await api.head('trees/k/s/1.json')).not.toBeNull();
  });

  it('reads settings only when both the address and the key are set', () => {
    expect(supabaseConfigFromEnv({})).toBeNull();
    expect(supabaseConfigFromEnv({ SUPABASE_URL: 'https://ref.supabase.co' })).toBeNull();
    expect(supabaseConfigFromEnv({ SUPABASE_URL: 'https://ref.supabase.co/', SUPABASE_SERVICE_KEY: 'k' })).toEqual({ url: 'https://ref.supabase.co', key: 'k', bucket: 'veedu' });
    expect(supabaseConfigFromEnv({ SUPABASE_URL: 'https://ref.supabase.co', SUPERBASE_SERVICE_KEY: 'k2' })?.key).toBe('k2');
  });
});

describe('the tree store on Supabase', () => {
  const SECRET = 'test-secret-0123456789abcdef';
  const BASE = 'https://veedu.test';
  let deps: Deps;
  beforeEach(() => {
    const sb = fakeSupabase({ oldDuplicate: true });
    deps = { store: new BlobTreeStore(supabaseBlobApi(cfg(sb.fetchFn)), 'public'), secret: SECRET, allowCreate: true, sleep: async () => {} };
  });
  const post = (path: string, body: unknown) => new Request(BASE + path, { method: 'POST', body: JSON.stringify(body) });

  it('two phones saving at the same moment: both changes land, nothing is lost', async () => {
    const created = await createTree(post('/api/trees', { name: 'T', familyName: 'Kokkad' }), deps);
    expect(created.status).toBe(201);
    const { key } = await created.json();
    const [a, b] = await Promise.all([
      postEdits(post(`/api/trees/${key}/edits`, { edits: [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy' } }] }), deps),
      postEdits(post(`/api/trees/${key}/edits`, { edits: [{ op: 'putPerson', person: { id: 'mini', calledName: 'Mini' } }] }), deps),
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
    const tree = await (await getTree(new Request(`${BASE}/api/trees/${key}`), deps)).json();
    expect(tree.people.map((p: { id: string }) => p.id).sort()).toEqual(['joy', 'mini']);
    expect(tree.version).toBe(3);
  });
});

describe('many family trees on Supabase', () => {
  const SECRET = 'test-secret-0123456789abcdef';
  const BASE = 'https://veedu.test';
  const post = (path: string, body: unknown) => new Request(BASE + path, { method: 'POST', body: JSON.stringify(body) });

  it('create with a code, find by name, join with the code, wrong code, delete: all on plain create-only files and list()', async () => {
    const sb = fakeSupabase({ oldDuplicate: true });
    const store = new BlobTreeStore(supabaseBlobApi(cfg(sb.fetchFn)), 'public');
    const deps: Deps = { store, secret: SECRET, allowCreate: true, sleep: async () => {}, findCache: new Map(), limiters: newLimiters() };
    const created = await createTree(post('/api/trees', { name: 'The Kokkad family', familyName: 'Kokkad', code: '48291' }), deps);
    expect(created.status).toBe(201);
    const { key, adminToken } = await created.json();
    const found = await (await findTrees(new Request(`${BASE}/api/find?q=kokk`), deps)).json();
    expect(found.results).toHaveLength(1);
    expect(JSON.stringify(found)).not.toContain(key);
    const id = found.results[0].id;
    expect(await (await joinTree(post('/api/join', { id, code: '48291' }), deps)).json()).toEqual({ key });
    expect((await joinTree(post('/api/join', { id, code: '48290' }), deps)).status).toBe(403);
    const del = await deleteTree(new Request(`${BASE}/api/trees/${key}`, { method: 'DELETE', headers: { authorization: `Bearer ${adminToken}` } }), deps);
    expect(del.status).toBe(200);
    expect([...sb.files.keys()]).toEqual([]);
    expect((await joinTree(post('/api/join', { id, code: '48291' }), deps)).status).toBe(404);
  });
});

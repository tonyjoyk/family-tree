import { beforeAll, describe, expect, it } from 'vitest';

/** api/tree.ts: the owner's code address never reaches the tree's read or delete (frontend review 2 and 3). */
let tree: typeof import('../tree');
let create: typeof import('../create');
const BASE = 'https://veedu.test';

beforeAll(async () => {
  process.env.TREE_STORE = 'memory';
  process.env.TREE_KEY_SECRET = 'test-secret-0123456789abcdef';
  process.env.ALLOW_TREE_CREATE = '1';
  tree = await import('../tree');
  create = await import('../create');
});

async function made() {
  const res = await create.POST(new Request(`${BASE}/api/trees`, { method: 'POST', body: JSON.stringify({ name: 'Parambil', familyName: 'Parambil' }) }));
  return (await res.json()) as { key: string; adminToken: string };
}

describe('the code address on the tree function', () => {
  it('DELETE and GET on /api/trees/:key/code answer 405 (path or rewritten query) and the tree stays', async () => {
    const t = await made();
    const auth = { authorization: `Bearer ${t.adminToken}` };
    for (const url of [`${BASE}/api/trees/${t.key}/code`, `${BASE}/api/tree?key=${t.key}&op=code`]) {
      expect((await tree.DELETE(new Request(url, { method: 'DELETE', headers: auth }))).status).toBe(405);
      expect((await tree.GET(new Request(url, { headers: auth }))).status).toBe(405);
    }
    expect((await tree.GET(new Request(`${BASE}/api/trees/${t.key}`))).status).toBe(200);
  });

  it('POST reaches the code call from the path alone, or from the rewritten query', async () => {
    const t = await made();
    const body = JSON.stringify({ code: '48291' });
    const viaPath = await tree.POST(new Request(`${BASE}/api/trees/${t.key}/code`, { method: 'POST', body, headers: { authorization: `Bearer ${t.adminToken}` } }));
    expect(viaPath.status).toBe(200);
    const viaQuery = await tree.POST(new Request(`${BASE}/api/tree?key=${t.key}&op=code`, { method: 'POST', body: JSON.stringify({ code: '73019' }), headers: { authorization: `Bearer ${t.adminToken}` } }));
    expect((await viaQuery.json()).snapshot.code).toBe('73019');
    expect((await tree.POST(new Request(`${BASE}/api/trees/${t.key}`, { method: 'POST', body }))).status).toBe(405);
  });
});

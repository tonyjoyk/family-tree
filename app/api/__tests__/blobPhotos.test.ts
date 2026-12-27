import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Photo files on the real Blob adapter (photos-architecture.md section 6), with the SDK faked. */

const sdk = vi.hoisted(() => ({
  put: vi.fn(),
  list: vi.fn(),
}));

vi.mock('@vercel/blob', async (importOriginal) => {
  const real = await importOriginal<typeof import('@vercel/blob')>();
  return { ...real, put: sdk.put, list: sdk.list };
});

const { BlobError } = await import('@vercel/blob');
const { BlobTreeStore, blobPublicBase, sdkBlobApi } = await import('../_lib/blobStore');
const { PhotosOffError } = await import('../_lib/store');

const BASE = 'https://abc123.public.blob.vercel-storage.com/';
const OPTS = { contentType: 'image/webp', cacheMaxAge: 60 };

beforeEach(() => {
  sdk.put.mockReset();
  sdk.list.mockReset();
  vi.stubEnv('BLOB_PUBLIC_BASE', BASE);
});
afterEach(() => vi.unstubAllEnvs());

describe('blobPublicBase', () => {
  it.each([
    ['', null],
    ['  ', null],
    ['http://abc.public.blob.vercel-storage.com', null],
    ['https://abc.public.blob.vercel-storage.com?x=1', null],
    ['javascript:alert(1)', null],
    ['https://abc.public.blob.vercel-storage.com', 'https://abc.public.blob.vercel-storage.com/'],
    [' https://abc.public.blob.vercel-storage.com/ ', 'https://abc.public.blob.vercel-storage.com/'],
    ['https://cdn.example.com/veedu', 'https://cdn.example.com/veedu/'],
  ])('%j -> %j', (env, want) => {
    expect(blobPublicBase(env)).toBe(want);
  });
});

describe('the SDK adapter', () => {
  it('puts a public file that is never overwritten, with its cache time', async () => {
    sdk.put.mockResolvedValue({ url: `${BASE}photos/d/a.webp` });
    const res = await sdkBlobApi('token').putFile!('photos/d/a.webp', new Uint8Array([1]), OPTS);
    expect(res.url).toBe(`${BASE}photos/d/a.webp`);
    expect(sdk.put.mock.calls[0][2]).toMatchObject({ access: 'public', addRandomSuffix: false, allowOverwrite: false, cacheControlMaxAge: 60, contentType: 'image/webp' });
  });

  it('"already exists" is success (a retry of the same photo)', async () => {
    sdk.put.mockRejectedValue(new BlobError('This blob already exists'));
    await expect(sdkBlobApi('token').putFile!('photos/d/a.webp', new Uint8Array([1]), OPTS)).resolves.toEqual({ url: null });
  });

  it('any other failure is thrown', async () => {
    sdk.put.mockRejectedValue(new BlobError('Service unavailable'));
    await expect(sdkBlobApi('token').putFile!('photos/d/a.webp', new Uint8Array([1]), OPTS)).rejects.toThrow(/unavailable/);
  });

  it('lists every page under a prefix', async () => {
    sdk.list
      .mockResolvedValueOnce({ blobs: [{ pathname: 'photos/d/a.webp' }], hasMore: true, cursor: 'c1' })
      .mockResolvedValueOnce({ blobs: [{ pathname: 'photos/d/a.t.webp' }], hasMore: false });
    expect(await sdkBlobApi('token').list!('photos/d/')).toEqual(['photos/d/a.webp', 'photos/d/a.t.webp']);
    expect(sdk.list.mock.calls[1][0]).toMatchObject({ prefix: 'photos/d/', cursor: 'c1' });
  });
});

describe('BlobTreeStore photo base', () => {
  const store = (access: 'public' | 'private' = 'public', url = (p: string) => `${BASE}${p}`) =>
    new BlobTreeStore(
      {
        head: async () => null,
        get: async () => null,
        put: async () => ({ etag: '"x"' }),
        del: async () => {},
        putFile: async (p) => ({ url: url(p) }),
        list: async () => [],
      },
      access,
    );

  it('a public store with BLOB_PUBLIC_BASE has a base and puts files', async () => {
    const s = store();
    expect(s.publicBase()).toBe(BASE);
    await expect(s.putFile('photos/d/a.webp', new Uint8Array([1]), OPTS)).resolves.toBeUndefined();
  });

  it('a private store has no base, even with BLOB_PUBLIC_BASE set: photos are off', async () => {
    const s = store('private');
    expect(s.publicBase()).toBeNull();
    await expect(s.putFile('photos/d/a.webp', new Uint8Array([1]), OPTS)).rejects.toBeInstanceOf(PhotosOffError);
  });

  it('a BLOB_PUBLIC_BASE that names another store turns photos off after the first put', async () => {
    const s = store('public', (p) => `https://other.public.blob.vercel-storage.com/${p}`);
    await expect(s.putFile('photos/d/a.webp', new Uint8Array([1]), OPTS)).rejects.toBeInstanceOf(PhotosOffError);
    expect(s.publicBase()).toBeNull();
  });

  it('"already exists" (no url back) is accepted', async () => {
    const s = new BlobTreeStore(
      { head: async () => null, get: async () => null, put: async () => ({ etag: '"x"' }), del: async () => {}, putFile: async () => ({ url: null }), list: async () => [] },
      'public',
    );
    await expect(s.putFile('photos/d/a.webp', new Uint8Array([1]), OPTS)).resolves.toBeUndefined();
  });
});

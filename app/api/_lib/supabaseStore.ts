import type { BlobApi } from './blobStore';
import { AlreadyExistsError } from './store';

/**
 * The same storage calls as `sdkBlobApi()`, on Supabase Storage (REST, plain fetch, no SDK).
 * Used with the public, versioned layout of BlobTreeStore: every tree version is a new file that is
 * written once (create-only) and never changed, so a cached public copy is always right.
 *
 * Settings: SUPABASE_URL (https://<ref>.supabase.co), SUPABASE_SERVICE_KEY (secret, server only),
 * SUPABASE_BUCKET (default "veedu", a public bucket). BLOB_PUBLIC_BASE must be
 * `${SUPABASE_URL}/storage/v1/object/public/${bucket}/` for photo links.
 */
export interface SupabaseConfig {
  url: string;
  key: string;
  bucket: string;
  fetch?: typeof fetch;
}

const enc = (path: string) => path.split('/').map(encodeURIComponent).join('/');

/** Supabase answers a duplicate upload with 409, or (older servers) 400 and statusCode "409" in the body. */
function isDuplicate(status: number, text: string): boolean {
  if (status === 409) return true;
  return status === 400 && /"statusCode"\s*:\s*"409"|Duplicate|already exists/i.test(text);
}

/** A missing object: 404, or (older servers) 400 with "not found" in the body. */
function isMissing(status: number, text = ''): boolean {
  return status === 404 || (status === 400 && /not.?found|NoSuchKey|"statusCode"\s*:\s*"404"/i.test(text));
}

export function supabaseConfigFromEnv(env: Record<string, string | undefined> = process.env): SupabaseConfig | null {
  const url = env.SUPABASE_URL?.trim().replace(/\/+$/, '');
  // The key was saved in Vercel as SUPERBASE_SERVICE_KEY (28 Dec 2026); both spellings work.
  const key = (env.SUPABASE_SERVICE_KEY ?? env.SUPERBASE_SERVICE_KEY)?.trim();
  if (!url || !key || !/^https:\/\/[a-z0-9.-]+$/i.test(url)) return null;
  return { url, key, bucket: env.SUPABASE_BUCKET?.trim() || 'veedu' };
}

export function supabaseBlobApi(cfg: SupabaseConfig): BlobApi {
  const f = cfg.fetch ?? fetch;
  const base = `${cfg.url}/storage/v1`;
  // New-style secret keys (sb_secret_...) go in `apikey` only; the gateway maps them to the service
  // role. Legacy service_role keys are JWTs and go in both headers.
  const auth: Record<string, string> = cfg.key.startsWith('sb_') ? { apikey: cfg.key } : { authorization: `Bearer ${cfg.key}`, apikey: cfg.key };
  const publicUrl = (path: string) => `${base}/object/public/${cfg.bucket}/${enc(path)}`;
  const objectUrl = (path: string) => `${base}/object/${cfg.bucket}/${enc(path)}`;
  const etagOf = (res: Response) => res.headers.get('etag') ?? '';

  async function upload(path: string, body: BodyInit, contentType: string, upsert: boolean, cacheMaxAge?: number) {
    const res = await f(objectUrl(path), {
      method: 'POST',
      headers: {
        ...auth,
        'content-type': contentType,
        'x-upsert': upsert ? 'true' : 'false',
        ...(cacheMaxAge !== undefined ? { 'cache-control': `max-age=${cacheMaxAge}` } : {}),
      },
      body,
    });
    const text = res.ok ? '' : await res.text();
    return { res, text };
  }

  return {
    async head(path) {
      const res = await f(`${base}/object/authenticated/${cfg.bucket}/${enc(path)}`, { method: 'HEAD', headers: auth });
      // Supabase answers a missing object with 400 (body: statusCode "404"); a HEAD has no body, so
      // 400 means missing here. Auth problems answer 401/403 and still throw.
      if (res.status === 404 || res.status === 400) return null;
      if (!res.ok) throw new Error(`Supabase head failed: ${res.status}`);
      return { etag: etagOf(res) };
    },

    async get(path, opts) {
      const fresh = !!opts.fresh || opts.access === 'private';
      const url = fresh ? `${base}/object/authenticated/${cfg.bucket}/${enc(path)}` : publicUrl(path);
      const headers: Record<string, string> = fresh ? { ...auth } : {};
      if (opts.ifNoneMatch) headers['if-none-match'] = opts.ifNoneMatch;
      const res = await f(url, { headers, ...(fresh ? { cache: 'no-store' as RequestCache } : {}) });
      if (res.status === 304) return { status: 304, etag: etagOf(res) || opts.ifNoneMatch || '' };
      if (!res.ok) {
        const text = await res.text();
        if (isMissing(res.status, text)) return null;
        throw new Error(`Supabase get failed: ${res.status}`);
      }
      return { status: 200, body: await res.text(), etag: etagOf(res) };
    },

    async put(path, body, opts) {
      if (opts.ifMatch !== undefined) throw new Error('Supabase store: ifMatch is not supported (use the public, versioned layout)');
      const { res, text } = await upload(path, body, 'application/json', !opts.createOnly, opts.cacheMaxAge);
      if (res.ok) return { etag: etagOf(res) };
      if (opts.createOnly && isDuplicate(res.status, text)) throw new AlreadyExistsError();
      throw new Error(`Supabase put failed: ${res.status}`);
    },

    async del(paths) {
      for (let i = 0; i < paths.length; i += 1000) {
        const res = await f(`${base}/object/${cfg.bucket}`, {
          method: 'DELETE',
          headers: { ...auth, 'content-type': 'application/json' },
          body: JSON.stringify({ prefixes: paths.slice(i, i + 1000) }),
        });
        if (!res.ok && !isMissing(res.status)) throw new Error(`Supabase delete failed: ${res.status}`);
      }
    },

    async putFile(path, bytes, opts) {
      const { res, text } = await upload(path, new Blob([bytes as BlobPart], { type: opts.contentType }), opts.contentType, false, opts.cacheMaxAge);
      if (res.ok) return { url: publicUrl(path) };
      if (isDuplicate(res.status, text)) return { url: null };
      throw new Error(`Supabase upload failed: ${res.status}`);
    },

    /** Files directly inside the folder `prefix` (photo folders are flat). */
    async list(prefix) {
      const dir = prefix.replace(/\/+$/, '');
      const out: string[] = [];
      for (let offset = 0; ; offset += 1000) {
        const res = await f(`${base}/object/list/${cfg.bucket}`, {
          method: 'POST',
          headers: { ...auth, 'content-type': 'application/json' },
          body: JSON.stringify({ prefix: dir, limit: 1000, offset }),
        });
        if (!res.ok) throw new Error(`Supabase list failed: ${res.status}`);
        const items = (await res.json()) as { name: string; id: string | null }[];
        for (const it of items) if (it.id) out.push(`${dir}/${it.name}`);
        if (items.length < 1000) return out;
      }
    },
  };
}

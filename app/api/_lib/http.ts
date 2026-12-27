/** Response helpers. Every API response is private, never indexed and sends no referrer. */

export const BASE_HEADERS: Record<string, string> = {
  'X-Robots-Tag': 'noindex, nofollow',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'Cache-Control': 'private, no-cache',
};

export function json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...BASE_HEADERS, 'Content-Type': 'application/json; charset=utf-8', ...extra },
  });
}

export function empty(status: number, extra: Record<string, string> = {}): Response {
  return new Response(null, { status, headers: { ...BASE_HEADERS, ...extra } });
}

export const error = (status: number, code: string, message: string, extra: Record<string, string> = {}) =>
  json(status, { error: code, message }, extra);

export const methodNotAllowed = (allow: string) => error(405, 'method-not-allowed', `Use ${allow}.`, { Allow: allow });

/** Reads the tree key from `?key=` (Vercel rewrite) or from the /api/trees/:key path. */
export function keyFrom(req: Request): string | null {
  const url = new URL(req.url);
  const q = url.searchParams.get('key');
  if (q) return q;
  const m = url.pathname.match(/^\/api\/trees\/([^/]+)/);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]);
  } catch {
    return null; // Malformed percent-encoding: treat as no key (404), not a crash.
  }
}

export type Body = { ok: true; value: unknown } | { ok: false; response: Response };

/** Reads a JSON body, refusing anything over `maxBytes`. */
export async function readJson(req: Request, maxBytes: number): Promise<Body> {
  const declared = Number(req.headers.get('content-length') ?? '0');
  if (declared > maxBytes) return { ok: false, response: error(413, 'too-large', `The request is larger than ${maxBytes} bytes.`) };
  const text = await req.text();
  if (Buffer.byteLength(text, 'utf8') > maxBytes) {
    return { ok: false, response: error(413, 'too-large', `The request is larger than ${maxBytes} bytes.`) };
  }
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, response: error(400, 'bad-json', 'The request body is not valid JSON.') };
  }
}

/**
 * Runs work after the response on Vercel (the same request-context hook `@vercel/functions`
 * `waitUntil` uses); elsewhere the promise simply runs on.
 */
export function afterResponse(p: Promise<unknown>) {
  const ctx = (globalThis as Record<symbol, { get?: () => { waitUntil?: (p: Promise<unknown>) => void } } | undefined>)[
    Symbol.for('@vercel/request-context')
  ]?.get?.();
  if (ctx?.waitUntil) ctx.waitUntil(p);
}

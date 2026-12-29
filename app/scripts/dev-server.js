#!/usr/bin/env node
/**
 * Local full-stack server for the Veedu beta: serves dist/ (SPA fallback to index.html) and the
 * /api handlers from api/*.ts, storing trees as files under .data/ (FileTreeStore). Photo files are
 * stored there too and served at /_blob/ (the local stand-in for the public Blob store).
 *
 *   npx expo export --platform web      # build dist/ first
 *   node scripts/dev-server.js --port 8787 [--data .data] [--dist dist]
 *
 * Needs Node 22.18+ (TypeScript type stripping). Env: TREE_KEY_SECRET (a dev default is used
 * when unset), ALLOW_TREE_CREATE (default 1), METRICS_DIR (usage counts; default <data>-private),
 * STATS_SECRET (for GET /api/stats; unset means 401).
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const nodeModule = require('node:module');

const args = process.argv.slice(2);
const arg = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : def;
};
const appRoot = path.resolve(__dirname, '..');
const port = Number(arg('port', process.env.PORT || 8787));
const distDir = path.resolve(appRoot, arg('dist', 'dist'));
const dataDir = path.resolve(appRoot, arg('data', '.data'));

process.env.TREE_STORE = 'files';
process.env.TREE_STORE_DIR = dataDir;
// Usage counts (POST /api/m, GET /api/stats): a private folder beside the tree data, never served.
process.env.METRICS_DIR ||= `${dataDir}-private`;
process.env.TREE_KEY_SECRET ||= 'local-dev-secret-not-for-production';
process.env.ALLOW_TREE_CREATE ??= '1';

if (!process.features.typescript) {
  console.error('This script needs Node 22.18+ with TypeScript type stripping.');
  process.exit(1);
}

// Loading api/*.ts as ES modules from a package with no "type" is expected here; hide that one warning.
const emitWarning = process.emitWarning.bind(process);
process.emitWarning = (warning, ...rest) => {
  const code = typeof rest[0] === 'object' ? rest[0]?.code : rest[1];
  if (code === 'MODULE_TYPELESS_PACKAGE_JSON') return;
  emitWarning(warning, ...rest);
};

// api/*.ts use extensionless relative imports (as Vercel's compiler expects). Map them to .ts.
nodeModule.registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !path.extname(specifier) && context.parentURL?.endsWith('.ts')) {
      try {
        return nextResolve(`${specifier}.ts`, context);
      } catch {
        /* fall through */
      }
    }
    return nextResolve(specifier, context);
  },
});

const SECURITY_HEADERS = {
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.map': 'application/json',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.mjs': 'text/javascript; charset=utf-8',
};

/** Photo files as the public Blob store serves them: immutable names, a long cache, 404 when gone. */
function serveBlob(req, res, pathname) {
  const rel = decodeURIComponent(pathname.slice('/_blob/'.length));
  const file = path.resolve(dataDir, rel);
  if (!rel.startsWith('photos/') || !file.startsWith(dataDir + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain' });
    return res.end('not found');
  }
  res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'public, max-age=2592000' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

const handlers = {};
async function handler(name) {
  handlers[name] ||= await import(pathToFileURL(path.join(appRoot, 'api', `${name}.ts`)).href);
  return handlers[name];
}

/** The same routes as vercel.json rewrites. */
function route(pathname) {
  let m;
  if ((m = pathname.match(/^\/api\/trees\/([^/]+)\/edits\/?$/))) return { file: 'edits', key: m[1] };
  if ((m = pathname.match(/^\/api\/trees\/([^/]+)\/photos\/?$/))) return { file: 'photos', key: m[1] };
  if ((m = pathname.match(/^\/api\/trees\/([^/]+)\/code\/?$/))) return { file: 'tree', key: m[1], op: 'code' };
  if ((m = pathname.match(/^\/api\/trees\/([^/]+)\/starter\/?$/))) return { file: 'tree', key: m[1], op: 'starter' };
  if ((m = pathname.match(/^\/api\/trees\/([^/]+)\/?$/))) return { file: 'tree', key: m[1] };
  if (/^\/api\/trees\/?$/.test(pathname)) return { file: 'create' };
  if ((m = pathname.match(/^\/api\/(create|tree|edits|photos|find|join|m|stats)\/?$/))) return { file: m[1] };
  return null;
}

async function serveApi(req, res, r, url) {
  const mod = await handler(r.file);
  const fn = mod[req.method];
  if (typeof fn !== 'function') {
    res.writeHead(405, { ...SECURITY_HEADERS, 'content-type': 'application/json' });
    return res.end(JSON.stringify({ error: 'method-not-allowed' }));
  }
  if (r.key) url.searchParams.set('key', decodeURIComponent(r.key));
  if (r.op) url.searchParams.set('op', r.op);
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request(url, {
    method: req.method,
    headers: Object.entries(req.headers).flatMap(([k, v]) => (Array.isArray(v) ? v.map((x) => [k, x]) : v == null ? [] : [[k, v]])),
    body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
  });
  const response = await fn(request);
  const headers = { ...SECURITY_HEADERS };
  response.headers.forEach((v, k) => (headers[k.toLowerCase()] = v));
  res.writeHead(response.status, headers);
  res.end(response.body ? Buffer.from(await response.arrayBuffer()) : undefined);
}

function serveStatic(req, res, pathname) {
  const rel = decodeURIComponent(pathname).replace(/^\/+/, '');
  let file = path.resolve(distDir, rel);
  if (file !== distDir && !file.startsWith(distDir + path.sep)) file = distDir;
  if (!rel || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(distDir, 'index.html');
  if (!fs.existsSync(file)) {
    res.writeHead(503, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain' });
    return res.end('dist/ is missing. Run: npx expo export --platform web');
  }
  res.writeHead(200, { ...SECURITY_HEADERS, 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
  if (req.method === 'HEAD') return res.end();
  fs.createReadStream(file).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || `localhost:${port}`}`);
  const started = Date.now();
  try {
    const r = route(url.pathname);
    if (r) await serveApi(req, res, r, url);
    else if (url.pathname.startsWith('/_blob/')) serveBlob(req, res, url.pathname);
    else if (url.pathname.startsWith('/api/')) {
      res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'not-found' }));
    } else serveStatic(req, res, url.pathname);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) res.writeHead(500, { ...SECURITY_HEADERS, 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'internal' }));
  } finally {
    if (url.pathname.startsWith('/api/')) console.log(`${req.method} ${url.pathname} ${res.statusCode} ${Date.now() - started}ms`);
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Veedu dev server on http://localhost:${port}  (dist: ${distDir}, data: ${dataDir})`);
});

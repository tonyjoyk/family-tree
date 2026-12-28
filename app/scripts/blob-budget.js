#!/usr/bin/env node
'use strict';
/**
 * Storage budget check, read only (WAYS-OF-WORKING.md "Free plan budget"). Run before any live smoke run.
 * Prints the family trees, the findable trees against MAX_TREES, photo files and space used against
 * Supabase's free 1 GB.
 *
 *   node scripts/blob-budget.js                # Supabase: SUPABASE_URL, SUPABASE_SERVICE_KEY, TREE_KEY_SECRET
 *   node scripts/blob-budget.js --data .data   # the local dev server's files
 *
 * Never prints keys, codes, names or paths: counts and sizes only.
 */
const fs = require('node:fs');
const path = require('node:path');
const { createHmac } = require('node:crypto');

const FREE_BYTES = 1024 ** 3;
const args = process.argv.slice(2);
const dataArg = args.includes('--data') ? args[args.indexOf('--data') + 1] : null;
const secret = process.env.TREE_KEY_SECRET || (dataArg ? 'local-dev-secret-not-for-production' : '');
const maxTrees = Number.isInteger(Number(process.env.MAX_TREES)) && Number(process.env.MAX_TREES) >= 0 && process.env.MAX_TREES ? Number(process.env.MAX_TREES) : 50;

/** Must match findFolder() in api/_lib/directory.ts. */
const findFolder = (s) => `find/${createHmac('sha256', s).update('find-folder').digest('base64url').slice(0, 22)}`;
/** Must match treeMarkFolder() in api/_lib/directory.ts: one mark per tree, what MAX_TREES counts. */
const markFolder = (s) => `tree-marks/${createHmac('sha256', s).update('tree-marks').digest('base64url').slice(0, 22)}`;
const findIdOf = (name) => name.match(/\.(\d{6})\.([A-Za-z0-9_-]{16})$/)?.[2] ?? null;

/** Every file under `prefix` as {path, size}, from local files. */
function walkLocal(root, prefix) {
  const out = [];
  const dir = path.join(root, prefix);
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = `${prefix}/${e.name}`;
    if (e.isDirectory()) out.push(...walkLocal(root, rel));
    else if (!e.name.endsWith('.tmp')) out.push({ path: rel, size: fs.statSync(path.join(root, rel)).size });
  }
  return out;
}

function supabase() {
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SERVICE_KEY || process.env.SUPERBASE_SERVICE_KEY || '').trim();
  const bucket = (process.env.SUPABASE_BUCKET || 'veedu').trim();
  if (!url || !key) return null;
  const auth = key.startsWith('sb_') ? { apikey: key } : { authorization: `Bearer ${key}`, apikey: key };
  let calls = 0;
  async function walk(prefix) {
    const out = [];
    for (let offset = 0; ; offset += 1000) {
      if (++calls > 5000) throw new Error('too many list calls; stopping');
      const res = await fetch(`${url}/storage/v1/object/list/${bucket}`, {
        method: 'POST',
        headers: { ...auth, 'content-type': 'application/json' },
        body: JSON.stringify({ prefix, limit: 1000, offset }),
      });
      if (!res.ok) throw new Error(`Supabase list failed: ${res.status}`);
      const items = await res.json();
      for (const it of items) {
        const rel = prefix ? `${prefix}/${it.name}` : it.name;
        if (it.id) out.push({ path: rel, size: Number(it.metadata?.size ?? 0) });
        else out.push(...(await walk(rel)));
      }
      if (items.length < 1000) return out;
    }
  }
  return { walk, where: 'Supabase' };
}

const mb = (b) => `${(b / 1024 ** 2).toFixed(1)} MB`;

async function main() {
  const sb = dataArg ? null : supabase();
  if (!sb && !dataArg) {
    console.error('Set SUPABASE_URL and SUPABASE_SERVICE_KEY (and TREE_KEY_SECRET for findable trees), or pass --data <dir>.');
    process.exit(2);
  }
  const walk = sb ? sb.walk : async (prefix) => walkLocal(path.resolve(dataArg), prefix);
  const [trees, photos, find, marks, other] = await Promise.all([
    walk('trees'),
    walk('photos'),
    secret ? walk(findFolder(secret)) : Promise.resolve(null),
    secret ? walk(markFolder(secret)) : Promise.resolve(null),
    Promise.all(['find-ids', 'guard'].map(walk)),
  ]);
  const treeCount = new Set(trees.map((f) => f.path.split('/')[1])).size;
  const findable = find ? new Set(find.map((f) => findIdOf(f.path)).filter(Boolean)).size : null;
  const counted = marks ? marks.length : null;
  const bytes = [...trees, ...photos, ...(find ?? []), ...(marks ?? []), ...other.flat()].reduce((n, f) => n + f.size, 0);
  const lines = [
    `Storage: ${sb ? 'Supabase' : `local files (${dataArg})`}`,
    `Family trees: ${treeCount}`,
    counted === null ? 'Trees counted for MAX_TREES: unknown (TREE_KEY_SECRET not set)' : `Trees counted for MAX_TREES: ${counted} of ${maxTrees}${counted >= maxTrees ? '  FULL: new trees are refused' : counted >= maxTrees * 0.8 ? '  nearly full' : ''}`,
    findable === null ? 'Findable trees: unknown' : `Findable trees: ${findable}`,
    `Photo files: ${photos.length}`,
    `Space used: ${mb(bytes)} of ${mb(FREE_BYTES)} (${((bytes / FREE_BYTES) * 100).toFixed(1)}%)${bytes > FREE_BYTES * 0.8 ? '  STOP: over 80%, no live test runs' : ''}`,
  ];
  console.log(lines.join('\n'));
}

main().catch((err) => {
  console.error(`Budget check failed: ${err.message}`);
  process.exit(1);
});

import { BlobTreeStore } from './blobStore';
import { supabaseBlobApi, supabaseConfigFromEnv } from './supabaseStore';
import { FileTreeStore } from './fileStore';
import { LIMITS } from './limits';
import { MemoryTreeStore } from './memoryStore';
import type { Deps } from './service';
import type { FileStore, TreeStore } from './store';

/**
 * Builds handler dependencies from the environment.
 * TREE_STORE = blob (default) | files | memory. TREE_STORE_DIR for files (default .data).
 * STORE_BACKEND = vercel (default) | supabase: which service the blob store talks to. Supabase needs
 * SUPABASE_URL, SUPABASE_SERVICE_KEY and SUPABASE_BUCKET (default veedu); see supabaseStore.ts.
 * TREE_BLOB_ACCESS = public (default, versioned files) | private (one file, needs a private store).
 * BLOB_PUBLIC_BASE = the public store's address (https://<store>.public.blob.vercel-storage.com), for
 * photo links. Unset on Blob: photos are off (upload answers 503) and nothing else changes.
 * MAX_TREES = findable family trees allowed (default 50, multi-tree-mvp-plan.md section 5).
 * REQUIRE_STARTER=1: a new tree must have a starter (sharing v3, story 11). Off by default.
 */
type Stores = TreeStore & FileStore;
let cached: { store: Stores; kind: string } | null = null;

function storeFromEnv(): Stores {
  const kind = `${process.env.TREE_STORE ?? 'blob'}:${process.env.STORE_BACKEND ?? 'vercel'}`;
  if (cached && cached.kind === kind) return cached.store;
  let store: Stores;
  if (kind.startsWith('files:')) store = new FileTreeStore(process.env.TREE_STORE_DIR ?? '.data');
  else if (kind.startsWith('memory:')) store = new MemoryTreeStore();
  else if (process.env.STORE_BACKEND === 'supabase') {
    const cfg = supabaseConfigFromEnv();
    if (!cfg) throw new Error('STORE_BACKEND=supabase needs SUPABASE_URL and SUPABASE_SERVICE_KEY');
    store = new BlobTreeStore(supabaseBlobApi(cfg), 'public');
  } else store = new BlobTreeStore();
  cached = { store, kind };
  return store;
}

export function maxTreesFromEnv(v: string | undefined): number {
  if (!v?.trim()) return LIMITS.maxTrees;
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 ? n : LIMITS.maxTrees;
}

const log = (msg: string, extra?: Record<string, unknown>) => console.log(JSON.stringify({ msg, ...extra }));

export function depsFromEnv(): Deps {
  return {
    store: storeFromEnv(),
    files: storeFromEnv(),
    secret: process.env.TREE_KEY_SECRET ?? '',
    allowCreate: process.env.ALLOW_TREE_CREATE === '1',
    maxTrees: maxTreesFromEnv(process.env.MAX_TREES),
    requireStarter: process.env.REQUIRE_STARTER === '1',
    log,
  };
}

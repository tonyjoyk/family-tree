import { BlobTreeStore } from './blobStore';
import { FileTreeStore } from './fileStore';
import { MemoryTreeStore } from './memoryStore';
import type { Deps } from './service';
import type { FileStore, TreeStore } from './store';

/**
 * Builds handler dependencies from the environment.
 * TREE_STORE = blob (default) | files | memory. TREE_STORE_DIR for files (default .data).
 * TREE_BLOB_ACCESS = public (default, versioned files) | private (one file, needs a private store).
 * BLOB_PUBLIC_BASE = the public store's address (https://<store>.public.blob.vercel-storage.com), for
 * photo links. Unset on Blob: photos are off (upload answers 503) and nothing else changes.
 */
type Stores = TreeStore & FileStore;
let cached: { store: Stores; kind: string } | null = null;

function storeFromEnv(): Stores {
  const kind = process.env.TREE_STORE ?? 'blob';
  if (cached && cached.kind === kind) return cached.store;
  let store: Stores;
  if (kind === 'files') store = new FileTreeStore(process.env.TREE_STORE_DIR ?? '.data');
  else if (kind === 'memory') store = new MemoryTreeStore();
  else store = new BlobTreeStore();
  cached = { store, kind };
  return store;
}

const log = (msg: string, extra?: Record<string, unknown>) => console.log(JSON.stringify({ msg, ...extra }));

export function depsFromEnv(): Deps {
  return {
    store: storeFromEnv(),
    files: storeFromEnv(),
    secret: process.env.TREE_KEY_SECRET ?? '',
    allowCreate: process.env.ALLOW_TREE_CREATE === '1',
    log,
  };
}

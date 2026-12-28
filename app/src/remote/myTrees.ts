import type { KeyValue } from './RemoteTreeStore';

/**
 * "Your family trees" (multi-tree-mvp-plan.md section 2): the trees opened on this phone, most
 * recent first. On the phone only, no account: a new phone starts empty and the link, or name and
 * code, brings a tree back. Beside LAST_TREE_KEY (the tree `/` reopens), which stays as it is.
 */

export interface MyTree {
  key: string;
  name: string;
  /** ISO time this phone last opened the tree. */
  lastOpened: string;
}

export const MY_TREES_KEY = 'veedu/myTrees';
/** Enough for anyone; the oldest drop off. */
export const MY_TREES_MAX = 20;

type Storage = Pick<KeyValue, 'getItem' | 'setItem'>;

function parse(text: string | null): MyTree[] {
  if (!text) return [];
  try {
    const list = JSON.parse(text) as unknown;
    if (!Array.isArray(list)) return [];
    return list.filter((t): t is MyTree => !!t && typeof t.key === 'string' && !!t.key && typeof t.name === 'string' && typeof t.lastOpened === 'string');
  } catch {
    return [];
  }
}

const sorted = (list: MyTree[]) => [...list].sort((a, b) => b.lastOpened.localeCompare(a.lastOpened));

/** The list, most recently opened first. Empty when nothing is stored or storage is off. */
export async function listMyTrees(storage: Storage): Promise<MyTree[]> {
  try {
    return sorted(parse(await storage.getItem(MY_TREES_KEY)));
  } catch {
    return [];
  }
}

// One change at a time, so two quick notes never lose each other.
let queue: Promise<unknown> = Promise.resolve();
function change(storage: Storage, fn: (list: MyTree[]) => MyTree[]): Promise<MyTree[]> {
  const run = queue.then(async () => {
    const next = sorted(fn(await listMyTrees(storage))).slice(0, MY_TREES_MAX);
    await storage.setItem(MY_TREES_KEY, JSON.stringify(next)).catch(() => undefined);
    return next;
  });
  queue = run.catch(() => undefined);
  return run;
}

/** Opened now: moves to the top (one row per key) with its current name. A blank name keeps the one stored. */
export function noteMyTree(storage: Storage, tree: { key: string; name: string }, now: Date = new Date()): Promise<MyTree[]> {
  return change(storage, (list) => {
    const old = list.find((t) => t.key === tree.key);
    const name = tree.name.trim() || old?.name || '';
    return [{ key: tree.key, name, lastOpened: now.toISOString() }, ...list.filter((t) => t.key !== tree.key)];
  });
}

/** Gone (the server answered 404): the row is removed. */
export function forgetMyTree(storage: Storage, key: string): Promise<MyTree[]> {
  return change(storage, (list) => list.filter((t) => t.key !== key));
}

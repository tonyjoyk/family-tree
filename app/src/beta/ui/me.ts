import { useMemo, useSyncExternalStore } from 'react';

import type { TreeIndex } from '../model/graph';
import { choosable, myFamilies, NO_ME, parseMe, type Me } from '../model/me';
import { safeStore } from './safeStore';

/**
 * "Who you are" on this phone (your-families-step1.md, section 3): one entry per tree, through the
 * same safe store as the folded lines (storage off: this visit only). Never sent to the server.
 */
export const meKey = (tree: string) => `veedu.me.${tree}`;

/** What this phone keeps for the tree; null when nothing is kept. */
export function readMe(tree: string): Me | null {
  return parseMe(safeStore.get(meKey(tree)));
}

/** Screens showing "You" (story E) redraw when who she is changes. */
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

export function writeMe(tree: string, me: Me) {
  safeStore.set(meKey(tree), JSON.stringify(me));
  listeners.forEach((fn) => fn());
}

/** What this phone keeps for the tree, kept current on screen. */
export function useMe(tree: string): Me | null {
  const raw = useSyncExternalStore(
    subscribe,
    () => safeStore.get(meKey(tree)),
    () => null,
  );
  return useMemo(() => parseMe(raw), [raw]);
}

/** Changes some fields, keeping the rest (nothing kept yet: from "not chosen, not asked"). */
export function updateMe(tree: string, patch: Partial<Me>): Me {
  const next = { ...(readMe(tree) ?? NO_ME), ...patch };
  writeMe(tree, next);
  return next;
}

/** She chose who she is ("Which one is you?", the welcome of a named link, "Add yourself"). */
export const chooseMe = (tree: string, id: string): Me => updateMe(tree, { id, asked: true, last: null });

/** "Not now": asked, and nobody chosen. */
export const passMe = (tree: string): Me => updateMe(tree, { id: null, asked: true, last: null });

/** A family page was shown: when it is one of her families, it is the one she looked at last. */
export function noteFamilyVisit(tree: string, index: TreeIndex, treeName: string, familyId: string | null) {
  const me = readMe(tree);
  const p = choosable(index, me?.id);
  if (!me || !p || !familyId || me.last === familyId) return;
  if (myFamilies(index, p, treeName).some((f) => f.id === familyId)) writeMe(tree, { ...me, last: familyId });
}

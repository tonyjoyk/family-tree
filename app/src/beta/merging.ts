import type { RemoteTreeStore } from '@/remote/RemoteTreeStore';

import { undoLink } from './linking';
import { applyEdits } from './model/edits';
import { mergeEdits } from './model/merge';
import type { Person, Snapshot } from './model/types';
import { landOnKept } from './nav';

/**
 * Make two copies of one person one (merge-person, case b, and the Remove sheet's unnamed copy): one
 * save, then the kept person's page with the result line and one Undo (RULES 6.3, 6.8). Undo takes
 * everything back in one step, or nothing when someone changed the family meanwhile ("Couldn't undo.
 * Rosa chechi's family was changed."), as for a link (linking.ts undoLink).
 */
export function mergeWithUndo({
  store,
  view,
  navigation,
  treeKey,
  keep,
  copy,
  text,
}: {
  store: RemoteTreeStore;
  view: Snapshot;
  navigation: { getState?: () => unknown };
  treeKey: string;
  keep: Person;
  copy: Person;
  text: { done: string; undoLabel: string; undone: string };
}) {
  const before = view;
  const edits = mergeEdits(keep.id, copy.id);
  const after = applyEdits(before, edits);
  const batch = store.apply(edits);
  const land = landOnKept(navigation, treeKey, keep.id, copy.id);
  const page = 'page' in land ? land.page : land.claim;
  store.showUndo({ text: text.done, label: text.undoLabel, page, ...(batch ? { batch } : {}) }, () => {
    void undoLink(store, batch, before, after, keep, text.undone);
  });
}

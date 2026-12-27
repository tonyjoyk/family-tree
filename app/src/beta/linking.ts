import type { RemoteTreeStore } from '@/remote/RemoteTreeStore';

import { applyEdits, clearJoinIfShownEdits, linkExisting } from './model/edits';
import { undoEdits } from './model/undo';
import type { Edit, Person, Relation, Snapshot } from './model/types';

/**
 * Linking someone already in the tree, from the find screen (search first): one tap links, the
 * page shows the new row, and the status line names only the two people, with Undo (RULES.md 6.3,
 * 6.8). Undo takes back everything the link did in one step; offline, a save not yet sent is
 * simply withdrawn.
 */

export type LinkOutcome = 'linked' | 'already' | 'refused';

export interface LinkRequest {
  store: RemoteTreeStore;
  view: Snapshot;
  anchor: Person;
  target: Person;
  relation: Relation;
  /** The word in the sentence: "brother", or "brother or sister" when Man or Woman is not set. */
  word: string;
  /** The page the line belongs to (its navigation key); null when landing somewhere else. */
  page: string | null;
}

/** "Linked Jojy as Joy's brother." */
export const linkedText = (target: string, anchor: string, word: string) => `Linked ${target} as ${anchor}'s ${word}.`;

export function linkWithUndo({ store, view, anchor, target, relation, word, page }: LinkRequest): LinkOutcome {
  const r = linkExisting(view, target.id, anchor.id, relation);
  if (r.refused) return 'refused';
  if (!r.edits.length) {
    store.showFlash(`${target.calledName} is already ${anchor.calledName}'s ${word}.`);
    return 'already';
  }
  // Someone "Not linked yet" on a family page leaves that list once the link shows them there (M2).
  const edits: Edit[] = [...r.edits, ...clearJoinIfShownEdits(view, r.edits, target.id)];
  const before = view;
  const after = applyEdits(view, edits);
  const batch = store.apply(edits, 'link');
  const text = linkedText(target.calledName, anchor.calledName, word);
  if (!page) {
    store.showFlash(text, 'ok', { reveal: target.id });
    return 'linked';
  }
  store.showUndo({ text, label: `Undo linking ${target.calledName} as ${anchor.calledName}'s ${word}`, page, reveal: target.id }, () => {
    const done = `Undone. ${target.calledName} is not ${anchor.calledName}'s ${word} now.`;
    // Not sent yet (offline): withdraw it, and nothing ever reaches the server.
    if (batch && store.withdraw(batch)) return store.showFlash(done);
    const now = store.getState().view;
    const inverse = now ? undoEdits(before, after, now) : null;
    if (!inverse) return store.showFlash(`Couldn't undo. ${target.calledName}'s family was changed.`, 'warn');
    if (inverse.length) store.apply(inverse, 'undo');
    store.showFlash(done);
  });
  return 'linked';
}

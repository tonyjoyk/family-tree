import type { RemoteTreeStore } from '@/remote/RemoteTreeStore';

import { applyEdits, clearJoinIfShownEdits, linkExisting } from './model/edits';
import { TreeIndex } from './model/graph';
import { nowParentText, placeholderChildren } from './model/merge';
import { undoEdits, undoOp } from './model/undo';
import type { Edit, Person, Relation, Snapshot } from './model/types';

/**
 * Linking someone already in the tree, from the find screen (search first): one tap links, the
 * page shows the new row, and the status line names only the two people, with Undo (RULES.md 6.3,
 * 6.8). Undo takes back everything the link did in one step; offline, a save never sent is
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
  let text = linkedText(target.calledName, anchor.calledName, word);
  let label = `Undo linking ${target.calledName} as ${anchor.calledName}'s ${word}`;
  let done = `Undone. ${target.calledName} is not ${anchor.calledName}'s ${word} now.`;
  // A "Name not added" father or mother filled for all their children (merge-person frames 9, 10):
  // "Mary Joseph is now mother to Annie and 7 others."
  const merged = edits.find((e) => e.op === 'mergePlaceholder' && e.into === target.id);
  if (merged && merged.op === 'mergePlaceholder') {
    const kids = placeholderChildren(new TreeIndex(view), merged.from, anchor.id);
    if (kids.length) ({ done: text, undoLabel: label, undone: done } = nowParentText(target.calledName, merged.slot === 'fatherId' ? 'father' : 'mother', kids));
  }
  if (!page) {
    store.showFlash(text, 'ok', { reveal: target.id });
    return 'linked';
  }
  store.showUndo({ text, label, page, reveal: target.id, ...(batch ? { batch } : {}) }, () => {
    void undoLink(store, batch, before, after, anchor, done);
  });
  return 'linked';
}

/**
 * Undo of one link (code review M1, minors 6 and 7):
 * - a save on its way is waited for first;
 * - refused by the server: there is nothing to take back (the refusal was already said, and the
 *   line went with it);
 * - never sent (offline): withdrawn, and nothing reaches the server;
 * - sent, or maybe sent (a lost reply): reverse edits, conditional on the server (rule 13), so a
 *   change another phone made meanwhile is never cleared: "Couldn't undo. Jojy's family was changed."
 * Also the Undo of a removed link (model/removeLink.ts): the same steps, the same lines.
 */
export async function undoLink(store: RemoteTreeStore, batch: string | null, before: Snapshot, after: Snapshot, anchor: Person, done: string): Promise<void> {
  const state = batch ? await store.whenSent(batch) : 'saved';
  if (state === 'refused') return;
  if (batch && state === 'waiting' && store.withdraw(batch)) return store.showFlash(done);
  const now = store.getState().view;
  const inverse = now ? undoEdits(before, after, now) : null;
  if (!inverse) return store.showFlash(`Couldn't undo. ${anchor.calledName}'s family was changed.`, 'warn');
  store.apply(undoOp(inverse, anchor.id), 'undo');
  store.showFlash(done);
}

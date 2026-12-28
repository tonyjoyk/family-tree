import { applyEdits, strandedBy } from './edits';
import { TreeIndex } from './graph';
import { birthFamilyId, cap, childWord, otherFamilies, parentWord, spouseWord } from './labels';
import type { Edit, Id, Person, Snapshot } from './types';

/**
 * Remove a wrong link without removing the person (design/wireframes/remove-link/README.md, option
 * A, Tony 28 Dec 2026). The Edit form lists a person's stored links under "Linked to"; each row has
 * a quiet "Remove link" that opens one safe-first sheet. Copy follows design/veedu/UX-COPY.md.
 *
 * - A father or mother is removed from every child who has them, main place or second, in one save
 *   (no "only this child" choice). The children row on a parent's own form does the same.
 * - A "Name not added" parent shows as the brothers and sisters it makes; removing that row clears
 *   only this person's place, so the unnamed parent stays for the others (server rule 11 tidies it
 *   once nobody points at it; with brothers or sisters still on the row, somebody always does).
 * - Wife or husband: unlinkSpouse, on both people (server rule 8). Children keep both parents.
 * Brothers and sisters are never stored: a wrong one goes by removing the parent they share.
 */

type Slot = 'fatherId' | 'motherId';
const SLOTS: Slot[] = ['fatherId', 'motherId'];
const EXTRA: Record<Slot, 'extraFatherIds' | 'extraMotherIds'> = { fatherId: 'extraFatherIds', motherId: 'extraMotherIds' };
const SLOT_WORD: Record<Slot, string> = { fatherId: 'father', motherId: 'mother' };

export type LinkRow =
  /** One of the person's named fathers or mothers. */
  | { kind: 'parent'; parent: Person; slot: Slot }
  /** Brothers and sisters through a "Name not added" father or mother (and through nobody else). */
  | { kind: 'siblings'; via: Person; slot: Slot; siblings: Person[] }
  | { kind: 'spouse'; spouse: Person }
  /** The person's children, one row. */
  | { kind: 'children'; children: Person[] };

/** The places a parent holds for a child: main or second, father or mother. */
function slotsOf(child: Person, parentId: Id): Slot[] {
  return SLOTS.filter((s) => child[s] === parentId || (child[EXTRA[s]] ?? []).includes(parentId));
}

/** True when the two share a father or mother other than `except`. */
function shareOther(index: TreeIndex, a: Person, b: Person, except: Id): boolean {
  const theirs = new Set(index.parents(b).map((p) => p.id));
  return index.parents(a).some((p) => p.id !== except && theirs.has(p.id));
}

/** The "Linked to" rows, in the order fathers, mothers, wife or husband, children. Empty: no section. */
export function linkRows(index: TreeIndex, p: Person): LinkRow[] {
  if (p.isPlaceholder) return [];
  const rows: LinkRow[] = [];
  for (const slot of SLOTS) {
    const main = slot === 'fatherId' ? index.father(p) : index.mother(p);
    for (const parent of [main, ...index.extraParents(p, slot)]) {
      if (!parent) continue;
      if (!parent.isPlaceholder) {
        rows.push({ kind: 'parent', parent, slot });
        continue;
      }
      // An unnamed parent is an open place on the page (RULES.md 5.6); the link shows as brothers and
      // sisters. Those who also share another parent stay brothers and sisters, so they are not listed.
      const siblings = index.children(parent).filter((c) => c.id !== p.id && !c.isPlaceholder && !shareOther(index, p, c, parent.id));
      if (siblings.length) rows.push({ kind: 'siblings', via: parent, slot, siblings });
    }
  }
  for (const spouse of index.spouses(p)) if (!spouse.isPlaceholder) rows.push({ kind: 'spouse', spouse });
  const children = index.children(p).filter((c) => !c.isPlaceholder);
  if (children.length) rows.push({ kind: 'children', children });
  return rows;
}

/** "Wrong brother or sister? …" shows when the person has a brother or sister through a named parent. */
export function hasNamedSiblings(index: TreeIndex, p: Person): boolean {
  const named = new Set(index.parents(p).filter((x) => !x.isPlaceholder).map((x) => x.id));
  return index.siblings(p).some((s) => !s.isPlaceholder && index.parents(s).some((x) => named.has(x.id)));
}

/** "Tony", "Tony and Tina", "Tony, Tina and 3 more" (a row: names first). */
function rowNames(people: Person[]): string {
  const n = people.map((x) => x.calledName);
  if (n.length <= 2) return n.join(' and ');
  return `${n[0]}, ${n[1]} and ${n.length - 2} more`;
}

/** "Tony", "Tony and Tina", "Tony and 4 others" (a sheet or status line: count past two, UX-COPY 8). */
function countNames(people: Person[]): string {
  const n = people.map((x) => x.calledName);
  if (n.length <= 2) return n.join(' and ');
  return `${n[0]} and ${n.length - 1} others`;
}

const siblingWord = (g: Person['gender']) => (g === 'm' ? 'brother' : g === 'f' ? 'sister' : 'brother or sister');
const siblingsWord = (people: Person[]) => (people.every((x) => x.gender === 'm') ? 'brothers' : people.every((x) => x.gender === 'f') ? 'sisters' : 'brothers and sisters');

/** What a row shows: the name first, the relation under it, and what a screen reader hears for "Remove link". */
export function rowText(p: Person, row: LinkRow): { name: string; line: string; label: string } {
  const me = p.calledName;
  switch (row.kind) {
    case 'parent': {
      const w = SLOT_WORD[row.slot];
      return { name: row.parent.calledName, line: cap(w), label: `Remove ${row.parent.calledName} as ${me}'s ${w}` };
    }
    case 'spouse': {
      const w = spouseWord(row.spouse);
      return { name: row.spouse.calledName, line: cap(w), label: `Remove ${row.spouse.calledName} as ${me}'s ${w}` };
    }
    case 'children': {
      const w = childrenParentWord(row.children, p);
      const one = row.children.length === 1 ? row.children[0] : null;
      return {
        name: rowNames(row.children),
        line: one ? cap(childWord(one)) : `Children · ${row.children.length}`,
        label: one ? `Remove ${me} as ${one.calledName}'s ${w}` : `Remove ${me} as ${w} of ${rowNames(row.children)}`,
      };
    }
    case 'siblings': {
      const one = row.siblings.length === 1 ? row.siblings[0] : null;
      const tail = `${SLOT_WORD[row.slot]}'s name not added`;
      const mine = siblingWord(p.gender);
      return {
        name: rowNames(row.siblings),
        line: `${cap(one ? siblingWord(one.gender) : siblingsWord(row.siblings))} · ${tail}`,
        label: one ? `Remove ${me} as ${one.calledName}'s ${mine}` : `Remove ${me} as ${mine} of ${rowNames(row.siblings)}`,
      };
    }
  }
}

/** "father" when the parent is in every child's father place, "mother" in every mother place, else by Man or Woman. */
function childrenParentWord(children: Person[], parent: Person): string {
  const all = children.flatMap((c) => slotsOf(c, parent.id));
  if (all.length && all.every((s) => s === 'fatherId')) return 'father';
  if (all.length && all.every((s) => s === 'motherId')) return 'mother';
  return parentWord(parent);
}

/** One removal, as the sheet describes it. */
export type Removal =
  | { kind: 'parent'; parent: Person; children: Person[] }
  | { kind: 'spouse'; person: Person; spouse: Person }
  | { kind: 'siblings'; person: Person; via: Person; siblings: Person[] };

/**
 * What a row removes. A parent is removed from every child who has them (from a child's form that
 * child is named first, then the others elder first); the children row is the same removal.
 */
export function removalFor(index: TreeIndex, p: Person, row: LinkRow): Removal {
  switch (row.kind) {
    case 'parent': {
      const kids = index.children(row.parent).filter((c) => !c.isPlaceholder);
      return { kind: 'parent', parent: row.parent, children: [p, ...kids.filter((c) => c.id !== p.id)] };
    }
    case 'children':
      return { kind: 'parent', parent: p, children: row.children };
    case 'spouse':
      return { kind: 'spouse', person: p, spouse: row.spouse };
    case 'siblings':
      return { kind: 'siblings', person: p, via: row.via, siblings: row.siblings };
  }
}

/**
 * Clear `parentId` from `child`'s places. The main place with `unsetParent`, which the server refuses
 * when the place holds someone else by then (another phone replaced him), and with `unnamed`, when
 * that "Name not added" parent has been named meanwhile: a phone that is behind never clears a
 * parent it has not seen (code review, remove-link). A second place with unlinkParent (rule 12),
 * which quietly does nothing when he is not there any more.
 */
function clearParent(child: Person, parentId: Id, unnamed = false): Edit[] {
  const out: Edit[] = [];
  for (const slot of SLOTS) {
    if (child[slot] === parentId) out.push({ op: 'unsetParent', id: child.id, slot, ifParentId: parentId, ...(unnamed ? { ifUnnamed: true as const } : {}) });
    if ((child[EXTRA[slot]] ?? []).includes(parentId)) out.push({ op: 'unlinkParent', id: child.id, parentId, slot });
  }
  return out;
}

/**
 * The edits for one removal, sent in one store.apply (one save, one Undo). Read from the tree as it
 * is now, so a child added to the parent since the sheet opened goes too. Someone with no family of
 * their own who would then be on no family page at all (Rosamma, added as Tony's wife, no longer
 * his wife) stays on the page they leave, under "Not linked yet", so nobody vanishes from every page.
 * Anyone else just drops off the page (Tony, born a Kokkad, is not kept on Rosamma's family's page).
 */
export function removeLinkEdits(snapshot: Pick<Snapshot, 'people' | 'families'>, removal: Removal): Edit[] {
  const index = new TreeIndex(snapshot);
  const edits: Edit[] = [];
  const touched: Person[] = [];
  if (removal.kind === 'parent') {
    const parent = index.get(removal.parent.id);
    if (!parent) return [];
    for (const c of index.children(parent)) edits.push(...clearParent(c, parent.id));
    touched.push(parent, ...index.children(parent));
  } else if (removal.kind === 'spouse') {
    const a = index.get(removal.person.id);
    const b = index.get(removal.spouse.id);
    if (!a || !b || (!a.spouseIds.includes(b.id) && !b.spouseIds.includes(a.id))) return [];
    edits.push({ op: 'unlinkSpouse', id: a.id, spouseId: b.id });
    touched.push(a, b);
  } else {
    const me = index.get(removal.person.id);
    if (!me) return [];
    edits.push(...clearParent(me, removal.via.id, true));
    touched.push(me);
  }
  if (!edits.length) return [];
  const after = new TreeIndex(applyEdits({ ...snapshot, tree: { key: '', name: '', createdAt: '' }, version: 0 }, edits));
  const keep: Edit[] = strandedBy(snapshot, edits, touched)
    .filter((s) => !birthFamilyId(index, s.person) && otherFamilies(after, after.get(s.person.id)!).linked.length === 0)
    .map((s) => ({ op: 'putPerson', person: { id: s.person.id, joinedFamilyId: s.familyId } }));
  return [...edits, ...keep];
}

export interface RemovalCopy {
  title: string;
  body: string;
  /** Black, first. */
  keep: string;
  /** Red, last. */
  remove: string;
  /** The result line, with Undo. */
  done: string;
  /** What a screen reader hears for Undo. */
  undoLabel: string;
  /** After Undo. */
  undone: string;
}

const NO_ONE = 'No one is deleted.';
const willBe = (g: Person['gender']) => (g === 'm' ? "He'll" : g === 'f' ? "She'll" : "They'll");

/** The sheet, the result line and the Undo lines (design/wireframes/remove-link/README.md, "Sheet copy"). */
export function removalCopy(r: Removal): RemovalCopy {
  if (r.kind === 'spouse') {
    const s = r.spouse.calledName;
    const w = spouseWord(r.spouse);
    const rel = `${r.person.calledName}'s ${w}`;
    return { title: `Remove ${s} as ${rel}?`, body: NO_ONE, keep: `Keep ${s}`, remove: `Remove as ${w}`, done: `${s} is no longer ${rel}.`, undoLabel: `Undo removing ${s} as ${rel}`, undone: `Undone. ${s} is ${rel} again.` };
  }
  // A parent removed from their children, or a person removed as brother or sister.
  const [who, w, people, keep, gender] =
    r.kind === 'parent'
      ? [r.parent.calledName, childrenParentWord(r.children, r.parent), r.children, `Keep ${r.parent.calledName}`, r.parent.gender]
      : [r.person.calledName, siblingWord(r.person.gender), r.siblings, '', r.person.gender];
  const keepLabel = keep || `Keep as ${w}`;
  const pronoun = w === 'father' ? "He'll" : w === 'mother' ? "She'll" : willBe(gender);
  if (people.length === 1) {
    const rel = `${people[0].calledName}'s ${w}`;
    return { title: `Remove ${who} as ${rel}?`, body: NO_ONE, keep: keepLabel, remove: `Remove as ${w}`, done: `${who} is no longer ${rel}.`, undoLabel: `Undo removing ${who} as ${rel}`, undone: `Undone. ${who} is ${rel} again.` };
  }
  const list = countNames(people);
  // A father is "father to Tony and 4 others"; a brother is "a brother to Ouseph and 2 others".
  const rel = r.kind === 'parent' ? `${w} to ${list}` : `a ${w} to ${list}`;
  return {
    title: `Remove ${who} as ${w}?`,
    body: r.kind === 'parent' ? `${pronoun} be removed from ${list}. ${NO_ONE}` : `${pronoun} no longer be ${rel}. ${NO_ONE}`,
    keep: keepLabel,
    remove: `Remove as ${w}`,
    done: `${who} is no longer ${rel}.`,
    undoLabel: `Undo removing ${who} as ${rel}`,
    undone: `Undone. ${who} is ${rel} again.`,
  };
}

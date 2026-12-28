import { compareElder } from './dates';
import { applyEditsResult } from './edits';
import { normalizeName } from './duplicates';
import type { TreeIndex } from './graph';
import { childWord, familyNameOf, headerRelationLine, nameInLabel, parentWord, spouseWord } from './labels';
import { sameNameSpelling, withinOneLetter } from './names';
import { lineageWord } from './suggest';
import type { Edit, Id, Person, Snapshot } from './types';

/**
 * "Same person as…": make two copies of one person into one (design/wireframes/merge-person,
 * README round 2, with the UX audit's final copy). The page you are on is kept (option A); from the
 * Remove sheet, the one being removed is the copy.
 *
 * - Case (a), a "Name not added" husband or wife who is the other parent of children on the page:
 *   shown as a row, and "Add the name" offers the one likely named person ("Already in the tree?").
 *   It reuses the "Name not added" fill (setParent / mergePlaceholder): no confirm, one Undo.
 * - Case (b), two named copies: the server's mergePerson { keep, copy } (rule 14), after a confirm.
 * Who would be refused is asked of the server's own merge (applyEdits), so the phone never offers
 * what the server refuses.
 */

type Snap = Pick<Snapshot, 'people' | 'families'>;
const asSnapshot = (s: Snap): Snapshot => ({ ...s, tree: { key: '', name: '', createdAt: '' }, version: 0 });

/** The one save that makes `copy` part of `keep` (server rule 14). */
export function mergeEdits(keepId: Id, copyId: Id): Edit[] {
  return [{ op: 'mergePerson', keep: keepId, copy: copyId }];
}

/** Why two people can't be one person: the refused sheet's body and its second button. */
export interface MergeProblem {
  kind: 'loop' | 'fathers' | 'mothers' | 'gender' | 'other';
  /** The body, one line: "Lucy Paul is Rosa chechi's mother." */
  sentence: string;
}

/**
 * Null when `copy` can be made part of `keep`; else why not, in plain words (README "Refused").
 * Runs the server's own merge, so it says no exactly when the server would.
 */
export function mergeProblem(snapshot: Snap, index: TreeIndex, keepId: Id, copyId: Id): MergeProblem | null {
  const keep = index.get(keepId);
  const copy = index.get(copyId);
  if (!keep || !copy || keep.id === copy.id) return { kind: 'other', sentence: 'They are the same person already.' };
  // The quick answer first: the whole merge is run only when Man or Woman doesn't already say no (review 11).
  if (keep.gender && copy.gender && keep.gender !== copy.gender) return { kind: 'gender', sentence: 'One is a man and one is a woman.' };
  const r = applyEditsResult(asSnapshot(snapshot), mergeEdits(keepId, copyId));
  const why = r.rejected[0]?.reason;
  if (!why) return null;
  const c = nameInLabel(copy);
  const k = nameInLabel(keep);
  if (/different fathers/.test(why)) return { kind: 'fathers', sentence: 'They have different fathers.' };
  if (/different mothers/.test(why)) return { kind: 'mothers', sentence: 'They have different mothers.' };
  if (/man and one is a woman/.test(why)) return { kind: 'gender', sentence: 'One is a man and one is a woman.' };
  if (/father and one is a mother/.test(why)) return { kind: 'gender', sentence: 'One is a father and one is a mother.' };
  if (/husband and wife/.test(why)) return { kind: 'loop', sentence: `${cap(c)} is ${k}'s ${spouseWord(copy)}.` };
  const kin = lineageWord(index, keep, copy);
  if (kin) return { kind: 'loop', sentence: `${cap(c)} is ${k}'s ${kin}.` };
  if (/loop/.test(why)) return { kind: 'loop', sentence: 'It would make someone their own ancestor.' };
  if (/brother or sister/.test(why)) return { kind: 'other', sentence: 'It would make a brother and sister husband and wife.' };
  if (/husband or wife/.test(why)) return { kind: 'other', sentence: "It would make someone's husband or wife their father or mother." };
  if (/a woman cannot be a father|a man cannot be a mother/.test(why)) return { kind: 'gender', sentence: 'One is a father and one is a mother.' };
  if (/no name/.test(why)) return { kind: 'other', sentence: `${cap(k)} has no name yet.` };
  if (/removed|no such person/.test(why)) return { kind: 'other', sentence: 'One of them is no longer in the tree.' };
  return { kind: 'other', sentence: 'Their families in the tree do not match.' };
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** The words of a name, lower case, with no spaces or dots. */
const words = (s: string | null | undefined) =>
  (s ?? '')
    .toLowerCase()
    .split(/[\s.]+/)
    .filter((w) => w.length > 0);

/** Close enough to be one name: the same, one letter off, or an elder's other spelling (names.ts). */
function close(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (Math.min(a.length, b.length) <= 2) return a === b;
  return a === b || withinOneLetter(a, b) || sameNameSpelling(a, b);
}

/**
 * How likely `p` is another copy of someone called `names`: 0 the same name, 1 the same first name
 * ("Rosa chechi" and "Rosa"), 2 a close spelling of it ("Rosy"), or null.
 */
function nameScore(names: (string | null | undefined)[], p: Person): number | null {
  const mine = names.map(normalizeName).filter(Boolean);
  const theirs = [p.calledName, p.legalName].map(normalizeName).filter(Boolean);
  if (mine.some((m) => theirs.includes(m))) return 0;
  const firsts = (list: (string | null | undefined)[]) => list.map((n) => words(n)[0]).filter((w): w is string => !!w);
  const a = firsts(names);
  const b = firsts([p.calledName, p.legalName]);
  if (a.some((x) => b.includes(x))) return 1;
  if (a.some((x) => b.some((y) => close(x, y)))) return 2;
  return null;
}

/**
 * The pick screen's guesses, "Is it one of these?" (frame 3): people with the same or a close
 * name, at most three, never someone who would be refused (README rule 9). `keepIsPicked`: from the
 * Remove sheet the person shown is the copy and the one picked is kept.
 */
export function mergeGuesses(snapshot: Snap, index: TreeIndex, personId: Id, keepIsPicked = false, max = 3): Person[] {
  const p = index.get(personId);
  if (!p) return [];
  const names = [p.calledName, p.legalName];
  const scored: { q: Person; score: number }[] = [];
  for (const q of index.people) {
    if (q.id === p.id || q.isPlaceholder || !q.calledName.trim()) continue;
    if (p.gender && q.gender && p.gender !== q.gender) continue;
    const score = nameScore(names, q);
    if (score != null) scored.push({ q, score });
  }
  scored.sort((x, y) => x.score - y.score || compareElder(x.q, y.q) || x.q.calledName.localeCompare(y.q.calledName));
  const out: Person[] = [];
  for (const { q } of scored) {
    if (out.length >= max) break;
    const problem = keepIsPicked ? mergeProblem(snapshot, index, q.id, p.id) : mergeProblem(snapshot, index, p.id, q.id);
    if (!problem) out.push(q);
  }
  return out;
}

/** "Paul Parambil's daughter", "Thomas Gomez's wife": who someone is, in one line, no tags (M2). */
export function whoLine(index: TreeIndex, p: Person): string {
  return headerRelationLine(index, p) ?? familyNameOf(index, p) ?? 'Not linked yet';
}

/** "husband and 3 children", "father, wife and son": what moves from the copy (only what the kept one does not have). */
function moving(index: TreeIndex, keep: Person, copy: Person): string {
  const parts: string[] = [];
  // A father or mother moves only into an empty (or "Name not added") place.
  const open = (x: Person | undefined) => !x || x.isPlaceholder;
  const f = index.father(copy);
  const m = index.mother(copy);
  const pf = f && !f.isPlaceholder && open(index.father(keep)) ? 'father' : null;
  const pm = m && !m.isPlaceholder && open(index.mother(keep)) ? 'mother' : null;
  if (pf && pm) parts.push('father and mother');
  else if (pf || pm) parts.push((pf ?? pm)!);
  const spouses = index.spouses(copy).filter((s) => !s.isPlaceholder && s.id !== keep.id && !index.spouses(keep).some((x) => x.id === s.id));
  if (spouses.length === 1) parts.push(spouseWord(spouses[0]));
  else if (spouses.length > 1) parts.push(`${spouses.length} ${spouses.every((s) => s.gender === 'f') ? 'wives' : spouses.every((s) => s.gender === 'm') ? 'husbands' : 'husbands and wives'}`);
  const kids = index.children(copy).filter((c) => !c.isPlaceholder && !index.children(keep).some((x) => x.id === c.id));
  if (kids.length === 1) parts.push(childWord(kids[0]));
  else if (kids.length > 1) parts.push(`${kids.length} children`);
  if (parts.length <= 1) return parts[0] ?? '';
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** Everything the confirm sheet and the status lines say (README "Final copy"). */
export interface MergeCopy {
  title: string;
  rows: { person: Person; line: string }[];
  body: string;
  keep: string;
  keepLabel: string;
  merge: string;
  mergeLabel: string;
  done: string;
  undoLabel: string;
  undone: string;
}

export function mergeCopy(index: TreeIndex, keep: Person, copy: Person): MergeCopy {
  const k = nameInLabel(keep);
  const c = nameInLabel(copy);
  const what = moving(index, keep, copy);
  const plural = /\band\b|\d|wives|husbands/.test(what);
  return {
    title: `Make ${k} and ${c} one person?`,
    rows: [
      { person: keep, line: whoLine(index, keep) },
      { person: copy, line: whoLine(index, copy) },
    ],
    // Both have a photo: the kept one's stays and the copy's goes with the copy (code review 5).
    body:
      (what ? `${cap(c)}'s ${what} ${plural ? 'move' : 'moves'} to ${k}.` : `${cap(k)}'s details are kept.`) +
      (keep.photo && copy.photo ? ` ${cap(c)}'s photo is not kept.` : ''),
    keep: 'Keep both',
    keepLabel: `Keep ${k} and ${c} as two people`,
    merge: 'Make one person',
    mergeLabel: `Make one person: keep ${k}, remove ${c}`,
    done: `${cap(k)} and ${c} are one person now.`,
    undoLabel: `Undo making ${k} and ${c} one person`,
    undone: `Undone. ${cap(k)} and ${c} are two people again.`,
  };
}

/** The refused sheet (frames 12 and 13): title, body and the second outlined button. */
export function refusedCopy(picked: Person, other: Person, problem: MergeProblem): { title: string; body: string; second: string; opens: 'page' | 'edit' | null } {
  const p = nameInLabel(picked);
  const second = problem.kind === 'loop' ? `Open ${p}'s page` : problem.kind === 'other' ? '' : `Edit ${p}'s details`;
  return {
    title: `${cap(p)} and ${nameInLabel(other)} can't be one person`,
    body: problem.sentence,
    second,
    opens: problem.kind === 'loop' ? 'page' : problem.kind === 'other' ? null : 'edit',
  };
}

// ---------------------------------------------------------------- Case (a): "Name not added"

/** "Annie", "Annie and Ben", "Annie and 7 others" (UX-COPY 8). */
export function countNames(people: Person[]): string {
  const n = people.map((x) => x.calledName.trim() || 'someone');
  if (n.length <= 2) return n.join(' and ');
  return `${n[0]} and ${n.length - 1} others`;
}

/** Which place a parent holds for their children: 'fatherId' when every one has them as father. */
function slotOf(kids: Person[], parentId: Id): 'fatherId' | 'motherId' {
  return kids.every((c) => c.fatherId === parentId || (c.extraFatherIds ?? []).includes(parentId)) ? 'fatherId' : 'motherId';
}

/**
 * The "Name not added" husbands or wives to show on `p`'s page (RULES 5.6 exception, frame 2): an
 * unnamed person who is the other parent of `p`'s children. Their line: "Mother of Annie and 7
 * others" ("Annie's mother" for one child). They do not count toward the group header.
 */
export function unnamedPartners(index: TreeIndex, p: Person): { person: Person; children: Person[]; line: string }[] {
  const out: { person: Person; children: Person[]; line: string }[] = [];
  const kids = index.children(p).filter((c) => !c.isPlaceholder);
  const seen = new Set<Id>();
  for (const c of kids) {
    for (const other of index.parents(c)) {
      if (other.id === p.id || seen.has(other.id) || !other.isPlaceholder) continue;
      seen.add(other.id);
      const theirs = index.children(other).filter((x) => !x.isPlaceholder && kids.some((k) => k.id === x.id));
      const word = slotOf(theirs, other.id) === 'fatherId' ? 'father' : 'mother';
      const line = theirs.length === 1 ? `${theirs[0].calledName}'s ${word}` : `${cap(word)} of ${countNames(theirs)}`;
      out.push({ person: other, children: theirs, line });
    }
  }
  return out;
}

/**
 * The one likely named person a "Name not added" (or unnamed) father, mother, husband or wife is
 * (README rule 3, frame 8): the named husband or wife of the other parent of their children, or of
 * their own husband or wife, with the same Man or Woman, who would not be refused. Exactly one, or
 * null. `child` is the eldest child the link is made from; `relation` the place it fills.
 */
export function likelyNamed(snapshot: Snap, index: TreeIndex, unnamedId: Id): { person: Person; child: Person | null; slot: 'fatherId' | 'motherId' | null } | null {
  const u = index.get(unnamedId);
  if (!u) return null;
  const kids = index.children(u).filter((c) => !c.isPlaceholder);
  const slot = kids.length ? slotOf(kids, u.id) : null;
  const want = slot === 'fatherId' ? 'm' : slot === 'motherId' ? 'f' : u.gender;
  const partners = new Set<Id>();
  for (const c of kids) for (const o of index.parents(c)) if (o.id !== u.id && !o.isPlaceholder) partners.add(o.id);
  for (const s of index.spouses(u)) if (!s.isPlaceholder) partners.add(s.id);
  const found = new Map<Id, Person>();
  for (const id of partners) {
    for (const s of index.spouses(index.get(id)!)) {
      if (s.id === u.id || s.isPlaceholder || !s.calledName.trim()) continue;
      if (want && s.gender && s.gender !== want) continue;
      if (kids.some((k) => k.id === s.id)) continue;
      found.set(s.id, s);
    }
  }
  const ok = [...found.values()].filter((s) => !mergeProblem(snapshot, index, s.id, u.id));
  if (ok.length !== 1) return null;
  return { person: ok[0], child: kids.length ? index.sortElder(kids)[0] : null, slot };
}

/**
 * The result line when a named person fills an unnamed father's or mother's place for all their
 * children (frames 9 and 10): "Mary Joseph is now mother to Annie and 7 others." / one child:
 * "Mary Joseph is now Annie's mother." `first` is named first (the page it was done from).
 */
export function nowParentText(name: string, word: string, kids: Person[]): { done: string; undoLabel: string; undone: string } {
  if (kids.length === 1) {
    const rel = `${kids[0].calledName}'s ${word}`;
    return { done: `${name} is now ${rel}.`, undoLabel: `Undo making ${name} ${rel}`, undone: `Undone. ${name} is not ${rel} now.` };
  }
  const rel = `${word} to ${countNames(kids)}`;
  return { done: `${name} is now ${rel}.`, undoLabel: `Undo making ${name} ${rel}`, undone: `Undone. ${name} is not ${rel} now.` };
}

/** The children a "Name not added" parent has in `slot`, `first` first, then elder first. */
export function placeholderChildren(index: TreeIndex, placeholderId: Id, first?: Id): Person[] {
  const ph = index.get(placeholderId);
  if (!ph) return [];
  const kids = index.children(ph).filter((c) => !c.isPlaceholder);
  const lead = kids.filter((c) => c.id === first);
  return [...lead, ...kids.filter((c) => c.id !== first)];
}

// ---------------------------------------------------------------- The Remove sheet's safe path (M1)

export type RemoveOffer =
  /** One guess: "Same person as Rosa chechi"; opens the confirm sheet with the guess kept. */
  | { kind: 'one'; keep: Person; label: string }
  /** Two or three guesses: "Same person as someone else"; opens the pick screen. */
  | { kind: 'several'; label: string }
  /** An unnamed father, mother, husband or wife with one likely person: "She is Mary Joseph"; acts at once. */
  | { kind: 'unnamed'; keep: Person; label: string };

/** The outlined button the Remove sheet shows first, or null (README rule 4, frames 14 to 16). */
export function removeOffer(snapshot: Snap, index: TreeIndex, personId: Id): RemoveOffer | null {
  const p = index.get(personId);
  if (!p) return null;
  if (!p.calledName.trim() || p.isPlaceholder) {
    const likely = likelyNamed(snapshot, index, p.id);
    if (!likely) return null;
    const he = likely.person.gender === 'm' || (likely.person.gender == null && p.gender === 'm');
    return { kind: 'unnamed', keep: likely.person, label: `${he ? 'He' : 'She'} is ${likely.person.calledName}` };
  }
  const guesses = mergeGuesses(snapshot, index, p.id, true);
  if (guesses.length === 1) return { kind: 'one', keep: guesses[0], label: `Same person as ${guesses[0].calledName}` };
  if (guesses.length > 1) return { kind: 'several', label: 'Same person as someone else' };
  return null;
}

/** "Mother" or "father" for the result line of an unnamed copy, from the places it held. */
export function placeWord(index: TreeIndex, p: Person): string {
  const kids = index.children(p);
  return kids.length ? (slotOf(kids, p.id) === 'fatherId' ? 'father' : 'mother') : parentWord(p);
}

import { ageText, compareElder, elderKey } from './dates';
import type { TreeIndex } from './graph';
import type { Id, Person } from './types';

/**
 * Lines relative to a named person ("Joy's son", "Mini's husband").
 * Never "you": the beta has no viewer.
 */

export const NAME_NOT_ADDED = 'Name not added';
/** Our fixed words for someone whose birth family is not known (RULES.md 6.5). */
export const NO_FAMILY_YET = 'No family yet';

export function displayName(p: Person): string {
  return p.isPlaceholder || !p.calledName.trim() ? NAME_NOT_ADDED : p.calledName;
}

export function childWord(p: Pick<Person, 'gender'>): string {
  return p.gender === 'm' ? 'son' : p.gender === 'f' ? 'daughter' : 'child';
}

export function parentWord(p: Pick<Person, 'gender'>): string {
  return p.gender === 'm' ? 'father' : p.gender === 'f' ? 'mother' : 'parent';
}

export function spouseWord(p: Pick<Person, 'gender'>): string {
  return p.gender === 'm' ? 'husband' : p.gender === 'f' ? 'wife' : 'husband or wife';
}

export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** "Kokkad family". A name typed as "Kokkad family" is not doubled. */
export function familyLabel(name: string): string {
  const n = name.trim();
  return /\bfamily$/i.test(n) ? n : `${n} family`;
}

/** Strip a trailing "family" so "Kokkad family" is stored as "Kokkad". */
export function cleanFamilyName(name: string): string {
  return name.trim().replace(/\s+family$/i, '').replace(/\s+/g, ' ');
}

/** The family a person was born in, if it still exists. */
export function birthFamilyId(index: TreeIndex, p: Person): Id | null {
  return p.familyId && index.family(p.familyId) ? p.familyId : null;
}

export function familyNameOf(index: TreeIndex, p: Person): string | null {
  const f = index.family(birthFamilyId(index, p));
  return f ? familyLabel(f.name) : null;
}

/**
 * The families a person is on besides their birth family (beta-married-in-flow.md):
 * `linked` by rule 2 (a husband or wife born there) or rule 3 (a child born there), and
 * `notLinked` by rule 4 (added from that family, nothing else ties them to it yet).
 * familyPage.pagePeople places people by the same rules, seen from the family's side.
 */
export function otherFamilies(index: TreeIndex, p: Person): { linked: Id[]; notLinked: Id | null } {
  const own = birthFamilyId(index, p);
  const linked: Id[] = [];
  if (p.isPlaceholder) return { linked, notLinked: null };
  const push = (f: Id | null) => {
    if (f && f !== own && !linked.includes(f)) linked.push(f);
  };
  for (const s of index.spouses(p)) if (!s.isPlaceholder) push(birthFamilyId(index, s));
  for (const c of index.children(p)) if (!c.isPlaceholder) push(birthFamilyId(index, c));
  if (childByJoin(index, p)) push(p.joinedFamilyId!);
  const j = p.joinedFamilyId;
  const notLinked = j && j !== own && index.family(j) && !linked.includes(j) ? j : null;
  return { linked, notLinked };
}

/**
 * Someone with no birth family yet, added from family F's page (`joinedFamilyId`), whose father
 * or mother was born in F: they are that parent's child on F's page, a normal card, not "Not
 * linked yet" (S4b "She is someone's daughter" for a person whose family is "Not sure yet").
 * A person with a birth family of their own shows only as a name in the parent's Children row.
 */
export function childByJoin(index: TreeIndex, p: Person): boolean {
  const j = p.joinedFamilyId;
  if (p.isPlaceholder || !j || !index.family(j) || birthFamilyId(index, p) !== null) return false;
  return index.parents(p).some((q) => !q.isPlaceholder && birthFamilyId(index, q) === j);
}

/**
 * True when `p` shows on family F's page without `joinedFamilyId`: born there, a husband, wife
 * or child born there (rules 1 to 3), or a name in a Children row (a birth family of their own
 * and a father or mother born in F). Only then may a link clear `joinedFamilyId`.
 */
export function showsWithoutJoin(index: TreeIndex, p: Person, familyId: Id): boolean {
  const own = birthFamilyId(index, p);
  if (own === familyId) return true;
  const bornHere = (q: Person) => !q.isPlaceholder && birthFamilyId(index, q) === familyId;
  if (index.spouses(p).some(bornHere) || index.children(p).some(bornHere)) return true;
  return own !== null && index.parents(p).some(bornHere);
}

/** "Mathew's son": the father's name first, else the mother's. Placeholders are skipped. */
export function parentLine(index: TreeIndex, p: Person): string | null {
  const parent = [index.father(p), index.mother(p)].find((x) => x && !x.isPlaceholder);
  return parent ? `${parent.calledName}'s ${childWord(p)}` : null;
}

/** "Joy's wife" for the first husband or wife who is a real person. */
export function spouseLine(index: TreeIndex, p: Person, partner?: Person): string | null {
  const s = partner ?? index.spouses(p).find((x) => !x.isPlaceholder);
  return s ? `${s.calledName}'s ${spouseWord(p)}` : null;
}

export const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

/**
 * Line 2 of a person card on a family page (S2).
 * - Married in: "Joy's wife · from the Chiramel family"; with no birth
 *   family "Mathew's wife · about 84". By age: "Joy's wife · age 58".
 * - Has a parent: "Mathew's son · age 62".
 * - Neither: "Kokkad family · age 90".
 */
export function familyCardLine(index: TreeIndex, p: Person, pageFamilyId: Id | null, today: Date, partner?: Person, byAge = false): string {
  const own = birthFamilyId(index, p);
  const age = ageText(p, today);
  if (partner && own !== pageFamilyId) {
    if (byAge || !own) return join(spouseLine(index, p, partner), age);
    return join(spouseLine(index, p, partner), `from the ${familyLabel(index.family(own)!.name)}`);
  }
  const parent = parentLine(index, p);
  if (parent) return join(parent, age);
  const fam = familyNameOf(index, p);
  if (fam) return join(fam, age);
  return join(spouseLine(index, p) ?? NO_FAMILY_YET, age);
}

/**
 * Search and Dates: "Joy's son · Kokkad family".
 * Married in: "Joy's wife · from the Chempakamattom family".
 * Not linked yet: "Chempakamattom family · also in the Kokkad family".
 */
export function searchLine(index: TreeIndex, p: Person): string {
  const own = familyNameOf(index, p);
  const ownId = birthFamilyId(index, p);
  const { notLinked } = otherFamilies(index, p);
  if (notLinked) return join(own ?? NO_FAMILY_YET, `also in the ${familyLabel(index.family(notLinked)!.name)}`);
  const parent = parentLine(index, p);
  if (parent) return join(parent, own ?? NO_FAMILY_YET);
  const spouse = index.spouses(p).find((x) => !x.isPlaceholder);
  if (spouse) {
    const theirs = birthFamilyId(index, spouse);
    const from = own && theirs && theirs !== ownId;
    return join(spouseLine(index, p, spouse), from ? `from the ${own}` : (own ?? NO_FAMILY_YET));
  }
  // A mother or father of someone in another family, with no husband or wife link (rule 3).
  const child = own ? index.children(p).find((c) => !c.isPlaceholder && birthFamilyId(index, c) && birthFamilyId(index, c) !== ownId) : undefined;
  if (child) return join(`${child.calledName}'s ${parentWord(p)}`, `from the ${own}`);
  return own ?? NO_FAMILY_YET;
}

/** Header line on S3 under the name: "Mathew's son", else "Mini's husband". */
export function headerRelationLine(index: TreeIndex, p: Person): string | null {
  return parentLine(index, p) ?? spouseLine(index, p);
}

export type RelativeKind = 'parent' | 'spouse' | 'child' | 'sibling';

/**
 * The role line of a relative, relative to the person on screen (S3):
 * "Father", "Wife · from the Chiramel family", "Son · age 30",
 * "Elder brother", "Younger sister", "Brother" when an age is unknown.
 */
export function roleLine(index: TreeIndex, anchor: Person, rel: Person, kind: RelativeKind, today: Date): string {
  if (rel.isPlaceholder) {
    const word = kind === 'parent' ? (anchor.fatherId === rel.id ? 'Father' : 'Mother') : cap(kind);
    return `${word} · ${NAME_NOT_ADDED}`;
  }
  switch (kind) {
    case 'parent':
      return join(anchor.fatherId === rel.id ? 'Father' : 'Mother', ageText(rel, today));
    case 'spouse': {
      const own = birthFamilyId(index, rel);
      const anchorFam = birthFamilyId(index, anchor);
      const from = own && own !== anchorFam ? `from the ${familyLabel(index.family(own)!.name)}` : null;
      return join(cap(spouseWord(rel)), from ?? ageText(rel, today));
    }
    case 'child':
      return join(cap(childWord(rel)), ageText(rel, today));
    case 'sibling': {
      const word = rel.gender === 'm' ? 'brother' : rel.gender === 'f' ? 'sister' : 'brother or sister';
      const known = elderKey(rel) != null && elderKey(anchor) != null;
      const cmp = known ? compareElder(rel, anchor) : 0;
      const prefix = cmp < 0 ? 'Elder ' : cmp > 0 ? 'Younger ' : '';
      return join(prefix ? `${prefix}${word}` : cap(word), ageText(rel, today));
    }
  }
}

/** "Added Appu as Joy's son." */
export function addedMessage(name: string, anchorName: string | null, relationWord: string | null): string {
  return anchorName && relationWord ? `Added ${name} as ${anchorName}'s ${relationWord}.` : `Added ${name}.`;
}

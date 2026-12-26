import { ageText, compareElder, elderKey } from './dates';
import type { TreeIndex } from './graph';
import type { Id, Person } from './types';

/**
 * Lines relative to a named person ("Joy's son", "Mini's husband").
 * Never "you": the beta has no viewer.
 */

export const NAME_NOT_ADDED = 'Name not added';

export function displayName(p: Person): string {
  return p.isPlaceholder || !p.calledName.trim() ? NAME_NOT_ADDED : p.calledName;
}

export function childWord(p: Pick<Person, 'gender'>): string {
  return p.gender === 'm' ? 'son' : p.gender === 'f' ? 'daughter' : 'child';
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

const join = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(' · ');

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
  return join(spouseLine(index, p) ?? 'Family not added', age);
}

/** Search and Dates: "Joy's son · Kokkad family". */
export function searchLine(index: TreeIndex, p: Person): string {
  const rel = parentLine(index, p) ?? spouseLine(index, p);
  const fam = familyNameOf(index, p) ?? 'Family not added';
  return join(rel, fam);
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

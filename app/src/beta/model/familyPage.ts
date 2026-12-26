import { elderKey } from './dates';
import { generationsFor } from './generations';
import type { TreeIndex } from './graph';
import { birthFamilyId } from './labels';
import type { Family, Id, Person } from './types';

/**
 * Who is on a family page (S2) and in what order.
 * On the page: people whose birth family is this one, plus their husbands
 * and wives. familyId null is the "No family yet" page: everyone with no
 * birth family. "Name not added" placeholders are never on a page.
 */

export interface PageMember {
  person: Person;
  /** Set for a husband or wife who sits under their partner. */
  partner?: Person;
}

export interface PagePeople {
  bornIn: Person[];
  /** Married-in husband or wife, keyed by the born-in partner they sit under. */
  marriedIn: Map<Id, Person[]>;
  /** Everyone on the page, born-in first, in the order added. */
  ids: Id[];
}

export function pagePeople(index: TreeIndex, familyId: Id | null): PagePeople {
  const bornIn = index.people.filter((p) => !p.isPlaceholder && birthFamilyId(index, p) === familyId);
  const bornSet = new Set(bornIn.map((p) => p.id));
  const marriedIn = new Map<Id, Person[]>();
  const placed = new Set<Id>();
  if (familyId !== null) {
    for (const p of bornIn) {
      for (const s of index.spouses(p)) {
        if (s.isPlaceholder || bornSet.has(s.id) || placed.has(s.id)) continue;
        placed.add(s.id);
        marriedIn.set(p.id, [...(marriedIn.get(p.id) ?? []), s]);
      }
    }
  }
  return { bornIn, marriedIn, ids: [...bornIn.map((p) => p.id), ...placed] };
}

/** "14 people": born in the family plus husbands and wives married into it. */
export function familyCount(index: TreeIndex, familyId: Id | null): number {
  return pagePeople(index, familyId).ids.length;
}

export function countText(n: number): string {
  if (n === 0) return 'No one added yet';
  return n === 1 ? '1 person' : `${n} people`;
}

export interface Section {
  key: string;
  title: string;
  hint?: string;
  rows: PageMember[];
}

/** Born-in people elder first, each followed by the husband or wife married in. */
function withPartners(index: TreeIndex, page: PagePeople, born: Person[]): PageMember[] {
  const rows: PageMember[] = [];
  for (const p of index.sortElder(born)) {
    rows.push({ person: p });
    for (const s of page.marriedIn.get(p.id) ?? []) rows.push({ person: s, partner: p });
  }
  return rows;
}

/** By seniority: "Generation 1 · the eldest", "Generation 2"…, then "Not linked yet". */
export function seniorityView(index: TreeIndex, familyId: Id | null): Section[] {
  const page = pagePeople(index, familyId);
  const { generation, notLinked } = generationsFor(index, page.ids);
  const notLinkedSet = new Set(notLinked);
  const byGen = new Map<number, Person[]>();
  const loose: Person[] = [];
  for (const p of page.bornIn) {
    if (notLinkedSet.has(p.id)) loose.push(p);
    else {
      const g = generation.get(p.id)!;
      byGen.set(g, [...(byGen.get(g) ?? []), p]);
    }
  }
  // A married-in person whose partner has no generation would be lost; the
  // partner is always in the same group, so this cannot happen, but keep it safe.
  const sections: Section[] = [...byGen.keys()]
    .sort((a, b) => a - b)
    .map((g) => ({
      key: `g${g}`,
      title: g === 1 ? 'Generation 1 · the eldest' : `Generation ${g}`,
      rows: withPartners(index, page, byGen.get(g)!),
    }));
  if (loose.length) {
    sections.push({
      key: 'loose',
      title: 'Not linked yet',
      hint: 'Add a parent, husband, wife or child to place them.',
      rows: withPartners(index, page, loose),
    });
  }
  return sections;
}

/** By age: one flat list, oldest first; no birth year last under "Age not added", A to Z. */
export function ageView(index: TreeIndex, familyId: Id | null): Section[] {
  const page = pagePeople(index, familyId);
  const partnerOf = new Map<Id, Person>();
  for (const [pid, list] of page.marriedIn) for (const s of list) partnerOf.set(s.id, index.byId.get(pid)!);
  const all = page.ids.map((id) => index.byId.get(id)!);
  const known = index.sortElder(all.filter((p) => elderKey(p) != null));
  const unknown = all
    .filter((p) => elderKey(p) == null)
    .sort((a, b) => a.calledName.localeCompare(b.calledName, undefined, { sensitivity: 'base' }));
  const row = (p: Person): PageMember => ({ person: p, partner: partnerOf.get(p.id) });
  const sections: Section[] = [];
  if (known.length) sections.push({ key: 'age', title: 'Oldest first', rows: known.map(row) });
  if (unknown.length) sections.push({ key: 'noage', title: 'Age not added', rows: unknown.map(row) });
  return sections;
}

export interface FamilyCardData {
  family: Family | null;
  count: number;
}

/** S1: families with the most people first; "No family yet" last, only when it has people. */
export function familyCards(index: TreeIndex): FamilyCardData[] {
  const cards = index.families.map((f, i) => ({ family: f, count: familyCount(index, f.id), i }));
  cards.sort((a, b) => b.count - a.count || a.i - b.i);
  const out: FamilyCardData[] = cards.map(({ family, count }) => ({ family, count }));
  const none = familyCount(index, null);
  if (none > 0) out.push({ family: null, count: none });
  return out;
}

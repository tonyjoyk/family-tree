import { ageText, elderKey } from './dates';
import { generationsFor } from './generations';
import type { TreeIndex } from './graph';
import { openParentSlots } from './edits';
import { birthFamilyId, childByJoin, displayName, familyCardLine, familyLabel, join, NO_FAMILY_YET, parentWord, spouseWord } from './labels';
import type { Family, Id, Person } from './types';

/**
 * Who is on a family page (S2) and in what order (beta-married-in-flow.md).
 * A person is on family F's page, and counts once on its card, when any one is true:
 * 1. Born in: their birth family is F.
 * 2. Husband or wife: their husband or wife was born in F.
 * 3. Mother or father: their child was born in F.
 * 4. Added here, not linked yet: `joinedFamilyId` is F and nothing above is true. If they have
 *    no birth family and a father or mother born in F, they are linked: that parent's child, a
 *    normal card (labels.childByJoin).
 * familyId null is the "No family yet" page: everyone with no birth family (rule 1 only).
 * "Name not added" placeholders are never on a page. labels.otherFamilies reads the same
 * rules from the person's side.
 */

export type MemberKind = 'born' | 'spouse' | 'parent' | 'child' | 'joined';

export interface PageMember {
  kind: MemberKind;
  person: Person;
  /** A 'spouse' row: the husband or wife born here. */
  partner?: Person;
  /** A 'parent' row: the child born here. */
  child?: Person;
  /** Sits under the row above, joined by the thread. */
  under?: boolean;
}

/** "Children: Bibin, Binu" under a person born here whose children belong to another family. */
export interface ChildrenRow {
  kind: 'children';
  parent: Person;
  children: Person[];
}

export type PageRow = PageMember | ChildrenRow;

export interface PagePeople {
  bornIn: Person[];
  /** Rows under a born-in person: their husband or wife (2), or the other parent of their child (3). */
  under: Map<Id, PageMember[]>;
  /** A mother or father of a child born here, with no partner on the page (3): their own row. */
  parents: PageMember[];
  /** Added from this page with no birth family, linked as the child of someone born here (4). */
  childOf: PageMember[];
  /** Added from this page and not linked yet (4). */
  joined: Person[];
  /** Everyone on the page, born-in first. */
  ids: Id[];
}

export function pagePeople(index: TreeIndex, familyId: Id | null): PagePeople {
  const bornIn = index.people.filter((p) => !p.isPlaceholder && birthFamilyId(index, p) === familyId);
  const bornSet = new Set(bornIn.map((p) => p.id));
  const under = new Map<Id, PageMember[]>();
  const parents: PageMember[] = [];
  const joined: Person[] = [];
  const childOf: PageMember[] = [];
  const placed = new Set<Id>();
  const addUnder = (key: Id, m: PageMember) => under.set(key, [...(under.get(key) ?? []), m]);
  if (familyId !== null) {
    for (const p of bornIn) {
      for (const s of index.spouses(p)) {
        if (s.isPlaceholder || bornSet.has(s.id) || placed.has(s.id)) continue;
        placed.add(s.id);
        addUnder(p.id, { kind: 'spouse', person: s, partner: p, under: true });
      }
    }
    for (const c of index.sortElder(bornIn)) {
      for (const q of index.parents(c)) {
        if (q.isPlaceholder || bornSet.has(q.id) || placed.has(q.id)) continue;
        placed.add(q.id);
        const other = index.parents(c).find((o) => o.id !== q.id && bornSet.has(o.id));
        if (other) addUnder(other.id, { kind: 'parent', person: q, child: c, under: true });
        else parents.push({ kind: 'parent', person: q, child: c });
      }
    }
    if (index.family(familyId)) {
      for (const p of index.people) {
        if (p.isPlaceholder || bornSet.has(p.id) || placed.has(p.id) || p.joinedFamilyId !== familyId) continue;
        placed.add(p.id);
        if (childByJoin(index, p)) childOf.push({ kind: 'child', person: p });
        else joined.push(p);
      }
    }
  }
  return { bornIn, under, parents, childOf, joined, ids: [...bornIn.map((p) => p.id), ...placed] };
}

/** "14 people": everyone on the page. Names in a "Children" row are not counted. */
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
  rows: PageRow[];
}

/**
 * Line 2 of a row on a family page.
 * - Husband or wife: "Joy's wife · from the Chempakamattom family" (labels.familyCardLine).
 * - Mother or father: "Tony's mother · from the Chempakamattom family"; By age "Tony's mother · age 58".
 * - Not linked yet: "from the Chempakamattom family" or "No family yet"; By age adds the age.
 */
export function memberLine(index: TreeIndex, m: PageMember, familyId: Id | null, today: Date, byAge = false): string {
  const p = m.person;
  const own = index.family(birthFamilyId(index, p));
  switch (m.kind) {
    case 'spouse':
      return familyCardLine(index, p, familyId, today, m.partner, byAge);
    case 'parent': {
      const rel = `${m.child!.calledName}'s ${parentWord(p)}`;
      return !byAge && own ? join(rel, `from the ${familyLabel(own.name)}`) : join(rel, ageText(p, today));
    }
    case 'joined': {
      const fam = own ? `from the ${familyLabel(own.name)}` : NO_FAMILY_YET;
      return byAge ? join(fam, ageText(p, today)) : fam;
    }
    default:
      return familyCardLine(index, p, familyId, today, undefined, byAge);
  }
}

/** Children of a person born here who belong to another family and are not on this page. */
function childrenRow(index: TreeIndex, familyId: Id | null, p: Person, onPage: Set<Id>, used: Set<Id>): ChildrenRow | null {
  if (familyId === null) return null;
  const kids = index.children(p).filter((c) => {
    if (c.isPlaceholder || onPage.has(c.id) || used.has(c.id)) return false;
    const f = birthFamilyId(index, c);
    return f !== null && f !== familyId;
  });
  if (!kids.length) return null;
  for (const k of kids) used.add(k.id);
  return { kind: 'children', parent: p, children: kids };
}

/** The family names of a Children row's second line: "Puthenpurakkal family". */
export function childrenFamilies(index: TreeIndex, row: ChildrenRow): string {
  const names: string[] = [];
  for (const c of row.children) {
    const f = index.family(birthFamilyId(index, c));
    if (f && !names.includes(familyLabel(f.name))) names.push(familyLabel(f.name));
  }
  return names.join(' · ');
}

/** Heads elder first, each followed by the rows under them and their Children row. */
function expand(index: TreeIndex, familyId: Id | null, page: PagePeople, heads: PageMember[], onPage: Set<Id>, used: Set<Id>): PageRow[] {
  const byId = new Map(heads.map((h) => [h.person.id, h]));
  const rows: PageRow[] = [];
  for (const p of index.sortElder(heads.map((h) => h.person))) {
    const h = byId.get(p.id)!;
    rows.push(h);
    for (const m of page.under.get(p.id) ?? []) rows.push(m);
    if (h.kind === 'born') {
      const kids = childrenRow(index, familyId, p, onPage, used);
      if (kids) rows.push(kids);
    }
  }
  return rows;
}

export const isMember = (r: PageRow): r is PageMember => r.kind !== 'children';

/** By seniority: "Generation 1 · the eldest", "Generation 2"…, then "Not linked yet". */
export function seniorityView(index: TreeIndex, familyId: Id | null): Section[] {
  const page = pagePeople(index, familyId);
  const onPage = new Set(page.ids);
  const joinedSet = new Set(page.joined.map((p) => p.id));
  // People added here and not linked are never placed by the graph: they wait under "Not linked yet".
  const { generation, notLinked } = generationsFor(index, page.ids.filter((id) => !joinedSet.has(id)));
  const notLinkedSet = new Set(notLinked);
  const heads: PageMember[] = [...page.bornIn.map((p): PageMember => ({ kind: 'born', person: p })), ...page.parents, ...page.childOf];
  const byGen = new Map<number, PageMember[]>();
  const loose: PageMember[] = page.joined.map((p) => ({ kind: 'joined', person: p }));
  for (const h of heads) {
    const g = generation.get(h.person.id);
    if (notLinkedSet.has(h.person.id) || g === undefined) loose.push(h);
    else byGen.set(g, [...(byGen.get(g) ?? []), h]);
  }
  const used = new Set<Id>();
  const sections: Section[] = [...byGen.keys()]
    .sort((a, b) => a - b)
    .map((g) => ({
      key: `g${g}`,
      title: g === 1 ? 'Generation 1 · the eldest' : `Generation ${g}`,
      rows: expand(index, familyId, page, byGen.get(g)!, onPage, used),
    }));
  if (loose.length) {
    const rows = expand(index, familyId, page, loose, onPage, used);
    const n = rows.filter(isMember).length;
    sections.push({
      key: 'loose',
      title: n > 1 ? `Not linked yet · ${n} people` : 'Not linked yet',
      hint: 'Tap a person to link them to this family.',
      rows,
    });
  }
  return sections;
}

/** By age: one flat list, oldest first; no birth year last under "Age not added", A to Z. No Children rows. */
export function ageView(index: TreeIndex, familyId: Id | null): Section[] {
  const page = pagePeople(index, familyId);
  const member = new Map<Id, PageMember>();
  for (const p of page.bornIn) member.set(p.id, { kind: 'born', person: p });
  for (const list of page.under.values()) for (const m of list) member.set(m.person.id, { ...m, under: false });
  for (const m of page.parents) member.set(m.person.id, m);
  for (const m of page.childOf) member.set(m.person.id, m);
  for (const p of page.joined) member.set(p.id, { kind: 'joined', person: p });
  const all = page.ids.map((id) => index.byId.get(id)!);
  const known = index.sortElder(all.filter((p) => elderKey(p) != null));
  const unknown = all
    .filter((p) => elderKey(p) == null)
    .sort((a, b) => a.calledName.localeCompare(b.calledName, undefined, { sensitivity: 'base' }));
  const row = (p: Person): PageMember => member.get(p.id)!;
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

/** S4c: how the person is part of the family, seen from the person. */
export type JoinRole = 'spouse' | 'parent' | 'child';

/** True when `ancestorId` is a parent, grandparent… of `id`. */
function isAncestor(index: TreeIndex, ancestorId: Id, id: Id): boolean {
  const seen = new Set<Id>();
  const stack = [id];
  while (stack.length) {
    const cur = index.get(stack.pop());
    if (!cur || seen.has(cur.id)) continue;
    seen.add(cur.id);
    for (const parent of index.parents(cur)) {
      if (parent.id === ancestorId) return true;
      stack.push(parent.id);
    }
  }
  return false;
}

/**
 * S4c "Who is Mini's husband?": the people born in the family who can take the link, elder first.
 * - spouse: men (for a woman) or women (for a man) born here with no husband or wife added.
 * - parent ("She is someone's mother"): people born here with no mother (or father) added.
 * - child ("She is someone's daughter"): anyone born here who can be her father or mother.
 */
export function joinCandidates(index: TreeIndex, personId: Id, familyId: Id, role: JoinRole): Person[] {
  const p = index.get(personId);
  if (!p) return [];
  const real = (x: Person | undefined) => !!x && !x.isPlaceholder;
  const born = index.people.filter((c) => !c.isPlaceholder && c.id !== p.id && birthFamilyId(index, c) === familyId);
  let list: Person[];
  if (role === 'spouse') {
    if (index.spouses(p).some(real)) return [];
    const want = p.gender === 'f' ? 'm' : p.gender === 'm' ? 'f' : null;
    list = born.filter((c) => (!want || c.gender === want) && !index.spouses(c).some(real));
  } else if (role === 'parent') {
    const slot = p.gender === 'm' ? 'fatherId' : 'motherId';
    list = born.filter((c) => !real(index.get(c[slot])) && !isAncestor(index, c.id, p.id));
  } else {
    list = born.filter((c) => {
      const slot = c.gender === 'f' ? 'motherId' : 'fatherId';
      return !real(index.get(p[slot])) && !isAncestor(index, p.id, c.id);
    });
  }
  return index.sortElder(list);
}

/**
 * The father or mother that can still be added to `p` (empty or "Name not added"): S4b shows
 * "She is someone's daughter" only when `open`, and S4c and the add form ask for `word`
 * ("father or mother", "father", "mother"). A real father or mother is never replaced (code review M1).
 */
export function openParentWord(index: TreeIndex, p: Person): { word: 'father or mother' | 'father' | 'mother'; open: boolean } {
  const { father, mother } = openParentSlots(index, p);
  return { word: father && mother ? 'father or mother' : father ? 'father' : 'mother', open: father || mother };
}

/**
 * S4c opened when the link is already made (a reload, or another phone linked her meanwhile):
 * the status line for her page, or null when there is still something to choose (code review 3).
 */
export function joinAlreadyDone(index: TreeIndex, personId: Id, role: JoinRole): string | null {
  const p = index.get(personId);
  if (!p || p.isPlaceholder) return null;
  const spouse = index.spouses(p).find((s) => !s.isPlaceholder);
  if (role === 'spouse' && spouse) return `${displayName(p)} is already linked as ${spouse.calledName}'s ${spouseWord(p)}.`;
  if (role === 'child' && !openParentWord(index, p).open) return `${displayName(p)}'s father and mother are already in the tree.`;
  return null;
}

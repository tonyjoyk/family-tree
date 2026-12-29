import { ageText, compareElder } from './dates';
import { generationsFor } from './generations';
import type { TreeIndex } from './graph';
import { openParentSlots } from './edits';
import { birthFamilyId, childByJoin, displayName, familyCardInfo, familyLabel, join, nameInLabel, NO_FAMILY_YET, parentWord, spouseLine, spouseWord } from './labels';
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
  /**
   * A couple both born here that is not drawn with the couple thread (item 4, case B, or a pair the
   * thread could not join because one of them already sits under, or has under them, someone else):
   * for each of them, the husbands or wives born here their extra line can name, in spouse order.
   */
  wordsWith: Map<Id, Person[]>;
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
  const wordsWith = new Map<Id, Person[]>();
  const addUnder = (key: Id, m: PageMember) => under.set(key, [...(under.get(key) ?? []), m]);
  if (familyId !== null) {
    for (const p of bornIn) {
      for (const s of index.spouses(p)) {
        if (s.isPlaceholder || bornSet.has(s.id) || placed.has(s.id)) continue;
        placed.add(s.id);
        addUnder(p.id, { kind: 'spouse', person: s, partner: p, under: true });
      }
    }
    // A couple both born here (backlog batch 1, item 4; RULES 5.5). Case A: when one of them has no
    // father or mother on the page, that one has no parents' line to leave and sits under the other
    // with the couple thread; neither has one: the wife under the husband, else the younger under the
    // elder. Case B (both have one): each stays in their parents' line (coupleLine says the link).
    // Every real father or mother of someone born here is on the page (rule 3).
    // A pair the thread cannot join (case B, or one of them already sits under, or has under them,
    // someone else: code review m2) falls back to the case B words, so no marriage goes unsaid.
    const hasParent = (x: Person) => index.parents(x).some((q) => !q.isPlaceholder);
    const lowered = new Set<Id>();
    const raised = new Set<Id>();
    const pairKey = (a: Id, b: Id) => (a < b ? `${a} ${b}` : `${b} ${a}`);
    const joinedPairs = new Set<Id>();
    const worded = new Set<Id>();
    for (const p of index.sortElder(bornIn)) {
      for (const s of index.spouses(p)) {
        if (s.isPlaceholder || s.id === p.id || !bornSet.has(s.id)) continue;
        const key = pairKey(p.id, s.id);
        if (joinedPairs.has(key) || worded.has(key)) continue;
        const pa = hasParent(p);
        const sa = hasParent(s);
        if (pa && sa) {
          worded.add(key);
          continue;
        }
        let [high, low] = pa ? [p, s] : sa ? [s, p] : [p, s];
        if (!pa && !sa) {
          if (s.gender === 'm' && p.gender === 'f') [high, low] = [s, p];
          else if (!(p.gender === 'm' && s.gender === 'f') && compareElder(s, p) < 0) [high, low] = [s, p];
        }
        if (lowered.has(low.id) || lowered.has(high.id) || raised.has(low.id)) {
          worded.add(key);
          continue;
        }
        lowered.add(low.id);
        raised.add(high.id);
        joinedPairs.add(key);
        addUnder(high.id, { kind: 'spouse', person: low, partner: high, under: true });
      }
    }
    for (const p of bornIn) {
      const named = index.spouses(p).filter((s) => !s.isPlaceholder && s.id !== p.id && worded.has(pairKey(p.id, s.id)));
      if (named.length) wordsWith.set(p.id, named);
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
  return { bornIn, under, parents, childOf, joined, wordsWith, ids: [...bornIn.map((p) => p.id), ...placed] };
}

/** "14 people": everyone on the page. Names in a "Children" row are not counted. */
export function familyCount(index: TreeIndex, familyId: Id | null): number {
  return pagePeople(index, familyId).ids.length;
}

/**
 * People born in the family: the only ones that keep it from being removed. The server's deleteFamily
 * refuses only while someone has the family as their own, and clears it from anyone "added from" it
 * (joined-family bug, 29 Dec 2026); people under "Not linked yet" who only joined do not count.
 */
export function familyBornCount(index: TreeIndex, familyId: Id | null): number {
  return familyId ? index.people.filter((p) => p.familyId === familyId).length : 0;
}

/**
 * What the family's Edit sheet offers under Save (R2, Tony 27 Dec 2026): the red "Remove the Kokkad
 * family" when no one is in it and it is not the last family; while people are in it, a plain line
 * saying when it can be removed; the only family offers neither. `count`: the people born in it
 * (familyBornCount), not everyone on its page.
 */
export function familyRemoval(count: number, families: number): 'remove' | 'has-people' | 'only' {
  if (families <= 1) return 'only';
  return count === 0 ? 'remove' : 'has-people';
}

export function countText(n: number): string {
  if (n === 0) return 'No one added yet';
  return n === 1 ? '1 person' : `${n} people`;
}

/**
 * Line 2 of a row on a family page.
 * - Husband or wife: "Joy's wife" (labels.familyCardLine).
 * - Mother or father: "Tony's mother · from the Chempakamattom family".
 * - Not linked yet: "from the Chempakamattom family" or "No family yet".
 */
export function memberLine(index: TreeIndex, m: PageMember, familyId: Id | null, today: Date): string {
  return memberInfo(index, m, familyId, today).text;
}

/** memberLine, and whether it was built from a relation of the person (labels.familyCardInfo). */
export function memberInfo(index: TreeIndex, m: PageMember, familyId: Id | null, today: Date, opts: { short?: boolean } = {}): { text: string; relation: boolean } {
  const p = m.person;
  const own = index.family(birthFamilyId(index, p));
  switch (m.kind) {
    case 'spouse':
      return familyCardInfo(index, p, familyId, today, m.partner);
    case 'parent': {
      const rel = `${m.child!.calledName}'s ${parentWord(p)}`;
      return { text: own ? join(rel, `from the ${familyLabel(own.name)}`) : join(rel, ageText(p, today)), relation: true };
    }
    case 'joined':
      return { text: own ? `from the ${familyLabel(own.name)}` : NO_FAMILY_YET, relation: false };
    default:
      return familyCardInfo(index, p, familyId, today, undefined, opts);
  }
}

/**
 * The one extra line of a couple both born here who both have a father or mother on the page
 * (backlog batch 1, item 4, case B; RULES 5.3, 5.5): "Annie's husband" under "Ouseph's son · age 59".
 * Each stays in their parents' line, so the words carry the link. Also for a pair the couple thread
 * could not join (pagePeople.wordsWith; code review m2). With more than one such husband or wife,
 * the first is named (6.9); one sitting under them with the thread is never named here (code review
 * m1). Null for every other row. Pass the page's `pagePeople` when drawing many rows.
 */
export function coupleLine(index: TreeIndex, m: PageMember | UnnamedRow, familyId: Id | null, page: PagePeople = pagePeople(index, familyId)): string | null {
  if (familyId === null || m.kind !== 'born') return null;
  const s = page.wordsWith.get(m.person.id)?.[0];
  return s ? spouseLine(index, m.person, s) : null;
}

/** Children of a person born here who belong to another family and are not on this page. */
function childrenRow(index: TreeIndex, familyId: Id | null, p: Person, onPage: Set<Id>, used: Set<Id>): ChildrenRow | null {
  if (familyId === null) return null;
  const kids = index.children(p).filter((c) => {
    if (c.isPlaceholder || onPage.has(c.id) || used.has(c.id)) return false;
    // Children of another family, or of no family yet (a daughter married out to someone with no
    // family: her children would otherwise show nowhere on this page).
    return birthFamilyId(index, c) !== familyId;
  });
  if (!kids.length) return null;
  for (const k of kids) used.add(k.id);
  return { kind: 'children', parent: p, children: kids };
}

/** The family names of a Children row's second line: "Puthenpurakkal family", "No family yet" (RULES 6.5), or both. */
export function childrenFamilies(index: TreeIndex, row: ChildrenRow): string {
  const names: string[] = [];
  for (const c of row.children) {
    const f = index.family(birthFamilyId(index, c));
    const name = f ? familyLabel(f.name) : NO_FAMILY_YET;
    if (!names.includes(name)) names.push(name);
  }
  return names.join(' · ');
}

export const isMember = (r: PageRow | UnnamedRow | FoldRow): r is PageMember => r.kind !== 'children' && r.kind !== 'unnamed' && r.kind !== 'fold';

/**
 * Folding a line (F1, Tony 28 Dec 2026; fold-lines-check.md). `folded`: the summary row in place of
 * the children, "Children: Tony, Tina and 2 more" (the whole row unfolds them). `open`, only where no
 * line can carry the round button (the flat list at 150% text and over, or a parent at the last
 * step): the row "Hide Memachan's children" above the children.
 */
export interface FoldRow {
  kind: 'fold';
  /** The line's key (lineKey): the parent's id, or the "Name not added" row's key. */
  key: string;
  state: 'folded' | 'open';
  /** Whose children: the head of the line. */
  parent: Person;
  /** Their children on the line, eldest first. */
  children: Person[];
  /** A round button on the line points at this row (so the row needs no arrow of its own). */
  onLine: boolean;
  /**
   * Option 2A (married-in partner, RULES 5.5): the husband or wife (or the other parent of their
   * child) folded together with the children, in a full-width row right under a married son or
   * daughter, at their step. Unset for every other fold.
   */
  partners?: PageMember[];
}

/**
 * The round fold button on a line (F1): on the row the line starts from (the parent's, or the wife's
 * under him), at the line's step. Open: a named button ("Hide Memachan's children"); folded: it only
 * points at the summary row, which is the one named target.
 */
export interface FoldToggle {
  key: string;
  open: boolean;
  level: number;
  parent: Person;
  children: Person[];
}

/**
 * "Tony", "Tony and Tina", "Tony, Tina and Anu", "Tony, Tina and 2 more": the names of a Children
 * row, folded or in another family (one pattern, fold-lines-check M1; as the household label).
 */
export function childNames(names: string[]): string {
  return names.length < 2 ? (names[0] ?? '') : householdLabel(names)!;
}

/** A family page with more people than this starts with the third generation folded (fold-lines-check M3). */
export const FOLD_DEFAULT_OVER = 12;

/**
 * Whether a line is folded: the phone's own choice for it, else the default. On a page of more than
 * 12 people only a head's own line starts open (generation 1 sees their children, the grandchildren
 * are folded); smaller pages start open. A married son or daughter's line (option 2A: their husband or
 * wife and children together) starts folded on every page.
 */
export function lineFolded(choice: boolean | undefined, treeDepth: number, count: number, married = false): boolean {
  if (choice !== undefined) return choice;
  if (married) return true;
  return count > FOLD_DEFAULT_OVER && treeDepth >= 1;
}

/**
 * The words of an option 2A fold row (married-in partner round 2, RULES 5.5). Folded: "Children: " +
 * "Jose and Mary", or with no children "Wife: " + "Elsa". Open: "Hide wife and children", "Hide wife".
 * Screen readers hear the full relation: "Thomas's wife and children: Elsa, Jose and Mary. Show all 3."
 * and "Hide Thomas's wife and children".
 */
export function partnerFold(row: FoldRow): { lead: string; names: string; hide: string; showLabel: string; hideLabel: string } {
  const partners = row.partners ?? [];
  const pnames = partners.map((m) => displayName(m.person));
  const knames = row.children.map(displayName);
  const kids = knames.length > 0;
  const who = nameInLabel(row.parent);
  // One husband or wife: "wife"; the other parent of a child, or more than one: their names.
  const word = partners.length === 1 && partners[0].kind === 'spouse' ? spouseWord(partners[0].person) : null;
  const all = [...pnames, ...knames];
  const show = all.length === 1 ? `Show ${all[0]}.` : `Show all ${all.length}.`;
  if (word) {
    return {
      lead: kids ? 'Children: ' : `${word[0].toUpperCase()}${word.slice(1)}: `,
      names: kids ? childNames(knames) : pnames[0],
      hide: `Hide ${word}${kids ? ' and children' : ''}`,
      showLabel: `${who}'s ${word}${kids ? ' and children' : ''}: ${childNames(all)}. ${show}`,
      hideLabel: `Hide ${who}'s ${word}${kids ? ' and children' : ''}`,
    };
  }
  const partnerNames = childNames(pnames);
  return {
    lead: kids ? 'Children: ' : `${partners[0] ? spouseWord(partners[0].person).replace(/^./, (c) => c.toUpperCase()) : 'Husband or wife'}: `,
    names: kids ? childNames(knames) : partnerNames,
    hide: `Hide ${partnerNames}${kids ? ' and the children' : ''}`,
    showLabel: `${who}'s family: ${childNames(all)}. ${show}`,
    hideLabel: `Hide ${partnerNames}${kids ? ` and ${who}'s children` : ''}`,
  };
}

/**
 * A "Name not added" father or mother who heads a line on the family page because two or more
 * people on the page share them (Joy and Jojy, added as brothers). Not counted, not searched.
 */
export interface UnnamedRow {
  kind: 'unnamed';
  person: Person;
  /** Their children on this page, eldest first. */
  children: Person[];
}

/**
 * A piece of a vertical thread line drawn across a row: the line of the parent at step `level`.
 * 'start': from just under this row's avatar (the parent's, or the wife's under him) to the bottom;
 * 'pass': the full height; 'end': from the top to the middle, level with the last child's avatar.
 */
export interface LineMark {
  level: number;
  kind: 'start' | 'pass' | 'end';
}

export interface ThreadRow {
  row: PageRow | UnnamedRow | FoldRow;
  /** Steps in from the left: 0 for a head of a line, 1 for their children, and so on. */
  depth: number;
  /** The lines that pass this row (decorative: the second line of every row says the relation). */
  lines: LineMark[];
  /** The first row of a line of its own (a head at the left): a divider goes above it, but not above the first. */
  start?: boolean;
  /**
   * Under "Not linked yet", on the first row of a household of two or more people (backlog batch 1,
   * item 2): the label shown above it ("Jojy, Jaya and Kiran") and the sentence screen readers hear
   * for the household's group ("Jojy, Jaya and Kiran. Not linked to the rest of the family yet.").
   */
  household?: { label: string; sentence: string };
  /** The round fold button on this row's line (F1). */
  toggle?: FoldToggle;
  /** Option 2A: the married son or daughter's extra line, "Married to Elsa" (RULES 5.3, 5.5). */
  married?: string;
  /** Option 2A: this married son or daughter's fold row is open (the couple thread runs on down through it). */
  marriedOpen?: boolean;
}

export interface ThreadSection {
  key: string;
  title: string;
  hint?: string;
  rows: ThreadRow[];
}

/** "Father of Joy and Jojy". */
export function unnamedLine(row: UnnamedRow): string {
  const names = row.children.map((c) => c.calledName.trim() || 'someone');
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0] ?? '';
  return `${row.person.gender === 'f' ? 'Mother' : 'Father'} of ${list}`;
}

/**
 * How the family page draws its lines (RULES 5.5, DESIGN.md "Thread line"): each step in is `step`
 * wide (32; 24 under 360 wide) and a parent's line runs at their avatar's centre (16 in on narrow
 * screens, still 8 left of the child's avatar). At 150% text and up, the in-app Text size or the
 * phone's own font size (`fontScale`, native; 1 on the web), there are no steps and no lines.
 */
export function threadLayout(o: { textScale: number; fontScale?: number; width: number; gutter: number }): { flat: boolean; step: number; lineX: (level: number) => number } {
  const flat = o.textScale * (o.fontScale && o.fontScale > 0 ? o.fontScale : 1) >= 1.5;
  const step = o.width < 360 ? 24 : 32;
  return { flat, step, lineX: (level) => o.gutter + level * step + Math.min(24, step - 8) };
}

/** Steps a line can go in; deeper rows stay at the last step, with no line of their own (rule 5.5). */
export const THREAD_MAX_DEPTH = 3;

interface Node {
  /** The line's key: the head's id, or the "Name not added" row's key. */
  key: string;
  /** The head's row, or the "Name not added" row. */
  head: PageMember | UnnamedRow;
  /** Husband or wife (or the other parent) under the head: same step, the teal thread. */
  under: PageMember[];
  kids: Node[];
}

/**
 * The family page (S2), one fixed order (Tony, 27 Dec 2026; replaces "By seniority / By age"):
 * - Eldest generation at the top: each person hangs under their father (else mother) when that
 *   parent is on the page, so a grandfather sits above his children and grandchildren.
 * - Under each parent and among the heads of lines, the eldest first; no birthday or age last.
 * - Heads of lines in the main group by generation, then eldest first.
 * - A "Name not added" parent with two or more children on the page heads their line, so brothers
 *   and sisters added without a parent's name still share one line.
 * - People added here and not linked, and households joined to no one else on the page, sit under
 *   "Not linked yet", each household as its own line, with no steps and no lines (rule 5.5).
 * - A line goes at most `maxDepth` steps in; deeper rows stay at the last step, in the same order,
 *   and only the steps that show get a line (code review M1: nobody is folded away). The flat list
 *   at large text passes 0: no steps, no lines.
 * Every page person shows exactly once, whatever the links (contradictions fall back to a head).
 */
export function threadView(
  index: TreeIndex,
  familyId: Id | null,
  opts: {
    maxDepth?: number;
    /**
     * Is this line folded (lineFolded)? `treeDepth` 0 for a head of a line, 1 for their children…;
     * `married`: a married son or daughter's line, partner and children together (option 2A). Unset: nothing folds.
     */
    folded?: (key: string, treeDepth: number, married: boolean) => boolean;
    /** Each page person, with the keys of the lines they hang in, outermost first (to unfold them). */
    onPath?: (id: Id, keys: string[]) => void;
  } = {},
): ThreadSection[] {
  const maxDepth = opts.maxDepth ?? THREAD_MAX_DEPTH;
  const page = pagePeople(index, familyId);
  const onPage = new Set(page.ids);
  const joinedSet = new Set(page.joined.map((p) => p.id));
  const { generation, notLinked } = generationsFor(index, page.ids.filter((id) => !joinedSet.has(id)), page.bornIn.map((p) => p.id));
  const looseSet = new Set([...notLinked, ...joinedSet]);
  // Someone born here who sits under their husband or wife (item 4, case A) heads no line.
  const bornIds = new Set(page.bornIn.map((p) => p.id));
  const underBorn = new Set([...page.under.values()].flat().map((m) => m.person.id).filter((id) => bornIds.has(id)));
  const heads: PageMember[] = [
    ...page.bornIn.filter((p) => !underBorn.has(p.id)).map((p): PageMember => ({ kind: 'born', person: p })),
    ...page.parents,
    ...page.childOf,
    ...page.joined.map((p): PageMember => ({ kind: 'joined', person: p })),
  ];
  const headIds = new Set(heads.map((h) => h.person.id));
  /** Head of each page person: themselves, or the head an under row sits under. */
  const headOf = new Map<Id, Id>();
  for (const h of heads) headOf.set(h.person.id, h.person.id);
  // Rows under a head, and under someone born here who sits under them (their own married-in
  // husband or wife, or the other parent of their child, comes after them).
  const underOf = (id: Id, seen = new Set<Id>([id])): PageMember[] => {
    const out: PageMember[] = [];
    for (const m of page.under.get(id) ?? []) {
      out.push(m);
      if (underBorn.has(m.person.id) && !seen.has(m.person.id)) out.push(...underOf(m.person.id, new Set([...seen, m.person.id])));
    }
    return out;
  };
  for (const h of heads) for (const m of underOf(h.person.id)) if (!headOf.has(m.person.id)) headOf.set(m.person.id, h.person.id);
  const loose = (id: Id) => looseSet.has(headOf.get(id) ?? id);

  // Each head's parent on the line: father first, else mother; a "Name not added" one only when shared.
  const unnamedKids = new Map<Id, Person[]>();
  const parentOf = new Map<Id, Id>();
  for (const h of heads) {
    const p = h.person;
    if (h.kind === 'joined') continue;
    let up: Id | undefined;
    for (const q of [index.father(p), index.mother(p)]) {
      if (!q || q.isPlaceholder) continue;
      const hq = headOf.get(q.id);
      if (hq && hq !== p.id && loose(hq) === loose(p.id)) {
        up = hq;
        break;
      }
    }
    if (up) parentOf.set(p.id, up);
    else {
      const ph = [index.father(p), index.mother(p)].find((q) => q?.isPlaceholder);
      if (ph) unnamedKids.set(ph.id, [...(unnamedKids.get(ph.id) ?? []), p]);
    }
  }
  const unnamed = new Map<Id, UnnamedRow>();
  for (const [phId, kids] of unnamedKids) {
    const ph = index.get(phId)!;
    // Shared by two or more in the same part of the page; one alone just heads their own line.
    const groups = [kids.filter((k) => !loose(k.id)), kids.filter((k) => loose(k.id))];
    for (const g of groups) {
      if (g.length < 2) continue;
      const sorted = index.sortElder(g);
      const key = `${phId}${loose(g[0].id) ? ':loose' : ''}`;
      unnamed.set(key, { kind: 'unnamed', person: ph, children: sorted });
      for (const k of sorted) parentOf.set(k.id, key);
    }
  }

  // Children on the line, eldest first.
  const kidsOf = new Map<Id, Person[]>();
  for (const [kid, up] of parentOf) kidsOf.set(up, [...(kidsOf.get(up) ?? []), index.get(kid)!]);
  const headById = new Map(heads.map((h) => [h.person.id, h]));

  const covered = new Set<Id>();
  const used = new Set<Id>();
  const build = (id: Id, stack: Set<Id>): Node => {
    covered.add(id);
    const head = headById.get(id) ?? unnamed.get(id)!;
    const under = headById.has(id) ? underOf(id) : [];
    for (const m of under) covered.add(m.person.id);
    const kids: Node[] = [];
    for (const k of index.sortElder(kidsOf.get(id) ?? [])) {
      if (covered.has(k.id) || stack.has(k.id)) continue;
      kids.push(build(k.id, new Set([...stack, k.id])));
    }
    return { key: id, head, under, kids };
  };

  /** Roots: generation first (a "Name not added" parent one above their eldest child), then eldest first. */
  const genOf = (id: Id): number => {
    const u = unnamed.get(id);
    if (u) return Math.min(...u.children.map((c) => generation.get(c.id) ?? 99)) - 1;
    return generation.get(id) ?? 99;
  };
  const elderRep = (id: Id): Person => unnamed.get(id)?.children[0] ?? index.get(id)!;
  const order = new Map(index.people.map((p, i) => [p.id, i]));
  const sortRoots = (ids: Id[]) =>
    [...ids].sort((a, b) => genOf(a) - genOf(b) || compareElder(elderRep(a), elderRep(b)) || (order.get(elderRep(a).id) ?? 0) - (order.get(elderRep(b).id) ?? 0));

  const forest = (isLoose: boolean): Node[] => {
    const all = [...[...headIds].filter((id) => loose(id) === isLoose), ...[...unnamed.keys()].filter((k) => k.endsWith(':loose') === isLoose)];
    const nodes: Node[] = [];
    for (const r of sortRoots(all.filter((id) => !parentOf.has(id)))) if (!covered.has(r)) nodes.push(build(r, new Set([r])));
    // Links that go round in a circle: the first person left heads a line of their own.
    for (let left = sortRoots(all.filter((id) => !covered.has(id))); left.length; left = sortRoots(all.filter((id) => !covered.has(id)))) {
      nodes.push(build(left[0], new Set([left[0]])));
    }
    return nodes;
  };

  /**
   * Rows in page order; `steps` is how far a line may go in (0: none, and so no lines). `fold`: lines
   * may fold (never under "Not linked yet"). Any line with a child folds, one child with no children of
   * their own too (Tony, 28 Dec 2026, after seeing it live).
   */
  const flatten = (nodes: Node[], steps: number, fold: boolean): ThreadRow[] => {
    const rows: ThreadRow[] = [];
    // Option 2A (RULES 5.5): below the top of a line, a son or daughter born here with a husband or
    // wife under them gets "Married to Elsa", and the partner folds together with the children.
    const isMarried = (n: Node, treeDepth: number) => fold && !!opts.folded && treeDepth >= 1 && n.head.kind === 'born' && n.under.length > 0;
    /** Folded people are still on the page: Search finds them, and opening one unfolds the lines above them. */
    const hidden = (k: Node, keys: string[]) => {
      if (k.head.kind !== 'unnamed') opts.onPath?.(k.head.person.id, keys);
      // Under a folded line every row is at least one generation down, so a partner there is in their spouse's 2A fold.
      const inner = isMarried(k, 1) ? [...keys, k.key] : keys;
      for (const m of k.under) opts.onPath?.(m.person.id, inner);
      for (const c of k.kids) hidden(c, [...keys, k.key]);
    };
    const walk = (n: Node, depth: number, treeDepth: number, path: string[]) => {
      const married = isMarried(n, treeDepth);
      if (n.head.kind !== 'unnamed') opts.onPath?.(n.head.person.id, path);
      for (const m of n.under) opts.onPath?.(m.person.id, married ? [...path, n.key] : path);
      rows.push({ row: n.head, depth, lines: [] });
      if (married) {
        const spouse = n.under.find((m) => m.kind === 'spouse');
        if (spouse) rows[rows.length - 1].married = `Married to ${displayName(spouse.person)}`;
        const off = childrenRow(index, familyId, n.head.person, onPage, used);
        const kidDepth = Math.min(depth + 1, steps);
        const shut = opts.folded!(n.key, treeDepth, true);
        rows[rows.length - 1].marriedOpen = !shut;
        const children = [...n.kids.map((k) => k.head.person), ...(off?.children ?? [])];
        rows.push({ row: { kind: 'fold', key: n.key, state: shut ? 'folded' : 'open', parent: n.head.person, children, onLine: false, partners: n.under }, depth, lines: [] });
        if (shut) {
          for (const k of n.kids) hidden(k, [...path, n.key]);
          return;
        }
        for (const m of n.under) rows.push({ row: m, depth, lines: [] });
        const from = rows.length - 1;
        if (off) rows.push({ row: off, depth, lines: [] });
        const kidRows: number[] = [];
        for (const k of n.kids) {
          kidRows.push(rows.length);
          walk(k, kidDepth, treeDepth + 1, [...path, n.key]);
        }
        if (kidRows.length && kidDepth > depth) {
          const last = kidRows[kidRows.length - 1];
          for (let i = from; i <= last; i++) rows[i].lines.push({ level: depth, kind: i === from ? 'start' : i === last ? 'end' : 'pass' });
        }
        return;
      }
      for (const m of n.under) rows.push({ row: m, depth, lines: [] });
      // The line starts under the last avatar of the couple: his, or his wife's when she sits under him.
      const lineFrom = rows.length - 1;
      const off = n.head.kind === 'born' ? childrenRow(index, familyId, n.head.person, onPage, used) : null;
      if (off) rows.push({ row: off, depth, lines: [] });
      const kidDepth = Math.min(depth + 1, steps);
      const kidPeople = n.kids.map((k) => k.head.person);
      // Every line with a child can fold, a single child with no children too (Tony, 28 Dec 2026).
      const canFold = fold && !!opts.folded && n.kids.length > 0;
      const folded = canFold && opts.folded!(n.key, treeDepth, false);
      // The round button needs a line to sit on; with none (flat list, last step) a full-width row does its job.
      const onLine = kidDepth > depth;
      if (canFold && onLine) rows[lineFrom].toggle = { key: n.key, open: !folded, level: depth, parent: n.head.person, children: kidPeople };
      if (folded) {
        rows.push({ row: { kind: 'fold', key: n.key, state: 'folded', parent: n.head.person, children: kidPeople, onLine }, depth: kidDepth, lines: [] });
        for (const k of n.kids) hidden(k, [...path, n.key]);
        return;
      }
      if (canFold && !onLine) rows.push({ row: { kind: 'fold', key: n.key, state: 'open', parent: n.head.person, children: kidPeople, onLine }, depth, lines: [] });
      const childRows: number[] = [];
      for (const k of n.kids) {
        childRows.push(rows.length);
        walk(k, kidDepth, treeDepth + 1, [...path, n.key]);
      }
      // A line only where the children step in: at the last step it would run into their avatars.
      if (childRows.length && onLine) {
        const last = childRows[childRows.length - 1];
        for (let i = lineFrom; i <= last; i++) rows[i].lines.push({ level: depth, kind: i === lineFrom ? 'start' : i === last ? 'end' : 'pass' });
      }
    };
    for (const n of nodes) {
      const first = rows.length;
      walk(n, 0, 0, []);
      rows[first].start = true;
    }
    for (const r of rows) r.lines.sort((a, b) => a.level - b.level);
    return rows;
  };

  const sections: ThreadSection[] = [];
  const main = flatten(forest(false), Number.isFinite(maxDepth) ? maxDepth : Number.MAX_SAFE_INTEGER, true);
  if (main.length) sections.push({ key: 'main', title: 'Eldest first', rows: main });
  // "Not linked yet" never has steps or lines (RULES 5.5): each household is a short list of its own.
  const rest = flatten(forest(true), 0, false);
  if (rest.length) {
    const n = rest.filter((r) => isMember(r.row)).length;
    // Each household (a line of its own) of two or more gets its label on its first row.
    rest.forEach((r, i) => {
      if (!r.start) return;
      const names: string[] = [];
      for (let j = i; j < rest.length && (j === i || !rest[j].start); j++) {
        const row = rest[j].row;
        if (isMember(row)) names.push(displayName(row.person));
      }
      const label = householdLabel(names);
      if (label) r.household = { label, sentence: `${label}. Not linked to the rest of the family yet.` };
    });
    sections.push({
      key: 'loose',
      title: n > 1 ? `Not linked yet · ${n} people` : 'Not linked yet',
      hint: 'Tap a person to link them.',
      rows: rest,
    });
  }
  return sections;
}

/**
 * The household label under "Not linked yet" (backlog batch 1, item 2): names in page order.
 * "Jojy and Jaya", "Jojy, Jaya and Kiran", "Jojy, Jaya and 2 more"; null for one person alone.
 */
export function householdLabel(names: string[]): string | null {
  if (names.length < 2) return null;
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]}`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`;
}

/** A quiet add row on the family page (round-2 audit, "A only"). */
export interface FamilyAddRow {
  key: string;
  /** What the find screen is for: the head's father or mother, or a child. */
  target: 'parent' | 'child';
  person: Person;
  /** One line (6.7): "Add Ouseph's father or mother", "Add a child of Ouseph". */
  label: string;
  /** Steps in: 0 above the head, 1 for the child row (on the head's line). */
  depth: number;
}

/**
 * Which lines of the family page get add rows: this one function, so the fallback in the round-2
 * audit (a child row on more lines) is a small change here (B-req 30). Today, for each top line
 * in "Eldest first" whose head was born here (not a "Name not added" parent, not someone who
 * married in):
 * - "Add Ouseph's father or mother" just above the head, when the head has no father or mother;
 * - "Add a child of Ouseph" closing the line, one step in.
 * No other add rows, at any size: none for a head's brother or sister, second wife or second
 * parent, and none under "Not linked yet". The foot row and the hint are the screen's.
 * `before` and `after` are keyed by the index of the section's row they sit before or after.
 */
export function familyAddRows(index: TreeIndex, sec: ThreadSection): { before: Map<number, FamilyAddRow>; after: Map<number, FamilyAddRow> } {
  const before = new Map<number, FamilyAddRow>();
  const after = new Map<number, FamilyAddRow>();
  if (sec.key !== 'main') return { before, after };
  const starts = sec.rows.map((r, i) => (r.start ? i : -1)).filter((i) => i >= 0);
  starts.forEach((i, n) => {
    const head = sec.rows[i].row;
    if (!isMember(head) || head.kind !== 'born' || head.person.isPlaceholder) return;
    const p = head.person;
    const who = nameInLabel(p);
    const real = (q: Person | undefined) => !!q && !q.isPlaceholder;
    if (!real(index.father(p)) && !real(index.mother(p))) before.set(i, { key: `parent-${p.id}`, target: 'parent', person: p, label: `Add ${who}'s father or mother`, depth: 0 });
    const end = (starts[n + 1] ?? sec.rows.length) - 1;
    after.set(end, { key: `child-${p.id}`, target: 'child', person: p, label: `Add a child of ${who}`, depth: 1 });
  });
  return { before, after };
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
 * - spouse: men (for a woman) or women (for a man) born here with no husband or wife added (she may
 *   have one already: a second marriage).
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
    // A second husband or wife is allowed (code review M3): only the ones already linked are left out.
    const want = p.gender === 'f' ? 'm' : p.gender === 'm' ? 'f' : null;
    list = born.filter((c) => (!want || c.gender === want) && !index.spouses(c).some(real) && !p.spouseIds.includes(c.id));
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

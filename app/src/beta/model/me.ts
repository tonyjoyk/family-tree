import { familyCards, type FamilyCardData } from './familyPage';
import type { TreeIndex } from './graph';
import { birthFamilyId, cleanFamilyName, otherFamilies } from './labels';
import type { Family, Id, Person } from './types';

/**
 * "Who you are", on this phone, per tree (your-families-step1.md, sections 3 and 4). Never on the
 * server, never in the tree's file. It is not proof of who she is: it only decides what she sees
 * first. Pure: the storage is ui/me.ts.
 */
export interface Me {
  /** The person she said she is; null: not chosen. */
  id: Id | null;
  /** "Which one is you?" was answered or passed with "Not now": it is not asked again. */
  asked: boolean;
  /** The one of her families she looked at last. */
  last: Id | null;
}

export const NO_ME: Me = { id: null, asked: false, last: null };

/** A stored entry, read tolerantly; null when nothing (or nothing readable) is stored. */
export function parseMe(raw: string | null): Me | null {
  if (!raw) return null;
  try {
    const m = JSON.parse(raw) as Partial<Me> | null;
    if (!m || typeof m !== 'object') return null;
    return { id: typeof m.id === 'string' && m.id ? m.id : null, asked: m.asked === true, last: typeof m.last === 'string' && m.last ? m.last : null };
  } catch {
    return null;
  }
}

/** Someone who can be "you": in the tree, a real person (not "Name not added"), living. A person in memory never can. */
export function choosable(index: TreeIndex, id: Id | null | undefined): Person | null {
  const p = index.get(id);
  return p && !p.isPlaceholder && !p.inMemory ? p : null;
}

/** The tree's home family: the family named like the tree, else the first family. Null when the tree has none. */
export function homeFamily(index: TreeIndex, treeName: string): Family | null {
  const want = cleanFamilyName(treeName).toLowerCase();
  return index.families.find((f) => cleanFamilyName(f.name).toLowerCase() === want) ?? index.families[0] ?? null;
}

/**
 * The family she married into (section 3, as built after the batch 1 review). For a woman, or
 * anyone whose gender is not set:
 * 1. her husband's birth family. With two husbands born in other families (a remarriage), the one
 *    she has children with; if both or neither, the one linked last, the most recent marriage;
 * 2. else a child's birth family, as `otherFamilies` (rule 3): a widow whose husband is not in the
 *    tree, or is "Name not added"; this also wins over a later husband when her children's father is
 *    "Name not added". With children in two families, the one most were born in, the
 *    youngest child's on a tie;
 * 3. else, for anyone, the family they were added from and not linked to yet (`joinedFamilyId`).
 * Never her own birth family. A man whose wife married in has one family, his own (section 8).
 */
export function marriedFamilyId(index: TreeIndex, p: Person): Id | null {
  const own = birthFamilyId(index, p);
  const other = (f: Id | null): f is Id => !!f && f !== own;
  if (p.gender !== 'm') {
    const kids = index.children(p).filter((c) => !c.isPlaceholder);
    // Linked last first. A husband: a man, or (her gender not set) anyone but a woman.
    const husbands = index
      .spouses(p)
      .filter((s) => !s.isPlaceholder && (s.gender === 'm' || (p.gender == null && s.gender !== 'f')) && other(birthFamilyId(index, s)))
      .reverse();
    const withKids = husbands.find((s) => kids.some((c) => index.parents(c).some((x) => x.id === s.id)));
    // Her children's father is "Name not added": the children's family (rule 2) wins over a later husband's.
    const unnamedFather = !withKids && kids.some((c) => index.parents(c).some((x) => x.isPlaceholder && x.id !== p.id));
    const husband = withKids ?? (unnamedFather ? undefined : husbands[0]);
    if (husband) return birthFamilyId(index, husband);
    // Youngest first, so the youngest's family wins a tie.
    const counts = new Map<Id, number>();
    for (const c of [...kids].reverse()) {
      const f = birthFamilyId(index, c);
      if (other(f)) counts.set(f, (counts.get(f) ?? 0) + 1);
    }
    let best: Id | null = null;
    for (const [f, n] of counts) if (best === null || n > counts.get(best)!) best = f;
    if (best) return best;
  }
  const j = p.joinedFamilyId;
  return j && j !== own && index.family(j) ? j : null;
}

/**
 * Her families (section 3): the family she was born in and the family she married into, where each
 * exists in the tree; two at most. The tree's home family first when it is one of hers, else the
 * family she was born in first.
 */
export function myFamilies(index: TreeIndex, p: Person, treeName: string): Family[] {
  const born = birthFamilyId(index, p);
  const married = marriedFamilyId(index, p);
  const ids = [born, married].filter((x, i, a): x is Id => !!x && a.indexOf(x) === i);
  const home = homeFamily(index, treeName);
  if (home && ids.includes(home.id)) ids.sort((a, b) => Number(b === home.id) - Number(a === home.id));
  return ids.map((id) => index.family(id)!).filter(Boolean);
}

/**
 * Home, "Your families" first (owner, 29 Dec 2026): when the phone knows who she is, her own families
 * (born into and married into, as `myFamilies`) are the big cards, and every other family, "No family
 * yet" too, is "related", in Home's order (the largest first). Null when nobody is chosen or she has
 * no family of her own: Home lists every family, as before.
 */
export function homeSections(index: TreeIndex, treeName: string, meId: Id | null | undefined): { yours: FamilyCardData[]; related: FamilyCardData[] } | null {
  const p = choosable(index, meId);
  const mine = p ? myFamilies(index, p, treeName) : [];
  if (!mine.length) return null;
  const all = familyCards(index);
  const yours = mine.map((f) => all.find((c) => c.family?.id === f.id) ?? { family: f, count: 0 });
  return { yours, related: all.filter((c) => !mine.some((f) => f.id === c.family?.id)) };
}

/**
 * The related row's second part: "Gomez and Thomas", "Gomez, Thomas and 3 more" (names without
 * "family"). "No family yet" is not a family: it is never named or counted, unless it is all there is.
 */
export function relatedNames(cards: { family: Family | null }[]): string {
  const names = cards.flatMap((c) => (c.family ? [cleanFamilyName(c.family.name)] : []));
  if (!names.length) return cards.length ? 'No family yet' : '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names[0]}, ${names[1]} and ${names.length - 2} more`;
}

/**
 * The "Related families" page: the families, then "No family yet" on its own, last (it is not a
 * family). Null with nobody chosen or nothing related: the page shows Home instead.
 */
export function relatedPage<C extends { family: Family | null }>(split: { yours: C[]; related: C[] } | null): { families: C[]; none: C | null } | null {
  if (!split?.related.length) return null;
  return { families: split.related.filter((c) => c.family), none: split.related.find((c) => !c.family) ?? null };
}

/**
 * Story F (5.5): the tabs of a family page. Her two families, the tree's home family first, when
 * the page is one of them; null on any other page, with one family or none, or when nobody is chosen.
 */
export function showTabs(index: TreeIndex, treeName: string, meId: Id | null | undefined, familyId: Id | null): Family[] | null {
  const p = choosable(index, meId);
  if (!p || !familyId) return null;
  const mine = myFamilies(index, p, treeName);
  return mine.length === 2 && mine.some((f) => f.id === familyId) ? mine : null;
}

/**
 * The family page she lands on (routing rule 2): `last` while it is still one of hers, else the
 * first of her families; with no family of her own, the tree's home family. Null: the tree has no
 * family (Home stays).
 */
export function landingFamily(index: TreeIndex, treeName: string, me: Me): Id | null {
  const p = choosable(index, me.id);
  const mine = p ? myFamilies(index, p, treeName) : [];
  if (me.last && mine.some((f) => f.id === me.last)) return me.last;
  // No family of his own (a man who married in, his family not set): where a family page shows him,
  // the group "Which one is you?" lists him under (code review of E, 1).
  const placed = p && !mine.length ? (otherFamilies(index, p).linked[0] ?? otherFamilies(index, p).notLinked) : null;
  return mine[0]?.id ?? placed ?? homeFamily(index, treeName)?.id ?? null;
}

/** What opening a tree shows (section 4). */
export type EntryStep =
  /** Rule 1: a link to a person, a family or any inner page: that page, nothing else. */
  | { kind: 'page' }
  /** Rules 2 and 6: a family page (null: the tree has no family, so Home stays). */
  | { kind: 'family'; familyId: Id | null }
  /** Rules 3 and 4: the welcome page, "For Rosa" when `named`. */
  | { kind: 'welcome'; named: Id | null }
  /** Rule 5 (and 7): "Which one is you?", once, with no welcome. */
  | { kind: 'who' };

export interface EntryInput {
  /** 'home': `/t/<key>` itself; 'inner': any page inside the tree. */
  path: 'home' | 'inner';
  /** The person named by `#p=`, as read from the link (not yet checked). */
  named: Id | null;
  /** What this phone keeps for this tree; null when nothing is kept. */
  me: Me | null;
  /** The tree was not on this phone before this visit. */
  newToPhone: boolean;
}

/**
 * The step for opening a tree, and `me` as it should now be kept (rule 7 clears a person no longer
 * in the tree). A name on the link counts only when it is a living person of this tree.
 */
export function entryStep(index: TreeIndex, treeName: string, input: EntryInput): { step: EntryStep; me: Me | null } {
  let me = input.me;
  // Rule 7: she was removed, made one with another person (the app does not know which was kept), or is in memory now.
  if (me?.id && !choosable(index, me.id)) me = { ...NO_ME };
  if (input.path === 'inner') return { step: { kind: 'page' }, me };
  if (me?.id) return { step: { kind: 'family', familyId: landingFamily(index, treeName, me) }, me };
  const named = choosable(index, input.named)?.id ?? null;
  if (named) return { step: { kind: 'welcome', named }, me };
  const home = homeFamily(index, treeName)?.id ?? null;
  if (me?.asked) return { step: { kind: 'family', familyId: home }, me };
  if (input.newToPhone && !me) return { step: { kind: 'welcome', named: null }, me };
  return { step: afterWelcome(index, treeName), me };
}

/** After the plain welcome (and rule 5): "Which one is you?", or the home family page when nobody can be chosen yet. */
export function afterWelcome(index: TreeIndex, treeName: string): EntryStep {
  if (!index.people.some((p) => choosable(index, p.id))) return { kind: 'family', familyId: homeFamily(index, treeName)?.id ?? null };
  return { kind: 'who' };
}

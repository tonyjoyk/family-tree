import type { FamilyGraph } from '../model/graph';
import type { Person, PersonId } from '../model/types';
import { householdCount, peopleCount, personCard, type CardContext, type PersonCardModel } from './cards';
import { isMarriedInViewer, sideTitle, viewerFamilies, type ViewerFamily } from './families';
import type { RelationsTable } from './relations';

/**
 * Home, "My family" (P4): one rule for any viewer. Sections with no one in
 * them are hidden, except the married-in viewer's own family, which shows a
 * dashed box when empty.
 *
 * Order for a viewer born into the family:
 *   1 My household (spouse and children; if neither, parents then siblings).
 *     A child with their own family appears once, in section 2.
 *   2 My children's families     3 My brothers' and sisters' families
 *   4 My parents (if not in 1)   5 Grandparents (Dad's side, then Mom's)
 *   6 "Kokkad (Dad's side)", "Chempakamattom (Mom's side)": house names
 *     come from the parents' houses in the data
 *   7 "<Spouse>'s family" (spouse's parents)
 *   8 Further family (collapsed)
 * For a married-in viewer (D10, P4): 1, 7, 2, 3, then "My own family (House)"
 * holding 4 to 6.
 *
 * No hint lines on Home (P2); household cards end with a "See ... family" row (P3).
 */

export interface HouseholdModel {
  headId: PersonId;
  /** The blood relative, then their spouse. No children on Home. */
  rows: PersonCardModel[];
  count: number;
  /** "See Achachan's family, 7 people". Re-centres on the head. */
  seeLabel: string;
}

export type HomeSection =
  | {
      kind: 'people';
      key: string;
      title: string;
      cards: PersonCardModel[];
      /** Starts collapsed with a count and "Show". */
      collapsed: boolean;
      countLabel: string;
    }
  | {
      kind: 'households';
      key: string;
      title: string;
      households: HouseholdModel[];
      collapsed: boolean;
      countLabel: string;
    }
  | {
      kind: 'group';
      key: string;
      /** "My own family (Puthenpurakkal)". */
      title: string;
      sections: HomeSection[];
      /** Dashed box when the group is empty. */
      empty: { text: string; action: string } | null;
    };

export interface HomeModel {
  viewerId: PersonId;
  viewerName: string;
  marriedInViewer: boolean;
  /** "Kokkad (Dad's side)", "Chempakamattom (Mom's side)" (see families.ts). */
  families: ViewerFamily[];
  sections: HomeSection[];
}

const FLAT_THRESHOLD = 6;
const HOUSEHOLD_THRESHOLD = 4;

export function buildHome(graph: FamilyGraph, relations: RelationsTable): HomeModel {
  const viewerId = relations.viewerId;
  const viewer = graph.require(viewerId);
  const ctx: CardContext = { graph, relations };
  const card = (p: Person) => personCard(ctx, p.id);

  const spouses = graph.spousesOf(viewerId);
  const spouse = spouses[0];
  const children = graph.childrenOf(viewerId);
  const parents = graph.parentsOf(viewerId);
  const siblings = graph.siblingsOf(viewerId);
  const father = graph.fatherOf(viewerId);
  const mother = graph.motherOf(viewerId);

  const hasFamily = (p: Person) => graph.spousesOf(p.id).length > 0 || graph.childrenOf(p.id).length > 0;
  const household = (head: Person): HouseholdModel => {
    const headCard = card(head);
    const rows = [headCard, ...graph.spousesOf(head.id).slice(0, 1).map(card)];
    const count = householdCount(graph, head.id);
    return { headId: head.id, rows, count, seeLabel: `See ${headCard.familyWord}'s family, ${peopleCount(count)}` };
  };

  const peopleSection = (key: string, title: string, people: Person[], neverCollapse = false): HomeSection | null =>
    people.length
      ? {
          kind: 'people',
          key,
          title,
          cards: people.map(card),
          collapsed: !neverCollapse && people.length > FLAT_THRESHOLD,
          countLabel: peopleCount(people.length),
        }
      : null;
  const householdSection = (key: string, title: string, heads: Person[]): HomeSection | null =>
    heads.length
      ? {
          kind: 'households',
          key,
          title,
          households: heads.map(household),
          collapsed: heads.length > HOUSEHOLD_THRESHOLD,
          countLabel: peopleCount(heads.length),
        }
      : null;

  // 1. My household. A child with a family of their own is shown once, in section 2 (as on A9).
  const ownHousehold =
    spouses.length || children.length ? [...spouses, ...children.filter((c) => !hasFamily(c))] : [...parents, ...siblings];
  const s1 = peopleSection('household', 'My household', ownHousehold, true);
  // 2, 3
  const s2 = householdSection('childrenFamilies', "My children's families", children.filter(hasFamily));
  const s3 = householdSection('siblingFamilies', "My brothers' and sisters' families", siblings.filter(hasFamily));
  // 4. My parents, when not already in 1
  const parentsShown = !(spouses.length || children.length) ? [] : parents;
  const parentHead = father ?? mother;
  const s4 =
    parentsShown.length && parentHead ? householdSection('parents', 'My parents', [parentHead]) : null;
  // 5. Grandparents, Dad's side then Mom's side
  const grandparents = [
    ...(father ? graph.parentsOf(father.id) : []),
    ...(mother ? graph.parentsOf(mother.id) : []),
    ...parents.filter((p) => p !== father && p !== mother).flatMap((p) => graph.parentsOf(p.id)),
  ];
  const s5 = peopleSection('grandparents', 'Grandparents', uniq(grandparents), true);
  // 6. Dad's side, Mom's side: one household card per sibling of that parent
  const s6dad = father ? householdSection('dadsSide', sideTitle(graph, father, "Dad's side"), graph.siblingsOf(father.id)) : null;
  const s6mom = mother ? householdSection('momsSide', sideTitle(graph, mother, "Mom's side"), graph.siblingsOf(mother.id)) : null;
  // 7. Spouse's family: the spouse's parents
  let s7: HomeSection | null = null;
  if (spouse) {
    const sFather = graph.fatherOf(spouse.id);
    const sMother = graph.motherOf(spouse.id);
    const head = sFather ?? sMother;
    if (head) s7 = householdSection('spouseFamily', `${spouse.calledName ?? 'Spouse'}'s family`, [head]);
  }

  // 8. Further family: blood relatives not covered above.
  const covered = new Set<PersonId>([viewerId, ...ownHousehold.map((p) => p.id), ...grandparents.map((p) => p.id)]);
  const coverHousehold = (headId: PersonId) => {
    covered.add(headId);
    for (const s of graph.spousesOf(headId)) covered.add(s.id);
    for (const d of graph.descendantsOf(headId)) {
      covered.add(d);
      for (const s of graph.spousesOf(d)) covered.add(s.id);
    }
  };
  for (const sec of [s2, s3, s4, s6dad, s6mom, s7]) {
    if (sec?.kind === 'households') sec.households.forEach((h) => coverHousehold(h.headId));
  }
  for (const p of [...children, ...siblings]) coverHousehold(p.id);
  const further = relations
    .all()
    .filter((r) => r.category === 'blood' && !covered.has(r.personId))
    .map((r) => graph.require(r.personId));
  const s8: HomeSection | null = further.length
    ? { kind: 'people', key: 'further', title: 'Further family', cards: further.map(card), collapsed: true, countLabel: peopleCount(further.length) }
    : null;

  // Married-in viewer: joined the spouse's family (see families.ts).
  const marriedInViewer = isMarriedInViewer(graph, viewerId);

  const present = (list: (HomeSection | null)[]) => list.filter((s): s is HomeSection => !!s);
  let sections: HomeSection[];
  if (marriedInViewer) {
    const own = present([s4, s5, s6dad, s6mom]);
    const houseName = graph.house(viewer.houseId)?.name;
    const group: HomeSection = {
      kind: 'group',
      key: 'ownFamily',
      title: houseName ? `My own family (${houseName})` : 'My own family',
      sections: own,
      empty: own.length ? null : { text: 'No one from your own family has been added.', action: 'Add my family' },
    };
    sections = present([s1, s7, s2, s3, group, s8]);
  } else {
    sections = present([s1, s2, s3, s4, s5, s6dad, s6mom, s7, s8]);
  }

  return { viewerId, viewerName: viewer.calledName ?? '', marriedInViewer, families: viewerFamilies(graph, viewerId), sections };
}

function uniq(people: Person[]): Person[] {
  const seen = new Set<PersonId>();
  return people.filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)));
}

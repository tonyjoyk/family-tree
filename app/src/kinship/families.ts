import type { FamilyGraph } from '../model/graph';
import type { HouseId, Person, PersonId } from '../model/types';

/**
 * Families (houses) as data. A person is born into one house (Person.houseId)
 * and can join another by marriage. Nothing here names a family: every name
 * comes from the user's data.
 *
 * A viewer's families come from their parents' houses: Tony sees
 * "Dad's side · Kokkad family" and "Mom's side · Chempakamattom family". A
 * married-in viewer also sees the family they joined: "By marriage · Kokkad
 * family". The father's and mother's houses are derived, never stored on the
 * viewer (Person.houseId stays "born into").
 */

export type FamilyVia = 'dad' | 'mom' | 'own' | 'marriage';

export interface ViewerFamily {
  houseId: HouseId;
  /** "Kokkad". */
  name: string;
  via: FamilyVia;
  /** "Dad's side · Kokkad family". */
  label: string;
}

const VIA_WORDS: Record<FamilyVia, string | null> = {
  dad: "Dad's side",
  mom: "Mom's side",
  own: null,
  marriage: 'By marriage',
};

/** "Dad's side · Kokkad family", "Kokkad family", or "Dad's side" with no name. */
export function familyHeader(side: string | null, houseName: string | undefined): string {
  if (side && houseName) return `${side} · ${houseName} family`;
  if (houseName) return `${houseName} family`;
  return side ?? '';
}

export function viewerFamilies(graph: FamilyGraph, viewerId: PersonId): ViewerFamily[] {
  const viewer = graph.require(viewerId);
  const out: ViewerFamily[] = [];
  const add = (houseId: HouseId | undefined, via: FamilyVia) => {
    const name = graph.house(houseId)?.name;
    if (!houseId || !name || out.some((f) => f.houseId === houseId)) return;
    const words = VIA_WORDS[via];
    out.push({ houseId, name, via, label: familyHeader(words, name) });
  };
  add(graph.fatherOf(viewerId)?.houseId, 'dad');
  add(graph.motherOf(viewerId)?.houseId, 'mom');
  if (!out.length) add(viewer.houseId, 'own');
  if (isMarriedInViewer(graph, viewerId)) add(graph.currentSpouse(viewerId)?.houseId, 'marriage');
  return out;
}

/** "Dad's side · Kokkad family", or just "Dad's side" when the parent's house is not recorded. */
export function sideTitle(graph: FamilyGraph, parent: Person | undefined, side: "Dad's side" | "Mom's side"): string {
  return familyHeader(side, graph.house(parent?.houseId)?.name);
}

/**
 * A married-in viewer (P4, D10) joined their spouse's family: Mini, Lissy,
 * Bibin. Home then puts the spouse's family before their own.
 *
 * There is no "main family" in the data, so this is read from the tree: the
 * viewer has a husband or wife of another house, and more of the spouse's
 * birth family is recorded than of the viewer's own. Shared children and
 * grandchildren are not counted on either side. A tie is not married in.
 */
export function isMarriedInViewer(graph: FamilyGraph, viewerId: PersonId): boolean {
  const viewer = graph.require(viewerId);
  const spouse = graph.currentSpouse(viewerId);
  if (!spouse) return false;
  if (viewer.houseId && viewer.houseId === spouse.houseId) return false;
  return birthFamilySize(graph, spouse.id) > birthFamilySize(graph, viewerId);
}

/** Blood relatives who are not the person's own descendants. */
function birthFamilySize(graph: FamilyGraph, id: PersonId): number {
  const descendants = graph.descendantsOf(id);
  let n = 0;
  for (const p of graph.allPeople()) {
    if (p.id !== id && !descendants.has(p.id) && graph.isBlood(id, p.id)) n++;
  }
  return n;
}

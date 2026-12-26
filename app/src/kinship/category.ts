import type { FamilyGraph } from '../model/graph';
import type { PersonId } from '../model/types';
import type { KinStep } from './path';

/**
 * How a person stands to the viewer. Always computed, never stored (D10).
 *
 * - self
 * - blood: shares an ancestor with the viewer (parents, grandparents and
 *   descendants count; Tony's mother is blood for Tony, so never "married in")
 * - spouse: the viewer's own husband or wife
 * - spouseFamily: a blood relative of the viewer's spouse who is not the
 *   viewer's blood relative (Annu's father, for Bibin)
 * - marriedIn: married to a blood relative of the viewer or of the viewer's
 *   spouse, and not a blood relative of either (Lissy and Bibin, for Tony).
 *   This is Winston's amended D10 rule, so that for Lissy her own husband is
 *   never "married in" to her own family.
 * - inLawFamily: everyone else on the graph, reached through a married-in
 *   person: their birth family (Ouseph, Shaju for Tony)
 * - unrelated: not connected to the viewer at all
 */
export type Category = 'self' | 'blood' | 'spouse' | 'spouseFamily' | 'marriedIn' | 'inLawFamily' | 'unrelated';

/**
 * Which part of the viewer's family a person sits in.
 * - immediate: parents, siblings, own spouse, descendants and their spouses
 * - dad / mom: the first step of the path is Dad or Mom ("Mom's side is
 *   simply the first step of the path")
 * - spouse: reached through the viewer's spouse ("Annu's family")
 */
export type Side = 'self' | 'immediate' | 'dad' | 'mom' | 'spouse' | 'unknown';

export function computeCategory(
  graph: FamilyGraph,
  viewerId: PersonId,
  targetId: PersonId,
  reachable: boolean,
): Category {
  if (viewerId === targetId) return 'self';
  if (!reachable) return 'unrelated';
  if (graph.isBlood(viewerId, targetId)) return 'blood';
  const spouses = graph.spousesOf(viewerId, { includeDivorced: true });
  if (spouses.some((s) => s.id === targetId)) return 'spouse';
  if (spouses.some((s) => graph.isBlood(s.id, targetId))) return 'spouseFamily';
  const partners = graph.spousesOf(targetId, { includeDivorced: true });
  const family = (id: PersonId) =>
    graph.isBlood(viewerId, id) || spouses.some((s) => s.id === id || graph.isBlood(s.id, id));
  if (partners.some((partner) => partner.id !== viewerId && family(partner.id))) return 'marriedIn';
  return 'inLawFamily';
}

export function computeSide(graph: FamilyGraph, steps: KinStep[]): Side {
  if (steps.length === 0) return 'self';
  const first = steps[0];
  if (steps.length === 1) return 'immediate';
  if (first.kind === 'parent') {
    if (first.gender === 'male') return 'dad';
    if (first.gender === 'female') return 'mom';
    return 'unknown';
  }
  if (first.kind === 'spouse') return 'spouse';
  return 'immediate';
}

/** The tag shown on a FocusCard and in Details only, never on a card (D10). */
export type HouseTag = { kind: 'marriedIn' | 'from'; houseName: string } | null;

/**
 * - "Married in, from the Chiramel family" for a married-in person.
 * - "From the Chiramel family" for an in-law's birth family (Shaju), for the
 *   spouse's family when the house differs from the viewer's, and for a blood
 *   relative of another house who married into their children's house (Tony's
 *   mother: "From the Chempakamattom family", never "married in"). Annu Chechi, who
 *   married out, gets no tag: her house is Tony's.
 * - Nothing otherwise, and nothing when the house is not recorded.
 */
export function computeHouseTag(
  graph: FamilyGraph,
  viewerId: PersonId,
  targetId: PersonId,
  category: Category,
): HouseTag {
  const target = graph.get(targetId);
  const houseName = graph.house(target?.houseId)?.name;
  if (!target || !houseName || category === 'self') return null;
  const viewerHouse = graph.get(viewerId)?.houseId;
  switch (category) {
    case 'marriedIn':
      return { kind: 'marriedIn', houseName };
    case 'inLawFamily':
    case 'spouseFamily':
      return target.houseId !== viewerHouse ? { kind: 'from', houseName } : null;
    case 'blood':
    case 'spouse': {
      if (target.houseId === viewerHouse) return null;
      const kids = graph.childrenOf(targetId).filter((k) => k.houseId);
      if (kids.length && kids.every((k) => k.houseId !== target.houseId)) return { kind: 'from', houseName };
      return null;
    }
    default:
      return null;
  }
}

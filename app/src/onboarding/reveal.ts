import { personCard, type PersonCardModel } from '../kinship/cards';
import { sideTitle } from '../kinship/families';
import type { RelationsTable } from '../kinship/relations';
import type { FamilyGraph } from '../model/graph';

/**
 * O6 "Your family has started": the two sides as two families, from what the
 * user typed. Variants (onboarding-first-family.md 2.3, O6): no family name,
 * one parent skipped, the same family on both sides, both parents skipped.
 */
export interface RevealGroup {
  key: 'dad' | 'mom';
  /** "Dad's side · <house> family". Shown in capitals, as the kit's group header. */
  title: string;
  /** Null when that parent was skipped: a dashed box, "Not added yet." */
  card: PersonCardModel | null;
}

export interface RevealModel {
  title: string;
  me: PersonCardModel;
  groups: RevealGroup[];
  helper: string;
  button: string;
}

export const NOT_ADDED_YET = 'Not added yet.';

export function buildReveal(graph: FamilyGraph, relations: RelationsTable): RevealModel {
  const meId = relations.viewerId;
  const ctx = { graph, relations };
  const father = graph.fatherOf(meId);
  const mother = graph.motherOf(meId);
  const groups: RevealGroup[] = [
    { key: 'dad', title: sideTitle(graph, father, "Dad's side"), card: father ? personCard(ctx, father.id) : null },
    { key: 'mom', title: sideTitle(graph, mother, "Mom's side"), card: mother ? personCard(ctx, mother.id) : null },
  ];
  const fatherHouse = graph.house(father?.houseId);
  const motherHouse = graph.house(mother?.houseId);
  let helper: string;
  if (!father && !mother) helper = 'Add your parents from My family when you are ready.';
  else if (fatherHouse && fatherHouse.id === motherHouse?.id) helper = `Both sides are the ${fatherHouse.name} family.`;
  else if (father && mother) helper = 'Two sides, two families. Everyone you add next goes to the right side.';
  else helper = 'Everyone you add next goes to the right side.';
  return {
    title: father || mother ? 'Your family has started' : 'You are in. Now add your family',
    me: personCard(ctx, meId),
    groups,
    helper,
    button: 'See my family',
  };
}

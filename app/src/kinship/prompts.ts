import type { FamilyGraph } from '../model/graph';
import { allowedSlots, type RelativeSlot } from '../model/operations';
import type { Person, PersonId } from '../model/types';

/**
 * "Add next" prompts on Home (onboarding-first-family.md 4.2): the kit's empty
 * box with one sentence, one button and "Not for me". At most three: one in
 * My household, one for Dad's side, one for Mom's side. Fixed order, no
 * timers: a prompt leaves when the person is added or the user taps
 * "Not for me", and nothing comes back by itself.
 */

export type PromptPlace = 'household' | 'grandparents' | 'dadsSide' | 'momsSide';

export type PromptTarget =
  /** Opens the add flow on this person, with only these rows (D1 then D2). */
  | { kind: 'add'; centreId: PersonId; slots: RelativeSlot[] }
  | { kind: 'details'; personId: PersonId };

export interface HomePrompt {
  /** Stable key for "Not for me", e.g. "household.siblings", "dad.parents". */
  key: string;
  place: PromptPlace;
  text: string;
  action: string;
  target: PromptTarget;
}

export function buildHomePrompts(graph: FamilyGraph, viewerId: PersonId, dismissed: ReadonlySet<string> = new Set()): HomePrompt[] {
  const me = graph.get(viewerId);
  if (!me) return [];
  const open = (p: HomePrompt | null): p is HomePrompt => !!p && !dismissed.has(p.key);
  const add = (centre: Person, wanted: RelativeSlot[]): PromptTarget | null => {
    const allowed = allowedSlots(graph, centre.id);
    const slots = wanted.filter((s) => allowed.includes(s));
    return slots.length ? { kind: 'add', centreId: centre.id, slots } : null;
  };
  const prompt = (key: string, place: PromptPlace, text: string, action: string, target: PromptTarget | null): HomePrompt | null =>
    target ? { key, place, text, action, target } : null;

  const father = graph.fatherOf(me.id);
  const mother = graph.motherOf(me.id);
  const out: HomePrompt[] = [];

  // My household: a skipped parent, then siblings, then a husband or wife, then my own details.
  const household = [
    father ? null : prompt('household.father', 'household', 'Your father is not added yet.', 'Add your father', add(me, ['father'])),
    mother ? null : prompt('household.mother', 'household', 'Your mother is not added yet.', 'Add your mother', add(me, ['mother'])),
    graph.siblingsOf(me.id).length
      ? null
      : prompt('household.siblings', 'household', 'Do you have brothers or sisters?', 'Add a brother or sister', add(me, ['brother', 'sister'])),
    graph.spousesOf(me.id, { includeDivorced: true }).length
      ? null
      : prompt('household.spouse', 'household', 'Are you married?', 'Add your husband or wife', add(me, ['husband', 'wife'])),
    me.photoUri || me.birth
      ? null
      : prompt('household.myDetails', 'household', 'Add your photo and birthday.', 'Open my details', { kind: 'details', personId: me.id }),
  ].find(open);
  if (household) out.push(household);

  // Each side: the parent's parents (drawn in Grandparents), then the parent's brothers and sisters.
  const side = (parent: Person | undefined, key: 'dad' | 'mom', place: PromptPlace) => {
    if (!parent) return;
    const name = parent.calledName ?? (key === 'dad' ? 'Your father' : 'Your mother');
    const house = graph.house(parent.houseId)?.name;
    const found = [
      graph.parentsOf(parent.id).length
        ? null
        : prompt(
            `${key}.parents`,
            'grandparents',
            house ? `${name}'s parents, the ${house} family, are not added yet.` : `${name}'s parents are not added yet.`,
            `Add ${name}'s parents`,
            add(parent, ['father', 'mother']),
          ),
      graph.siblingsOf(parent.id).length
        ? null
        : prompt(`${key}.siblings`, place, `Does ${name} have brothers or sisters?`, `Add ${name}'s brother or sister`, add(parent, ['brother', 'sister'])),
    ].find(open);
    if (found) out.push(found);
  };
  side(father, 'dad', 'dadsSide');
  side(mother, 'mom', 'momsSide');
  return out;
}


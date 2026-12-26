import type { FamilyGraph } from '../model/graph';
import type { Person, PersonId } from '../model/types';
import { callLine, displayName, familyWord, initialOf, lineWithAge, Possessive, type CallLine } from './labels';
import type { RelationsTable } from './relations';

/**
 * View models for a PersonCard. Screens render these and nothing else, so a
 * card reads the same on Home, a family page, Search and Dates.
 * Order on a card is fixed (D2): photo, called name, "You call", relationship, hint.
 */
export interface PersonCardModel {
  personId: PersonId;
  name: string;
  initial: string;
  photoUri?: string;
  isPlaceholder: boolean;
  /** The card is the viewer ("This is you. Takes you back to My family"). */
  isViewer: boolean;
  inMemory: boolean;
  /** Null for the viewer. */
  call: CallLine | null;
  /** "Annu Chechi's elder son, age 8". */
  relationshipLine: string;
  /** "Her family: husband, 2 sons", only on family pages and birth-family lists (P2). */
  hint: string | null;
  /** The word for "See ...'s family" rows and titles. */
  familyWord: string;
}

export interface CardContext {
  graph: FamilyGraph;
  relations: RelationsTable;
}

export function personCard(ctx: CardContext, id: PersonId, opts: { hint?: string | null } = {}): PersonCardModel {
  const person = ctx.graph.require(id);
  const rel = ctx.relations.get(id);
  const isViewer = id === ctx.relations.viewerId;
  return {
    personId: id,
    name: displayName(person),
    initial: initialOf(person),
    photoUri: person.photoUri,
    isPlaceholder: !!person.isPlaceholder,
    isViewer,
    inMemory: person.lifeStatus === 'inMemory',
    call: rel ? callLine(person, rel.term) : null,
    relationshipLine: isViewer ? 'This is you' : rel ? lineWithAge(rel) : '',
    hint: opts.hint ?? null,
    familyWord: familyWord(person, rel?.term),
  };
}

/**
 * Family hint line (P2): "His family:" or "Her family:", then "wife" or
 * "husband", then the children ("2 sons", "2 daughters", "2 children" when
 * mixed, "1 son"). Shown only when the person has a spouse or child who is
 * not already on this view. Returns null otherwise.
 */
export function familyHint(graph: FamilyGraph, id: PersonId, onView: Set<PersonId>): string | null {
  const person = graph.require(id);
  const spouses = graph.spousesOf(id);
  const kids = graph.childrenOf(id);
  const family = [...spouses, ...kids];
  if (!family.some((p) => !onView.has(p.id))) return null;

  const parts: string[] = [];
  if (spouses.length === 1) parts.push(spouseWord(spouses[0]));
  else if (spouses.length > 1) parts.push(`${spouses.length} ${spouseWord(spouses[0])}s`);
  if (kids.length) parts.push(childrenWord(kids));
  return `${Possessive(person.gender)} family: ${parts.join(', ')}`;
}

function spouseWord(p: Person): string {
  return p.gender === 'male' ? 'husband' : p.gender === 'female' ? 'wife' : 'husband or wife';
}

function childrenWord(kids: Person[]): string {
  const n = kids.length;
  if (kids.every((k) => k.gender === 'male')) return n === 1 ? '1 son' : `${n} sons`;
  if (kids.every((k) => k.gender === 'female')) return n === 1 ? '1 daughter' : `${n} daughters`;
  return n === 1 ? '1 child' : `${n} children`;
}

/**
 * Count for "See Achachan's family, 7 people" (P3): the blood relative, their
 * spouse, and everyone descended from them, with spouses.
 */
export function householdCount(graph: FamilyGraph, headId: PersonId): number {
  const ids = new Set<PersonId>([headId]);
  for (const s of graph.spousesOf(headId)) ids.add(s.id);
  for (const d of graph.descendantsOf(headId)) {
    ids.add(d);
    for (const s of graph.spousesOf(d)) ids.add(s.id);
  }
  return ids.size;
}

export function peopleCount(n: number): string {
  return n === 1 ? '1 person' : `${n} people`;
}

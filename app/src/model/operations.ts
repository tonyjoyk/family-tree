import { FamilyGraph } from './graph';
import type { BirthInfo, DeathInfo, FamilyData, Gender, LifeStatus, ParentOf, Person, PersonId, Union } from './types';

/**
 * Edits, as pure functions: FamilyData in, new FamilyData out. The repository
 * applies them and saves. Keeping them pure means the same code can later run
 * as a server-side validator (Winston, section 5).
 *
 * Rules:
 * - A new person always joins through a relationship slot (D12 amended by
 *   Winston): no orphan nodes, so the engine can always label them.
 * - The slot implies gender (D14), so the form does not ask for it.
 * - Siblings exist only through a shared parent. Adding a brother to someone
 *   with no recorded parents creates a placeholder parent.
 * - Remove is a soft delete (an admin can bring the person back).
 */

export type RelativeSlot = 'son' | 'daughter' | 'husband' | 'wife' | 'father' | 'mother' | 'brother' | 'sister';

/** Sheet order (D1): Son, Daughter, Husband or Wife, Father, Mother, Brother, Sister. */
export const SLOT_ORDER: RelativeSlot[] = ['son', 'daughter', 'husband', 'wife', 'father', 'mother', 'brother', 'sister'];

export const SLOT_GENDER: Record<RelativeSlot, Gender> = {
  son: 'male',
  daughter: 'female',
  husband: 'male',
  wife: 'female',
  father: 'male',
  mother: 'female',
  brother: 'male',
  sister: 'female',
};

export interface NewPersonInput {
  calledName: string;
  legalName?: string;
  birth?: BirthInfo;
  lifeStatus?: LifeStatus;
  death?: DeathInfo;
  photoUri?: string;
  /** Defaults from the slot (a child takes the father's house). */
  houseId?: string;
}

export interface OperationOptions {
  /** Id for the new person. Defaults to a generated id. */
  id?: PersonId;
  /** ISO timestamp. Defaults to now. */
  now?: string;
}

let counter = 0;
/** Sortable id, safe to make offline (time + counter + random). */
export function newId(prefix = 'p'): string {
  counter = (counter + 1) % 1296;
  return `${prefix}-${Date.now().toString(36)}${counter.toString(36).padStart(2, '0')}${Math.random().toString(36).slice(2, 6)}`;
}

/** The validation message from the spec, or null when the input is fine. */
export function validateNewPerson(input: Pick<NewPersonInput, 'calledName'>): string | null {
  if (!input.calledName || !input.calledName.trim()) return 'Please enter the name the family uses.';
  return null;
}

/** Slots offered in the "Add to ... family" sheet. Invalid options are left out (D1). */
export function allowedSlots(graph: FamilyGraph, centreId: PersonId): RelativeSlot[] {
  const centre = graph.require(centreId);
  const hasSpouse = graph.spousesOf(centreId).length > 0;
  const parents = graph.parentsOf(centreId);
  return SLOT_ORDER.filter((slot) => {
    switch (slot) {
      case 'husband':
        return !hasSpouse && centre.gender !== 'male';
      case 'wife':
        return !hasSpouse && centre.gender !== 'female';
      case 'father':
        return !parents.some((p) => p.gender === 'male') && parents.length < 2;
      case 'mother':
        return !parents.some((p) => p.gender === 'female') && parents.length < 2;
      default:
        return true;
    }
  });
}

export function addRelative(
  data: FamilyData,
  centreId: PersonId,
  slot: RelativeSlot,
  input: NewPersonInput,
  opts: OperationOptions = {},
): { data: FamilyData; personId: PersonId } {
  const error = validateNewPerson(input);
  if (error) throw new Error(error);
  const graph = new FamilyGraph(data);
  const centre = graph.require(centreId);
  if (!allowedSlots(graph, centreId).includes(slot)) {
    throw new Error(`Cannot add a ${slot} to ${centre.calledName ?? centreId}.`);
  }
  const now = opts.now ?? new Date().toISOString();
  const id = opts.id ?? newId();
  const people = [...data.people];
  const parentOf = [...data.parentOf];
  const unions = [...data.unions];

  const person: Person = {
    id,
    calledName: input.calledName.trim(),
    legalName: input.legalName?.trim() || undefined,
    gender: SLOT_GENDER[slot],
    birth: input.birth,
    lifeStatus: input.lifeStatus ?? 'living',
    death: input.death,
    photoUri: input.photoUri,
    houseId: input.houseId,
    createdAt: now,
    updatedAt: now,
  };
  const link = (parentId: PersonId, childId: PersonId): ParentOf => ({ parentId, childId, kind: 'birth' });
  const marry = (a: PersonId, b: PersonId): Union => ({ id: newId('u'), partnerA: a, partnerB: b, end: 'none', startDate: undefined });

  switch (slot) {
    case 'son':
    case 'daughter': {
      const spouse = graph.currentSpouse(centreId);
      parentOf.push(link(centreId, id));
      if (spouse) parentOf.push(link(spouse.id, id));
      const father = centre.gender === 'male' ? centre : spouse?.gender === 'male' ? spouse : undefined;
      person.houseId ??= father?.houseId ?? centre.houseId;
      break;
    }
    case 'husband':
    case 'wife':
      unions.push(marry(centreId, id));
      break;
    case 'father':
    case 'mother': {
      parentOf.push(link(id, centreId));
      const other = graph.parentsOf(centreId)[0];
      if (other && !graph.spousesOf(other.id, { includeDivorced: true }).length) unions.push(marry(other.id, id));
      if (slot === 'father') person.houseId ??= centre.houseId;
      break;
    }
    case 'brother':
    case 'sister': {
      let parents = graph.parentsOf(centreId);
      if (!parents.length) {
        const placeholder: Person = {
          id: newId('p'),
          calledName: null,
          isPlaceholder: true,
          gender: 'unknown',
          lifeStatus: 'unknown',
          createdAt: now,
          updatedAt: now,
        };
        people.push(placeholder);
        parentOf.push(link(placeholder.id, centreId));
        parents = [placeholder];
      }
      for (const p of parents) parentOf.push(link(p.id, id));
      person.houseId ??= centre.houseId;
      break;
    }
  }
  people.push(person);
  return { data: { ...data, people, parentOf, unions }, personId: id };
}

export type PersonPatch = Partial<Omit<Person, 'id' | 'createdAt'>>;

export function updatePerson(data: FamilyData, id: PersonId, patch: PersonPatch, opts: OperationOptions = {}): FamilyData {
  const now = opts.now ?? new Date().toISOString();
  let found = false;
  const people = data.people.map((p) => {
    if (p.id !== id) return p;
    found = true;
    const next: Person = { ...p, ...patch, updatedAt: now };
    // Adding a name to a placeholder makes it a normal person (E4).
    if (patch.calledName && p.isPlaceholder) next.isPlaceholder = false;
    return next;
  });
  if (!found) throw new Error(`Unknown person ${id}`);
  return { ...data, people };
}

/** Soft delete. The person and their edges disappear from every view. */
export function removePerson(data: FamilyData, id: PersonId, opts: OperationOptions = {}): FamilyData {
  return updatePerson(data, id, { deletedAt: opts.now ?? new Date().toISOString() }, opts);
}

/**
 * Duplicate check for the add form (D3): people already in the family with
 * the same called name or alias, ignoring case and spaces. The search builder
 * can swap this for the fuzzy Manglish matcher later.
 */
export function findPossibleDuplicates(graph: FamilyGraph, calledName: string): Person[] {
  const key = normaliseName(calledName);
  if (!key) return [];
  return graph
    .allPeople()
    .filter((p) => [p.calledName ?? '', ...(p.aliases ?? [])].some((n) => normaliseName(n) === key));
}

export function normaliseName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, ' ').trim();
}

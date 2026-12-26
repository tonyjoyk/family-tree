import { FamilyGraph } from './graph';
import type { BirthInfo, DeathInfo, FamilyData, Gender, House, HouseId, LifeStatus, ParentOf, Person, PersonId, Union } from './types';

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

// ---------- First run and houses ----------

/** A phone with no family yet (first run). The sample family is a test and demo fixture only. */
export function emptyFamilyData(): FamilyData {
  return { schemaVersion: 1, meta: {}, people: [], parentOf: [], unions: [], houses: [] };
}

/**
 * The first person on a phone: "me" (O2). The one exception to "every person
 * joins through a relationship slot": there is no one to join yet.
 */
export function addFirstPerson(
  data: FamilyData,
  input: { calledName: string; gender?: Gender },
  opts: OperationOptions = {},
): { data: FamilyData; personId: PersonId } {
  const error = validateNewPerson(input);
  if (error) throw new Error(error);
  const now = opts.now ?? new Date().toISOString();
  const id = opts.id ?? newId();
  const person: Person = {
    id,
    calledName: input.calledName.trim(),
    gender: input.gender ?? 'unknown',
    lifeStatus: 'living',
    createdAt: now,
    updatedAt: now,
  };
  return { data: { ...data, people: [...data.people, person] }, personId: id };
}

/** Family names match ignoring case and spaces: "kokkad " is "Kokkad", "Chempaka mattom" is "Chempakamattom". */
export function houseNameKey(name: string): string {
  return normaliseName(name).replace(/\s/g, '');
}

/**
 * Houses with this family name (or alias), ignoring case and spaces. A match
 * is never merged silently: the screen asks "Is this the same family?" (O4b).
 */
export function findHouseByName(data: FamilyData, name: string): House[] {
  const key = houseNameKey(name);
  if (!key) return [];
  return data.houses.filter((h) => [h.name, ...(h.aliases ?? [])].some((n) => houseNameKey(n) === key));
}

/** Insert a house. Returns the new id. */
export function addHouse(data: FamilyData, name: string, opts: { id?: HouseId } = {}): { data: FamilyData; houseId: HouseId } {
  const houseId = opts.id ?? newId('h');
  return { data: { ...data, houses: [...data.houses, { id: houseId, name: name.trim() }] }, houseId };
}

export function renameHouse(data: FamilyData, houseId: HouseId, name: string): FamilyData {
  return { ...data, houses: data.houses.map((h) => (h.id === houseId ? { ...h, name: name.trim() } : h)) };
}

/** Drop a house no living record points at (after a family name was changed or cleared). */
export function dropHouseIfUnused(data: FamilyData, houseId: HouseId | undefined): FamilyData {
  if (!houseId || data.people.some((p) => p.houseId === houseId)) return data;
  return { ...data, houses: data.houses.filter((h) => h.id !== houseId) };
}

/** People (not removed) whose birth family is this house. */
export function houseMembers(data: FamilyData, houseId: HouseId): Person[] {
  return data.people.filter((p) => p.houseId === houseId && !p.deletedAt);
}

// ---------- Add form with a family name (D2, O8) ----------

/**
 * The family a new relative takes by default (onboarding-first-family.md 4.3):
 * a child takes the father's, a brother, sister or father takes the centre
 * person's. A wife, husband or mother has none by default: the form asks for
 * the family she was born into.
 */
export function defaultHouseFor(graph: FamilyGraph, centreId: PersonId, slot: RelativeSlot): HouseId | undefined {
  const centre = graph.require(centreId);
  switch (slot) {
    case 'son':
    case 'daughter': {
      const spouse = graph.currentSpouse(centreId);
      const father = centre.gender === 'male' ? centre : spouse?.gender === 'male' ? spouse : undefined;
      return father?.houseId ?? centre.houseId;
    }
    case 'father':
    case 'brother':
    case 'sister':
      return centre.houseId;
    default:
      return undefined;
  }
}

export type AddWithFamilyResult =
  | { kind: 'saved'; data: FamilyData; personId: PersonId; houseName: string | undefined }
  /** The typed family name matches a saved family: ask (O4b) before saving anything. */
  | { kind: 'ask'; houseId: HouseId; houseName: string };

/**
 * Add a relative with a family name typed or kept on the form. The default
 * family is used as is. A typed name that matches a saved family is never
 * merged silently: the caller asks, then calls again with the answer.
 */
export function addRelativeWithFamily(
  data: FamilyData,
  centreId: PersonId,
  slot: RelativeSlot,
  input: Omit<NewPersonInput, 'houseId'>,
  family: { keepDefault: true } | { name: string; answer?: 'same' | 'different' },
  opts: OperationOptions = {},
): AddWithFamilyResult {
  const graph = new FamilyGraph(data);
  let next = data;
  let houseId: HouseId | undefined;
  if ('keepDefault' in family) {
    houseId = defaultHouseFor(graph, centreId, slot);
  } else {
    const name = family.name.trim().replace(/\s+/g, ' ');
    if (name) {
      const fallback = defaultHouseFor(graph, centreId, slot);
      const match = findHouseByName(data, name)[0];
      if (match && match.id === fallback) houseId = match.id;
      else if (match && !family.answer) return { kind: 'ask', houseId: match.id, houseName: match.name };
      else if (match && family.answer === 'same') houseId = match.id;
      else ({ data: next, houseId } = addHouse(data, name));
    }
  }
  const result = addRelative(next, centreId, slot, { ...input, houseId }, opts);
  // An emptied family name means "not known": keep it empty rather than the slot's default.
  let out = result.data;
  if (houseId === undefined && !('keepDefault' in family)) {
    out = updatePerson(out, result.personId, { houseId: undefined }, opts);
  }
  const savedHouse = out.people.find((p) => p.id === result.personId)?.houseId;
  return { kind: 'saved', data: out, personId: result.personId, houseName: out.houses.find((h) => h.id === savedHouse)?.name };
}

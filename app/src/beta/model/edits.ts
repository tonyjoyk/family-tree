import { TreeIndex } from './graph';
import { ageOn } from './dates';
import { birthFamilyId, nameInLabel, otherFamilies, showsWithoutJoin } from './labels';
import { newId, RELATION_GENDER, type Edit, type Family, type Id, type Person, type Relation, type Snapshot } from './types';

/**
 * Edits: the client applies them at once (optimistic) and the server merges
 * them per field, last writer wins per field. Parent links are single fields;
 * husband-and-wife links go as linkSpouse / unlinkSpouse ops, never as whole
 * lists, so two phones adding links at once both keep theirs. `updatedAt` is
 * the server's: the client never stamps its own time (code review M8).
 */

/** The server's merge: fields present replace, null clears, missing fields are kept. */
export function mergePerson(old: Person, patch: Partial<Person>): Person {
  const out = { ...old, ...patch } as Person;
  if (!Array.isArray(out.spouseIds)) out.spouseIds = [];
  if (out.calledName == null) out.calledName = '';
  return out;
}

export function applyEdits(s: Snapshot, edits: Edit[]): Snapshot {
  if (edits.length === 0) return s;
  let people = s.people;
  let families = s.families;
  let tree = s.tree;
  for (const e of edits) {
    switch (e.op) {
      case 'putPerson': {
        const i = people.findIndex((p) => p.id === e.person.id);
        if (i >= 0) people = people.map((p, j) => (j === i ? mergePerson(p, e.person) : p));
        else people = [...people, mergePerson({ id: e.person.id, familyId: null, calledName: '', inMemory: false, spouseIds: [], updatedAt: '' }, e.person)];
        break;
      }
      case 'deletePerson':
        // As the server does: the person goes, and every link to them is cleared.
        people = people
          .filter((p) => p.id !== e.id)
          .map((p) =>
            p.fatherId === e.id || p.motherId === e.id || p.spouseIds.includes(e.id)
              ? { ...p, fatherId: p.fatherId === e.id ? null : p.fatherId, motherId: p.motherId === e.id ? null : p.motherId, spouseIds: p.spouseIds.filter((x) => x !== e.id) }
              : p,
          );
        break;
      case 'linkSpouse':
      case 'unlinkSpouse': {
        const a = people.find((p) => p.id === e.id);
        const b = people.find((p) => p.id === e.spouseId);
        if (e.op === 'linkSpouse' && (!a || !b)) break;
        const link = e.op === 'linkSpouse';
        const fix = (p: Person, other: Id) =>
          link ? (p.spouseIds.includes(other) ? p : { ...p, spouseIds: [...p.spouseIds, other] }) : { ...p, spouseIds: p.spouseIds.filter((x) => x !== other) };
        people = people.map((p) => (p.id === e.id ? fix(p, e.spouseId) : p.id === e.spouseId ? fix(p, e.id) : p));
        break;
      }
      case 'putFamily': {
        const i = families.findIndex((f) => f.id === e.family.id);
        families = i >= 0 ? families.map((f, j) => (j === i ? e.family : f)) : [...families, e.family];
        break;
      }
      case 'deleteFamily':
        families = families.filter((f) => f.id !== e.id);
        // As the server does: nobody stays "added from" a family that is gone.
        people = people.map((p) => {
          if (p.joinedFamilyId !== e.id) return p;
          const { joinedFamilyId: _j, ...rest } = p;
          return rest as Person;
        });
        break;
      case 'renameTree':
        tree = { ...tree, name: e.name };
        break;
    }
  }
  return { ...s, tree, people, families };
}

/** The fields of the S4/S5 form. */
export interface PersonFields {
  calledName: string;
  legalName?: string | null;
  gender: 'm' | 'f' | null;
  birthDate?: string | null;
  /** A rough age, when there is no birth year. */
  ageRecorded?: number | null;
  inMemory: boolean;
  deathDate?: string | null;
  familyId: Id | null;
  /** A new person only: the family page they were added from, when it is not their birth family. */
  joinedFamilyId?: Id | null;
}

const todayIso = () => new Date().toISOString().slice(0, 10);

/** The person fields the form owns, with null for "cleared" so the server's merge clears them. */
function formFields(fields: PersonFields): Partial<Person> {
  const rough = fields.ageRecorded != null && !/^\d{4}/.test(fields.birthDate ?? '');
  return {
    calledName: fields.calledName.trim(),
    legalName: fields.legalName?.trim() || null,
    gender: fields.gender,
    birthDate: fields.birthDate || null,
    ageRecorded: rough ? fields.ageRecorded! : null,
    ageRecordedOn: rough ? todayIso() : null,
    inMemory: fields.inMemory,
    deathDate: fields.inMemory ? fields.deathDate || null : null,
    familyId: fields.familyId,
  };
}

/** Collects changed records so links land on both sides in one batch. */
class Batch {
  private changed = new Map<Id, Person>();
  private order: Id[] = [];
  private deleted: Id[] = [];
  private links: Edit[] = [];
  constructor(private index: TreeIndex) {}

  get(id: Id | null | undefined): Person | undefined {
    if (!id || this.deleted.includes(id)) return undefined;
    return this.changed.get(id) ?? this.index.get(id);
  }

  put(p: Person) {
    if (!this.changed.has(p.id)) this.order.push(p.id);
    this.changed.set(p.id, p);
  }

  update(id: Id, patch: Partial<Person>) {
    const p = this.get(id);
    if (p) this.put({ ...p, ...patch });
  }

  remove(id: Id) {
    this.deleted.push(id);
    this.changed.delete(id);
    this.order = this.order.filter((x) => x !== id);
  }

  link(a: Id, b: Id) {
    const pa = this.get(a);
    const pb = this.get(b);
    if (!pa || !pb || a === b) return;
    if (pa.spouseIds.includes(b) && pb.spouseIds.includes(a)) return;
    // The local copies follow (later steps of this batch read them); the server gets one link op.
    if (!pa.spouseIds.includes(b)) this.update(a, { spouseIds: [...pa.spouseIds, b] });
    if (!pb.spouseIds.includes(a)) this.update(b, { spouseIds: [...pb.spouseIds, a] });
    this.links.push({ op: 'linkSpouse', id: a, spouseId: b });
  }

  /** Children of a parent as this batch sees them. */
  childrenOf(id: Id): Person[] {
    const ids = new Set<Id>();
    const out: Person[] = [];
    for (const p of [...this.changed.values(), ...this.index.people]) {
      if (ids.has(p.id) || this.deleted.includes(p.id)) continue;
      ids.add(p.id);
      const cur = this.get(p.id)!;
      if (cur.fatherId === id || cur.motherId === id) out.push(cur);
    }
    return out;
  }

  /**
   * putPerson edits carry only the fields that changed (a new person carries
   * every field), so two phones editing different fields of one person both
   * land. Cleared fields are sent as null. Husband-and-wife links follow as
   * link ops; removals come last.
   */
  edits(base?: Record<Id, string>): Edit[] {
    const puts: Edit[] = [];
    for (const id of this.order) {
      const next = this.changed.get(id)!;
      const old = this.index.get(id);
      let person: (Partial<Person> & { id: Id }) | null;
      if (old) person = diffPerson(old, next);
      else {
        const { spouseIds: _s, updatedAt: _u, ...rest } = next;
        person = rest;
      }
      if (!person) continue;
      puts.push(base?.[id] ? { op: 'putPerson', person, baseUpdatedAt: base[id] } : { op: 'putPerson', person });
    }
    const links = this.links.filter((l) => l.op !== 'linkSpouse' || (!this.deleted.includes(l.id) && !this.deleted.includes(l.spouseId)));
    return [...puts, ...links, ...this.deleted.filter((id) => this.index.byId.has(id)).map((id) => ({ op: 'deletePerson' as const, id }))];
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * The changed fields of a person plus its id, or null when nothing changed.
 * Never `updatedAt` (the server's) and never `spouseIds` (links go as ops).
 */
export function diffPerson(old: Person, next: Person): (Partial<Person> & { id: Id }) | null {
  const out: Partial<Person> & { id: Id } = { id: next.id };
  let changed = false;
  const keys = new Set([...Object.keys(old), ...Object.keys(next)] as (keyof Person)[]);
  for (const k of keys) {
    if (k === 'id' || k === 'updatedAt' || k === 'spouseIds') continue;
    if (!same(old[k], next[k])) {
      (out as Record<string, unknown>)[k] = next[k] === undefined ? null : next[k];
      changed = true;
    }
  }
  return changed ? out : null;
}

export function newPerson(fields: PersonFields, id: Id = newId()): Person {
  return {
    id,
    ...formFields(fields),
    familyId: fields.familyId,
    ...(fields.joinedFamilyId && fields.joinedFamilyId !== fields.familyId ? { joinedFamilyId: fields.joinedFamilyId } : {}),
    calledName: fields.calledName.trim(),
    inMemory: fields.inMemory,
    fatherId: null,
    motherId: null,
    spouseIds: [],
    updatedAt: '',
  };
}

/** The family a new relative was born in, by default (S4 "Family"). */
export function defaultFamilyFor(index: TreeIndex, anchor: Person | undefined, relation: Relation | undefined): Id | null {
  if (!anchor || !relation) return null;
  if (relation === 'mother' || relation === 'husband' || relation === 'wife') return null;
  if (relation === 'son' || relation === 'daughter') {
    // A child takes the father's family. Added from a mother: her husband's family when he is in
    // the tree, else "Not sure yet" (her own family is the wrong guess: QA walkthrough issue 7).
    if (anchor.gender === 'f') {
      const husband = index.spouses(anchor).find((s) => !s.isPlaceholder && s.gender !== 'f');
      return husband ? birthFamilyId(index, husband) : null;
    }
    return birthFamilyId(index, anchor);
  }
  return birthFamilyId(index, anchor);
}

/** Which "Add a relative" rows apply to a person (S4 sheet). */
export function relationsFor(index: TreeIndex, anchor: Person): Relation[] {
  const out: Relation[] = [];
  const father = index.father(anchor);
  const mother = index.mother(anchor);
  if (!father || father.isPlaceholder) out.push('father');
  if (!mother || mother.isPlaceholder) out.push('mother');
  const hasSpouse = index.spouses(anchor).some((s) => !s.isPlaceholder);
  if (!hasSpouse) {
    if (anchor.gender !== 'f') out.push('wife');
    if (anchor.gender !== 'm') out.push('husband');
  }
  out.push('son', 'daughter', 'brother', 'sister');
  return out;
}

/** Where an add row sits on the person page, and what it opens (Concept 1, "slots in place"). */
export type SlotGroup = 'parent' | 'spouse' | 'child' | 'sibling';
/** One relation, a form where Man or Woman decides ('parent', 'child', 'sibling'), or a choice of relations. */
export type SlotTarget = Relation | 'parent' | 'child' | 'sibling' | Relation[];

export interface AddSlot {
  group: SlotGroup;
  /** The row's words: "Add Joy's wife", "Add a son or daughter". */
  title: string;
  /** An optional second line: "You don't need their father's name." */
  line?: string;
  /** What a screen reader hears; names the person (RULES.md 2.5): "Add a son or daughter of Joy". */
  label: string;
  target: SlotTarget;
}

const listNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? ''));

/**
 * The add rows of a person page, one per open place, in page order (RULES.md 5.4, 5.6):
 * - Parents: "Add Joy's father or mother" when neither place is taken; else one row per open place.
 *   A "Name not added" parent is an open place, not a person row: "Add Joy's father", with "Name not
 *   added yet. Also the father of Jojy." Filling it makes him the father of both (setParent).
 * - Wife, husband: "Add Joy's wife" until there is one ("husband or wife" when Man or Woman is not set).
 * - Children and brothers and sisters: always, as there can be more.
 */
export function addSlots(index: TreeIndex, p: Person): AddSlot[] {
  const who = nameInLabel(p);
  const out: AddSlot[] = [];
  const open = openParentSlots(index, p);
  const father = index.father(p);
  const mother = index.mother(p);
  const placeholderLine = (ph: Person | undefined, word: 'father' | 'mother') => {
    if (!ph?.isPlaceholder) return undefined;
    const others = index.children(ph).filter((c) => c.id !== p.id && !c.isPlaceholder).map((c) => nameInLabel(c));
    return others.length ? `Name not added yet. Also the ${word} of ${listNames(others)}.` : 'Name not added yet.';
  };
  if (open.father && open.mother && !father && !mother) {
    out.push({ group: 'parent', title: `Add ${who}'s father or mother`, label: `Add ${who}'s father or mother`, target: 'parent' });
  } else {
    if (open.father) out.push({ group: 'parent', title: `Add ${who}'s father`, line: placeholderLine(father, 'father'), label: `Add ${who}'s father`, target: 'father' });
    if (open.mother) out.push({ group: 'parent', title: `Add ${who}'s mother`, line: placeholderLine(mother, 'mother'), label: `Add ${who}'s mother`, target: 'mother' });
  }
  if (!index.spouses(p).some((s) => !s.isPlaceholder)) {
    const [word, target]: [string, SlotTarget] = p.gender === 'm' ? ['wife', 'wife'] : p.gender === 'f' ? ['husband', 'husband'] : ['husband or wife', ['husband', 'wife']];
    out.push({ group: 'spouse', title: `Add ${who}'s ${word}`, label: `Add ${who}'s ${word}`, target });
  }
  out.push({ group: 'child', title: 'Add a son or daughter', label: `Add a son or daughter of ${who}`, target: 'child' });
  const noSiblings = !index.siblings(p).some((s) => !s.isPlaceholder);
  out.push({
    group: 'sibling',
    title: 'Add a brother or sister',
    // Only while it helps: no brother or sister yet and no father to share.
    line: noSiblings && open.father ? "You don't need their father's name." : undefined,
    label: `Add a brother or sister of ${who}`,
    target: 'sibling',
  });
  return out;
}

/**
 * A page with no relatives shows one place, not four (Tony, 27 Dec 2026): the likeliest next one,
 * then "Add a relative" for the rest. Under 18: their father or mother. Otherwise (or no age): their
 * wife or husband, the first relative most people add after someone from a family page.
 */
export function likelySlot(index: TreeIndex, p: Person, today: Date): AddSlot {
  const age = ageOn(p, today);
  const slots = addSlots(index, p);
  const want: SlotGroup = age != null && age < 18 && !p.inMemory ? 'parent' : 'spouse';
  return slots.find((s) => s.group === want) ?? slots.find((s) => s.group === 'child')!;
}

type ParentSlot = 'fatherId' | 'motherId';

/**
 * True when `slot` of `child` may take `targetId`: it is empty, already them, or a "Name not
 * added" placeholder. A real father or mother is never replaced (code review M1).
 */
function slotOpen(get: (id: Id | null | undefined) => Person | undefined, child: Person, slot: ParentSlot, targetId?: Id): boolean {
  const cur = get(child[slot]);
  return !cur || cur.id === targetId || !!cur.isPlaceholder;
}

/** The parent slots of a person that can still take a father or mother (empty or "Name not added"). */
export function openParentSlots(index: TreeIndex, p: Person): { father: boolean; mother: boolean } {
  const get = (id: Id | null | undefined) => index.get(id);
  return { father: slotOpen(get, p, 'fatherId'), mother: slotOpen(get, p, 'motherId') };
}

/**
 * True when linking `targetId` to `anchorId` as `relation` would replace a real father or mother,
 * so the link is refused: a father or mother of the anchor, or the anchor as the father or mother
 * of an existing son or daughter. `targetId` is left out for a new person.
 */
export function linkWouldReplaceParent(snapshot: Pick<Snapshot, 'people' | 'families'>, anchorId: Id, relation: Relation, targetId?: Id): boolean {
  const index = new TreeIndex(snapshot);
  const anchor = index.get(anchorId);
  if (!anchor) return false;
  const get = (id: Id | null | undefined) => index.get(id);
  if (relation === 'father' || relation === 'mother') return !slotOpen(get, anchor, relation === 'father' ? 'fatherId' : 'motherId', targetId);
  if ((relation === 'son' || relation === 'daughter') && targetId) {
    const target = index.get(targetId);
    return !!target && !slotOpen(get, target, anchor.gender === 'f' ? 'motherId' : 'fatherId', anchorId);
  }
  if ((relation === 'brother' || relation === 'sister') && targetId) {
    const target = index.get(targetId);
    const problem = target && target.id !== anchor.id ? siblingProblemOf(get, anchor, target) : null;
    return problem === 'father' || problem === 'mother';
  }
  return false;
}

/**
 * Set `target` as `slot` parent of `anchor`, replacing a "Name not added" placeholder.
 * A real father or mother is never replaced: then nothing changes and it returns false.
 */
function setParent(b: Batch, anchorId: Id, slot: ParentSlot, targetId: Id): boolean {
  const anchor = b.get(anchorId)!;
  if (!slotOpen((id) => b.get(id), anchor, slot, targetId)) return false;
  const old = b.get(anchor[slot]);
  if (old && old.id !== targetId && old.isPlaceholder) {
    for (const c of b.childrenOf(old.id)) {
      if (c[slot] === old.id) b.update(c.id, { [slot]: targetId });
    }
    b.remove(old.id);
  } else {
    b.update(anchorId, { [slot]: targetId });
    // Brothers and sisters through the other parent, with this slot empty, share the new parent.
    const otherSlot = slot === 'fatherId' ? 'motherId' : 'fatherId';
    const other = anchor[otherSlot];
    if (other) {
      for (const c of b.childrenOf(other)) {
        if (c.id !== anchorId && !c[slot]) b.update(c.id, { [slot]: targetId });
      }
    }
  }
  // Father and mother of one child are husband and wife when neither has one yet.
  const a2 = b.get(anchorId)!;
  const f = b.get(a2.fatherId);
  const m = b.get(a2.motherId);
  if (f && m && !f.isPlaceholder && !m.isPlaceholder && f.spouseIds.length === 0 && m.spouseIds.length === 0) b.link(f.id, m.id);
  return true;
}

/**
 * Why `target` cannot be linked as `anchor`'s brother or sister, or null when it can:
 * - 'father' or 'mother': both have a real one and they are different people. A real father or
 *   mother is never replaced, so the link is refused (the person form says so on the status line).
 * - 'ancestor' or 'descendant': the target is already the anchor's parent, grandparent… or child,
 *   grandchild…; sharing parents would make a loop.
 * A "Name not added" parent never stands in the way: the real one replaces it.
 */
export type SiblingProblem = 'father' | 'mother' | 'ancestor' | 'descendant';

function isAncestorOf(get: (id: Id | null | undefined) => Person | undefined, ancestorId: Id, p: Person): boolean {
  const seen = new Set<Id>();
  const stack: (Id | null | undefined)[] = [p.fatherId, p.motherId];
  while (stack.length) {
    const cur = get(stack.pop());
    if (!cur || seen.has(cur.id)) continue;
    if (cur.id === ancestorId) return true;
    seen.add(cur.id);
    stack.push(cur.fatherId, cur.motherId);
  }
  return false;
}

function siblingProblemOf(get: (id: Id | null | undefined) => Person | undefined, anchor: Person, target: Person): SiblingProblem | null {
  if (isAncestorOf(get, target.id, anchor)) return 'ancestor';
  if (isAncestorOf(get, anchor.id, target)) return 'descendant';
  for (const slot of ['fatherId', 'motherId'] as const) {
    const a = get(anchor[slot]);
    const t = get(target[slot]);
    if (a && t && a.id !== t.id && !a.isPlaceholder && !t.isPlaceholder) return slot === 'fatherId' ? 'father' : 'mother';
  }
  return null;
}

/** The person form's check before "Yes, it's the same Jojy" links a brother or sister. */
export function siblingLinkProblem(snapshot: Pick<Snapshot, 'people' | 'families'>, anchorId: Id, targetId: Id): SiblingProblem | null {
  const index = new TreeIndex(snapshot);
  const anchor = index.get(anchorId);
  const target = index.get(targetId);
  if (!anchor || !target || anchor.id === target.id) return null;
  return siblingProblemOf((id) => index.get(id), anchor, target);
}

/**
 * Brother or sister: both end up with the same father and mother. For each place the shared parent
 * is the real one of the two (a "Name not added" parent is replaced, for all of its children), else
 * either "Name not added" parent (two of them become one). When neither has a father or mother, one
 * "Name not added" father is made, so the link exists without a name (CONCEPTS.md: "A brother or
 * sister never needs the parent's name"). Refused, with nothing changed, when it would replace a
 * real father or mother or make a loop (siblingProblemOf).
 */
function linkSibling(b: Batch, anchorId: Id, targetId: Id): boolean {
  const get = (id: Id | null | undefined) => b.get(id);
  const anchor = b.get(anchorId)!;
  const target = b.get(targetId)!;
  if (siblingProblemOf(get, anchor, target)) return false;
  const slots = ['fatherId', 'motherId'] as const;
  const shared = slots.map((slot) => {
    const a = get(anchor[slot]);
    const t = get(target[slot]);
    return (a && !a.isPlaceholder ? a : t && !t.isPlaceholder ? t : (a ?? t))?.id ?? null;
  });
  if (!shared[0] && !shared[1]) {
    const placeholder: Person = {
      id: newId(),
      familyId: anchor.familyId,
      calledName: '',
      gender: 'm',
      inMemory: false,
      fatherId: null,
      motherId: null,
      spouseIds: [],
      isPlaceholder: true,
      updatedAt: '',
    };
    b.put(placeholder);
    b.update(anchorId, { fatherId: placeholder.id });
    b.update(targetId, { fatherId: placeholder.id });
    return true;
  }
  for (let i = 0; i < slots.length; i++) {
    const parentId = shared[i];
    if (!parentId) continue;
    for (const id of [anchorId, targetId]) {
      if (b.get(id)![slots[i]] === parentId) continue;
      if (!setParent(b, id, slots[i], parentId)) return false;
    }
  }
  return true;
}

/** Make the link. False when it was refused because it would replace a real father or mother. */
function linkRelative(b: Batch, anchorId: Id, relation: Relation, targetId: Id): boolean {
  const anchor = b.get(anchorId)!;
  switch (relation) {
    case 'father':
      return setParent(b, anchorId, 'fatherId', targetId);
    case 'mother':
      return setParent(b, anchorId, 'motherId', targetId);
    case 'husband':
    case 'wife':
      b.link(anchorId, targetId);
      break;
    case 'son':
    case 'daughter': {
      const anchorSlot = anchor.gender === 'f' ? 'motherId' : 'fatherId';
      const otherSlot = anchorSlot === 'fatherId' ? 'motherId' : 'fatherId';
      const target = b.get(targetId)!;
      const get = (id: Id | null | undefined) => b.get(id);
      // An existing son or daughter ("Yes, it's the same Appu") keeps a real father or mother.
      if (!slotOpen(get, target, anchorSlot, anchorId)) return false;
      const partner = anchor.spouseIds.map((id) => b.get(id)).find((s) => s && !s.isPlaceholder);
      b.update(targetId, { [anchorSlot]: anchorId, ...(partner && slotOpen(get, target, otherSlot, partner.id) ? { [otherSlot]: partner.id } : {}) });
      break;
    }
    case 'brother':
    case 'sister':
      return linkSibling(b, anchorId, targetId);
  }
  return true;
}

export interface AddResult {
  personId: Id;
  edits: Edit[];
  /** False when the link was refused (it would replace a real father or mother): the person is added, not linked. */
  linked: boolean;
}

/** Add a new person, linked to `anchorId` as `relation` when given. */
export function addPersonEdits(snapshot: Pick<Snapshot, 'people' | 'families'>, fields: PersonFields, anchorId?: Id, relation?: Relation): AddResult {
  const index = new TreeIndex(snapshot);
  const b = new Batch(index);
  const person = newPerson({ ...fields, gender: relation ? RELATION_GENDER[relation] : fields.gender });
  b.put(person);
  let linked = true;
  if (anchorId && relation && index.get(anchorId)) linked = linkRelative(b, anchorId, relation, person.id);
  return { personId: person.id, edits: b.edits(), linked };
}

/**
 * "Yes, it's the same Appu": link the existing person, add no one.
 * Nothing (no edits) when the link would replace a real father or mother.
 */
export function linkExistingEdits(snapshot: Pick<Snapshot, 'people' | 'families'>, existingId: Id, anchorId: Id, relation: Relation): Edit[] {
  const index = new TreeIndex(snapshot);
  if (!index.get(existingId) || !index.get(anchorId) || existingId === anchorId) return [];
  const b = new Batch(index);
  if (!linkRelative(b, anchorId, relation, existingId)) return [];
  return b.edits();
}

const asSnapshot = (s: Pick<Snapshot, 'people' | 'families'>): Snapshot => ({ ...s, tree: { key: '', name: '', createdAt: '' }, version: 0 });

/**
 * After `edits` link someone, clear their `joinedFamilyId` when they now show on that family's
 * page without it (labels.showsWithoutJoin). Kept otherwise, so a link never takes them off the
 * page: someone with no birth family linked as a daughter stays as her parent's child (M2).
 */
export function clearJoinIfShownEdits(snapshot: Pick<Snapshot, 'people' | 'families'>, edits: Edit[], personId: Id): Edit[] {
  const after = new TreeIndex(applyEdits(asSnapshot(snapshot), edits));
  const p = after.get(personId);
  const j = p?.joinedFamilyId;
  if (!p || !j || !showsWithoutJoin(after, p, j)) return [];
  return [{ op: 'putPerson', person: { id: personId, joinedFamilyId: null } }];
}

/**
 * Set or clear the family a person was added from (`joinedFamilyId`). S4b "Not now" sets it,
 * "She is not in the Kokkad family" clears it. No edit when nothing changes.
 * `keepOther`: leave it alone when it holds another family where they are still "Not linked yet"
 * (one slot: setting it would take them off that family's page).
 */
export function setJoinedFamilyEdits(snapshot: Pick<Snapshot, 'people' | 'families'>, id: Id, familyId: Id | null, opts: { keepOther?: boolean } = {}): Edit[] {
  const index = new TreeIndex(snapshot);
  const p = index.get(id);
  if (!p || (p.joinedFamilyId ?? null) === familyId) return [];
  if (opts.keepOther && p.joinedFamilyId && otherFamilies(index, p).notLinked === p.joinedFamilyId) return [];
  const b = new Batch(index);
  b.update(id, { joinedFamilyId: familyId });
  return b.edits();
}

/**
 * S4c: link a person who was added from a family page to someone born there, and clear
 * `joinedFamilyId` when the link now places them (clearJoinIfShownEdits). `role` is the person's
 * side: 'spouse' (her husband), 'parent' (she is the other person's mother) or 'child' (she is
 * their daughter). Nothing (no edits) when the link would replace a real father or mother.
 */
export function joinLinkEdits(snapshot: Pick<Snapshot, 'people' | 'families'>, personId: Id, otherId: Id, role: 'spouse' | 'parent' | 'child'): Edit[] {
  const index = new TreeIndex(snapshot);
  const p = index.get(personId);
  const o = index.get(otherId);
  if (!p || !o || p.id === o.id) return [];
  const b = new Batch(index);
  let ok: boolean;
  if (role === 'spouse') ok = linkRelative(b, o.id, p.gender === 'm' ? 'husband' : 'wife', p.id);
  else if (role === 'parent') ok = linkRelative(b, o.id, p.gender === 'm' ? 'father' : 'mother', p.id);
  else ok = linkRelative(b, p.id, o.gender === 'f' ? 'mother' : 'father', o.id);
  if (!ok) return [];
  if (clearJoinIfShownEdits(snapshot, b.edits(), p.id).length) b.update(p.id, { joinedFamilyId: null });
  return b.edits();
}

/**
 * Save the S5 form over a person. Filling in a placeholder makes it a real person.
 * With `initial` (the form's starting values), only the fields this user changed are sent, so a
 * field someone else changed meanwhile is kept (true field merge, code review minor 3).
 */
export function updatePersonEdits(
  snapshot: Pick<Snapshot, 'people' | 'families'>,
  id: Id,
  fields: PersonFields,
  baseUpdatedAt?: string,
  initial?: PersonFields,
): Edit[] {
  const index = new TreeIndex(snapshot);
  const p = index.get(id);
  if (!p) return [];
  const b = new Batch(index);
  let patch = formFields(fields);
  if (initial) {
    const before = formFields(initial);
    const mine: Partial<Person> = {};
    for (const k of Object.keys(patch) as (keyof Person)[]) {
      if (k === 'ageRecordedOn') continue;
      if (!same(patch[k], before[k])) (mine as Record<string, unknown>)[k] = patch[k];
    }
    if ('ageRecorded' in mine) mine.ageRecordedOn = patch.ageRecordedOn;
    patch = mine;
  }
  b.put({ ...p, ...patch, isPlaceholder: p.isPlaceholder ? false : p.isPlaceholder });
  return b.edits(baseUpdatedAt ? { [id]: baseUpdatedAt } : undefined);
}

/** The form fields that differ between two versions of a person (for the conflict message). */
export function changedFieldNames(a: Person | undefined, b: Person | undefined): string[] {
  if (!a || !b) return [];
  const keys: (keyof Person)[] = ['calledName', 'legalName', 'gender', 'birthDate', 'ageRecorded', 'inMemory', 'deathDate', 'familyId'];
  return keys.filter((k) => !same(a[k], b[k]));
}

/** Who stays when a person is removed: their husband or wife and children. */
export function removalImpact(snapshot: Pick<Snapshot, 'people' | 'families'>, id: Id): { spouses: Person[]; children: Person[] } {
  const index = new TreeIndex(snapshot);
  const p = index.get(id);
  if (!p) return { spouses: [], children: [] };
  return { spouses: index.spouses(p).filter((s) => !s.isPlaceholder), children: index.children(p) };
}

/**
 * People who would drop off a family page they have no other tie to when `id` is removed
 * (their husband or wife, or the child that placed them there). removePersonEdits keeps them
 * there as "Not linked yet" by setting `joinedFamilyId`.
 */
export function strandedByRemoval(snapshot: Pick<Snapshot, 'people' | 'families'>, id: Id): { person: Person; familyId: Id }[] {
  const index = new TreeIndex(snapshot);
  const p = index.get(id);
  if (!p) return [];
  const after = new TreeIndex(applyEdits(asSnapshot(snapshot), [{ op: 'deletePerson', id }]));
  const out: { person: Person; familyId: Id }[] = [];
  const seen = new Set<Id>();
  for (const q of [...index.spouses(p), ...index.parents(p)]) {
    if (q.isPlaceholder || seen.has(q.id)) continue;
    seen.add(q.id);
    const before = otherFamilies(index, q);
    const now = otherFamilies(after, after.get(q.id)!);
    const lost = before.linked.find((f) => !now.linked.includes(f) && now.notLinked !== f);
    if (!lost) continue;
    // One slot: keep an existing "added from" family that still shows them as not linked.
    if (now.notLinked && now.notLinked !== lost) continue;
    out.push({ person: q, familyId: lost });
  }
  return out;
}

/**
 * Remove one person. Others stay, unlinked from them. An unused "Name not added" parent goes too.
 * A husband or wife (or a child's mother or father) who would vanish from a family page stays
 * there under "Not linked yet" (beta-married-in-flow.md, "Partner removed from the tree").
 */
export function removePersonEdits(snapshot: Pick<Snapshot, 'people' | 'families'>, id: Id): Edit[] {
  const index = new TreeIndex(snapshot);
  const p = index.get(id);
  if (!p) return [];
  const b = new Batch(index);
  // No link clears: the server's deletePerson clears every link to the person itself, and clears
  // computed from this phone's possibly stale view could undo another phone's change (M3).
  for (const parent of index.parents(p)) {
    if (parent.isPlaceholder && index.children(parent).length === 1) b.remove(parent.id);
  }
  for (const s of strandedByRemoval(snapshot, id)) b.update(s.person.id, { joinedFamilyId: s.familyId });
  b.remove(id);
  return b.edits();
}

export function addFamilyEdit(name: string): { family: Family; edit: Edit } {
  const family = { id: newId(), name };
  return { family, edit: { op: 'putFamily', family } };
}

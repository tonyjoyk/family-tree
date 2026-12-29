import { TreeIndex } from './graph';
import { ageOn } from './dates';
import { sameNameTwice } from './names';
import { birthFamilyId, nameInLabel, otherFamilies, showsWithoutJoin } from './labels';
import { newId, RELATION_GENDER, type Edit, type Family, type Id, type Person, type Relation, type Snapshot } from './types';
import { applyEdits as serverApplyEdits, isPlaceholderPerson } from '../../../api/_lib/applyEdits';
import type { TreeDoc } from '../../../api/_lib/types';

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

/** No time: the server stamps its own (M8). */
const NO_STAMP = '';
/** The time the shared merge is given on the phone: never kept (updatedAt is put back), but not empty, as tombstones need one. */
const LOCAL_NOW = 'local';

/**
 * Apply edits as the server will: the client runs the server's own merge (`api/_lib/applyEdits`),
 * so a change shows on this phone exactly as it will be saved, refusals included (rule 9 "a real
 * father or mother is never replaced", rule 6 "no loops", mergePlaceholder; code review parity).
 * `updatedAt` stays as the server last sent it (the server stamps its own time), and a
 * placeholder's empty name stays '' as the app reads it. The phone keeps no tombstones.
 */
export function applyEditsResult(s: Snapshot, edits: Edit[]): { snapshot: Snapshot; rejected: { index: number; reason: string }[] } {
  if (edits.length === 0) return { snapshot: s, rejected: [] };
  const doc: TreeDoc = {
    schemaVersion: 1,
    tree: s.tree,
    version: s.version,
    families: s.families.map((f) => ({ ...f, updatedAt: f.updatedAt ?? NO_STAMP })),
    people: s.people.map((p) => ({ ...p, spouseIds: Array.isArray(p.spouseIds) ? p.spouseIds : [] })) as unknown as TreeDoc['people'],
    deleted: {},
    stats: { month: '', writes: 0 },
  };
  const r = serverApplyEdits(doc, edits as unknown[], LOCAL_NOW);
  const stamp = new Map(s.people.map((p) => [p.id, p.updatedAt]));
  const famStamp = new Map(s.families.map((f) => [f.id, f.updatedAt]));
  const people = r.doc.people.map((raw) => {
    const p = { ...raw, updatedAt: stamp.get(raw.id) ?? NO_STAMP } as unknown as Person & { placeholder?: boolean };
    if (p.calledName == null) p.calledName = '';
    // As the app reads a person from the wire (api.ts personFromWire).
    if (p.isPlaceholder == null && p.placeholder != null) p.isPlaceholder = isPlaceholderPerson(p);
    return p as Person;
  });
  const families = r.doc.families.map((f) => {
    const was = famStamp.get(f.id);
    const { updatedAt: _u, ...rest } = f;
    return (was !== undefined ? { ...rest, updatedAt: was } : rest) as Family;
  });
  return { snapshot: { ...s, tree: r.doc.tree, people, families }, rejected: r.rejected };
}

export function applyEdits(s: Snapshot, edits: Edit[]): Snapshot {
  return applyEditsResult(s, edits).snapshot;
}

/** The fields of the S4/S5 form. */
export interface PersonFields {
  calledName: string;
  legalName?: string | null;
  /** The first box holds the full name (RULES 8.9). */
  mainIsFull?: boolean;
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
    // The same name typed twice is saved once (RULES 8.9).
    legalName: (!sameNameTwice(fields.calledName, fields.legalName) && fields.legalName?.trim()) || null,
    mainIsFull: fields.mainIsFull ? true : null,
    gender: fields.gender,
    birthDate: fields.birthDate || null,
    ageRecorded: rough ? fields.ageRecorded! : null,
    ageRecordedOn: rough ? todayIso() : null,
    inMemory: fields.inMemory,
    deathDate: fields.inMemory ? fields.deathDate || null : null,
    familyId: fields.familyId,
  };
}

type ParentSlot = 'fatherId' | 'motherId';
const EXTRA_FIELD = { fatherId: 'extraFatherIds', motherId: 'extraMotherIds' } as const;
/** The extra fathers (or mothers) of a person (server rule 12): always a list. */
const extrasOf = (p: Person, slot: ParentSlot): Id[] => p[EXTRA_FIELD[slot]] ?? [];

/** Collects changed records so links land on both sides in one batch. */
class Batch {
  private changed = new Map<Id, Person>();
  private order: Id[] = [];
  private deleted: Id[] = [];
  private links: Edit[] = [];
  /** "Name not added" parents merged into a real one (mergePlaceholder): the server re-points their children. */
  private merges: { from: Id; into: Id; slot: ParentSlot; child?: Id }[] = [];
  /** "Name not added" parents to tidy away if nobody needs them by then (deletePlaceholder). */
  private tidy: Id[] = [];
  constructor(private index: TreeIndex) {}

  /** A person with this batch's merges applied: a child of a merged placeholder reads the new parent. */
  private follow(p: Person): Person {
    let out = p;
    for (const m of this.merges) if (out[m.slot] === m.from) out = { ...out, [m.slot]: m.into };
    return out;
  }

  private gone(id: Id): boolean {
    return this.deleted.includes(id) || this.tidy.includes(id) || this.merges.some((m) => m.from === id);
  }

  get(id: Id | null | undefined): Person | undefined {
    if (!id || this.gone(id)) return undefined;
    const p = this.changed.get(id) ?? this.index.get(id);
    return p && this.follow(p);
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

  /** Remove a "Name not added" parent, on the server only while still unnamed and unused (never a named person, C1). */
  removePlaceholder(id: Id) {
    this.tidy.push(id);
  }

  /**
   * `into` takes the place of the "Name not added" `from` in `slot`, for every child of it. The
   * server does the re-pointing (so a child added meanwhile moves too) and refuses, changing
   * nothing, if `from` was named meanwhile (code review C1). `child`: whose page, for the message.
   */
  merge(from: Id, into: Id, slot: ParentSlot, child?: Id) {
    this.merges.push({ from, into, slot, ...(child ? { child } : {}) });
  }

  /**
   * One more father or mother beside the one in `slot` (server rule 12): never in place of anyone.
   * The local copy follows; the server gets one linkParent op, so two phones adding at once both keep theirs.
   */
  linkParent(childId: Id, parentId: Id, slot: ParentSlot) {
    const c = this.get(childId);
    if (!c || c.id === parentId || c[slot] === parentId || extrasOf(c, slot).includes(parentId)) return;
    this.update(childId, { [EXTRA_FIELD[slot]]: [...extrasOf(c, slot), parentId] });
    this.links.push({ op: 'linkParent', id: childId, parentId, slot });
  }

  link(a: Id, b: Id) {
    const pa = this.get(a);
    const pb = this.get(b);
    if (!pa || !pb || a === b) return;
    // Never an ancestor and descendant, nor a brother and sister (server rule 8 refuses both).
    const get: Get = (id) => this.get(id);
    if (isAncestorOf(get, a, pb) || isAncestorOf(get, b, pa) || shareParent(get, pa, pb)) return;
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
      if (ids.has(p.id) || this.gone(p.id)) continue;
      ids.add(p.id);
      const cur = this.get(p.id)!;
      if (cur.fatherId === id || cur.motherId === id) out.push(cur);
    }
    return out;
  }

  /**
   * putPerson edits carry only the fields that changed (a new person carries
   * every field), so two phones editing different fields of one person both
   * land. Cleared fields are sent as null. Then the merges, the husband-and-wife
   * link ops, and removals last (a "Name not added" parent after the person it
   * belonged to, so it is unused by then).
   */
  edits(base?: Record<Id, string>): Edit[] {
    const puts: Edit[] = [];
    for (const id of this.order) {
      const next = this.changed.get(id)!;
      const old = this.index.get(id);
      let person: (Partial<Person> & { id: Id }) | null;
      if (old) person = diffPerson(this.follow(old), this.follow(next));
      else {
        const { spouseIds: _s, updatedAt: _u, extraFatherIds: _f, extraMotherIds: _m, ...rest } = next;
        person = rest;
      }
      if (!person) continue;
      puts.push(base?.[id] ? { op: 'putPerson', person, baseUpdatedAt: base[id] } : { op: 'putPerson', person });
    }
    const merges: Edit[] = this.merges.map((m) => ({ op: 'mergePlaceholder', ...m }));
    const links = this.links.filter((l) => (l.op !== 'linkSpouse' || (!this.gone(l.id) && !this.gone(l.spouseId))) && (l.op !== 'linkParent' || (!this.gone(l.id) && !this.gone(l.parentId))));
    const deletes: Edit[] = this.deleted.filter((id) => this.index.byId.has(id)).map((id) => ({ op: 'deletePerson', id }));
    const tidy: Edit[] = this.tidy.filter((id) => this.index.byId.has(id)).map((id) => ({ op: 'deletePlaceholder', id }));
    return [...puts, ...merges, ...links, ...deletes, ...tidy];
  }
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * The changed fields of a person plus its id, or null when nothing changed.
 * Never `updatedAt` (the server's) and never `spouseIds` or the extra parents (links go as ops).
 */
export function diffPerson(old: Person, next: Person): (Partial<Person> & { id: Id }) | null {
  const out: Partial<Person> & { id: Id } = { id: next.id };
  let changed = false;
  const keys = new Set([...Object.keys(old), ...Object.keys(next)] as (keyof Person)[]);
  for (const k of keys) {
    if (k === 'id' || k === 'updatedAt' || k === 'spouseIds' || k === 'extraFatherIds' || k === 'extraMotherIds') continue;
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

/**
 * The "Add a relative" rows (S4 sheet): every relation, always (Tony, 27 Dec 2026, answer 8). A
 * second father, mother, husband or wife is added beside the first, never in place of them, and
 * with no warning. Only the husband or wife row follows Man or Woman.
 */
export function relationsFor(_index: TreeIndex, anchor: Person): Relation[] {
  const out: Relation[] = ['father', 'mother'];
  if (anchor.gender !== 'f') out.push('wife');
  if (anchor.gender !== 'm') out.push('husband');
  out.push('son', 'daughter', 'brother', 'sister');
  return out;
}

/** Where an add row sits on the person page, and what it opens (Concept 1, "slots in place"). */
export type SlotGroup = 'parent' | 'spouse' | 'child' | 'sibling';
/** One relation, a form where Man or Woman decides ('parent', 'child', 'sibling'), or a choice of relations. */
export type SlotTarget = Relation | 'parent' | 'child' | 'sibling' | Relation[];

export interface AddSlot {
  group: SlotGroup;
  /** The row's words, one line (RULES.md 6.7): "Add Joy's wife", "Add a child". */
  title: string;
  /** What a screen reader hears; names the person (RULES.md 2.5): "Add a child of Joy". */
  label: string;
  target: SlotTarget;
}

/**
 * The add rows of a person page, one per open place, in page order (RULES.md 5.4, 5.6). Each is a
 * quiet row of one line, with no second line (6.7):
 * - Parents: "Add Joy's father or mother" when neither place is taken; else one row per open place.
 *   A "Name not added" parent is an open place: "Add Joy's father". Filling it makes him the father
 *   of everyone who shared the unnamed one (setParent).
 * - Wife, husband: "Add Joy's wife" until there is one ("husband or wife" when Man or Woman is not set).
 * - Children ("Add a child", the family page's word) and brothers and sisters: always.
 * A second father, mother, husband or wife comes from "Add a relative" (relationsFor).
 */
export function addSlots(index: TreeIndex, p: Person): AddSlot[] {
  const who = nameInLabel(p);
  const out: AddSlot[] = [];
  const open = openParentSlots(index, p);
  const father = index.father(p);
  const mother = index.mother(p);
  if (open.father && open.mother && !father && !mother) {
    out.push({ group: 'parent', title: `Add ${who}'s father or mother`, label: `Add ${who}'s father or mother`, target: 'parent' });
  } else {
    if (open.father) out.push({ group: 'parent', title: `Add ${who}'s father`, label: `Add ${who}'s father`, target: 'father' });
    if (open.mother) out.push({ group: 'parent', title: `Add ${who}'s mother`, label: `Add ${who}'s mother`, target: 'mother' });
  }
  if (!index.spouses(p).some((s) => !s.isPlaceholder)) {
    const [word, target]: [string, SlotTarget] = p.gender === 'm' ? ['wife', 'wife'] : p.gender === 'f' ? ['husband', 'husband'] : ['husband or wife', ['husband', 'wife']];
    out.push({ group: 'spouse', title: `Add ${who}'s ${word}`, label: `Add ${who}'s ${word}`, target });
  }
  out.push({ group: 'child', title: 'Add a child', label: `Add a child of ${who}`, target: 'child' });
  out.push({ group: 'sibling', title: 'Add a brother or sister', label: `Add a brother or sister of ${who}`, target: 'sibling' });
  return out;
}

/**
 * A page with no relatives shows one place, not four (Tony, 27 Dec 2026): the likeliest next one,
 * then "Add a relative" for the rest. Known to be 18 or older: their wife or husband, the first
 * relative most grown-ups get after being added from a family page. Otherwise, also with no age
 * added: their father or mother (code review: "Add Baby's wife" for someone of unknown age is a guess).
 */
export function likelySlot(index: TreeIndex, p: Person, today: Date): AddSlot {
  const age = ageOn(p, today);
  const slots = addSlots(index, p);
  const want: SlotGroup = age != null && age >= 18 ? 'spouse' : 'parent';
  return slots.find((s) => s.group === want) ?? slots.find((s) => s.group === 'child')!;
}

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

type Get = (id: Id | null | undefined) => Person | undefined;

/** Every father and mother id of a person, the extra ones included (server rule 12). */
const parentIds = (p: Person): Id[] => [p.fatherId, p.motherId, ...extrasOf(p, 'fatherId'), ...extrasOf(p, 'motherId')].filter((x): x is Id => !!x);

/** True when `ancestorId` is a father, mother, grandparent… of `p` (extra fathers and mothers too). */
function isAncestorOf(get: Get, ancestorId: Id, p: Person): boolean {
  const seen = new Set<Id>();
  const stack: (Id | null | undefined)[] = parentIds(p);
  while (stack.length) {
    const cur = get(stack.pop());
    if (!cur || seen.has(cur.id)) continue;
    if (cur.id === ancestorId) return true;
    seen.add(cur.id);
    stack.push(...parentIds(cur));
  }
  return false;
}

/** As the server's rule 6: making `parentId` a father or mother of `childId` would close a loop. */
function makesLoop(get: Get, childId: Id, parentId: Id): boolean {
  if (childId === parentId) return true;
  const parent = get(parentId);
  return !!parent && isAncestorOf(get, childId, parent);
}

/** True when the two are husband and wife (either side holds the link; server rule 8). */
function isMarried(get: Get, a: Person, bId: Id): boolean {
  return a.spouseIds.includes(bId) || !!get(bId)?.spouseIds.includes(a.id);
}

/** True when the two share a father or mother, in any place, "Name not added" too: brother and sister (server rule 8). */
function shareParent(get: Get, a: Person, b: Person): boolean {
  if (a.id === b.id) return false;
  const theirs = parentIds(b);
  return parentIds(a).some((x) => theirs.includes(x) && !!get(x));
}

/**
 * Why a link is refused: it would replace a real father or mother ('parent'), make a loop ('loop'),
 * make someone's husband or wife their father, mother, son, daughter, brother or sister ('spouse'),
 * or make a brother and sister husband and wife ('sibling'; QA of a real tree, 28 Dec 2026).
 */
export type Refusal = 'parent' | 'loop' | 'spouse' | 'sibling';

/**
 * Who would get `targetId` as `slot` if `anchor`'s place took them: the anchor alone when the place
 * is empty, or every child of the "Name not added" parent that holds it (they share him).
 */
function slotTakers(b: Batch, anchor: Person, slot: ParentSlot, targetId: Id): Person[] {
  const old = b.get(anchor[slot]);
  if (old && old.id !== targetId && old.isPlaceholder) return b.childrenOf(old.id).filter((c) => c[slot] === old.id);
  return old ? [] : [anchor];
}

/**
 * Set `target` as `slot` parent of `anchor`. A "Name not added" parent there is merged into them
 * on the server (mergePlaceholder: all of its children, and nothing at all if it was named
 * meanwhile, C1). A real father or mother is never replaced: with `extra` the target is added
 * beside them (server rule 12, a second mother; Tony, 27 Dec 2026), else the link is refused.
 * A loop is always refused (rule 6). A refusal changes nothing.
 * `family` (adding a father or mother, not linking a brother or sister, M4), only when the main
 * place is filled, never for an extra parent:
 * - brothers and sisters through the other parent with this place empty share the new parent too
 *   (Tony: "adding a father passes to the mother's other children without asking");
 * - a father with one wife: she becomes the mother when that place is empty (Tony, answer 6),
 *   and the same for a mother with one husband;
 * - the father and mother become husband and wife when neither has one.
 */
function setParent(b: Batch, anchorId: Id, slot: ParentSlot, targetId: Id, family = true, extra = false, dry = false): Refusal | null {
  const get: Get = (id) => b.get(id);
  const anchor = b.get(anchorId)!;
  // A husband or wife is never a father or mother (server rule 8).
  if (isMarried(get, anchor, targetId)) return 'spouse';
  if (!slotOpen(get, anchor, slot, targetId)) {
    if (!extra) return 'parent';
    if (makesLoop(get, anchorId, targetId)) return 'loop';
    if (dry) return null;
    b.linkParent(anchorId, targetId, slot);
    return null;
  }
  const takers = slotTakers(b, anchor, slot, targetId);
  if (takers.some((c) => makesLoop(get, c.id, targetId))) return 'loop';
  // Nor of a brother or sister who shares the "Name not added" parent being filled (mergePlaceholder).
  if (takers.some((c) => isMarried(get, c, targetId))) return 'spouse';
  // Nothing past here refuses: a dry run (linkRefusal) stops.
  if (dry) return null;
  const old = b.get(anchor[slot]);
  const otherSlot: ParentSlot = slot === 'fatherId' ? 'motherId' : 'fatherId';
  if (old && old.id !== targetId && old.isPlaceholder) {
    b.merge(old.id, targetId, slot, anchorId);
  } else if (!old) {
    b.update(anchorId, { [slot]: targetId });
    const other = anchor[otherSlot];
    if (family && other) {
      for (const c of b.childrenOf(other)) {
        if (c.id !== anchorId && !c[slot] && !makesLoop(get, c.id, targetId) && !isMarried(get, c, targetId)) b.update(c.id, { [slot]: targetId });
      }
    }
    if (family && !other) {
      // A father with one wife (a mother with one husband): she is the mother too (Tony, answer 6).
      const parent = b.get(targetId);
      const partners = (parent?.spouseIds ?? []).map((id) => b.get(id)).filter((x): x is Person => !!x && !x.isPlaceholder);
      const only = partners.length === 1 ? partners[0] : undefined;
      if (only && only.id !== anchorId && !makesLoop(get, anchorId, only.id) && !isMarried(get, b.get(anchorId)!, only.id)) b.update(anchorId, { [otherSlot]: only.id });
    }
  }
  if (family) {
    // Father and mother of one child are husband and wife when neither has one yet.
    const a2 = b.get(anchorId)!;
    const f = b.get(a2.fatherId);
    const m = b.get(a2.motherId);
    if (f && m && !f.isPlaceholder && !m.isPlaceholder && f.spouseIds.length === 0 && m.spouseIds.length === 0) b.link(f.id, m.id);
  }
  return null;
}

/**
 * Why `target` cannot be linked as `anchor`'s brother or sister, or null when it can. Only loops
 * are refused (Tony, 27 Dec 2026: "nothing is refused but a loop"):
 * - 'ancestor' or 'descendant': the target is already the anchor's parent, grandparent… or child,
 *   grandchild…; sharing parents would make a loop.
 * - 'loop': sharing the parents would make someone their own ancestor another way (rule 6).
 * Different real fathers (or mothers) are not a refusal any more: linkSibling makes them share
 * the other parent, or adds the anchor's parent beside the target's own.
 */
export type SiblingProblem = 'ancestor' | 'descendant' | 'loop' | 'spouse';

const SLOTS = ['fatherId', 'motherId'] as const;

/**
 * The parent the two share in each place: the real one of the two, else either "Name not added"
 * one; null when nobody is there or when both have a real one and they differ (a conflict).
 */
function sharedParents(get: Get, anchor: Person, target: Person): (Id | null)[] {
  return SLOTS.map((slot) => {
    const a = get(anchor[slot]);
    const t = get(target[slot]);
    if (a && t && a.id !== t.id && !a.isPlaceholder && !t.isPlaceholder) return null;
    return (a && !a.isPlaceholder ? a : t && !t.isPlaceholder ? t : (a ?? t))?.id ?? null;
  });
}

/** The places where both have a real father (or mother) and they are different people. */
function conflictSlots(get: Get, anchor: Person, target: Person): ParentSlot[] {
  return SLOTS.filter((slot) => {
    const a = get(anchor[slot]);
    const t = get(target[slot]);
    return !!a && !!t && a.id !== t.id && !a.isPlaceholder && !t.isPlaceholder;
  });
}

function siblingProblemOf(b: Batch, anchor: Person, target: Person): SiblingProblem | null {
  const get: Get = (id) => b.get(id);
  // Their husband or wife is never also their brother or sister (server rule 8).
  if (isMarried(get, anchor, target.id)) return 'spouse';
  if (isAncestorOf(get, target.id, anchor)) return 'ancestor';
  if (isAncestorOf(get, anchor.id, target)) return 'descendant';
  const shared = sharedParents(get, anchor, target);
  for (let i = 0; i < SLOTS.length; i++) {
    const parentId = shared[i];
    if (!parentId) continue;
    for (const p of [anchor, target]) {
      if (p[SLOTS[i]] === parentId) continue;
      if (slotTakers(b, p, SLOTS[i], parentId).some((c) => makesLoop(get, c.id, parentId))) return 'loop';
    }
  }
  return null;
}

/** Why `targetId` can't be linked as `anchorId`'s brother or sister (a loop), or null. */
export function siblingLinkProblem(snapshot: Pick<Snapshot, 'people' | 'families'>, anchorId: Id, targetId: Id): SiblingProblem | null {
  const index = new TreeIndex(snapshot);
  const anchor = index.get(anchorId);
  const target = index.get(targetId);
  if (!anchor || !target || anchor.id === target.id) return null;
  return siblingProblemOf(new Batch(index), anchor, target);
}

/**
 * Brother or sister: the two end up sharing a father or mother. For each place the shared parent
 * is the real one of the two, else either "Name not added" parent; it is set on these two people
 * only (code review M4): nobody else's parents change, and no one is married by it. A "Name not
 * added" parent in that place is merged into the shared one (so his other children, the same
 * unknown man's, follow; C1). When neither has a father or mother, one "Name not added" father is
 * made (CONCEPTS.md: "A brother or sister never needs the parent's name"). When both have a real
 * father (or mother) and they differ, and nothing else can be shared, the anchor's parent is added
 * beside the target's own (server rule 12): a real one is never replaced. Only a loop is refused.
 */
function linkSibling(b: Batch, anchorId: Id, targetId: Id): Refusal | null {
  const get: Get = (id) => b.get(id);
  const anchor = b.get(anchorId)!;
  const target = b.get(targetId)!;
  const problem = siblingProblemOf(b, anchor, target);
  if (problem) return problem === 'spouse' ? 'spouse' : 'loop';
  const shared = sharedParents(get, anchor, target);
  const conflicts = conflictSlots(get, anchor, target);
  if (!shared[0] && !shared[1] && conflicts.length) {
    // Nothing to share in the main places: the target gets the anchor's father (else mother) as an extra one.
    const slot = conflicts[0];
    return setParent(b, targetId, slot, anchor[slot]!, false, true);
  }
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
    return null;
  }
  for (let i = 0; i < SLOTS.length; i++) {
    const parentId = shared[i];
    if (!parentId) continue;
    for (const id of [anchorId, targetId]) {
      if (b.get(id)![SLOTS[i]] === parentId) continue;
      const refused = setParent(b, id, SLOTS[i], parentId, false);
      if (refused) return refused;
    }
  }
  return null;
}

/** Make the link. A refusal ('parent': it would replace a real father or mother; 'loop') changes nothing. */
/**
 * `extra`: a real father or mother in the place is kept and the new one is added beside them (rule 12).
 * Off only for S4b (joinLinkEdits), which offers open places only.
 */
function linkRelative(b: Batch, anchorId: Id, relation: Relation, targetId: Id, extra = true, dry = false): Refusal | null {
  const anchor = b.get(anchorId)!;
  const get: Get = (id) => b.get(id);
  switch (relation) {
    case 'father':
      return setParent(b, anchorId, 'fatherId', targetId, true, extra, dry);
    case 'mother':
      return setParent(b, anchorId, 'motherId', targetId, true, extra, dry);
    case 'husband':
    case 'wife':
      // A father, mother, grandparent, child or grandchild is never a husband or wife (code review minor 8).
      if (isAncestorOf(get, targetId, anchor) || isAncestorOf(get, anchorId, b.get(targetId)!)) return 'loop';
      // Nor a brother or sister (server rule 8).
      if (shareParent(get, anchor, b.get(targetId)!)) return 'sibling';
      if (dry) return null;
      b.link(anchorId, targetId);
      return null;
    case 'son':
    case 'daughter': {
      const anchorSlot = anchor.gender === 'f' ? 'motherId' : 'fatherId';
      const otherSlot = anchorSlot === 'fatherId' ? 'motherId' : 'fatherId';
      const target = b.get(targetId)!;
      // A husband or wife is never a son or daughter (server rule 8).
      if (isMarried(get, anchor, targetId)) return 'spouse';
      // An existing son or daughter keeps a real father or mother: the anchor is added beside them (rule 12).
      if (!slotOpen(get, target, anchorSlot, anchorId)) {
        if (!extra) return 'parent';
        if (makesLoop(get, targetId, anchorId)) return 'loop';
        if (dry) return null;
        b.linkParent(targetId, anchorId, anchorSlot);
        return null;
      }
      const childTakers = slotTakers(b, target, anchorSlot, anchorId);
      if (childTakers.some((c) => makesLoop(get, c.id, anchorId))) return 'loop';
      if (childTakers.some((c) => isMarried(get, c, anchorId))) return 'spouse';
      if (dry) return null;
      // A father with one wife: she is the mother too (Tony, answer 6). With two, nobody is guessed.
      const partners = anchor.spouseIds.map((id) => b.get(id)).filter((s): s is Person => !!s && !s.isPlaceholder);
      const partner = partners.length === 1 ? partners[0] : undefined;
      const withPartner =
        !!partner &&
        slotOpen(get, target, otherSlot, partner.id) &&
        !slotTakers(b, target, otherSlot, partner.id).some((c) => makesLoop(get, c.id, partner.id) || isMarried(get, c, partner.id));
      const old = b.get(target[anchorSlot]);
      // A "Name not added" father or mother in that place: merged, so his other children follow (C1).
      if (old && old.id !== anchorId && old.isPlaceholder) b.merge(old.id, anchorId, anchorSlot, targetId);
      else b.update(targetId, { [anchorSlot]: anchorId });
      if (withPartner && partner) {
        const oldOther = b.get(b.get(targetId)![otherSlot]);
        if (oldOther && oldOther.id !== partner.id && oldOther.isPlaceholder) b.merge(oldOther.id, partner.id, otherSlot, targetId);
        else b.update(targetId, { [otherSlot]: partner.id });
      }
      return null;
    }
    case 'brother':
    case 'sister':
      return linkSibling(b, anchorId, targetId);
  }
}

export interface AddResult {
  personId: Id;
  edits: Edit[];
  /** False when the link was refused (it would replace a real father or mother): the person is added, not linked. */
  linked: boolean;
}

export interface LinkResult {
  edits: Edit[];
  /** Why nothing was linked: 'parent' (it would replace a real father or mother) or 'loop' (someone would be their own ancestor). */
  refused: Refusal | null;
}

/** Add a new person, linked to `anchorId` as `relation` when given. */
export function addPersonEdits(snapshot: Pick<Snapshot, 'people' | 'families'>, fields: PersonFields, anchorId?: Id, relation?: Relation): AddResult {
  const index = new TreeIndex(snapshot);
  const b = new Batch(index);
  const person = newPerson({ ...fields, gender: relation ? RELATION_GENDER[relation] : fields.gender });
  b.put(person);
  let linked = true;
  if (anchorId && relation && index.get(anchorId)) linked = !linkRelative(b, anchorId, relation, person.id);
  return { personId: person.id, edits: b.edits(), linked };
}

/**
 * "Yes, it's the same Appu": link the existing person, add no one.
 * Nothing (no edits) when the link would replace a real father or mother.
 */
export function linkExistingEdits(snapshot: Pick<Snapshot, 'people' | 'families'>, existingId: Id, anchorId: Id, relation: Relation): Edit[] {
  return linkExisting(snapshot, existingId, anchorId, relation).edits;
}

/** linkExistingEdits, with the reason when nothing was linked (the person form's status line). */
export function linkExisting(snapshot: Pick<Snapshot, 'people' | 'families'>, existingId: Id, anchorId: Id, relation: Relation): LinkResult {
  const index = new TreeIndex(snapshot);
  if (!index.get(existingId) || !index.get(anchorId) || existingId === anchorId) return { edits: [], refused: null };
  const b = new Batch(index);
  const refused = linkRelative(b, anchorId, relation, existingId);
  return refused ? { edits: [], refused } : { edits: b.edits(), refused: null };
}

/**
 * Whether linking `existingId` as `anchorId`'s `relation` would be refused, and why, without
 * working out the edits: the same checks as linkExisting, on an index the caller already has (the
 * find screen asks this for every person it lists; code review M3).
 */
export function linkRefusal(index: TreeIndex, existingId: Id, anchorId: Id, relation: Relation): Refusal | null {
  if (!index.get(existingId) || !index.get(anchorId) || existingId === anchorId) return null;
  return linkRelative(new Batch(index), anchorId, relation, existingId, true, true);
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
  let refused: Refusal | null;
  if (role === 'spouse') refused = linkRelative(b, o.id, p.gender === 'm' ? 'husband' : 'wife', p.id, false);
  else if (role === 'parent') refused = linkRelative(b, o.id, p.gender === 'm' ? 'father' : 'mother', p.id, false);
  else refused = linkRelative(b, p.id, o.gender === 'f' ? 'mother' : 'father', o.id, false);
  if (refused) return [];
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

/**
 * Why Man or Woman can't change to `g` on the Edit form, in plain words, or null (server rule 15;
 * code review 4). A known Man never becomes a Woman while he is someone's father (nor the reverse).
 * From unknown it saves, and the server moves the father places to the mother places, unless a
 * child's mother place already holds someone: "Mary is Annie's father. Change that first in Annie's details."
 */
export function genderChangeProblem(index: TreeIndex, p: Person, g: 'm' | 'f' | null): string | null {
  if (!g || g === (p.gender ?? null)) return null;
  const wrong: ParentSlot = g === 'f' ? 'fatherId' : 'motherId';
  const right: ParentSlot = wrong === 'fatherId' ? 'motherId' : 'fatherId';
  const kids = index.children(p).filter((c) => c[wrong] === p.id || extrasOf(c, wrong).includes(p.id));
  const known = p.gender === 'm' || p.gender === 'f';
  const kid = known ? kids[0] : kids.find((c) => c[wrong] === p.id && !!c[right] && c[right] !== p.id && !!index.get(c[right]));
  if (!kid) return null;
  const who = nameInLabel(p);
  return `${who[0].toUpperCase()}${who.slice(1)} is ${kid.calledName}'s ${wrong === 'fatherId' ? 'father' : 'mother'}. Change that first in ${kid.calledName}'s details.`;
}

/** The form fields that differ between two versions of a person (for the conflict message). */
export function changedFieldNames(a: Person | undefined, b: Person | undefined): string[] {
  if (!a || !b) return [];
  const keys: (keyof Person)[] = ['calledName', 'legalName', 'mainIsFull', 'gender', 'birthDate', 'ageRecorded', 'inMemory', 'deathDate', 'familyId'];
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
 * (their husband or wife, or the child that placed them there), and who have no family of their
 * own. removePersonEdits keeps them there as "Not linked yet" by setting `joinedFamilyId`.
 * Someone born in a family is never kept on another family's page: they stay on their own
 * (joined-family bug, 29 Dec 2026; owner default: a widow born elsewhere is not kept on her late
 * husband's family page). The Remove sheet says exactly this (removeSheet.ts).
 */
export function strandedByRemoval(snapshot: Pick<Snapshot, 'people' | 'families'>, id: Id): { person: Person; familyId: Id }[] {
  const index = new TreeIndex(snapshot);
  const p = index.get(id);
  if (!p) return [];
  return strandedBy(snapshot, [{ op: 'deletePerson', id }], [...index.spouses(p), ...index.parents(p)]).filter((s) => !birthFamilyId(index, s.person));
}

/**
 * Of `candidates`, the people who would drop off a family page they have no other tie to once
 * `edits` are applied (a removed person, or a removed link: Mini, married in, is no longer Joy's
 * wife). The callers keep them there as "Not linked yet" by setting `joinedFamilyId`.
 */
export function strandedBy(snapshot: Pick<Snapshot, 'people' | 'families'>, edits: Edit[], candidates: Person[]): { person: Person; familyId: Id }[] {
  const index = new TreeIndex(snapshot);
  const after = new TreeIndex(applyEdits(asSnapshot(snapshot), edits));
  const out: { person: Person; familyId: Id }[] = [];
  const seen = new Set<Id>();
  for (const q of candidates) {
    if (q.isPlaceholder || seen.has(q.id) || !after.get(q.id)) continue;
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
  for (const s of strandedByRemoval(snapshot, id)) b.update(s.person.id, { joinedFamilyId: s.familyId });
  b.remove(id);
  // An unused "Name not added" parent goes too, after them: the server removes it only if it is
  // still unnamed and nobody else has it as father or mother by then (never a named person, C1).
  for (const parent of index.parents(p)) {
    if (parent.isPlaceholder && index.children(parent).length === 1) b.removePlaceholder(parent.id);
  }
  return b.edits();
}

export function addFamilyEdit(name: string): { family: Family; edit: Edit } {
  const family = { id: newId(), name };
  return { family, edit: { op: 'putFamily', family } };
}

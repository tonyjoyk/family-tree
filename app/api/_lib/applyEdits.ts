import { LIMITS } from './limits';
import type { ApplyResult, Edit, Family, Id, Person, PersonPhoto, Rejection, TreeDoc } from './types';
import { checkEdit } from './validate';

/**
 * Pure merge of one edit batch into a stored tree, in arrival order (last writer wins per field).
 * Rules (architecture, "Server merge rules"):
 * 1. putPerson with a stale baseUpdatedAt still applies; the id is reported in `overwritten`.
 * 2. The server stamps updatedAt (`now`) on every record it changes.
 * 3. Spouse links are kept two-way; the written side wins.
 * 4. deletePerson is a hard delete: links to the id are cleared and a tombstone is kept;
 *    a later putPerson for a tombstoned id is rejected.
 * 5. deleteFamily is rejected while anyone still has that familyId.
 * 6. A parent link to a missing person, or one that makes a loop, is dropped and reported.
 * 7. At most LIMITS.maxDeletesPerBatch deletes per batch; further deletes are rejected.
 * 8. linkSpouse / unlinkSpouse add or remove one link on both people, so two phones adding links
 *    at once both keep theirs (code review M3). A whole `spouseIds` list in putPerson still works
 *    (older clients) and replaces the list. A father, mother, grandparent, child or grandchild is
 *    never linked as husband or wife (search-first review, minor 8), and neither is a brother or
 *    sister: two people who share a father or mother, in any place, "Name not added" too, as the
 *    pages show them (QA of a real tree, 28 Dec 2026). The other way round, a husband or wife is never
 *    made a father or mother (putPerson, linkParent, mergePlaceholder: of any child it would reach).
 * 9. A real father or mother is never replaced: a fatherId or motherId that would put someone else
 *    in place of a real person (not a "Name not added" placeholder) is dropped and reported.
 *    Clearing it (null) is allowed. The app never asks for this (edits.ts, slotOpen); the rule
 *    catches a stale phone, for example one that replaces a placeholder another phone has named.
 *    A deletePerson later in the same batch for the parent kept this way is refused too: that is
 *    how an older phone merged a placeholder (put the children, then delete it), and the person
 *    is real now (code review C1).
 * 10. mergePlaceholder { from, into, slot } (code review C1): every person whose `slot` is still
 *    `from` now gets `into` (children added meanwhile included), then `from` is removed. All or
 *    nothing: refused when `from` has been named meanwhile, or when any of the links would make a
 *    loop. A `from` already removed is a no-op (a retried batch). Counts as one delete (rule 7).
 * 11. deletePlaceholder removes a "Name not added" parent only while it is still unnamed and nobody
 *    has it as father or mother; otherwise it quietly does nothing (it was only tidying up).
 * 12. More than one father or mother (search-first plan, answer 8): `extraFatherIds` and
 *    `extraMotherIds` hold the others beside fatherId / motherId. linkParent adds one (never in
 *    place of anyone; a loop or a missing person is refused), unlinkParent removes one; putPerson
 *    ignores the lists (code review minor 2). Older trees have neither field and read as before.
 *    Loops, removals and merges count the extra parents too: mergePlaceholder re-points a "Name not
 *    added" extra parent, and a removed person leaves every list. A person is in one place only
 *    (minor 4): someone already the other parent is refused, and the end-of-save clean-up keeps the
 *    first place. An extra parent never sits beside an empty main place (minor 3): linkParent fills
 *    the empty place, and the clean-up moves the first extra parent up.
 * 13. Undo (code review M1): `undo { edits }` applies its edits whole, or none of them when any is
 *    refused; the refusal is reported once, at the undo's index. Its edits are conditional, so an Undo
 *    never clears what someone else set meanwhile: `unsetParent { id, slot, ifParentId }` empties a
 *    place only while it still holds `ifParentId` (with `ifUnnamed`, only while that parent is still
 *    "Name not added"; also used, outside an Undo, to remove a link from a phone that may be behind);
 *    `unlinkParent`, `unlinkSpouse` and
 *    `deletePlaceholder` with `strict` are refused (not skipped) when there is nothing to take back.
 * 14. mergePerson { keep, copy } (design/wireframes/merge-person, README rules 7 and 9): two copies of
 *    one person become one. Every link of `copy` moves to `keep`: its children (main and second
 *    places), its husbands and wives, and its father and mother into the kept one's empty places (a
 *    "Name not added" father or mother on either side is merged into the other side's one, for all
 *    their children). The copy's details fill the kept one's empty fields and never overwrite them.
 *    Then the copy is removed (one delete, rule 7). All or nothing: refused when the kept one is
 *    "Name not added", one is a man and one a woman, one is someone's father and the other someone's
 *    mother, one is the other's ancestor or descendant, they are husband and wife, both have a named
 *    father (or mother) and they differ, or the result would break rule 6, 8 or 15 for the kept one,
 *    their children or anyone whose links moved; a problem someone already had before is not the
 *    merge's and never blocks it. Man or Woman is filled only where it fits the places held. Both
 *    have a photo: the kept one's stays. A copy already removed is a no-op (a retried batch).
 * 15. A father is never a woman and a mother never a man, when Man or Woman is known (QA, 28 Dec
 *    2026): putPerson, linkParent, mergePlaceholder and mergePerson refuse such a place. A known Man is
 *    never changed to Woman while he holds a father's place (nor the reverse). From unknown (null) the
 *    change is saved and the father places move to the mother places (main and second), refused only
 *    when a child's mother place already holds someone (code review 4). Unknown is allowed either way.
 * A person is a placeholder when `isPlaceholder` is true, or, when `isPlaceholder` is not set, the
 * older `placeholder` field is true (isPlaceholderPerson; the client reads it the same way).
 * Links to records created later in the same batch are allowed: they are checked at the end.
 */

/** "Name not added": `isPlaceholder` decides when it is set; else the older `placeholder` field. */
export function isPlaceholderPerson(p: { isPlaceholder?: boolean | null; placeholder?: unknown }): boolean {
  return p.isPlaceholder != null ? p.isPlaceholder === true : p.placeholder === true;
}

/** A deep copy of the stored tree (plain JSON data). */
const clone = <T,>(x: T): T => (typeof structuredClone === 'function' ? structuredClone(x) : (JSON.parse(JSON.stringify(x)) as T));

const CORE_NULLABLE = new Set(['familyId', 'calledName', 'gender', 'fatherId', 'motherId']);
/** Fields mergePerson never copies: who they are and their links (moved one by one instead). */
const NO_FILL = new Set(['id', 'spouseIds', 'fatherId', 'motherId', 'extraFatherIds', 'extraMotherIds', 'isPlaceholder', 'placeholder', 'updatedAt', 'mainIsFull']);
const isEmpty = (v: unknown): boolean => v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && v.length === 0);
type ParentField = 'fatherId' | 'motherId';
type ExtraField = 'extraFatherIds' | 'extraMotherIds';
const EXTRA_OF: Record<ParentField, ExtraField> = { fatherId: 'extraFatherIds', motherId: 'extraMotherIds' };

/** The extra fathers (or mothers) of a stored person: always a list. */
export function extraParents(p: { extraFatherIds?: unknown; extraMotherIds?: unknown }, slot: ParentField): Id[] {
  const v = p[EXTRA_OF[slot]];
  return Array.isArray(v) ? (v as Id[]) : [];
}

/** Every father and mother of a stored person: the ones in fatherId / motherId, then the extra ones. */
export function allParentIds(p: { fatherId?: Id | null; motherId?: Id | null; extraFatherIds?: unknown; extraMotherIds?: unknown }): Id[] {
  const out: Id[] = [];
  for (const id of [p.fatherId, p.motherId, ...extraParents(p, 'fatherId'), ...extraParents(p, 'motherId')]) if (id && !out.includes(id)) out.push(id);
  return out;
}

interface PendingLink {
  index: number;
  personId: Id;
  kind: ParentField | 'spouse' | 'familyId' | 'joinedFamilyId';
  target: Id;
}

export function applyEdits(input: TreeDoc, rawEdits: unknown[], now: string): ApplyResult {
  const doc: TreeDoc = clone(input);
  const people = new Map<Id, Person>(doc.people.map((p) => [p.id, p]));
  const families = new Map<Id, Family>(doc.families.map((f) => [f.id, f]));
  const baseUpdatedAt = new Map<Id, string>(input.people.map((p) => [p.id, p.updatedAt]));
  const deleted = doc.deleted;
  const rejected: Rejection[] = [];
  const overwritten = new Set<Id>();
  const pending: PendingLink[] = [];
  let changed = false;
  let deletes = 0;
  /** Real parents a putPerson in this batch tried to replace (rule 9): never deleted by the same batch. */
  const keptParents = new Set<Id>();

  const reject = (index: number, reason: string): void => void rejected.push({ index, reason });
  const touch = (p: Person) => {
    p.updatedAt = now;
  };

  /** True when making `parent` a parent of `child` would close a loop. */
  const makesLoop = (childId: Id, parentId: Id): boolean => {
    if (childId === parentId) return true;
    const seen = new Set<Id>();
    const stack = [parentId];
    while (stack.length) {
      const id = stack.pop()!;
      if (id === childId) return true;
      if (seen.has(id)) continue;
      seen.add(id);
      const p = people.get(id);
      if (p) stack.push(...allParentIds(p));
    }
    return false;
  };

  /** True when one of the two is the other's father, mother, grandparent… (never husband and wife, minor 8). */
  const lineal = (a: Id, b: Id): boolean => a !== b && (makesLoop(a, b) || makesLoop(b, a));

  /** True when the two are husband and wife (either side holds the link). */
  const married = (a: Id, b: Id): boolean => !!(people.get(a)?.spouseIds.includes(b) || people.get(b)?.spouseIds.includes(a));

  /** True when the two share a father or mother, in any place, "Name not added" too: the pages show them as brother and sister. */
  const siblings = (a: Id, b: Id): boolean => {
    const pa = people.get(a);
    const pb = people.get(b);
    if (!pa || !pb || a === b) return false;
    const theirs = allParentIds(pb);
    return allParentIds(pa).some((x) => theirs.includes(x));
  };

  /** Everyone linked to `id` as husband or wife, from either side. */
  const spousesOf = (id: Id): Id[] => {
    const out = new Set(people.get(id)?.spouseIds ?? []);
    for (const p of people.values()) if (p.spouseIds.includes(id)) out.add(p.id);
    out.delete(id);
    return [...out];
  };

  /**
   * Why `parentId` can't take a father (`slot` 'fatherId') or mother place of `childId`, main or
   * second, or null (rules 6, 8 and 15): a loop; their own husband or wife; a woman as father or a man
   * as mother (when it is known); or a parent their husband or wife already has, which would make the
   * two brother and sister. A parent not in the tree yet is checked at the end of the save.
   */
  const parentProblem = (childId: Id, parentId: Id, slot: ParentField): string | null => {
    const parent = people.get(parentId);
    if (!parent) return null;
    if (makesLoop(childId, parentId)) return `${slot}: this link would make a loop`;
    if (married(childId, parentId)) return `${slot}: a husband or wife cannot be a father or mother`;
    if (slot === 'fatherId' && parent.gender === 'f') return 'fatherId: a woman cannot be a father';
    if (slot === 'motherId' && parent.gender === 'm') return 'motherId: a man cannot be a mother';
    if (spousesOf(childId).some((s) => s !== parentId && allParentIds(people.get(s) ?? {}).includes(parentId))) return `${slot}: a brother or sister cannot be a husband or wife`;
    return null;
  };

  /**
   * Every rule a person's own links must keep (6, 8, 15), for checking the people an all-or-nothing
   * edit re-pointed (mergePerson): the first problem, or null.
   */
  const linksProblem = (id: Id): string | null => {
    const p = people.get(id);
    if (!p) return null;
    for (const slot of ['fatherId', 'motherId'] as const) {
      for (const x of [p[slot], ...extraParents(p, slot)]) {
        if (!x || !people.has(x)) continue;
        const why = parentProblem(id, x, slot);
        if (why) return why;
      }
    }
    for (const s of p.spouseIds) {
      const why = people.has(s) ? spouseProblem(id, s) : null;
      if (why) return why;
    }
    return null;
  };

  /** True when `id` is someone's father (`slot` 'fatherId') or mother, main place or second. */
  const holds = (id: Id, slot: ParentField): boolean => [...people.values()].some((c) => c[slot] === id || extraParents(c, slot).includes(id));

  /** Why `a` and `b` can't be husband and wife, or null (rule 8). */
  const spouseProblem = (a: Id, b: Id): string | null =>
    lineal(a, b) ? 'spouseIds: a father, mother, grandparent or grandchild cannot be a husband or wife' : siblings(a, b) ? 'spouseIds: a brother or sister cannot be a husband or wife' : null;

  /** A person who stands in a parent place for real: not a "Name not added" placeholder. */
  const isRealPerson = (id: Id | null | undefined): boolean => {
    const p = id ? people.get(id) : undefined;
    return !!p && !isPlaceholderPerson(p);
  };

  /** Hard delete (rule 4): the person goes, every link to them is cleared, a tombstone stays. */
  const removePerson = (id: Id) => {
    people.delete(id);
    deleted[id] = now;
    for (const p of people.values()) {
      let hit = false;
      if (p.fatherId === id) (p.fatherId = null), (hit = true);
      if (p.motherId === id) (p.motherId = null), (hit = true);
      for (const slot of ['fatherId', 'motherId'] as const) {
        const list = extraParents(p, slot);
        if (list.includes(id)) (p[EXTRA_OF[slot]] = list.filter((x) => x !== id)), (hit = true);
      }
      if (p.spouseIds.includes(id)) (p.spouseIds = p.spouseIds.filter((s) => s !== id)), (hit = true);
      if (hit) touch(p);
    }
    changed = true;
  };

  const unlinkSpouse = (a: Id, b: Id) => {
    const other = people.get(b);
    if (other && other.spouseIds.includes(a)) {
      other.spouseIds = other.spouseIds.filter((x) => x !== a);
      touch(other);
    }
  };
  const linkSpouse = (a: Id, b: Id) => {
    const other = people.get(b);
    if (other && !other.spouseIds.includes(a)) {
      other.spouseIds = [...other.spouseIds, a];
      touch(other);
    }
  };

  /** Everything an all-or-nothing edit may change (Undo, mergePerson), to put back when it is refused. */
  const checkpoint = () => ({
    people: clone([...people.values()]),
    deletedIds: new Set(Object.keys(deleted)),
    deletes,
    changed,
    pending: pending.length,
    rejected: rejected.length,
    kept: new Set(keptParents),
  });
  const restore = (saved: ReturnType<typeof checkpoint>) => {
    people.clear();
    for (const p of saved.people) people.set(p.id, p);
    for (const id of Object.keys(deleted)) if (!saved.deletedIds.has(id)) delete deleted[id];
    deletes = saved.deletes;
    changed = saved.changed;
    pending.length = saved.pending;
    keptParents.clear();
    for (const id of saved.kept) keptParents.add(id);
  };

  /** Every father or mother place (main or second) that holds `from` holds `into` instead (mergePerson). */
  const repoint = (from: Id, into: Id) => {
    for (const p of people.values()) {
      if (p.id === from || p.id === into) continue;
      let hit = false;
      for (const slot of ['fatherId', 'motherId'] as const) {
        if (p[slot] === from) (p[slot] = into), (hit = true);
        const list = extraParents(p, slot);
        if (list.includes(from)) {
          const next = list.map((x) => (x === from ? into : x));
          p[EXTRA_OF[slot]] = next.filter((x, i) => x !== p[slot] && next.indexOf(x) === i);
          hit = true;
        }
      }
      if (hit) touch(p);
    }
  };

  /** One edit; an Undo runs its inner edits through here too, all reported at the Undo's index. */
  const applyOne = (raw: unknown, index: number): void => {
    const checked = checkEdit(raw);
    if (!checked.ok) return reject(index, checked.reason);
    const edit: Edit = checked.value;

    switch (edit.op) {
      case 'putPerson': {
        const patch = edit.person;
        const id = patch.id;
        if (deleted[id]) return reject(index, 'this person was removed from the tree');
        let person = people.get(id);
        const isNew = !person;
        if (!person) {
          if (people.size >= LIMITS.maxPeople) return reject(index, 'the tree is full');
          person = { id, familyId: null, calledName: null, inMemory: false, spouseIds: [], updatedAt: now };
          people.set(id, person);
        } else if (edit.baseUpdatedAt !== undefined && baseUpdatedAt.has(id) && baseUpdatedAt.get(id) !== edit.baseUpdatedAt) {
          overwritten.add(id);
        }
        const oldSpouses = person.spouseIds;
        for (const [key, value] of Object.entries(patch)) {
          if (key === 'id') continue;
          if (key === 'spouseIds') continue;
          if (value === null) {
            if (CORE_NULLABLE.has(key)) person[key] = null;
            else if (key === 'inMemory') person.inMemory = false;
            else delete person[key];
            continue;
          }
          if (key === 'fatherId' || key === 'motherId') {
            const target = value as Id;
            if (person[key] === target) continue;
            if (target === id) {
              reject(index, `${key}: a person cannot be their own parent`);
              continue;
            }
            // One person in one place only (code review minor 4): not the other parent, nor an extra one.
            const other: ParentField = key === 'fatherId' ? 'motherId' : 'fatherId';
            if (person[other] === target || extraParents(person, 'fatherId').includes(target) || extraParents(person, 'motherId').includes(target)) {
              reject(index, `${key}: already their ${other === 'motherId' ? 'mother' : 'father'} or another parent`);
              continue;
            }
            if (isRealPerson(person[key] as Id | null | undefined)) {
              keptParents.add(person[key] as Id);
              reject(index, `${key}: would replace a real father or mother`);
              continue;
            }
            const why = parentProblem(id, target, key);
            if (why) {
              reject(index, why);
              continue;
            }
            person[key] = target;
            pending.push({ index, personId: id, kind: key, target });
            continue;
          }
          // Man or woman never changes under a father or mother place they hold (rule 15). A person made
          // by this edit is checked the other way: the links to them, at the end of the save.
          if (key === 'gender' && !isNew && value !== person.gender && (value === 'f' || value === 'm')) {
            // A known Man never becomes a Woman under a father's place (nor the reverse). From unknown,
            // the father places move to the mother places where those are empty (review 4).
            const wrong: ParentField = value === 'f' ? 'fatherId' : 'motherId';
            const right: ParentField = wrong === 'fatherId' ? 'motherId' : 'fatherId';
            const why = wrong === 'fatherId' ? 'gender: a father cannot be a woman' : 'gender: a mother cannot be a man';
            const kids = [...people.values()].filter((c) => c[wrong] === id || extraParents(c, wrong).includes(id));
            if (kids.length) {
              const known = person.gender === 'm' || person.gender === 'f';
              const taken = kids.some((c) => c[wrong] === id && !!c[right] && c[right] !== id && people.has(c[right] as Id));
              if (known || taken) {
                reject(index, why);
                continue;
              }
              for (const c of kids) {
                if (c[wrong] === id) c[wrong] = null;
                c[EXTRA_OF[wrong]] = extraParents(c, wrong).filter((x) => x !== id);
                if (!c[right] || !people.has(c[right] as Id)) c[right] = id;
                else if (c[right] !== id && !extraParents(c, right).includes(id)) c[EXTRA_OF[right]] = [...extraParents(c, right), id];
                touch(c);
              }
            }
          }
          if (key === 'familyId' || key === 'joinedFamilyId') pending.push({ index, personId: id, kind: key, target: value as Id });
          person[key] = value;
        }
        if ('spouseIds' in patch) {
          const next = ((patch.spouseIds ?? []) as Id[]).filter((s) => {
            if (s === id) reject(index, 'spouseIds: a person cannot be their own husband or wife');
            return s !== id;
          });
          for (const s of oldSpouses) if (!next.includes(s)) unlinkSpouse(id, s);
          for (const s of next) {
            if (!oldSpouses.includes(s)) pending.push({ index, personId: id, kind: 'spouse', target: s });
            linkSpouse(id, s);
          }
          person.spouseIds = next;
        }
        touch(person);
        changed = true;
        return;
      }

      case 'deletePerson': {
        const id = edit.id;
        if (!people.has(id)) {
          if (!deleted[id]) reject(index, 'no such person');
          return; // Already removed: a retried batch is a no-op.
        }
        if (keptParents.has(id)) return reject(index, 'this person is a real father or mother now, so they were not removed');
        if (++deletes > LIMITS.maxDeletesPerBatch) return reject(index, `at most ${LIMITS.maxDeletesPerBatch} removals per save`);
        removePerson(id);
        return;
      }

      case 'mergePlaceholder': {
        const { from, into, slot } = edit;
        const ph = people.get(from);
        if (!ph) {
          if (deleted[from]) return; // Already merged or removed: a retried batch is a no-op.
          return reject(index, 'no such person');
        }
        if (!isPlaceholderPerson(ph)) return reject(index, `${slot}: the "Name not added" parent was named meanwhile`);
        if (!people.has(into)) return reject(index, deleted[into] ? 'this person was removed from the tree' : 'no such person');
        const kids = [...people.values()].filter((p) => p[slot] === from);
        // A "Name not added" extra father or mother is re-pointed too (rule 12).
        const extraKids = [...people.values()].filter((p) => extraParents(p, slot).includes(from));
        for (const k of [...kids, ...extraKids]) {
          const why = parentProblem(k.id, into, slot);
          if (why) return reject(index, why);
        }
        if (++deletes > LIMITS.maxDeletesPerBatch) return reject(index, `at most ${LIMITS.maxDeletesPerBatch} removals per save`);
        for (const k of kids) {
          k[slot] = into;
          touch(k);
        }
        for (const k of extraKids) {
          const list = extraParents(k, slot).map((x) => (x === from ? into : x));
          k[EXTRA_OF[slot]] = list.filter((x, i) => x !== k[slot] && list.indexOf(x) === i);
          touch(k);
        }
        removePerson(from);
        return;
      }

      case 'deletePlaceholder': {
        const p = people.get(edit.id);
        // Gone, named meanwhile, or someone's father or mother again: kept, and nothing to report.
        // An Undo's strict one is refused when it was named or is still used (rule 13); gone is fine.
        if (!p) return;
        if (!isPlaceholderPerson(p)) return edit.strict ? reject(index, 'the "Name not added" parent was named meanwhile') : undefined;
        for (const c of people.values()) if (allParentIds(c).includes(p.id)) return edit.strict ? reject(index, 'the "Name not added" parent has a child now') : undefined;
        if (++deletes > LIMITS.maxDeletesPerBatch) return reject(index, `at most ${LIMITS.maxDeletesPerBatch} removals per save`);
        removePerson(p.id);
        return;
      }

      case 'putFamily': {
        const { id, name } = edit.family;
        const existing = families.get(id);
        if (!existing) {
          if (name === undefined) return reject(index, 'a new family needs a name');
          if (families.size >= LIMITS.maxFamilies) return reject(index, 'too many families');
          families.set(id, { id, name, updatedAt: now });
        } else if (name !== undefined) {
          existing.name = name;
          existing.updatedAt = now;
        }
        changed = true;
        return;
      }

      case 'deleteFamily': {
        const id = edit.id;
        if (!families.has(id)) return; // Already gone: no-op.
        if (++deletes > LIMITS.maxDeletesPerBatch) return reject(index, `at most ${LIMITS.maxDeletesPerBatch} removals per save`);
        for (const p of people.values()) {
          if (p.familyId === id) {
            deletes--;
            return reject(index, 'this family still has people in it');
          }
        }
        families.delete(id);
        // Nobody stays "added from" a family that is gone.
        for (const p of people.values()) {
          if (p.joinedFamilyId === id) {
            delete p.joinedFamilyId;
            touch(p);
          }
        }
        changed = true;
        return;
      }

      case 'linkParent': {
        const child = people.get(edit.id);
        const parent = people.get(edit.parentId);
        if (!child || !parent) {
          const gone = deleted[edit.id] || deleted[edit.parentId];
          return reject(index, gone ? 'this person was removed from the tree' : 'no such person');
        }
        const field = EXTRA_OF[edit.slot];
        const list = extraParents(child, edit.slot);
        if (child[edit.slot] === parent.id || list.includes(parent.id)) return; // Already theirs.
        // One person in one place only (code review minor 4).
        const other: ParentField = edit.slot === 'fatherId' ? 'motherId' : 'fatherId';
        if (child[other] === parent.id || extraParents(child, other).includes(parent.id)) return reject(index, `${edit.slot}: already their ${other === 'motherId' ? 'mother' : 'father'}`);
        const why = parentProblem(child.id, parent.id, edit.slot);
        if (why) return reject(index, why);
        // An empty main place is filled first: an extra parent never sits beside an empty one (minor 3).
        if (!child[edit.slot] || !people.has(child[edit.slot] as Id)) {
          child[edit.slot] = parent.id;
          touch(child);
          changed = true;
          return;
        }
        if (list.length >= LIMITS.maxExtraParents) return reject(index, 'too many fathers or mothers');
        child[field] = [...list, parent.id];
        touch(child);
        changed = true;
        return;
      }

      case 'unlinkParent': {
        const child = people.get(edit.id);
        const list = child ? extraParents(child, edit.slot) : [];
        // Removed meanwhile, or already unlinked: nothing to do; an Undo's strict one is refused (rule 13).
        if (!child || !list.includes(edit.parentId)) return edit.strict ? reject(index, `${edit.slot}: changed meanwhile`) : undefined;
        child[EXTRA_OF[edit.slot]] = list.filter((x) => x !== edit.parentId);
        touch(child);
        changed = true;
        return;
      }

      case 'renameTree':
        doc.tree.name = edit.name;
        changed = true;
        return;

      case 'linkSpouse':
      case 'unlinkSpouse': {
        const a = people.get(edit.id);
        const b = people.get(edit.spouseId);
        if (edit.op === 'unlinkSpouse') {
          const linked = !!(a?.spouseIds.includes(edit.spouseId) || b?.spouseIds.includes(edit.id));
          // Already unlinked (or removed): nothing to do; an Undo's strict one is refused (rule 13).
          if (!linked) return edit.strict ? reject(index, 'spouseIds: changed meanwhile') : undefined;
          unlinkSpouse(edit.id, edit.spouseId);
          unlinkSpouse(edit.spouseId, edit.id);
          changed = true;
          return;
        }
        if (!a || !b) {
          const gone = deleted[edit.id] || deleted[edit.spouseId];
          return reject(index, gone ? 'this person was removed from the tree' : 'no such person');
        }
        if (a.spouseIds.includes(b.id) && b.spouseIds.includes(a.id)) return;
        const why = spouseProblem(a.id, b.id);
        if (why) return reject(index, why);
        if (a.spouseIds.length >= LIMITS.maxSpouses || b.spouseIds.length >= LIMITS.maxSpouses) return reject(index, 'too many husbands or wives');
        linkSpouse(b.id, a.id);
        linkSpouse(a.id, b.id);
        changed = true;
        return;
      }

      case 'unsetParent': {
        const p = people.get(edit.id);
        if (!p) return reject(index, deleted[edit.id] ? 'this person was removed from the tree' : 'no such person');
        if ((p[edit.slot] ?? null) !== edit.ifParentId) return reject(index, `${edit.slot}: changed meanwhile`);
        // Removing a brother through a "Name not added" parent: not once that parent has been named (rule 13).
        if (edit.ifUnnamed && isRealPerson(edit.ifParentId)) return reject(index, `${edit.slot}: changed meanwhile`);
        p[edit.slot] = null;
        touch(p);
        changed = true;
        return;
      }

      case 'undo': {
        // All or nothing (rule 13): keep a copy, run the inner edits, and put the copy back if any was refused.
        const saved = checkpoint();
        for (const sub of edit.edits) applyOne(sub, index);
        // Its links too, now: a refused one must roll the whole Undo back, never leave it half done.
        resolvePending(saved.pending);
        if (rejected.length === saved.rejected) return;
        const why = rejected.splice(saved.rejected)[0].reason;
        restore(saved);
        return reject(index, `undo: the family was changed meanwhile (${why})`);
      }

      case 'mergePerson': {
        const keep = people.get(edit.keep);
        const copy = people.get(edit.copy);
        // The copy already gone with the kept one still there: a retried batch, nothing to do.
        if (!copy && deleted[edit.copy] && keep) return;
        if (!copy || !keep) return reject(index, deleted[edit.keep] || deleted[edit.copy] ? 'this person was removed from the tree' : 'no such person');
        if (isPlaceholderPerson(keep)) return reject(index, 'mergePerson: the one kept has no name');
        if (keep.gender && copy.gender && keep.gender !== copy.gender) return reject(index, 'mergePerson: one is a man and one is a woman');
        if (lineal(keep.id, copy.id)) return reject(index, 'mergePerson: this would make a loop');
        if (married(keep.id, copy.id)) return reject(index, 'mergePerson: they are husband and wife');
        // A father and a mother are never one person, whatever Man or Woman says (review 3).
        if ((holds(keep.id, 'fatherId') && holds(copy.id, 'motherId')) || (holds(keep.id, 'motherId') && holds(copy.id, 'fatherId')))
          return reject(index, 'mergePerson: one is a father and one is a mother');
        for (const slot of ['fatherId', 'motherId'] as const) {
          const a = keep[slot];
          const b = copy[slot];
          if (a && b && a !== b && isRealPerson(a) && isRealPerson(b)) return reject(index, `mergePerson: they have different ${slot === 'fatherId' ? 'fathers' : 'mothers'}`);
        }
        if (deletes + 1 > LIMITS.maxDeletesPerBatch) return reject(index, `at most ${LIMITS.maxDeletesPerBatch} removals per save`);
        const saved = checkpoint();
        deletes++;
        // Their father and mother: the copy's fill the kept one's empty places; a "Name not added" one on
        // either side is the other side's parent, so it is merged into that one for all its children.
        for (const slot of ['fatherId', 'motherId'] as const) {
          const kp = keep[slot] && people.has(keep[slot] as Id) ? (keep[slot] as Id) : null;
          const cp = copy[slot] && people.has(copy[slot] as Id) ? (copy[slot] as Id) : null;
          if (!cp || cp === kp) continue;
          if (!kp) keep[slot] = cp;
          else if (!isRealPerson(kp)) {
            repoint(kp, cp);
            removePerson(kp);
          } else if (!isRealPerson(cp)) {
            repoint(cp, kp);
            removePerson(cp);
          }
        }
        for (const slot of ['fatherId', 'motherId'] as const) {
          const mine = extraParents(keep, slot);
          const add = extraParents(copy, slot).filter((x) => people.has(x) && x !== keep.id && x !== keep[slot] && !mine.includes(x));
          if (add.length) keep[EXTRA_OF[slot]] = [...mine, ...add];
        }
        // Their children, in every place, and their husbands and wives (both sides).
        repoint(copy.id, keep.id);
        for (const s of copy.spouseIds) {
          if (s === keep.id || !people.has(s)) continue;
          if (!keep.spouseIds.includes(s)) keep.spouseIds = [...keep.spouseIds, s];
          linkSpouse(keep.id, s);
        }
        // Empty details are filled from the copy, never overwritten; Man or Woman only where it fits the
        // places the kept one now holds (rule 15; review 3).
        for (const [k, v] of Object.entries(copy)) {
          if (NO_FILL.has(k) || isEmpty(v)) continue;
          if (k === 'gender' && ((v === 'f' && holds(keep.id, 'fatherId')) || (v === 'm' && holds(keep.id, 'motherId')))) continue;
          if (isEmpty(keep[k])) keep[k] = clone(v);
        }
        removePerson(copy.id);
        // Nothing may come out of it that rules 6, 8 and 15 refuse: everyone whose links moved, the kept
        // one and all their children are checked. Only problems the merge makes count: an old mistake
        // elsewhere in the family never blocks it (review 6).
        const before = new Map(saved.people.map((p) => [p.id, p]));
        const linksOf = (p: Person | undefined) => JSON.stringify(p ? [p.fatherId ?? null, p.motherId ?? null, extraParents(p, 'fatherId'), extraParents(p, 'motherId'), [...p.spouseIds].sort()] : null);
        const check = new Set<Id>([keep.id]);
        for (const p of people.values()) if (linksOf(p) !== linksOf(before.get(p.id)) || allParentIds(p).includes(keep.id)) check.add(p.id);
        const found = new Map<Id, string>();
        for (const id of check) {
          const w = linksProblem(id);
          if (w) found.set(id, w);
        }
        let why: string | null = null;
        if (found.size) {
          // The same people as they were: a problem they already had is not the merge's.
          const after = checkpoint();
          restore(saved);
          const old = new Map([...found.keys()].map((id) => [id, people.has(id) ? linksProblem(id) : null]));
          restore(after);
          why = [...found.entries()].find(([id]) => !old.get(id))?.[1] ?? null;
        }
        if (why) {
          restore(saved);
          return reject(index, /loop/.test(why) ? 'mergePerson: this would make a loop' : `mergePerson: ${why}`);
        }
        touch(keep);
        changed = true;
        return;
      }
    }
  };
  /**
   * Links that pointed at records created later in the batch are resolvable once those edits ran:
   * checked from `from` on, then dropped from the list. At the end of the batch for all; at the end of
   * an Undo for its own, so a refused one rolls the whole Undo back (rule 13; review 2).
   */
  function resolvePending(from: number) {
    for (const link of pending.splice(from)) {
      const p = people.get(link.personId);
      if (!p) continue;
      if (link.kind === 'familyId') {
        if (p.familyId === link.target && !families.has(link.target)) {
          p.familyId = null;
          reject(link.index, 'familyId: no such family');
        }
      } else if (link.kind === 'joinedFamilyId') {
        if (p.joinedFamilyId === link.target && !families.has(link.target)) {
          delete p.joinedFamilyId;
          reject(link.index, 'joinedFamilyId: no such family');
        }
      } else if (link.kind === 'spouse') {
        if (!p.spouseIds.includes(link.target)) continue;
        const other = people.get(link.target);
        if (!other) {
          p.spouseIds = p.spouseIds.filter((s) => s !== link.target);
          reject(link.index, 'spouseIds: no such person');
        } else if (spouseProblem(p.id, other.id)) {
          const why = spouseProblem(p.id, other.id)!;
          p.spouseIds = p.spouseIds.filter((s) => s !== link.target);
          other.spouseIds = other.spouseIds.filter((s) => s !== p.id);
          reject(link.index, why);
        } else {
          linkSpouse(p.id, other.id);
        }
      } else if (p[link.kind] === link.target) {
        if (!people.has(link.target)) {
          p[link.kind] = null;
          reject(link.index, `${link.kind}: no such person`);
        } else {
          // Check without this link, then decide whether to keep it.
          p[link.kind] = null;
          const why = parentProblem(p.id, link.target, link.kind);
          if (why) reject(link.index, why);
          else p[link.kind] = link.target;
        }
      }
    }
  }

  rawEdits.forEach((raw, index) => applyOne(raw, index));

  // End of batch: links that pointed at records created later in the batch are now resolvable.
  resolvePending(0);

  // Safety net: no stored link may point at a missing person, and spouse links stay two-way.
  for (const p of people.values()) {
    const clean = p.spouseIds.filter((s) => s !== p.id && people.has(s));
    if (clean.length !== p.spouseIds.length) p.spouseIds = clean;
    if (p.fatherId && !people.has(p.fatherId)) p.fatherId = null;
    if (p.motherId && !people.has(p.motherId)) p.motherId = null;
    // One person in one place only (code review minor 4): the father's place first, then the mother's.
    if (p.fatherId && p.motherId === p.fatherId) p.motherId = null;
    // Extra parents (rule 12): only people who exist, never themselves, the person in a main place,
    // or an extra father again as an extra mother.
    const placed = new Set<Id>([p.id, ...[p.fatherId, p.motherId].filter((x): x is Id => !!x)]);
    for (const slot of ['fatherId', 'motherId'] as const) {
      const field = EXTRA_OF[slot];
      if (p[field] === undefined) continue;
      const list = extraParents(p, slot);
      const ok = list.filter((x) => {
        if (placed.has(x) || !people.has(x)) return false;
        placed.add(x);
        return true;
      });
      // No extra parent beside an empty main place (minor 3): the first one moves up.
      if (!p[slot] && ok.length) p[slot] = ok.shift()!;
      if (ok.length !== list.length || !Array.isArray(p[field])) p[field] = ok;
    }
  }
  for (const p of people.values()) for (const s of p.spouseIds) linkSpouse(p.id, s);

  doc.people = [...people.values()];
  doc.families = [...families.values()];
  rejected.sort((a, b) => a.index - b.index);
  return { doc, overwritten: [...overwritten], rejected, changed };
}

/** Photo ids that some person in the tree still uses (photos-architecture.md section 3). */
export function photoIds(doc: Pick<TreeDoc, 'people'>): Set<string> {
  const out = new Set<string>();
  for (const p of doc.people) {
    const id = (p.photo as PersonPhoto | undefined)?.id;
    if (typeof id === 'string') out.add(id);
  }
  return out;
}

/**
 * Set a person's photo (POST /photos). Null when the person is missing or was removed (409); the
 * same doc, unchanged, when they already have this photo (a retry after a lost reply saves nothing).
 */
export function setPhoto(input: TreeDoc, personId: Id, photo: PersonPhoto, now: string): { doc: TreeDoc; changed: boolean } | null {
  if (input.deleted[personId]) return null;
  const at = input.people.findIndex((p) => p.id === personId);
  if (at < 0) return null;
  if ((input.people[at].photo as PersonPhoto | undefined)?.id === photo.id) return { doc: input, changed: false };
  const doc = clone(input);
  doc.people[at] = { ...doc.people[at], photo: { id: photo.id, hash: photo.hash, w: photo.w }, updatedAt: now };
  return { doc, changed: true };
}

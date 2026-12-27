import { LIMITS } from './limits';
import type { ApplyResult, Edit, Family, Id, Person, Rejection, TreeDoc } from './types';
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
 *    (older clients) and replaces the list.
 * 9. A real father or mother is never replaced: a fatherId or motherId that would put someone else
 *    in place of a real person (not a "Name not added" placeholder) is dropped and reported.
 *    Clearing it (null) is allowed. The app never asks for this (edits.ts, slotOpen); the rule
 *    catches a stale phone, for example one that replaces a placeholder another phone has named.
 * Links to records created later in the same batch are allowed: they are checked at the end.
 */

const CORE_NULLABLE = new Set(['familyId', 'calledName', 'gender', 'fatherId', 'motherId']);
type ParentField = 'fatherId' | 'motherId';

interface PendingLink {
  index: number;
  personId: Id;
  kind: ParentField | 'spouse' | 'familyId' | 'joinedFamilyId';
  target: Id;
}

export function applyEdits(input: TreeDoc, rawEdits: unknown[], now: string): ApplyResult {
  const doc: TreeDoc = structuredClone(input);
  const people = new Map<Id, Person>(doc.people.map((p) => [p.id, p]));
  const families = new Map<Id, Family>(doc.families.map((f) => [f.id, f]));
  const baseUpdatedAt = new Map<Id, string>(input.people.map((p) => [p.id, p.updatedAt]));
  const deleted = doc.deleted;
  const rejected: Rejection[] = [];
  const overwritten = new Set<Id>();
  const pending: PendingLink[] = [];
  let changed = false;
  let deletes = 0;

  const reject = (index: number, reason: string) => rejected.push({ index, reason });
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
      if (p?.fatherId) stack.push(p.fatherId);
      if (p?.motherId) stack.push(p.motherId);
    }
    return false;
  };

  /** A person who stands in a parent place for real: not a "Name not added" placeholder. */
  const isRealPerson = (id: Id | null | undefined): boolean => {
    const p = id ? people.get(id) : undefined;
    return !!p && p.isPlaceholder !== true && p.placeholder !== true;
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

  rawEdits.forEach((raw, index) => {
    const checked = checkEdit(raw);
    if (!checked.ok) return reject(index, checked.reason);
    const edit: Edit = checked.value;

    switch (edit.op) {
      case 'putPerson': {
        const patch = edit.person;
        const id = patch.id;
        if (deleted[id]) return reject(index, 'this person was removed from the tree');
        let person = people.get(id);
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
            if (isRealPerson(person[key] as Id | null | undefined)) {
              reject(index, `${key}: would replace a real father or mother`);
              continue;
            }
            if (people.has(target) && makesLoop(id, target)) {
              reject(index, `${key}: this link would make a loop`);
              continue;
            }
            person[key] = target;
            pending.push({ index, personId: id, kind: key, target });
            continue;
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
        if (++deletes > LIMITS.maxDeletesPerBatch) return reject(index, `at most ${LIMITS.maxDeletesPerBatch} removals per save`);
        people.delete(id);
        deleted[id] = now;
        for (const p of people.values()) {
          let hit = false;
          if (p.fatherId === id) (p.fatherId = null), (hit = true);
          if (p.motherId === id) (p.motherId = null), (hit = true);
          if (p.spouseIds.includes(id)) (p.spouseIds = p.spouseIds.filter((s) => s !== id)), (hit = true);
          if (hit) touch(p);
        }
        changed = true;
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
          if (!linked) return; // Already unlinked (or removed): nothing to do.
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
        if (a.spouseIds.length >= LIMITS.maxSpouses || b.spouseIds.length >= LIMITS.maxSpouses) return reject(index, 'too many husbands or wives');
        linkSpouse(b.id, a.id);
        linkSpouse(a.id, b.id);
        changed = true;
        return;
      }
    }
  });

  // End of batch: links that pointed at records created later in the batch are now resolvable.
  for (const link of pending) {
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
        if (makesLoop(p.id, link.target)) reject(link.index, `${link.kind}: this link would make a loop`);
        else p[link.kind] = link.target;
      }
    }
  }

  // Safety net: no stored link may point at a missing person, and spouse links stay two-way.
  for (const p of people.values()) {
    const clean = p.spouseIds.filter((s) => s !== p.id && people.has(s));
    if (clean.length !== p.spouseIds.length) p.spouseIds = clean;
    if (p.fatherId && !people.has(p.fatherId)) p.fatherId = null;
    if (p.motherId && !people.has(p.motherId)) p.motherId = null;
  }
  for (const p of people.values()) for (const s of p.spouseIds) linkSpouse(p.id, s);

  doc.people = [...people.values()];
  doc.families = [...families.values()];
  rejected.sort((a, b) => a.index - b.index);
  return { doc, overwritten: [...overwritten], rejected, changed };
}

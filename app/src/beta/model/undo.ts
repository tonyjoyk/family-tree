import { newId, type Edit, type Id, type Person, type Snapshot } from './types';

/**
 * Undo of one link (audit B-req 3 and 6): every change the link made, taken back in one step.
 * The link, the mother that came with it, the brothers and sisters, an unnamed father made for
 * the two, a husband and wife linked by it. Afterwards the tree is as it was.
 *
 * `before` and `after` are the views just before and just after the link; `now` is the view when
 * Undo is tapped. When someone else changed one of the people the link touched since (any field
 * but the server's stamp), nothing is undone and the result is null ("Couldn't undo").
 *
 * The edits, in an order the server takes in one save:
 * 1. A "Name not added" parent the link merged away is made again, with a new id (a removed id is
 *    never reused, rule 4).
 * 2. Every father or mother place the link changed is emptied, then set back (rule 9 lets a place
 *    be emptied, and a place emptied in the same save can be set again).
 * 3. Other fields go back; extra parents and husband-and-wife links are unlinked or linked back.
 * 4. A "Name not added" parent the link made is removed, once nobody points at it.
 *
 * Every taking-back is conditional on the server (code review M1, server rule 13): a place is
 * emptied with `unsetParent` only while it still holds the person the link put there, and extra
 * parents, husband-and-wife links and a made "Name not added" parent are taken back with `strict`.
 * `undoOp` wraps them in one `undo` edit, which the server applies whole or not at all, so another
 * phone's change that this phone has not seen yet is never cleared.
 */

type Slot = 'fatherId' | 'motherId';
const SLOTS: Slot[] = ['fatherId', 'motherId'];
const EXTRA: Record<Slot, 'extraFatherIds' | 'extraMotherIds'> = { fatherId: 'extraFatherIds', motherId: 'extraMotherIds' };
const LINKS = new Set(['spouseIds', 'extraFatherIds', 'extraMotherIds', 'updatedAt', 'id']);

/** A person's fields for comparing, without the server's stamp; empty lists and absent fields read the same. */
function norm(p: Person | undefined): string {
  if (!p) return '';
  const o: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(p)) {
    if (k === 'updatedAt' || v === undefined || v === null || (Array.isArray(v) && v.length === 0)) continue;
    o[k] = Array.isArray(v) ? [...v].sort() : v;
  }
  return JSON.stringify(Object.keys(o).sort().map((k) => [k, o[k]]));
}

/** The people a set of edits touched: their ids, with who was made and who was removed. */
export function touched(before: Pick<Snapshot, 'people'>, after: Pick<Snapshot, 'people'>): { changed: Id[]; made: Id[]; removed: Id[] } {
  const b = new Map(before.people.map((p) => [p.id, p]));
  const a = new Map(after.people.map((p) => [p.id, p]));
  const changed: Id[] = [];
  const made: Id[] = [];
  const removed: Id[] = [];
  for (const [id, p] of a) {
    if (!b.has(id)) made.push(id);
    else if (norm(b.get(id)) !== norm(p)) changed.push(id);
  }
  for (const id of b.keys()) if (!a.has(id)) removed.push(id);
  return { changed, made, removed };
}

export function undoEdits(before: Pick<Snapshot, 'people'>, after: Pick<Snapshot, 'people'>, now: Pick<Snapshot, 'people'>): Edit[] | null {
  const b = new Map(before.people.map((p) => [p.id, p]));
  const a = new Map(after.people.map((p) => [p.id, p]));
  const n = new Map(now.people.map((p) => [p.id, p]));
  const { changed, made, removed } = touched(before, after);
  if (!changed.length && !made.length && !removed.length) return [];
  // Changed meanwhile by someone else (or gone): nothing is undone.
  for (const id of [...changed, ...made]) if (norm(n.get(id)) !== norm(a.get(id))) return null;
  for (const id of removed) if (n.has(id)) return null;

  const edits: Edit[] = [];
  // Every removed id first, so a recreated person's own father and mother point at the recreated ones
  // too (a "Name not added" mother a merge removed; review 2).
  const remap = new Map<Id, Id>(removed.map((id) => [id, newId()]));
  const map = (id: Id | null | undefined) => (id ? (remap.get(id) ?? id) : null);
  const relink: Edit[] = [];
  for (const id of removed) {
    const old = b.get(id)!;
    const fresh = remap.get(id)!;
    // A photo is set only by uploading it (the server refuses one in an edit): the recreated person has none.
    const { updatedAt: _u, spouseIds: _s, extraFatherIds: _f, extraMotherIds: _m, photo: _p, ...rest } = old;
    edits.push({ op: 'putPerson', person: { ...rest, id: fresh, fatherId: map(old.fatherId), motherId: map(old.motherId) } });
    // Their second fathers and mothers, linked back after everyone is made again.
    for (const slot of SLOTS) for (const x of old[EXTRA[slot]] ?? []) relink.push({ op: 'linkParent', id: fresh, parentId: map(x)!, slot });
  }

  const clear: Edit[] = [];
  const set: Edit[] = [];
  const links: Edit[] = [];
  for (const id of changed) {
    const was = b.get(id)!;
    const is = a.get(id)!;
    const setPatch: Partial<Person> & { id: Id } = { id };
    for (const slot of SLOTS) {
      const from = is[slot] ?? null;
      const to = map(was[slot]);
      if ((was[slot] ?? null) === from) continue;
      if (from) clear.push({ op: 'unsetParent', id, slot, ifParentId: from });
      if (to) setPatch[slot] = to;
    }
    for (const k of new Set([...Object.keys(was), ...Object.keys(is)]) as Set<keyof Person>) {
      // A photo a merge moved onto the kept person stays there: clearing it would delete the files for
      // good, as the recreated copy can't be given one in an edit (code review 1).
      if (LINKS.has(k) || k === 'fatherId' || k === 'motherId' || k === 'photo') continue;
      // A "Not linked yet" place the change gave is left as it is: clearing it is not conditional, so it
      // could clear one another phone set meanwhile, and one left over only shows them on a page they
      // are already on (code review, remove-link). A place the change cleared is still put back.
      if (k === 'joinedFamilyId' && (was[k] ?? null) === null) continue;
      if (JSON.stringify(was[k] ?? null) !== JSON.stringify(is[k] ?? null)) (setPatch as Record<string, unknown>)[k] = was[k] ?? null;
    }
    if (Object.keys(setPatch).length > 1) set.push({ op: 'putPerson', person: setPatch });
    for (const slot of SLOTS) {
      const w = (was[EXTRA[slot]] ?? []).map((x) => map(x)!);
      const i = is[EXTRA[slot]] ?? [];
      for (const p of i) if (!w.includes(p)) links.push({ op: 'unlinkParent', id, parentId: p, slot, strict: true });
      for (const p of w) if (!i.includes(p)) links.push({ op: 'linkParent', id, parentId: p, slot });
    }
    // Each husband-and-wife link once, from the person whose id sorts first.
    for (const s of is.spouseIds) if (!was.spouseIds.includes(s) && (id < s || !changed.includes(s))) links.push({ op: 'unlinkSpouse', id, spouseId: s, strict: true });
    for (const s0 of was.spouseIds) {
      const s = map(s0)!;
      if (!is.spouseIds.includes(s0) && (id < s0 || !changed.includes(s0))) links.push({ op: 'linkSpouse', id, spouseId: s });
    }
  }
  edits.push(...clear, ...set, ...links, ...relink);
  for (const id of made) {
    const p = a.get(id)!;
    edits.push(p.isPlaceholder ? { op: 'deletePlaceholder', id, strict: true } : { op: 'deletePerson', id });
  }
  return edits;
}

/** The reverse edits as one Undo the server applies whole or not at all (rule 13); `who` names whose family, for "Couldn't undo". */
export function undoOp(edits: Edit[], who?: Id): Edit[] {
  return edits.length ? [{ op: 'undo', ...(who ? { who } : {}), edits }] : [];
}

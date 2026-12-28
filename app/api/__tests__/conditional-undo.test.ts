import { describe, expect, it } from 'vitest';
import { applyEdits } from '../_lib/applyEdits';
import type { Person, TreeDoc } from '../_lib/types';
import { checkEdit, checkEditsRequest } from '../_lib/validate';

/**
 * Rule 13 (code review M1): an Undo is one `undo` edit holding conditional reverse edits. It applies
 * whole, or not at all when anything the link set has changed meanwhile.
 */

const T0 = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-26T10:00:00.000Z';
const person = (id: string, extra: Partial<Person> = {}): Person => ({ id, familyId: 'f1', calledName: id, inMemory: false, spouseIds: [], updatedAt: T0, ...extra });
const doc = (people: Person[]): TreeDoc => ({
  schemaVersion: 1,
  tree: { key: 'k', name: 'Kokkad', createdAt: T0 },
  version: 1,
  families: [{ id: 'f1', name: 'Kokkad family', updatedAt: T0 }],
  people,
  deleted: {},
  stats: { month: '2026-12', writes: 1 },
});
const get = (d: TreeDoc, id: string) => d.people.find((p) => p.id === id);

describe('unsetParent', () => {
  const d = () => doc([person('ouseph', { gender: 'm' }), person('thomas', { gender: 'm' }), person('jojy', { fatherId: 'ouseph' })]);

  it('empties the place while it still holds the person the link set', () => {
    const r = applyEdits(d(), [{ op: 'unsetParent', id: 'jojy', slot: 'fatherId', ifParentId: 'ouseph' }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'jojy')!.fatherId).toBeNull();
    expect(get(r.doc, 'jojy')!.updatedAt).toBe(NOW);
  });

  it('is refused, changing nothing, when someone else is there now', () => {
    const r = applyEdits(d(), [{ op: 'unsetParent', id: 'jojy', slot: 'fatherId', ifParentId: 'thomas' }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(r.changed).toBe(false);
    expect(get(r.doc, 'jojy')!.fatherId).toBe('ouseph');
  });

  it('is refused for a person removed meanwhile', () => {
    const r = applyEdits({ ...d(), deleted: { gone: T0 } }, [{ op: 'unsetParent', id: 'gone', slot: 'fatherId', ifParentId: 'ouseph' }], NOW);
    expect(r.rejected[0].reason).toMatch(/removed/);
  });

  it('with ifUnnamed: empties the place while the parent is still "Name not added", refused once named', () => {
    const ph = () => doc([person('ph', { calledName: null, isPlaceholder: true, gender: 'm' }), person('varghese', { fatherId: 'ph' }), person('ouseph', { fatherId: 'ph' })]);
    const ok = applyEdits(ph(), [{ op: 'unsetParent', id: 'varghese', slot: 'fatherId', ifParentId: 'ph', ifUnnamed: true }], NOW);
    expect(ok.rejected).toEqual([]);
    expect(get(ok.doc, 'varghese')!.fatherId).toBeNull();
    // Another phone named him "Kurian" first: nothing changes.
    const named = applyEdits(ph(), [{ op: 'putPerson', person: { id: 'ph', calledName: 'Kurian', isPlaceholder: false } }], NOW).doc;
    const r = applyEdits(named, [{ op: 'unsetParent', id: 'varghese', slot: 'fatherId', ifParentId: 'ph', ifUnnamed: true }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(r.changed).toBe(false);
    expect(get(r.doc, 'varghese')!.fatherId).toBe('ph');
  });

  it('is validated', () => {
    expect(checkEdit({ op: 'unsetParent', id: 'jojy', slot: 'fatherId', ifParentId: 'ouseph', ifUnnamed: true }).ok).toBe(true);
    expect(checkEdit({ op: 'unsetParent', id: 'jojy', slot: 'fatherId', ifParentId: 'ouseph', ifUnnamed: 'yes' }).ok).toBe(false);
    expect(checkEdit({ op: 'unsetParent', id: 'jojy', slot: 'fatherId', ifParentId: 'ouseph' }).ok).toBe(true);
    expect(checkEdit({ op: 'unsetParent', id: 'jojy', slot: 'uncle', ifParentId: 'ouseph' }).ok).toBe(false);
    expect(checkEdit({ op: 'unsetParent', id: 'jojy', slot: 'fatherId' }).ok).toBe(false);
    expect(checkEdit({ op: 'unsetParent', id: 'jojy', slot: 'fatherId', ifParentId: 'jojy' }).ok).toBe(false);
  });
});

describe('strict unlinks', () => {
  it('unlinkParent with strict is refused when the extra parent is not there any more', () => {
    const d = doc([person('ma', { gender: 'f' }), person('lissy', { gender: 'f' }), person('joy', { motherId: 'ma' })]);
    expect(applyEdits(d, [{ op: 'unlinkParent', id: 'joy', parentId: 'lissy', slot: 'motherId', strict: true }], NOW).rejected).toHaveLength(1);
    // Without strict it is still quietly nothing (older phones' queued edits).
    expect(applyEdits(d, [{ op: 'unlinkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }], NOW).rejected).toEqual([]);
  });

  it('unlinkSpouse with strict is refused when the two are not linked', () => {
    const d = doc([person('joy', { gender: 'm' }), person('mini', { gender: 'f' })]);
    expect(applyEdits(d, [{ op: 'unlinkSpouse', id: 'joy', spouseId: 'mini', strict: true }], NOW).rejected).toHaveLength(1);
    expect(applyEdits(d, [{ op: 'unlinkSpouse', id: 'joy', spouseId: 'mini' }], NOW).rejected).toEqual([]);
  });

  it('deletePlaceholder with strict is refused when the "Name not added" parent was named or is still used', () => {
    const named = doc([person('ph', { calledName: 'Kuttan', isPlaceholder: false })]);
    expect(applyEdits(named, [{ op: 'deletePlaceholder', id: 'ph', strict: true }], NOW).rejected).toHaveLength(1);
    const used = doc([person('ph', { calledName: null, isPlaceholder: true }), person('jojy', { fatherId: 'ph' })]);
    expect(applyEdits(used, [{ op: 'deletePlaceholder', id: 'ph', strict: true }], NOW).rejected).toHaveLength(1);
    const free = doc([person('ph', { calledName: null, isPlaceholder: true })]);
    const r = applyEdits(free, [{ op: 'deletePlaceholder', id: 'ph', strict: true }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'ph')).toBeUndefined();
  });
});

describe('undo: whole or not at all', () => {
  const linked = () =>
    doc([
      person('ouseph', { gender: 'm', spouseIds: ['mariakutty'] }),
      person('mariakutty', { gender: 'f', spouseIds: ['ouseph'] }),
      person('thomas', { gender: 'm' }),
      person('jojy', { fatherId: 'ouseph', motherId: 'mariakutty' }),
    ]);
  const undo = {
    op: 'undo' as const,
    who: 'jojy',
    edits: [
      { op: 'unsetParent' as const, id: 'jojy', slot: 'fatherId' as const, ifParentId: 'ouseph' },
      { op: 'unsetParent' as const, id: 'jojy', slot: 'motherId' as const, ifParentId: 'mariakutty' },
      { op: 'unlinkSpouse' as const, id: 'mariakutty', spouseId: 'ouseph', strict: true as const },
    ],
  };

  it('applies every reverse edit when nothing moved', () => {
    const r = applyEdits(linked(), [undo], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'jojy')).toMatchObject({ fatherId: null, motherId: null });
    expect(get(r.doc, 'ouseph')!.spouseIds).toEqual([]);
  });

  it('changes nothing at all when one part no longer holds (another phone set Thomas as the father)', () => {
    const moved = applyEdits(linked(), [{ op: 'deletePerson', id: 'ouseph' }, { op: 'putPerson', person: { id: 'jojy', fatherId: 'thomas' } }], T0).doc;
    const r = applyEdits(moved, [undo], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(r.rejected[0].index).toBe(0);
    expect(r.changed).toBe(false);
    expect(get(r.doc, 'jojy')).toMatchObject({ fatherId: 'thomas', motherId: 'mariakutty' });
  });

  it('a refused undo leaves the other edits of the same save alone', () => {
    const moved = applyEdits(linked(), [{ op: 'putPerson', person: { id: 'jojy', fatherId: null } }, { op: 'putPerson', person: { id: 'jojy', fatherId: 'thomas' } }], T0).doc;
    const r = applyEdits(moved, [{ op: 'putPerson', person: { id: 'thomas', legalName: 'Thomas K' } }, undo], NOW);
    expect(r.rejected.map((x) => x.index)).toEqual([1]);
    expect(get(r.doc, 'thomas')!.legalName).toBe('Thomas K');
    expect(get(r.doc, 'jojy')!.motherId).toBe('mariakutty');
  });

  it('is validated: no nested undo, no family or tree edits, edits counted toward the request limit', () => {
    expect(checkEdit(undo).ok).toBe(true);
    expect(checkEdit({ op: 'undo', edits: [] }).ok).toBe(false);
    expect(checkEdit({ op: 'undo', edits: [undo] }).ok).toBe(false);
    expect(checkEdit({ op: 'undo', edits: [{ op: 'renameTree', name: 'x' }] }).ok).toBe(false);
    expect(checkEdit({ op: 'undo', edits: [{ op: 'deleteFamily', id: 'f1' }] }).ok).toBe(false);
    expect(checkEdit({ op: 'undo', who: 'bad id!', edits: undo.edits }).ok).toBe(false);
    const big = { op: 'undo', edits: Array.from({ length: 150 }, () => undo.edits[0]) };
    expect(checkEditsRequest({ baseVersion: 1, edits: [big, big] }).ok).toBe(false);
    expect(checkEditsRequest({ baseVersion: 1, edits: [big] }).ok).toBe(true);
  });
});

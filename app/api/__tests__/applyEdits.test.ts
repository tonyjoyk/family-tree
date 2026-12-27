import { describe, expect, it } from 'vitest';
import { applyEdits } from '../_lib/applyEdits';
import type { Person, TreeDoc } from '../_lib/types';

const T0 = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-26T10:00:00.000Z';

function person(id: string, extra: Partial<Person> = {}): Person {
  return { id, familyId: 'f1', calledName: id, inMemory: false, spouseIds: [], updatedAt: T0, ...extra };
}

function doc(people: Person[] = [], extra: Partial<TreeDoc> = {}): TreeDoc {
  return {
    schemaVersion: 1,
    tree: { key: 'k', name: 'Kokkad', createdAt: T0 },
    version: 1,
    families: [
      { id: 'f1', name: 'Kokkad family', updatedAt: T0 },
      { id: 'f2', name: 'Chiramel family', updatedAt: T0 },
    ],
    people,
    deleted: {},
    stats: { month: '2026-12', writes: 1 },
    ...extra,
  };
}

const get = (d: TreeDoc, id: string) => d.people.find((p) => p.id === id);

describe('putPerson merge', () => {
  it('creates a new person with defaults and a server timestamp', () => {
    const r = applyEdits(doc(), [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy', gender: 'm', updatedAt: 'client-time' } }], NOW);
    expect(r.changed).toBe(true);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'joy')).toEqual({ id: 'joy', familyId: null, calledName: 'Joy', gender: 'm', inMemory: false, spouseIds: [], updatedAt: NOW });
  });

  it('replaces present fields, keeps absent ones and clears nulls', () => {
    const start = doc([person('joy', { legalName: 'Joseph', birthDate: '1950', gender: 'm', motherId: undefined })]);
    const r = applyEdits(start, [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy K', legalName: null, birthDate: '1951-02', gender: null, inMemory: null, familyId: null } }], NOW);
    const p = get(r.doc, 'joy')!;
    expect(p.calledName).toBe('Joy K');
    expect('legalName' in p).toBe(false);
    expect(p.birthDate).toBe('1951-02');
    expect(p.gender).toBeNull();
    expect(p.familyId).toBeNull();
    expect(p.inMemory).toBe(false);
    expect(p.updatedAt).toBe(NOW);
  });

  it('treats an empty date as a clear', () => {
    const r = applyEdits(doc([person('joy', { birthDate: '1950' })]), [{ op: 'putPerson', person: { id: 'joy', birthDate: '', deathDate: '--03-04', isPlaceholder: true } }], NOW);
    expect(r.rejected).toEqual([]);
    expect('birthDate' in get(r.doc, 'joy')!).toBe(false);
    expect(get(r.doc, 'joy')).toMatchObject({ deathDate: '--03-04', isPlaceholder: true });
  });

  it('does not mutate the input document', () => {
    const start = doc([person('joy')]);
    const copy = structuredClone(start);
    applyEdits(start, [{ op: 'putPerson', person: { id: 'joy', calledName: 'X' } }, { op: 'deletePerson', id: 'joy' }], NOW);
    expect(start).toEqual(copy);
  });

  it('reports a stale baseUpdatedAt in overwritten but still applies it', () => {
    const start = doc([person('joy', { updatedAt: '2026-12-20T00:00:00.000Z' })]);
    const r = applyEdits(start, [{ op: 'putPerson', person: { id: 'joy', calledName: 'J' }, baseUpdatedAt: T0 }], NOW);
    expect(r.overwritten).toEqual(['joy']);
    expect(get(r.doc, 'joy')!.calledName).toBe('J');
    const same = applyEdits(start, [{ op: 'putPerson', person: { id: 'joy', calledName: 'J' }, baseUpdatedAt: '2026-12-20T00:00:00.000Z' }], NOW);
    expect(same.overwritten).toEqual([]);
  });

  it('applies edits in arrival order, last writer wins per field', () => {
    const r = applyEdits(doc([person('joy')]), [
      { op: 'putPerson', person: { id: 'joy', calledName: 'A', legalName: 'L' } },
      { op: 'putPerson', person: { id: 'joy', calledName: 'B' } },
    ], NOW);
    expect(get(r.doc, 'joy')).toMatchObject({ calledName: 'B', legalName: 'L' });
  });

  it('keeps unknown small fields from the client and the beta field names', () => {
    const r = applyEdits(doc(), [{ op: 'putPerson', person: { id: 'p', placeholder: true, birthApprox: true, ageRecorded: 70, ageRecordedOn: '2026-12-26', nickname: 'Kuttan' } }], NOW);
    expect(get(r.doc, 'p')).toMatchObject({ placeholder: true, birthApprox: true, ageRecorded: 70, nickname: 'Kuttan' });
  });

  it.each([
    [{ id: 'p', photoUrl: 'x' }, /photo/],
    [{ id: 'p', gender: 'x' }, /gender/],
    [{ id: 'p', birthDate: '26/12/1950' }, /birthDate/],
    [{ id: 'p', calledName: 'x'.repeat(201) }, /200/],
    [{ id: 'p', spouseIds: 'q' }, /list/],
    [{ id: 'p', nested: { a: 1 } }, /nested/],
    [{ id: 'bad id!' }, /person.id/],
    [{ calledName: 'no id' }, /person.id/],
  ])('rejects invalid person %j', (p, reason) => {
    const r = applyEdits(doc(), [{ op: 'putPerson', person: p }], NOW);
    expect(r.changed).toBe(false);
    expect(r.rejected).toHaveLength(1);
    expect(r.rejected[0].index).toBe(0);
    expect(r.rejected[0].reason).toMatch(reason);
  });

  it('rejects unknown ops and non-objects without blocking the rest', () => {
    const r = applyEdits(doc(), [{ op: 'nuke' }, 42, { op: 'putPerson', person: { id: 'ok', calledName: 'Ok' } }], NOW);
    expect(r.rejected.map((x) => x.index)).toEqual([0, 1]);
    expect(get(r.doc, 'ok')).toBeDefined();
  });
});

describe('spouse links are two-way', () => {
  it('adding a spouse updates the other person', () => {
    const r = applyEdits(doc([person('joy'), person('mini')]), [{ op: 'putPerson', person: { id: 'joy', spouseIds: ['mini'] } }], NOW);
    expect(get(r.doc, 'mini')!.spouseIds).toEqual(['joy']);
    expect(get(r.doc, 'mini')!.updatedAt).toBe(NOW);
  });

  it('removing a spouse updates the other person', () => {
    const r = applyEdits(doc([person('joy', { spouseIds: ['mini'] }), person('mini', { spouseIds: ['joy'] })]), [{ op: 'putPerson', person: { id: 'joy', spouseIds: [] } }], NOW);
    expect(get(r.doc, 'mini')!.spouseIds).toEqual([]);
    expect(get(r.doc, 'joy')!.spouseIds).toEqual([]);
  });

  it('spouseIds null clears all spouses on both sides', () => {
    const r = applyEdits(doc([person('joy', { spouseIds: ['mini'] }), person('mini', { spouseIds: ['joy'] })]), [{ op: 'putPerson', person: { id: 'joy', spouseIds: null } }], NOW);
    expect(get(r.doc, 'joy')!.spouseIds).toEqual([]);
    expect(get(r.doc, 'mini')!.spouseIds).toEqual([]);
  });

  it('links to a person created later in the same batch', () => {
    const r = applyEdits(doc([person('joy')]), [
      { op: 'putPerson', person: { id: 'joy', spouseIds: ['mini'] } },
      { op: 'putPerson', person: { id: 'mini', calledName: 'Mini' } },
    ], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'mini')!.spouseIds).toEqual(['joy']);
  });

  it('drops a spouse link to a missing person and reports it', () => {
    const r = applyEdits(doc([person('joy')]), [{ op: 'putPerson', person: { id: 'joy', spouseIds: ['ghost'] } }], NOW);
    expect(get(r.doc, 'joy')!.spouseIds).toEqual([]);
    expect(r.rejected).toEqual([{ index: 0, reason: 'spouseIds: no such person' }]);
  });

  it('refuses a person as their own spouse', () => {
    const r = applyEdits(doc([person('joy')]), [{ op: 'putPerson', person: { id: 'joy', spouseIds: ['joy'] } }], NOW);
    expect(get(r.doc, 'joy')!.spouseIds).toEqual([]);
    expect(r.rejected[0].reason).toMatch(/own husband or wife/);
  });
});

describe('parent links', () => {
  it('sets a parent link to an existing person', () => {
    const r = applyEdits(doc([person('joy'), person('appu')]), [{ op: 'putPerson', person: { id: 'appu', fatherId: 'joy' } }], NOW);
    expect(get(r.doc, 'appu')!.fatherId).toBe('joy');
    expect(r.rejected).toEqual([]);
  });

  it('drops a parent link to a missing person', () => {
    const r = applyEdits(doc([person('appu')]), [{ op: 'putPerson', person: { id: 'appu', motherId: 'ghost' } }], NOW);
    expect(get(r.doc, 'appu')!.motherId).toBeNull();
    expect(r.rejected).toEqual([{ index: 0, reason: 'motherId: no such person' }]);
  });

  it('allows a parent created later in the same batch', () => {
    const r = applyEdits(doc([person('appu')]), [
      { op: 'putPerson', person: { id: 'appu', fatherId: 'dad' } },
      { op: 'putPerson', person: { id: 'dad', calledName: null, placeholder: true } },
    ], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'appu')!.fatherId).toBe('dad');
  });

  it('drops a link that would make a loop and keeps the earlier one', () => {
    const r = applyEdits(doc([person('a'), person('b'), person('c', { fatherId: 'b' })]), [
      { op: 'putPerson', person: { id: 'b', fatherId: 'a' } },
      { op: 'putPerson', person: { id: 'a', fatherId: 'c' } },
    ], NOW);
    expect(get(r.doc, 'b')!.fatherId).toBe('a');
    expect(get(r.doc, 'a')!.fatherId).toBeUndefined();
    expect(r.rejected).toEqual([{ index: 1, reason: 'fatherId: this link would make a loop' }]);
  });

  it('drops a loop through a person created later in the batch', () => {
    const r = applyEdits(doc([person('a')]), [
      { op: 'putPerson', person: { id: 'a', motherId: 'n' } },
      { op: 'putPerson', person: { id: 'n', motherId: 'a' } },
    ], NOW);
    const loops = [get(r.doc, 'a')!.motherId === 'n', get(r.doc, 'n')!.motherId === 'a'].filter(Boolean);
    expect(loops).toHaveLength(1);
    expect(r.rejected).toHaveLength(1);
    expect(r.rejected[0].reason).toMatch(/loop/);
  });

  it('refuses a person as their own parent', () => {
    const r = applyEdits(doc([person('a')]), [{ op: 'putPerson', person: { id: 'a', fatherId: 'a' } }], NOW);
    expect(get(r.doc, 'a')!.fatherId).toBeUndefined();
    expect(r.rejected[0].reason).toMatch(/own parent/);
  });

  it('never replaces a real father or mother (rule 9); a "Name not added" one may be replaced, and null still clears', () => {
    const start = doc([
      person('mathew'),
      person('ouseph'),
      person('ph', { calledName: null, isPlaceholder: true }),
      person('joy', { fatherId: 'mathew' }),
      person('jojy', { fatherId: 'ph' }),
    ]);
    const r = applyEdits(start, [
      { op: 'putPerson', person: { id: 'joy', fatherId: 'ouseph', calledName: 'Joy K' } },
      { op: 'putPerson', person: { id: 'jojy', fatherId: 'ouseph' } },
    ], NOW);
    expect(get(r.doc, 'joy')!.fatherId).toBe('mathew');
    expect(get(r.doc, 'joy')!.calledName).toBe('Joy K');
    expect(get(r.doc, 'jojy')!.fatherId).toBe('ouseph');
    expect(r.rejected).toEqual([{ index: 0, reason: 'fatherId: would replace a real father or mother' }]);
    const cleared = applyEdits(start, [{ op: 'putPerson', person: { id: 'joy', fatherId: null } }], NOW);
    expect(cleared.rejected).toEqual([]);
    expect(get(cleared.doc, 'joy')!.fatherId).toBeNull();
  });

  it('null clears a parent link', () => {
    const r = applyEdits(doc([person('joy'), person('appu', { fatherId: 'joy' })]), [{ op: 'putPerson', person: { id: 'appu', fatherId: null } }], NOW);
    expect(get(r.doc, 'appu')!.fatherId).toBeNull();
  });
});

describe('familyId', () => {
  it('drops a familyId that names no family', () => {
    const r = applyEdits(doc([person('joy')]), [{ op: 'putPerson', person: { id: 'joy', familyId: 'nope' } }], NOW);
    expect(get(r.doc, 'joy')!.familyId).toBeNull();
    expect(r.rejected).toEqual([{ index: 0, reason: 'familyId: no such family' }]);
  });

  it('accepts a family created later in the same batch', () => {
    const r = applyEdits(doc([person('joy')]), [
      { op: 'putPerson', person: { id: 'joy', familyId: 'f3' } },
      { op: 'putFamily', family: { id: 'f3', name: 'Puthussery family' } },
    ], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'joy')!.familyId).toBe('f3');
  });
});

describe('deletePerson', () => {
  const family = () =>
    doc([
      person('joy', { spouseIds: ['mini'] }),
      person('mini', { spouseIds: ['joy'] }),
      person('appu', { fatherId: 'joy', motherId: 'mini' }),
    ]);

  it('hard-deletes, clears links pointing at the person and keeps a tombstone', () => {
    const r = applyEdits(family(), [{ op: 'deletePerson', id: 'joy' }], NOW);
    expect(get(r.doc, 'joy')).toBeUndefined();
    expect(get(r.doc, 'mini')!.spouseIds).toEqual([]);
    expect(get(r.doc, 'appu')!.fatherId).toBeNull();
    expect(get(r.doc, 'appu')!.motherId).toBe('mini');
    expect(r.doc.deleted.joy).toBe(NOW);
  });

  it('rejects a later putPerson for a deleted id', () => {
    const r1 = applyEdits(family(), [{ op: 'deletePerson', id: 'joy' }], NOW);
    const r2 = applyEdits(r1.doc, [{ op: 'putPerson', person: { id: 'joy', calledName: 'Joy' } }], NOW);
    expect(r2.changed).toBe(false);
    expect(r2.rejected[0].reason).toMatch(/removed/);
    expect(get(r2.doc, 'joy')).toBeUndefined();
  });

  it('drops new links to a deleted id', () => {
    const r1 = applyEdits(family(), [{ op: 'deletePerson', id: 'joy' }], NOW);
    const r2 = applyEdits(r1.doc, [{ op: 'putPerson', person: { id: 'appu', fatherId: 'joy' } }], NOW);
    expect(get(r2.doc, 'appu')!.fatherId).toBeNull();
    expect(r2.rejected[0].reason).toMatch(/no such person/);
  });

  it('is a no-op when repeated (a retried batch) and an error for an unknown id', () => {
    const r1 = applyEdits(family(), [{ op: 'deletePerson', id: 'joy' }], NOW);
    const again = applyEdits(r1.doc, [{ op: 'deletePerson', id: 'joy' }], NOW);
    expect(again.rejected).toEqual([]);
    expect(again.changed).toBe(false);
    const unknown = applyEdits(family(), [{ op: 'deletePerson', id: 'nobody' }], NOW);
    expect(unknown.rejected[0].reason).toBe('no such person');
  });

  it('allows at most 10 deletes per batch', () => {
    const many = doc(Array.from({ length: 12 }, (_, i) => person(`p${i}`)));
    const r = applyEdits(many, Array.from({ length: 12 }, (_, i) => ({ op: 'deletePerson', id: `p${i}` })), NOW);
    expect(r.doc.people.map((p) => p.id)).toEqual(['p10', 'p11']);
    expect(r.rejected.map((x) => x.index)).toEqual([10, 11]);
    expect(r.rejected[0].reason).toMatch(/at most 10/);
  });
});

describe('families and tree', () => {
  it('creates and renames a family', () => {
    const r = applyEdits(doc(), [
      { op: 'putFamily', family: { id: 'f3', name: 'Puthussery family' } },
      { op: 'putFamily', family: { id: 'f1', name: 'Kokkad' } },
    ], NOW);
    expect(r.doc.families.find((f) => f.id === 'f3')).toEqual({ id: 'f3', name: 'Puthussery family', updatedAt: NOW });
    expect(r.doc.families.find((f) => f.id === 'f1')!.name).toBe('Kokkad');
  });

  it('rejects a new family without a name', () => {
    const r = applyEdits(doc(), [{ op: 'putFamily', family: { id: 'f9' } }], NOW);
    expect(r.rejected[0].reason).toMatch(/needs a name/);
  });

  it('deletes an empty family but not one with people', () => {
    const r = applyEdits(doc([person('joy', { familyId: 'f1' })]), [
      { op: 'deleteFamily', id: 'f1' },
      { op: 'deleteFamily', id: 'f2' },
    ], NOW);
    expect(r.rejected).toEqual([{ index: 0, reason: 'this family still has people in it' }]);
    expect(r.doc.families.map((f) => f.id)).toEqual(['f1']);
  });

  it('renames the tree', () => {
    const r = applyEdits(doc(), [{ op: 'renameTree', name: '  Kokkad tree ' }], NOW);
    expect(r.doc.tree.name).toBe('Kokkad tree');
  });

  it('rejects an empty or long tree name', () => {
    const r = applyEdits(doc(), [{ op: 'renameTree', name: '  ' }, { op: 'renameTree', name: 'x'.repeat(201) }], NOW);
    expect(r.rejected.map((x) => x.index)).toEqual([0, 1]);
    expect(r.changed).toBe(false);
  });
});

describe('linkSpouse and unlinkSpouse (code review M3)', () => {
  it('links both people, and two phones adding links at once both keep theirs', () => {
    const start = doc([person('joy', { gender: 'm' }), person('mini', { gender: 'f' }), person('z')]);
    const a = applyEdits(start, [{ op: 'linkSpouse', id: 'joy', spouseId: 'mini' }], NOW);
    expect(get(a.doc, 'joy')!.spouseIds).toEqual(['mini']);
    expect(get(a.doc, 'mini')!.spouseIds).toEqual(['joy']);
    const b = applyEdits(a.doc, [{ op: 'linkSpouse', id: 'joy', spouseId: 'z' }], NOW);
    expect(get(b.doc, 'joy')!.spouseIds.sort()).toEqual(['mini', 'z']);
  });

  it('a stale removal batch from another phone does not unlink a wife added in between', () => {
    // Phone B saw Joy married to Z only; phone A has since linked Mini.
    const start = doc([person('joy', { spouseIds: ['z', 'mini'] }), person('z', { spouseIds: ['joy'] }), person('mini', { spouseIds: ['joy'] })]);
    const r = applyEdits(start, [{ op: 'unlinkSpouse', id: 'joy', spouseId: 'z' }], NOW);
    expect(get(r.doc, 'joy')!.spouseIds).toEqual(['mini']);
    expect(get(r.doc, 'mini')!.spouseIds).toEqual(['joy']);
    expect(get(r.doc, 'z')!.spouseIds).toEqual([]);
  });

  it('deletePerson alone clears every link to the person, so the client sends no stale link clears', () => {
    const start = doc([person('x'), person('y'), person('joy', { spouseIds: ['x'] }), person('x2', { spouseIds: ['joy'] }), person('kid', { fatherId: 'y' })]);
    // The child was re-parented to y by phone A; phone B removes x with a bare delete.
    const r = applyEdits(start, [{ op: 'deletePerson', id: 'x' }], NOW);
    expect(get(r.doc, 'kid')!.fatherId).toBe('y');
  });

  it('linking a removed or unknown person is rejected; unlinking twice is a no-op', () => {
    const start = doc([person('joy')], { deleted: { gone: T0 } });
    const r = applyEdits(start, [
      { op: 'linkSpouse', id: 'joy', spouseId: 'gone' },
      { op: 'linkSpouse', id: 'joy', spouseId: 'nobody' },
      { op: 'linkSpouse', id: 'joy', spouseId: 'joy' },
    ], NOW);
    expect(r.rejected.map((x) => x.reason)).toEqual(['this person was removed from the tree', 'no such person', 'a person cannot be their own husband or wife']);
    const u = applyEdits(start, [{ op: 'unlinkSpouse', id: 'joy', spouseId: 'nobody' }], NOW);
    expect(u.changed).toBe(false);
  });

  it('links to a person created earlier in the same batch work', () => {
    const r = applyEdits(doc([person('joy')]), [
      { op: 'putPerson', person: { id: 'mini', calledName: 'Mini' } },
      { op: 'linkSpouse', id: 'mini', spouseId: 'joy' },
    ], NOW);
    expect(get(r.doc, 'joy')!.spouseIds).toEqual(['mini']);
    expect(r.rejected).toEqual([]);
  });
});

describe('server-side checks (code review minor 7 and 16)', () => {
  it('rejects impossible dates and field names that shadow object methods', () => {
    const r = applyEdits(doc([person('joy')]), [
      { op: 'putPerson', person: { id: 'joy', birthDate: '2023-02-31' } },
      { op: 'putPerson', person: { id: 'joy', birthDate: '--04-31' } },
      { op: 'putPerson', person: { id: 'joy', constructor: 'x' } },
      { op: 'putPerson', person: { id: 'joy', birthDate: '--02-29' } },
    ], NOW);
    expect(r.rejected.map((x) => x.index)).toEqual([0, 1, 2]);
    expect(get(r.doc, 'joy')!.birthDate).toBe('--02-29');
  });
});

describe('joinedFamilyId (married-in flow)', () => {
  it('stores it, keeps it when missing from a patch and clears it with null', () => {
    let r = applyEdits(doc([person('mini', { familyId: 'f2' })]), [{ op: 'putPerson', person: { id: 'mini', joinedFamilyId: 'f1' } }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'mini')!.joinedFamilyId).toBe('f1');
    r = applyEdits(r.doc, [{ op: 'putPerson', person: { id: 'mini', calledName: 'Mini K' } }], NOW);
    expect(get(r.doc, 'mini')!.joinedFamilyId).toBe('f1');
    r = applyEdits(r.doc, [{ op: 'putPerson', person: { id: 'mini', joinedFamilyId: null } }], NOW);
    expect(r.rejected).toEqual([]);
    expect('joinedFamilyId' in get(r.doc, 'mini')!).toBe(false);
  });

  it('old records without the field still merge', () => {
    const r = applyEdits(doc([person('joy')]), [{ op: 'putPerson', person: { id: 'joy', legalName: 'Joseph' } }], NOW);
    expect(r.rejected).toEqual([]);
    expect('joinedFamilyId' in get(r.doc, 'joy')!).toBe(false);
  });

  it('refuses a value that is not an id', () => {
    const r = applyEdits(doc([person('mini')]), [{ op: 'putPerson', person: { id: 'mini', joinedFamilyId: 42 } }], NOW);
    expect(r.rejected).toEqual([{ index: 0, reason: 'joinedFamilyId is not a valid id' }]);
    expect('joinedFamilyId' in get(r.doc, 'mini')!).toBe(false);
  });

  it('drops a family that does not exist, and reports it', () => {
    const r = applyEdits(doc([person('mini')]), [{ op: 'putPerson', person: { id: 'mini', joinedFamilyId: 'nope' } }], NOW);
    expect(r.rejected).toEqual([{ index: 0, reason: 'joinedFamilyId: no such family' }]);
    expect('joinedFamilyId' in get(r.doc, 'mini')!).toBe(false);
  });

  it('accepts a family created later in the same batch', () => {
    const r = applyEdits(doc([person('mini')]), [{ op: 'putPerson', person: { id: 'mini', joinedFamilyId: 'f3' } }, { op: 'putFamily', family: { id: 'f3', name: 'Puthenpurakkal' } }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'mini')!.joinedFamilyId).toBe('f3');
  });

  it('removing a family clears it from the people added from it', () => {
    const r = applyEdits(doc([person('mini', { familyId: 'f1', joinedFamilyId: 'f2' })]), [{ op: 'deleteFamily', id: 'f2' }], NOW);
    expect(r.rejected).toEqual([]);
    expect('joinedFamilyId' in get(r.doc, 'mini')!).toBe(false);
    expect(get(r.doc, 'mini')!.updatedAt).toBe(NOW);
  });
});

describe('mergePlaceholder and deletePlaceholder (code review C1)', () => {
  const ph = (id: string, extra: Partial<Person> = {}) => person(id, { calledName: null, isPlaceholder: true, gender: 'm', ...extra });
  const family = () => doc([ph('ph'), person('joy', { fatherId: 'ph' }), person('jojy', { fatherId: 'ph' }), person('jaimy', { fatherId: 'ph' }), person('ouseph'), person('ann', { motherId: 'ph' })]);
  const merge = (from: string, into: string, slot: 'fatherId' | 'motherId' = 'fatherId') => ({ op: 'mergePlaceholder', from, into, slot });

  it('moves every current child whose place is still the placeholder (children added meanwhile too), then removes it', () => {
    const r = applyEdits(family(), [merge('ph', 'ouseph')], NOW);
    expect(r.rejected).toEqual([]);
    expect(['joy', 'jojy', 'jaimy'].map((id) => get(r.doc, id)!.fatherId)).toEqual(['ouseph', 'ouseph', 'ouseph']);
    expect(get(r.doc, 'ph')).toBeUndefined();
    expect(r.doc.deleted.ph).toBe(NOW);
    expect(get(r.doc, 'joy')!.updatedAt).toBe(NOW);
    // Only the slot named: a motherId pointing at it is cleared with the removal, not moved.
    expect(get(r.doc, 'ann')!.motherId).toBeNull();
  });

  it('refuses, changing nothing, when the placeholder was named meanwhile', () => {
    const named = applyEdits(family(), [{ op: 'putPerson', person: { id: 'ph', calledName: 'Thomas', isPlaceholder: false } }], NOW).doc;
    const r = applyEdits(named, [merge('ph', 'ouseph')], NOW);
    expect(r.changed).toBe(false);
    expect(r.rejected).toEqual([{ index: 0, reason: 'fatherId: the "Name not added" parent was named meanwhile' }]);
    expect(get(r.doc, 'ph')!.calledName).toBe('Thomas');
    expect(get(r.doc, 'joy')!.fatherId).toBe('ph');
  });

  it('refuses, changing nothing, when any child would become their own ancestor', () => {
    const d = family();
    d.people.push(person('kid', { fatherId: 'jojy' }));
    const r = applyEdits(d, [merge('ph', 'kid')], NOW);
    expect(r.rejected[0].reason).toBe('fatherId: this link would make a loop');
    expect(get(r.doc, 'joy')!.fatherId).toBe('ph');
    expect(get(r.doc, 'ph')).toBeDefined();
  });

  it('is a no-op when retried after it went through, and refused for an unknown or removed target', () => {
    const r1 = applyEdits(family(), [merge('ph', 'ouseph')], NOW);
    const again = applyEdits(r1.doc, [merge('ph', 'ouseph')], NOW);
    expect(again.rejected).toEqual([]);
    expect(again.changed).toBe(false);
    expect(applyEdits(family(), [merge('ph', 'nobody')], NOW).rejected[0].reason).toBe('no such person');
    expect(applyEdits(family(), [merge('nobody', 'ouseph')], NOW).rejected[0].reason).toBe('no such person');
  });

  it('may merge into a person created earlier in the same batch, and counts as a removal', () => {
    const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'new', calledName: 'Ouseph' } }, merge('ph', 'new')], NOW);
    expect(get(r.doc, 'joy')!.fatherId).toBe('new');
    const many = doc([...Array.from({ length: 10 }, (_, i) => person(`p${i}`)), ph('ph'), person('joy', { fatherId: 'ph' }), person('ouseph')]);
    const r2 = applyEdits(many, [...Array.from({ length: 10 }, (_, i) => ({ op: 'deletePerson', id: `p${i}` })), merge('ph', 'ouseph')], NOW);
    expect(r2.rejected[0]).toEqual({ index: 10, reason: 'at most 10 removals per save' });
    expect(get(r2.doc, 'joy')!.fatherId).toBe('ph');
  });

  it('a person with the older `placeholder` flag is a placeholder unless isPlaceholder says otherwise', () => {
    const legacy = doc([person('old', { placeholder: true }), person('joy', { fatherId: 'old' }), person('ouseph')]);
    expect(applyEdits(legacy, [merge('old', 'ouseph')], NOW).rejected).toEqual([]);
    const namedLater = doc([person('old', { placeholder: true, isPlaceholder: false, calledName: 'Thomas' }), person('joy', { fatherId: 'old' }), person('ouseph')]);
    expect(applyEdits(namedLater, [merge('old', 'ouseph')], NOW).rejected).toHaveLength(1);
    expect(applyEdits(namedLater, [{ op: 'putPerson', person: { id: 'joy', fatherId: 'ouseph' } }], NOW).rejected[0].reason).toMatch(/would replace a real father/);
  });

  it('deletePlaceholder removes only an unnamed placeholder nobody has as father or mother; otherwise it quietly does nothing', () => {
    const lone = doc([ph('ph'), person('thomas')]);
    expect(get(applyEdits(lone, [{ op: 'deletePlaceholder', id: 'ph' }], NOW).doc, 'ph')).toBeUndefined();
    const used = applyEdits(family(), [{ op: 'deletePlaceholder', id: 'ph' }], NOW);
    expect(get(used.doc, 'ph')).toBeDefined();
    expect(used.rejected).toEqual([]);
    const named = applyEdits(lone, [{ op: 'deletePlaceholder', id: 'thomas' }], NOW);
    expect(get(named.doc, 'thomas')).toBeDefined();
    expect(named.rejected).toEqual([]);
    expect(applyEdits(lone, [{ op: 'deletePlaceholder', id: 'gone' }], NOW).rejected).toEqual([]);
  });

  it('an older phone\'s merge (put the children, then delete the placeholder) cannot delete the parent rule 9 kept', () => {
    const named = applyEdits(family(), [{ op: 'putPerson', person: { id: 'ph', calledName: 'Thomas', isPlaceholder: false } }], NOW).doc;
    const r = applyEdits(named, [{ op: 'putPerson', person: { id: 'joy', fatherId: 'ouseph' } }, { op: 'deletePerson', id: 'ph' }], NOW);
    expect(get(r.doc, 'ph')!.calledName).toBe('Thomas');
    expect(r.rejected.map((x) => x.reason)).toEqual(['fatherId: would replace a real father or mother', 'this person is a real father or mother now, so they were not removed']);
  });

  it('shape checks', () => {
    const bad = (e: unknown) => applyEdits(family(), [e], NOW).rejected[0]?.reason;
    expect(bad({ op: 'mergePlaceholder', from: 'ph', into: 'ph', slot: 'fatherId' })).toMatch(/same person/);
    expect(bad({ op: 'mergePlaceholder', from: 'ph', into: 'ouseph', slot: 'spouseIds' })).toMatch(/slot must be/);
    expect(bad({ op: 'mergePlaceholder', from: 'ph', slot: 'fatherId' })).toMatch(/missing or invalid/);
    expect(bad({ op: 'deletePlaceholder' })).toMatch(/missing or invalid/);
  });
});

describe('extra fathers and mothers (rule 12, a second mother)', () => {
  const kids = () =>
    doc([
      person('ouseph', { gender: 'm' }),
      person('mariakutty', { gender: 'f' }),
      person('lissy', { gender: 'f' }),
      person('joy', { gender: 'm', fatherId: 'ouseph', motherId: 'mariakutty' }),
      person('tony', { gender: 'm', fatherId: 'joy' }),
    ]);

  it('an old snapshot with no extra lists loads and merges unchanged', () => {
    const start = kids();
    const r = applyEdits(start, [{ op: 'putPerson', person: { id: 'joy', legalName: 'Joseph' } }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'joy')).toEqual({ ...get(start, 'joy'), legalName: 'Joseph', updatedAt: NOW });
    expect('extraMotherIds' in get(r.doc, 'joy')!).toBe(false);
    expect(r.doc.people.map((p) => p.id)).toEqual(start.people.map((p) => p.id));
  });

  it('linkParent adds beside the real mother, never in place of her', () => {
    const r = applyEdits(kids(), [{ op: 'linkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'joy')).toMatchObject({ motherId: 'mariakutty', extraMotherIds: ['lissy'], updatedAt: NOW });
  });

  it('linking the same parent twice, or the one already in the place, changes nothing', () => {
    const once = applyEdits(kids(), [{ op: 'linkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }], NOW).doc;
    const twice = applyEdits(once, [{ op: 'linkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }], NOW);
    expect(get(twice.doc, 'joy')!.extraMotherIds).toEqual(['lissy']);
    const primary = applyEdits(kids(), [{ op: 'linkParent', id: 'joy', parentId: 'mariakutty', slot: 'motherId' }], NOW);
    expect(get(primary.doc, 'joy')!.extraMotherIds).toBeUndefined();
  });

  it('a loop, a missing person or oneself is refused', () => {
    const loop = applyEdits(kids(), [{ op: 'linkParent', id: 'joy', parentId: 'tony', slot: 'fatherId' }], NOW);
    expect(loop.rejected).toHaveLength(1);
    expect(get(loop.doc, 'joy')!.extraFatherIds).toBeUndefined();
    expect(applyEdits(kids(), [{ op: 'linkParent', id: 'joy', parentId: 'ghost', slot: 'fatherId' }], NOW).rejected).toHaveLength(1);
    expect(applyEdits(kids(), [{ op: 'linkParent', id: 'joy', parentId: 'joy', slot: 'fatherId' }], NOW).rejected).toHaveLength(1);
  });

  it('an extra parent counts for loops: his extra child cannot become his father', () => {
    const d = applyEdits(kids(), [{ op: 'linkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }], NOW).doc;
    const r = applyEdits(d, [{ op: 'putPerson', person: { id: 'lissy', fatherId: 'joy' } }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(get(r.doc, 'lissy')!.fatherId).toBeUndefined();
  });

  it('unlinkParent takes the extra one away; the main place is untouched', () => {
    const d = applyEdits(kids(), [{ op: 'linkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }], NOW).doc;
    const r = applyEdits(d, [{ op: 'unlinkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }], NOW);
    expect(get(r.doc, 'joy')).toMatchObject({ motherId: 'mariakutty' });
    expect(get(r.doc, 'joy')!.extraMotherIds ?? []).toEqual([]);
    expect(applyEdits(kids(), [{ op: 'unlinkParent', id: 'joy', parentId: 'mariakutty', slot: 'motherId' }], NOW).doc.people.find((p) => p.id === 'joy')!.motherId).toBe('mariakutty');
  });

  it('deleting an extra parent clears the link', () => {
    const d = applyEdits(kids(), [{ op: 'linkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }], NOW).doc;
    const r = applyEdits(d, [{ op: 'deletePerson', id: 'lissy' }], NOW);
    expect(get(r.doc, 'joy')!.extraMotherIds ?? []).toEqual([]);
  });

  it('merging a "Name not added" extra parent points the link at the real one', () => {
    const d = doc([person('ph', { gender: 'f', isPlaceholder: true, calledName: '' }), person('lissy', { gender: 'f' }), person('ma', { gender: 'f' }), person('joy', { motherId: 'ma', extraMotherIds: ['ph'] })]);
    const r = applyEdits(d, [{ op: 'mergePlaceholder', from: 'ph', into: 'lissy', slot: 'motherId' }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'joy')!.extraMotherIds).toEqual(['lissy']);
  });

  it('a second father added on two phones at once keeps both', () => {
    const d = doc([person('a', { gender: 'm' }), person('b', { gender: 'm' }), person('c', { gender: 'm' }), person('kid', { fatherId: 'a' })]);
    const one = applyEdits(d, [{ op: 'linkParent', id: 'kid', parentId: 'b', slot: 'fatherId' }], NOW).doc;
    const two = applyEdits(one, [{ op: 'linkParent', id: 'kid', parentId: 'c', slot: 'fatherId' }], NOW).doc;
    expect(get(two, 'kid')!.extraFatherIds).toEqual(['b', 'c']);
  });
});

describe('an ancestor or descendant is never a husband or wife (search-first review, minor 8)', () => {
  const line = () => doc([person('ouseph', { gender: 'm' }), person('joy', { gender: 'm', fatherId: 'ouseph' }), person('tony', { gender: 'm', fatherId: 'joy' }), person('mini', { gender: 'f' })]);
  it('linkSpouse is refused either way round, two generations apart too', () => {
    for (const [a, b] of [['tony', 'ouseph'], ['ouseph', 'tony'], ['joy', 'tony']]) {
      const r = applyEdits(line(), [{ op: 'linkSpouse', id: a, spouseId: b }], NOW);
      expect(r.rejected).toHaveLength(1);
      expect(get(r.doc, a)!.spouseIds).toEqual([]);
    }
    expect(applyEdits(line(), [{ op: 'linkSpouse', id: 'joy', spouseId: 'mini' }], NOW).rejected).toEqual([]);
  });
  it('a whole spouseIds list from an older phone is refused the same way', () => {
    const r = applyEdits(line(), [{ op: 'putPerson', person: { id: 'tony', spouseIds: ['ouseph', 'mini'] } }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(get(r.doc, 'tony')!.spouseIds).toEqual(['mini']);
    expect(get(r.doc, 'ouseph')!.spouseIds).toEqual([]);
  });
});

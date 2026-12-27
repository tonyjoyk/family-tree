import { describe, expect, it } from 'vitest';
import { applyEdits } from '../_lib/applyEdits';
import { LIMITS } from '../_lib/limits';
import type { Person, TreeDoc } from '../_lib/types';
import { checkEditsRequest } from '../_lib/validate';

/**
 * Extra fathers and mothers, hardened (code review minors 2, 3, 4, 5 and 12): putPerson never
 * replaces the lists, an extra parent never sits beside an empty main place, one person is in at
 * most one place, and the counts can't be blown up.
 */

const T0 = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-26T10:00:00.000Z';
const person = (id: string, extra: Partial<Person> = {}): Person => ({ id, familyId: 'f1', calledName: id, inMemory: false, spouseIds: [], updatedAt: T0, ...extra });
const doc = (people: Person[], deleted: Record<string, string> = {}): TreeDoc => ({
  schemaVersion: 1,
  tree: { key: 'k', name: 'Kokkad', createdAt: T0 },
  version: 1,
  families: [{ id: 'f1', name: 'Kokkad family', updatedAt: T0 }],
  people,
  deleted,
  stats: { month: '2026-12', writes: 1 },
});
const get = (d: TreeDoc, id: string) => d.people.find((p) => p.id === id)!;

const family = () =>
  doc(
    [
      person('ouseph', { gender: 'm' }),
      person('ma', { gender: 'f' }),
      person('lissy', { gender: 'f' }),
      person('rosamma', { gender: 'f' }),
      person('joy', { gender: 'm', fatherId: 'ouseph', motherId: 'ma', extraMotherIds: ['lissy'] }),
    ],
    { gone: T0 },
  );

describe('putPerson never changes the extra lists (minor 2)', () => {
  const cases: [string, string[]][] = [
    ['the person themself', ['joy']],
    ['the main father repeated', ['ouseph']],
    ['a missing id', ['ghost']],
    ['a removed id', ['gone']],
    ['more than ten', Array.from({ length: 11 }, (_, i) => `x${i}`)],
    ['an empty list', []],
  ];
  for (const [what, list] of cases) {
    it(`ignores a whole list: ${what}`, () => {
      for (const key of ['extraFatherIds', 'extraMotherIds'] as const) {
        const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'joy', legalName: 'Joseph', [key]: list } }], NOW);
        expect(r.rejected).toEqual([]);
        expect(get(r.doc, 'joy').legalName).toBe('Joseph');
        expect(get(r.doc, 'joy').extraMotherIds).toEqual(['lissy']);
        expect(get(r.doc, 'joy').extraFatherIds).toBeUndefined();
      }
    });
  }
  it('a new person with lists is made without them', () => {
    const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'tony', calledName: 'Tony', extraFatherIds: ['ouseph'] } }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'tony').extraFatherIds).toBeUndefined();
  });
});

describe('linkParent at the limit (minor 12)', () => {
  it('takes the tenth extra father and refuses the eleventh', () => {
    const extras = Array.from({ length: LIMITS.maxExtraParents + 1 }, (_, i) => person(`m${i}`, { gender: 'm' }));
    let d = doc([person('ouseph', { gender: 'm' }), ...extras, person('joy', { fatherId: 'ouseph' })]);
    for (let i = 0; i < LIMITS.maxExtraParents; i++) {
      const r = applyEdits(d, [{ op: 'linkParent', id: 'joy', parentId: `m${i}`, slot: 'fatherId' }], NOW);
      expect(r.rejected).toEqual([]);
      d = r.doc;
    }
    expect(get(d, 'joy').extraFatherIds).toHaveLength(10);
    const r = applyEdits(d, [{ op: 'linkParent', id: 'joy', parentId: `m${LIMITS.maxExtraParents}`, slot: 'fatherId' }], NOW);
    expect(r.rejected[0].reason).toMatch(/too many/);
    expect(get(r.doc, 'joy').extraFatherIds).toHaveLength(10);
  });
});

describe('no extra parent beside an empty main place (minor 3)', () => {
  it('linkParent into an empty main place fills the main place', () => {
    const d = doc([person('ma', { gender: 'f' }), person('joy')]);
    const r = applyEdits(d, [{ op: 'linkParent', id: 'joy', parentId: 'ma', slot: 'motherId' }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'joy').motherId).toBe('ma');
    expect(get(r.doc, 'joy').extraMotherIds ?? []).toEqual([]);
  });

  it('when the main mother is removed, the first extra mother takes her place', () => {
    const r = applyEdits(family(), [{ op: 'deletePerson', id: 'ma' }], NOW);
    expect(get(r.doc, 'joy').motherId).toBe('lissy');
    expect(get(r.doc, 'joy').extraMotherIds ?? []).toEqual([]);
  });

  it('when the main place is emptied, the first extra parent moves up', () => {
    const d = doc([person('ma', { gender: 'f' }), person('lissy', { gender: 'f' }), person('rosamma', { gender: 'f' }), person('joy', { motherId: 'ma', extraMotherIds: ['lissy', 'rosamma'] })]);
    const r = applyEdits(d, [{ op: 'unsetParent', id: 'joy', slot: 'motherId', ifParentId: 'ma' }], NOW);
    expect(get(r.doc, 'joy')).toMatchObject({ motherId: 'lissy', extraMotherIds: ['rosamma'] });
  });

  it('an older tree saved with an extra beside an empty place is tidied on the next save', () => {
    const d = doc([person('lissy', { gender: 'f' }), person('joy', { motherId: null, extraMotherIds: ['lissy'] })]);
    const r = applyEdits(d, [{ op: 'putPerson', person: { id: 'joy', legalName: 'Joseph' } }], NOW);
    expect(get(r.doc, 'joy')).toMatchObject({ motherId: 'lissy', extraMotherIds: [] });
  });
});

describe('one person in one place only (minor 4)', () => {
  it('linkParent refuses someone who is already the other parent', () => {
    expect(applyEdits(family(), [{ op: 'linkParent', id: 'joy', parentId: 'ma', slot: 'fatherId' }], NOW).rejected[0].reason).toMatch(/already/);
    expect(applyEdits(family(), [{ op: 'linkParent', id: 'joy', parentId: 'lissy', slot: 'fatherId' }], NOW).rejected[0].reason).toMatch(/already/);
    expect(applyEdits(family(), [{ op: 'linkParent', id: 'joy', parentId: 'ouseph', slot: 'motherId' }], NOW).rejected[0].reason).toMatch(/already/);
  });

  it('putPerson refuses the father in the mother\'s place', () => {
    const r = applyEdits(doc([person('ouseph', { gender: 'm' }), person('joy', { fatherId: 'ouseph' })]), [{ op: 'putPerson', person: { id: 'joy', motherId: 'ouseph' } }], NOW);
    expect(r.rejected[0].reason).toMatch(/already/);
    expect(get(r.doc, 'joy').motherId).toBeUndefined();
  });

  it('a stored tree with one person in two lists keeps the first place only', () => {
    const d = doc([person('ouseph', { gender: 'm' }), person('lissy', { gender: 'f' }), person('joy', { fatherId: 'ouseph', motherId: 'ouseph', extraFatherIds: ['lissy'], extraMotherIds: ['lissy', 'ouseph'] })]);
    const r = applyEdits(d, [{ op: 'putPerson', person: { id: 'joy', legalName: 'Joseph' } }], NOW);
    expect(get(r.doc, 'joy')).toMatchObject({ fatherId: 'ouseph', motherId: null, extraFatherIds: ['lissy'], extraMotherIds: [] });
  });
});

describe('counts can not be blown up (minor 5, 12)', () => {
  const req = (counts: unknown, n = 2) => checkEditsRequest({ baseVersion: 1, edits: Array.from({ length: n }, (_, i) => ({ op: 'putPerson', person: { id: `p${i}` } })), counts });
  it('negative, fractional, huge and wrong values are left out', () => {
    expect((req({ newPerson: -3, link: 1.5, undo: 'x' }) as { value: { counts: unknown } }).value.counts).toBeNull();
    expect((req({ newPerson: 1e9, link: 2, undo: 0 }) as { value: { counts: unknown } }).value.counts).toEqual({ newPerson: 2, link: 2, undo: 0 });
    expect((req({ newPerson: Number.MAX_SAFE_INTEGER, link: Infinity, undo: NaN }, 1) as { value: { counts: unknown } }).value.counts).toEqual({ newPerson: 1, link: 0, undo: 0 });
  });
  it('each kind is capped at the number of edits in the save', () => {
    expect((req({ newPerson: 5, link: 5, undo: 5 }, 3) as { value: { counts: unknown } }).value.counts).toEqual({ newPerson: 3, link: 3, undo: 3 });
  });
});

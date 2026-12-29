import { describe, expect, it } from 'vitest';
import { applyEdits } from '../_lib/applyEdits';
import { checkEdit } from '../_lib/validate';
import type { Person, TreeDoc } from '../_lib/types';

/** Names hybrid (RULES 8.9): the optional `mainIsFull` flag is a known field. */

const T0 = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-28T10:00:00.000Z';
const person = (id: string, extra: Partial<Person> = {}): Person => ({ id, familyId: 'f1', calledName: id, inMemory: false, spouseIds: [], updatedAt: T0, ...extra });
const doc = (people: Person[]): TreeDoc => ({
  schemaVersion: 1,
  tree: { key: 'k', name: 'Parambil', createdAt: T0 },
  version: 1,
  families: [{ id: 'f1', name: 'Parambil family', updatedAt: T0 }],
  people,
  deleted: {},
  stats: { month: '2026-12', writes: 1 },
});

describe('mainIsFull', () => {
  it('is accepted as true, false or null and nothing else', () => {
    for (const v of [true, false, null]) expect(checkEdit({ op: 'putPerson', person: { id: 'mary', mainIsFull: v } }).ok).toBe(true);
    expect(checkEdit({ op: 'putPerson', person: { id: 'mary', mainIsFull: 'yes' } }).ok).toBe(false);
  });
  it('is stored, and null clears it', () => {
    const one = applyEdits(doc([person('mary', { calledName: 'Mary Paul', legalName: 'Molly' })]), [{ op: 'putPerson', person: { id: 'mary', mainIsFull: true } }], NOW);
    expect(one.doc.people[0].mainIsFull).toBe(true);
    const two = applyEdits(one.doc, [{ op: 'putPerson', person: { id: 'mary', mainIsFull: null } }], NOW);
    expect('mainIsFull' in two.doc.people[0]).toBe(false);
  });
  it('is never copied by a merge: it belongs to the kept names', () => {
    const r = applyEdits(doc([person('keep', { calledName: 'Molly' }), person('copy', { calledName: 'Mary Paul', legalName: 'Molly', mainIsFull: true })]), [{ op: 'mergePerson', keep: 'keep', copy: 'copy' }], NOW);
    expect(r.doc.people.find((p) => p.id === 'keep')?.mainIsFull).toBeUndefined();
  });
});

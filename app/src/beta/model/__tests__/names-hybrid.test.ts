import { describe, expect, it } from 'vitest';

import { newPerson, updatePersonEdits, type PersonFields } from '../edits';
import { personDetails, realName } from '../labels';
import { sameNameTwice, startsAsFull } from '../names';
import type { Person } from '../types';

/**
 * Names, the hybrid of A and C (Tony, 28 Dec 2026; design/wireframes/names/README.md "Chosen
 * direction: the hybrid"; RULES 8.9). One "Name" box and "Which name is this?". The name in the
 * first box is the main name (`calledName`); `mainIsFull` says whether it is the full name, and
 * `legalName` then holds the called name.
 */

const today = new Date(2026, 11, 28);
const base = (over: Partial<Person> = {}): Person => ({ id: 'mary', familyId: 'par', calledName: 'Mary Paul', inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over });

describe('startsAsFull: the one guess, from a name carried from a search', () => {
  it('one word is a called name', () => {
    expect(startsAsFull('Molly')).toBe(false);
    expect(startsAsFull('  Molly  ')).toBe(false);
    expect(startsAsFull('')).toBe(false);
  });
  it('two or more words are a full name, initials included', () => {
    expect(startsAsFull('Thomas Paul')).toBe(true);
    expect(startsAsFull('Baby Mol')).toBe(true);
    expect(startsAsFull('C T Mary')).toBe(true);
    expect(startsAsFull('C.T.Mary')).toBe(true);
    expect(startsAsFull('C. Mary')).toBe(true);
  });
});

describe('sameNameTwice', () => {
  it('the same name in both boxes, case, spaces and dots aside', () => {
    expect(sameNameTwice('Mary Paul', 'mary  paul')).toBe(true);
    expect(sameNameTwice('Mary Paul', 'Mary Paul ')).toBe(true);
    expect(sameNameTwice('Mary Paul', 'Molly')).toBe(false);
    expect(sameNameTwice('Mary Paul', '')).toBe(false);
  });
});

describe('saving: the flag and the second name', () => {
  const fields = (over: Partial<PersonFields>): PersonFields => ({ calledName: 'Mary Paul', legalName: 'Molly', gender: 'f', inMemory: false, familyId: 'par', ...over });
  it('a full name first saves mainIsFull true', () => {
    const p = newPerson(fields({ mainIsFull: true }), 'mary');
    expect(p.calledName).toBe('Mary Paul');
    expect(p.legalName).toBe('Molly');
    expect(p.mainIsFull).toBe(true);
  });
  it('a called name first saves no flag (missing means false)', () => {
    const p = newPerson(fields({ calledName: 'Molly', legalName: 'Mary Paul' }), 'mary');
    expect(p.mainIsFull ?? false).toBe(false);
  });
  it('the same name typed twice is saved once: the second is empty', () => {
    const p = newPerson(fields({ legalName: 'mary paul', mainIsFull: true }), 'mary');
    expect(p.legalName).toBeNull();
  });
  it('an edit sends only a changed tile', () => {
    const p = base({ legalName: 'Molly' });
    const snap = { people: [p], families: [{ id: 'par', name: 'Parambil' }] } as never;
    const initial = fields({ mainIsFull: false });
    const [e] = updatePersonEdits(snap, 'mary', fields({ mainIsFull: true }), undefined, initial) as { op: string; person: Partial<Person> }[];
    expect(e.person.mainIsFull).toBe(true);
    expect('legalName' in e.person).toBe(false);
  });
});

describe('how it reads', () => {
  it('person page: "Called name Molly" under a full-name heading', () => {
    expect(personDetails(base({ legalName: 'Molly', mainIsFull: true }), today)[0]).toEqual({ key: 'full', icon: 'people', label: 'Called name', value: 'Molly' });
    expect(personDetails(base({ calledName: 'Molly', legalName: 'Mary Paul' }), today)[0]).toEqual({ key: 'full', icon: 'people', label: 'Full name', value: 'Mary Paul' });
  });
  it('rows: the called name leads the second line when the full name is the main one', () => {
    expect(realName({ calledName: 'Mary Paul', legalName: 'Molly', mainIsFull: true, isPlaceholder: false })).toBe('Molly');
    // Only when it differs: a called name that is a word of the full name adds nothing.
    expect(realName({ calledName: 'Mary Paul', legalName: 'Mary', mainIsFull: true, isPlaceholder: false })).toBeNull();
    // Unchanged for everyone else.
    expect(realName({ calledName: 'Molly', legalName: 'Mary Paul', isPlaceholder: false })).toBe('Mary');
  });
});

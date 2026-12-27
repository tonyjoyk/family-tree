import { describe, expect, it } from 'vitest';

import { countText, familyAddRows, familyRemoval, threadView } from '../familyPage';
import { TreeIndex } from '../graph';
import type { Person, Snapshot } from '../types';

/** Family page add rows, "A only" (search-first round-2 audit, B-req 19 and 30). Sample names only. */

const FAMILIES = [
  { id: 'kok', name: 'Kokkad' },
  { id: 'che', name: 'Chempakamattom' },
  { id: 'put', name: 'Puthenpurakkal' },
];
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families: FAMILIES, people });
const couple = (a: string, b: string, over: [Partial<Person>, Partial<Person>]) => [person(a, { spouseIds: [b], ...over[0] }), person(b, { spouseIds: [a], ...over[1] })];

/** The 15-person Kokkad family: Ouseph and Mariakutty, four children, three married, six grandchildren. */
function fifteen(): Person[] {
  const kids = { fatherId: 'ouseph', motherId: 'mariakutty' };
  return [
    ...couple('ouseph', 'mariakutty', [{ gender: 'm', birthDate: '1938' }, { gender: 'f', familyId: 'che', birthDate: '1940' }]),
    ...couple('baby', 'molly', [{ gender: 'm', birthDate: '1958', ...kids }, { gender: 'f', familyId: 'put' }]),
    person('lissy', { gender: 'f', birthDate: '1960', ...kids }),
    ...couple('joy', 'mini', [{ gender: 'm', birthDate: '1964', ...kids }, { gender: 'f', familyId: 'che' }]),
    ...couple('jojy', 'annie', [{ gender: 'm', birthDate: '1966', ...kids }, { gender: 'f', familyId: 'put' }]),
    person('kuttan', { gender: 'm', birthDate: '1985', fatherId: 'baby', motherId: 'molly' }),
    person('tony', { gender: 'm', birthDate: '1990', fatherId: 'joy', motherId: 'mini' }),
    person('tina', { gender: 'f', birthDate: '1993', fatherId: 'joy', motherId: 'mini' }),
    person('kiran', { gender: 'm', birthDate: '1995', fatherId: 'jojy', motherId: 'annie' }),
    person('annu', { gender: 'f', birthDate: '1997', fatherId: 'jojy', motherId: 'annie' }),
    person('saji', { gender: 'm', birthDate: '1988', fatherId: 'baby', motherId: 'molly' }),
  ];
}

/** 30 people: the 15, and fifteen great-grandchildren under Kuttan, Saji, Tony and Kiran. */
function thirty(): Person[] {
  const names = ['Bibin', 'Binu', 'Kunjamma', 'Babu', 'Jaya'];
  const parents = ['kuttan', 'saji', 'tony', 'kiran'];
  const more = Array.from({ length: 15 }, (_, i) => person(`g${i}`, { calledName: names[i % names.length], gender: i % 2 ? 'f' : 'm', birthDate: String(2010 + i), fatherId: parents[i % parents.length] }));
  return [...fifteen(), ...more];
}

const quietRows = (people: Person[], flat = false) => {
  const index = new TreeIndex(snap(people));
  return threadView(index, 'kok', { maxDepth: flat ? 0 : undefined }).flatMap((sec) => {
    const a = familyAddRows(index, sec);
    return [...a.before.values(), ...a.after.values()].map((r) => r.label);
  });
};

describe('family page add rows (round 2: A only)', () => {
  it('the 15-person page: two quiet rows (the foot row is the screen\'s)', () => {
    expect(fifteen()).toHaveLength(15);
    expect(quietRows(fifteen())).toEqual(["Add Ouseph's father or mother", 'Add a child of Ouseph']);
  });
  it('the 30-person page: still two, at every size', () => {
    expect(thirty()).toHaveLength(30);
    expect(quietRows(thirty())).toEqual(["Add Ouseph's father or mother", 'Add a child of Ouseph']);
    expect(quietRows(thirty(), true)).toEqual(["Add Ouseph's father or mother", 'Add a child of Ouseph']);
  });
  it('after a father is added above Ouseph (F5d): the rows move to the new head', () => {
    const people = fifteen().map((p) => (p.id === 'ouseph' ? { ...p, fatherId: 'appachan' } : p));
    expect(quietRows([...people, person('appachan', { gender: 'm', birthDate: '1905', inMemory: true })])).toEqual(["Add Appachan's father or mother", 'Add a child of Appachan']);
  });
  it('the parent row sits just above the head, the child row closes the line one step in', () => {
    const index = new TreeIndex(snap(fifteen()));
    const sec = threadView(index, 'kok')[0];
    const a = familyAddRows(index, sec);
    expect([...a.before.keys()]).toEqual([0]);
    expect([...a.after.keys()]).toEqual([sec.rows.length - 1]);
    expect([...a.after.values()][0].depth).toBe(1);
  });
  it('a head who married in (a mother from another family) gets none; "Not linked yet" gets none', () => {
    // Jojy was added from this page (not born here): born here, he would head a line, and a part with a
    // born-here head stays on top over one with none (code review C1), so he would get the rows.
    const people = [person('ma', { gender: 'f', familyId: 'che' }), person('joy', { gender: 'm', motherId: 'ma' }), person('jojy', { gender: 'm', familyId: null, joinedFamilyId: 'kok' })];
    expect(quietRows(people)).toEqual([]);
    expect(quietRows([...people.slice(0, 2), person('jojy', { gender: 'm' })])).toEqual(["Add Jojy's father or mother", 'Add a child of Jojy']);
  });
  it('a head born here with a real parent in another family gets the child row only', () => {
    const people = [person('ma', { gender: 'f', familyId: 'che', spouseIds: ['ap'] }), person('ap', { gender: 'm', familyId: 'put', spouseIds: ['ma'] }), person('joy', { gender: 'm', fatherId: 'ap', motherId: 'ma' })];
    const index = new TreeIndex(snap(people));
    const sec = threadView(index, 'kok')[0];
    const a = familyAddRows(index, sec);
    expect([...a.before.values(), ...a.after.values()].map((r) => r.label)).toEqual(sec.rows[0].row.kind === 'born' ? ['Add a child of Joy'] : []);
  });
  it('a family of one: the parent row and the child row', () => {
    expect(quietRows([person('joy', { gender: 'm' })])).toEqual(["Add Joy's father or mother", 'Add a child of Joy']);
  });
  it('no rows for a "Name not added" head', () => {
    const people = [person('ph', { isPlaceholder: true, calledName: '', gender: 'm' }), person('joy', { gender: 'm', fatherId: 'ph' }), person('jojy', { gender: 'm', fatherId: 'ph' })];
    expect(quietRows(people)).toEqual([]);
  });
});

describe("The family's Edit sheet (R2): what sits under Save", () => {
  it('an empty family that is not the last one: the red Remove link', () => {
    expect(familyRemoval(0, 2)).toBe('remove');
  });
  it('a family with people: the grey line, not a control', () => {
    expect(familyRemoval(1, 2)).toBe('has-people');
    expect(familyRemoval(12, 3)).toBe('has-people');
  });
  it('the only family: neither, empty or not', () => {
    expect(familyRemoval(0, 1)).toBe('only');
    expect(familyRemoval(5, 1)).toBe('only');
  });
  it('the count line under the name is just the count', () => {
    expect(countText(12)).toBe('12 people');
    expect(countText(1)).toBe('1 person');
    expect(countText(0)).toBe('No one added yet');
  });
});

import { describe, expect, it } from 'vitest';

import { TreeIndex } from '../graph';
import type { Person, Snapshot } from '../types';
import { namedLine } from '../who';

/** "Who you are": the words (your-families-step1.md, 5.1 and 5.2). Sample names: Parambil, Gomez. */
const P = 'par';
const G = 'gom';

function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: P, calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}

const people = (): Person[] => [
  person('paul', { calledName: 'Paul Parambil', gender: 'm', birthDate: '1934' }),
  person('joseph', { gender: 'm', fatherId: 'paul', spouseIds: ['elsa'], birthDate: '1965' }),
  person('elsa', { gender: 'f', familyId: G, spouseIds: ['joseph'], birthDate: '1968' }),
  person('tom', { gender: 'm', fatherId: 'joseph', motherId: 'elsa', birthDate: '1996' }),
  person('george', { gender: 'm', fatherId: 'paul', spouseIds: ['rosa'], birthDate: '1969' }),
  person('rosa', { gender: 'f', familyId: null, spouseIds: ['george'], birthDate: '1972' }),
  person('annie', { gender: 'f', fatherId: 'george', motherId: 'rosa', birthDate: '2000' }),
  person('maria', { gender: 'f', familyId: G, spouseIds: ['ghost'] }),
  person('ghost', { calledName: '', isPlaceholder: true, gender: 'm', spouseIds: ['maria'] }),
  person('lone', { calledName: 'Lissy', gender: 'f', familyId: null }),
  person('wed', { calledName: 'Jaya', gender: 'f', familyId: G, spouseIds: ['vinu'] }),
  person('vinu', { calledName: 'Vinu', gender: 'm', familyId: G, spouseIds: ['wed'] }),
  person('mary', { gender: 'f', familyId: G, inMemory: true }),
];

const snap = (): Snapshot => ({
  tree: { key: 'k', name: 'Parambil', createdAt: '' },
  version: 1,
  families: [
    { id: G, name: 'Gomez' },
    { id: P, name: 'Parambil' },
  ],
  people: people(),
});
const idx = () => new TreeIndex(snap());

describe('namedLine: who she is on the welcome page, at most two phrases', () => {
  it('husband or wife first, then one child', () => {
    const i = idx();
    expect(namedLine(i, i.get('rosa')!)).toBe("George's wife · Annie's mother");
    expect(namedLine(i, i.get('joseph')!)).toBe("Elsa's husband · Tom's father");
  });
  it('wife or husband only', () => {
    const i = idx();
    expect(namedLine(i, i.get('wed')!)).toBe("Vinu's wife");
  });
  it('with no husband, wife or child: a parent', () => {
    const i = idx();
    expect(namedLine(i, i.get('annie')!)).toBe("George's daughter");
    expect(namedLine(i, i.get('paul')!)).toBe("Joseph's father");
  });
  it('nobody linked (a "Name not added" husband does not count): no line', () => {
    const i = idx();
    expect(namedLine(i, i.get('lone')!)).toBeNull();
    expect(namedLine(i, i.get('maria')!)).toBeNull();
  });
});

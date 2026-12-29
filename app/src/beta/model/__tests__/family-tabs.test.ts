import { describe, expect, it } from 'vitest';

import { TreeIndex } from '../graph';
import { showTabs } from '../me';
import type { Person, Snapshot } from '../types';

/**
 * Story F (your-families-step1.md 5.5, 9 F): her two families as tabs. Sample families: Parambil
 * (the tree's family), Gomez (Elsa was born there), Chiramel (nobody's). Rosa has no family of her own.
 */
const P = 'par';
const G = 'gom';
const C = 'chi';
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: P, calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (): Snapshot => ({
  tree: { key: 'k', name: 'Parambil', createdAt: '' },
  version: 1,
  families: [
    { id: C, name: 'Chiramel' },
    { id: G, name: 'Gomez' },
    { id: P, name: 'Parambil' },
  ],
  people: [
    person('paul', { gender: 'm', birthDate: '1934' }),
    person('joseph', { gender: 'm', fatherId: 'paul', spouseIds: ['elsa'], birthDate: '1965' }),
    person('elsa', { gender: 'f', familyId: G, spouseIds: ['joseph'], birthDate: '1968' }),
    person('tom', { gender: 'm', fatherId: 'joseph', motherId: 'elsa', birthDate: '1996' }),
    person('george', { gender: 'm', fatherId: 'paul', spouseIds: ['rosa'], birthDate: '1969' }),
    person('rosa', { gender: 'f', familyId: null, spouseIds: ['george'], birthDate: '1972' }),
    person('mary', { gender: 'f', familyId: G, inMemory: true }),
  ],
});
const idx = new TreeIndex(snap());
const ids = (x: { id: string }[] | null) => x?.map((f) => f.id) ?? null;

describe('showTabs(page family, me, tree)', () => {
  it('Elsa, born a Gomez, married a Parambil: both tabs on either page, the tree\'s family first', () => {
    expect(ids(showTabs(idx, 'Parambil', 'elsa', P))).toEqual([P, G]);
    expect(ids(showTabs(idx, 'Parambil', 'elsa', G))).toEqual([P, G]);
  });
  it('another family\'s page: no tabs', () => {
    expect(showTabs(idx, 'Parambil', 'elsa', C)).toBeNull();
    expect(showTabs(idx, 'Parambil', 'elsa', null)).toBeNull();
  });
  it('one family (born in it, or married in with no family of her own): no tabs', () => {
    expect(showTabs(idx, 'Parambil', 'tom', P)).toBeNull();
    expect(showTabs(idx, 'Parambil', 'rosa', P)).toBeNull();
  });
  it('nobody chosen, someone in memory, or someone not in the tree: no tabs', () => {
    expect(showTabs(idx, 'Parambil', null, P)).toBeNull();
    expect(showTabs(idx, 'Parambil', 'mary', G)).toBeNull();
    expect(showTabs(idx, 'Parambil', 'nobody', P)).toBeNull();
  });
});

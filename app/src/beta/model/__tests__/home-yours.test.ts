import { describe, expect, it } from 'vitest';

import { TreeIndex } from '../graph';
import { homeSections, relatedNames, relatedPage } from '../me';
import type { Person, Snapshot } from '../types';

/**
 * Home, "Your families" first (owner, 29 Dec 2026): when the phone knows who she is, her own
 * families (born into, married into) are the big cards; every other family goes under one quiet
 * row "Related families". Sample families: Parambil, Gomez, Thomas, Chiramel, Mathew.
 */
const P = 'par';
const G = 'gom';
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: P, calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (more: Person[] = []): Snapshot => ({
  tree: { key: 'k', name: 'Parambil', createdAt: '' },
  version: 1,
  families: [
    { id: 'chi', name: 'Chiramel' },
    { id: G, name: 'Gomez' },
    { id: P, name: 'Parambil' },
    { id: 'tho', name: 'Thomas' },
    { id: 'mat', name: 'Mathew' },
  ],
  people: [
    person('paul', { gender: 'm', birthDate: '1934' }),
    person('joseph', { gender: 'm', fatherId: 'paul', spouseIds: ['elsa'], birthDate: '1965' }),
    person('elsa', { gender: 'f', familyId: G, spouseIds: ['joseph'], birthDate: '1968' }),
    person('tom', { gender: 'm', fatherId: 'joseph', motherId: 'elsa', birthDate: '1996' }),
    person('tess', { gender: 'f', familyId: 'tho' }),
    person('cyril', { gender: 'm', familyId: 'chi' }),
    person('cyrus', { gender: 'm', familyId: 'chi' }),
    person('mona', { gender: 'f', familyId: 'mat' }),
    person('mary', { gender: 'f', familyId: G, inMemory: true }),
    ...more,
  ],
});
const idx = (s = snap()) => new TreeIndex(s);
const names = (cards: { family: { name: string } | null }[]) => cards.map((c) => c.family?.name ?? 'No family yet');

describe('homeSections', () => {
  it('Elsa: her two families first (the tree\'s family first), every other family related, the largest first', () => {
    const h = homeSections(idx(), 'Parambil', 'elsa')!;
    expect(names(h.yours)).toEqual(['Parambil', 'Gomez']);
    expect(names(h.related)).toEqual(['Chiramel', 'Thomas', 'Mathew']);
    expect(h.yours[0].count).toBeGreaterThan(0);
  });
  it('Tom, born in one family: one family of his own', () => {
    const h = homeSections(idx(), 'Parambil', 'tom')!;
    expect(names(h.yours)).toEqual(['Parambil']);
    expect(names(h.related)).toEqual(['Gomez', 'Chiramel', 'Thomas', 'Mathew']);
  });
  it('"No family yet" goes with the related families', () => {
    const h = homeSections(idx(snap([person('loner', { familyId: null })])), 'Parambil', 'elsa')!;
    expect(names(h.related)).toEqual(['Chiramel', 'Thomas', 'Mathew', 'No family yet']);
  });
  it('nobody chosen, someone in memory, or nobody with a family of their own: null (Home lists every family)', () => {
    expect(homeSections(idx(), 'Parambil', null)).toBeNull();
    expect(homeSections(idx(), 'Parambil', 'mary')).toBeNull();
    expect(homeSections(idx(snap([person('rosa', { familyId: null })])), 'Parambil', 'rosa')).toBeNull();
  });
});

describe('relatedNames', () => {
  const card = (name: string | null) => ({ family: name ? { id: name, name } : null, count: 1 });
  it('the first two names, then "and N more"', () => {
    expect(relatedNames([card('Gomez')])).toBe('Gomez');
    expect(relatedNames([card('Gomez'), card('Thomas')])).toBe('Gomez and Thomas');
    expect(relatedNames([card('Gomez'), card('Thomas'), card('Mathew')])).toBe('Gomez, Thomas and 1 more');
  });
  it('"No family yet" is not a family: never in the names or the count, unless it is all there is', () => {
    expect(relatedNames([card('Gomez family'), card('Thomas'), card('Mathew'), card(null)])).toBe('Gomez, Thomas and 1 more');
    expect(relatedNames([card('Gomez'), card(null)])).toBe('Gomez');
    expect(relatedNames([card('Gomez'), card('Thomas'), card(null)])).toBe('Gomez and Thomas');
    expect(relatedNames([card(null)])).toBe('No family yet');
  });
});

describe('relatedPage', () => {
  const card = (name: string | null) => ({ family: name ? { id: name, name } : null, count: 1 });
  it('the families, then "No family yet" on its own, last', () => {
    const r = relatedPage({ yours: [], related: [card(null), card('Gomez'), card('Thomas')] })!;
    expect(names(r.families)).toEqual(['Gomez', 'Thomas']);
    expect(r.none?.family).toBeNull();
    expect(relatedPage({ yours: [], related: [card('Gomez')] })).toEqual({ families: [card('Gomez')], none: null });
  });
  it('nobody chosen, or nothing related: null (the page shows Home instead)', () => {
    expect(relatedPage(null)).toBeNull();
    expect(relatedPage({ yours: [card('Parambil')], related: [] })).toBeNull();
  });
});

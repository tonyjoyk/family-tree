import { afterEach, describe, expect, it } from 'vitest';

import { namedInHash, withoutPerson } from '../../ui/entry';
import { chooseMe, meKey, passMe, readMe, updateMe, writeMe } from '../../ui/me';
import { TreeIndex } from '../graph';
import { entryStep, homeFamily, landingFamily, marriedFamilyId, myFamilies, NO_ME, parseMe, type EntryInput, type Me } from '../me';
import type { Person, Snapshot } from '../types';

/**
 * "Who you are" (your-families-step1.md, story A). Sample families: Parambil (the tree's family),
 * Gomez (Elsa was born there) and Thomas (nobody has added it). Rosa was born in the Thomas family,
 * so she has no birth family in the tree yet.
 */
const P = 'par';
const G = 'gom';
const C = 'chi';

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
  person('mary', { gender: 'f', familyId: G, inMemory: true }),
  person('ghost', { calledName: '', isPlaceholder: true }),
];

const snap = (over: { people?: Person[]; families?: Snapshot['families']; name?: string } = {}): Snapshot => ({
  tree: { key: 'k', name: over.name ?? 'Parambil', createdAt: '' },
  version: 1,
  families: over.families ?? [
    { id: C, name: 'Chiramel' },
    { id: G, name: 'Gomez' },
    { id: P, name: 'Parambil' },
  ],
  people: over.people ?? people(),
});
const idx = (s: Snapshot = snap()) => new TreeIndex(s);
const names = (fams: { name: string }[]) => fams.map((f) => f.name);

describe('homeFamily', () => {
  it('is the family named like the tree, "family" or case aside', () => {
    expect(homeFamily(idx(), 'Parambil')?.id).toBe(P);
    expect(homeFamily(idx(), 'parambil family')?.id).toBe(P);
  });
  it('else the first family; none when the tree has no family', () => {
    expect(homeFamily(idx(), 'Kokkad')?.id).toBe(C);
    expect(homeFamily(idx(snap({ families: [] })), 'Parambil')).toBeNull();
  });
});

describe('myFamilies', () => {
  it('born only: one family', () => {
    const i = idx();
    expect(names(myFamilies(i, i.get('joseph')!, 'Parambil'))).toEqual(['Parambil']);
    expect(names(myFamilies(i, i.get('tom')!, 'Parambil'))).toEqual(['Parambil']);
  });
  it('married in: the family her husband was born in', () => {
    const i = idx();
    expect(marriedFamilyId(i, i.get('rosa')!)).toBe(P);
    expect(names(myFamilies(i, i.get('rosa')!, 'Parambil'))).toEqual(['Parambil']);
  });
  it('both: two families, the tree\'s home family first', () => {
    const i = idx();
    expect(names(myFamilies(i, i.get('elsa')!, 'Parambil'))).toEqual(['Parambil', 'Gomez']);
  });
  it('without the home family among hers, the family she was born in first', () => {
    const i = idx();
    expect(names(myFamilies(i, i.get('elsa')!, 'Chiramel'))).toEqual(['Gomez', 'Parambil']);
  });
  it('a man whose wife married in has one family, his own', () => {
    const i = idx();
    expect(marriedFamilyId(i, i.get('joseph')!)).toBeNull();
  });
  it('added from a family and not linked yet (joinedFamilyId) counts as the family she married into', () => {
    const list = people().map((p) => (p.id === 'rosa' ? { ...p, spouseIds: [], joinedFamilyId: C } : p.id === 'george' ? { ...p, spouseIds: [] } : p));
    const i = idx(snap({ people: list }));
    expect(names(myFamilies(i, i.get('rosa')!, 'Parambil'))).toEqual(['Chiramel']);
  });
  it('a family removed is left out', () => {
    const i = idx(snap({ families: [{ id: P, name: 'Parambil' }] }));
    expect(names(myFamilies(i, i.get('elsa')!, 'Parambil'))).toEqual(['Parambil']);
  });
  it('none: no family at all', () => {
    const list = people().map((p) => (p.id === 'rosa' ? { ...p, spouseIds: [] } : p));
    const i = idx(snap({ people: list }));
    expect(myFamilies(i, i.get('rosa')!, 'Parambil')).toEqual([]);
  });
});

describe('landingFamily', () => {
  it('last while it is still one of hers, else her first family, else the home family', () => {
    const i = idx();
    expect(landingFamily(i, 'Parambil', { id: 'elsa', asked: true, last: G })).toBe(G);
    expect(landingFamily(i, 'Parambil', { id: 'elsa', asked: true, last: C })).toBe(P);
    expect(landingFamily(i, 'Chiramel', { id: 'elsa', asked: true, last: null })).toBe(G);
    const lone = idx(snap({ people: people().map((p) => (p.id === 'rosa' ? { ...p, spouseIds: [] } : p)) }));
    expect(landingFamily(lone, 'Parambil', { id: 'rosa', asked: true, last: null })).toBe(P);
    expect(landingFamily(idx(snap({ families: [] })), 'Parambil', { id: 'rosa', asked: true, last: null })).toBeNull();
  });
});

describe('entryStep: every row of the routing table (section 4)', () => {
  const step = (input: Partial<EntryInput>, s: Snapshot = snap()) => entryStep(idx(s), s.tree.name, { path: 'home', named: null, me: null, newToPhone: false, ...input });
  const elsa: Me = { id: 'elsa', asked: true, last: null };

  it('1: a link to an inner page opens that page: no welcome, no question', () => {
    expect(step({ path: 'inner', newToPhone: true }).step).toEqual({ kind: 'page' });
    expect(step({ path: 'inner', named: 'rosa' }).step).toEqual({ kind: 'page' });
  });
  it('2: she is known: her family page (last, else her first); a name on the link is ignored', () => {
    expect(step({ me: elsa }).step).toEqual({ kind: 'family', familyId: P });
    expect(step({ me: { ...elsa, last: G } }).step).toEqual({ kind: 'family', familyId: G });
    expect(step({ me: elsa, named: 'rosa', newToPhone: true }).step).toEqual({ kind: 'family', familyId: P });
  });
  it('3: not known, a named link: the welcome "For Rosa", asked or not', () => {
    expect(step({ named: 'rosa', newToPhone: true }).step).toEqual({ kind: 'welcome', named: 'rosa' });
    expect(step({ named: 'rosa', me: { ...NO_ME, asked: true } }).step).toEqual({ kind: 'welcome', named: 'rosa' });
  });
  it('3: a name that is unknown, of a person in memory or of a "Name not added" parent counts as no name', () => {
    expect(step({ named: 'nobody', newToPhone: true }).step).toEqual({ kind: 'welcome', named: null });
    expect(step({ named: 'mary', newToPhone: true }).step).toEqual({ kind: 'welcome', named: null });
    expect(step({ named: 'ghost' }).step).toEqual({ kind: 'who' });
  });
  it('4: not known, no name, new to this phone: the plain welcome', () => {
    expect(step({ newToPhone: true }).step).toEqual({ kind: 'welcome', named: null });
  });
  it('5: not known, not asked, the tree already on this phone: "Which one is you?", with no welcome', () => {
    expect(step({}).step).toEqual({ kind: 'who' });
    expect(step({ me: { ...NO_ME } }).step).toEqual({ kind: 'who' });
    // A phone that kept an entry for the tree had it before, whatever the cache says.
    expect(step({ me: { ...NO_ME }, newToPhone: true }).step).toEqual({ kind: 'who' });
  });
  it('5: nobody to choose yet (an empty tree): the home family page, still not asked', () => {
    const empty = snap({ people: [] });
    expect(step({}, empty)).toEqual({ step: { kind: 'family', familyId: P }, me: null });
  });
  it('6: not known, asked: the home family page; with no family, Home stays', () => {
    expect(step({ me: { ...NO_ME, asked: true } }).step).toEqual({ kind: 'family', familyId: P });
    expect(step({ me: { ...NO_ME, asked: true } }, snap({ families: [] })).step).toEqual({ kind: 'family', familyId: null });
  });
  it('7: she is no longer in the tree (or in memory now): who she is is cleared and rule 5 applies', () => {
    const gone = step({ me: { id: 'nobody', asked: true, last: P } });
    expect(gone).toEqual({ step: { kind: 'who' }, me: NO_ME });
    expect(step({ me: { id: 'mary', asked: true, last: null } }).step).toEqual({ kind: 'who' });
    expect(step({ path: 'inner', me: { id: 'nobody', asked: true, last: null } }).me).toEqual(NO_ME);
  });
  it('8: a new phone keeps nothing, so rules 3 and 4 apply again', () => {
    expect(step({ newToPhone: true, named: 'elsa' }).step).toEqual({ kind: 'welcome', named: 'elsa' });
  });
});

describe('the link for one person (#p=)', () => {
  it('reads the id after #p=, alone or with other parts', () => {
    expect(namedInHash('#p=elsa')).toBe('elsa');
    expect(namedInHash('#x=1&p=a%20b')).toBe('a b');
    expect(namedInHash('#p=')).toBeNull();
    expect(namedInHash('')).toBeNull();
    expect(namedInHash('#p=%E0%A4')).toBeNull();
  });
  it('the address loses only the p= part', () => {
    expect(withoutPerson('/t/k', '', '#p=elsa')).toBe('/t/k');
    expect(withoutPerson('/t/k', '?textScale=2', '#x=1&p=elsa')).toBe('/t/k?textScale=2#x=1');
  });
});

describe('me on the phone', () => {
  const real = (globalThis as { localStorage?: unknown }).localStorage;
  afterEach(() => {
    (globalThis as { localStorage?: unknown }).localStorage = real;
  });

  it('is kept per tree under veedu.me.<tree key>', () => {
    const data = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => data.set(k, v), removeItem: (k: string) => data.delete(k) };
    expect(readMe('t1')).toBeNull();
    chooseMe('t1', 'elsa');
    expect(JSON.parse(data.get(meKey('t1'))!)).toEqual({ id: 'elsa', asked: true, last: null });
    expect(readMe('t2')).toBeNull();
    updateMe('t1', { last: G });
    expect(readMe('t1')).toEqual({ id: 'elsa', asked: true, last: G });
    passMe('t1');
    expect(readMe('t1')).toEqual({ id: null, asked: true, last: null });
  });

  it('with storage off (private browsing), it is kept for the visit only', () => {
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: () => {
        throw new Error('off');
      },
      setItem: () => {
        throw new Error('off');
      },
      removeItem: () => {
        throw new Error('off');
      },
    };
    expect(readMe('off')).toBeNull();
    writeMe('off', { id: 'rosa', asked: true, last: null });
    expect(readMe('off')).toEqual({ id: 'rosa', asked: true, last: null });
  });

  it('a broken or odd entry reads as nothing, or as its good parts', () => {
    expect(parseMe('{')).toBeNull();
    expect(parseMe('null')).toBeNull();
    expect(parseMe('{"id":5,"asked":"yes","last":""}')).toEqual({ id: null, asked: false, last: null });
  });
});

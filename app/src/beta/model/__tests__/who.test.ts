import { describe, expect, it } from 'vitest';

import { TreeIndex } from '../graph';
import type { Person, Snapshot } from '../types';
import { namedLine, whoList, whoSearch } from '../who';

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

describe('whoList: "Which one is you?" before typing', () => {
  const today = new Date('2026-12-29T12:00:00');
  const groups = () => whoList(idx(), 'Parambil', today);
  const view = () => groups().map((g) => [g.title, g.rows.map((r) => r.person.calledName)]);

  it('one group per family, the tree\'s home family first; no family last', () => {
    expect(view().map(([t]) => t)).toEqual(['Parambil family', 'Gomez family', 'No family yet']);
  });
  it('inside a family, as on its family page; a married-in wife once, under the family she married into', () => {
    expect(view()[0]).toEqual(['Parambil family', ['Paul Parambil', 'Joseph', 'Elsa', 'Tom', 'George', 'Rosa', 'Annie']]);
    expect(view()[1][1]).not.toContain('Elsa');
  });
  it('people in memory and "Name not added" parents are not listed; each person once', () => {
    const all = groups().flatMap((g) => g.rows.map((r) => r.person.id));
    expect(all).not.toContain('mary');
    expect(all).not.toContain('ghost');
    expect(new Set(all).size).toBe(all.length);
    expect(all.sort()).toEqual(['annie', 'elsa', 'george', 'joseph', 'lone', 'maria', 'paul', 'rosa', 'tom', 'vinu', 'wed']);
  });
  it('the second line names the parent or partner in full', () => {
    const rows = Object.fromEntries(groups().flatMap((g) => g.rows.map((r) => [r.person.id, r.line.replace(/\u00a0/g, ' ')])));
    expect(rows.elsa).toBe("Joseph's wife · age 58");
    expect(rows.joseph).toBe("Paul Parambil's son · age 61");
    expect(rows.paul).toBe('Age 92');
    expect(rows.rosa).toBe("George's wife · age 54");
    expect(rows.lone).toBe('No family yet');
  });
  it('a man who married in with no family of his own is listed under his wife\'s family, as on its page', () => {
    const extra = [person('sunny', { gender: 'm', familyId: null, spouseIds: ['liz'], birthDate: '1960' }), person('liz', { gender: 'f', fatherId: 'paul', spouseIds: ['sunny'], birthDate: '1962' })];
    const i = new TreeIndex({ ...snap(), people: [...people(), ...extra] });
    const g = whoList(i, 'Parambil', today);
    expect(g.find((x) => x.title === 'Parambil family')!.rows.map((r) => r.person.id)).toContain('sunny');
    expect(g.find((x) => x.title === 'No family yet')!.rows.map((r) => r.person.id)).not.toContain('sunny');
  });
  it('a widow whose husband is not in the tree is listed under her children\'s family', () => {
    const extra = [person('lucy', { gender: 'f', familyId: G, birthDate: '1950' }), person('jojo', { gender: 'm', motherId: 'lucy', birthDate: '1975' })];
    const i = new TreeIndex({ ...snap(), people: [...people(), ...extra] });
    const g = whoList(i, 'Parambil', today);
    expect(g[0].rows.map((r) => r.person.id)).toContain('lucy');
    expect(g[1].rows.map((r) => r.person.id)).not.toContain('lucy');
  });
  it('a tree whose home family is not the first family still starts with it', () => {
    expect(whoList(idx(), 'Gomez', today)[0].title).toBe('Gomez family');
  });
});

describe('whoSearch: typing on "Which one is you?"', () => {
  const groups = () => whoList(idx(), 'Parambil', new Date('2026-12-29T12:00:00'));
  const names = (q: string) => whoSearch(groups(), q).map((r) => r.person.calledName);
  it('the start of a name first, then inside a name, then close spellings', () => {
    expect(names('El')).toEqual(['Elsa']);
    expect(names('Parambil')).toEqual(['Paul Parambil']);
    expect(names('Elza')).toEqual(['Elsa']);
    expect(names('a')).toEqual(names('a').filter((n) => n !== 'Mary'));
  });
  it('nothing typed, nothing found', () => {
    expect(names('  ')).toEqual([]);
    expect(names('Maria Thomas')).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';

import { memberInfo, threadView, isMember, type PageMember } from '../familyPage';
import { TreeIndex } from '../graph';
import { familyCardInfo, firstName, parentLine, searchLine, spouseLine } from '../labels';
import type { Person, Snapshot } from '../types';

/**
 * Relation labels (Tony, 28 Dec 2026, final): on the family page a child row says "Son" or "Daughter"
 * (the parent is in view); a husband or wife says "Joji's wife" (first name). Elsewhere the parent keeps
 * the whole name ("Antony Ittoop's son"), never a first name alone. Screen readers keep the full relation.
 */
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const tree = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families: [{ id: 'kok', name: 'Kokkad' }], people });
const people = () => [
  person('antony', { calledName: 'Antony Ittoop', gender: 'm', birthDate: '1948', spouseIds: ['memma'] }),
  person('memma', { calledName: 'Memma Antony', gender: 'f', familyId: null, birthDate: '1950', spouseIds: ['antony'] }),
  person('joji', { calledName: 'Joji Antony', gender: 'm', birthDate: '1975', fatherId: 'antony', motherId: 'memma', spouseIds: ['lissy'] }),
  person('lissy', { calledName: 'Lissy', gender: 'f', familyId: null, birthDate: '1978', spouseIds: ['joji'] }),
  person('tony', { calledName: 'Tony Joji', gender: 'm', birthDate: '2001', fatherId: 'joji', motherId: 'lissy' }),
];
const nb = (s: string) => s.replace(/\u00a0/g, ' ');
const today = new Date(2026, 11, 28);

describe('firstName (husband or wife only)', () => {
  it('the first word; a one-word name as it is; the whole name when another shares the first word', () => {
    const index = new TreeIndex(tree(people()));
    expect(firstName(index, index.get('joji')!)).toBe('Joji');
    expect(firstName(index, index.get('lissy')!)).toBe('Lissy');
    const i2 = new TreeIndex(tree([...people(), person('joji2', { calledName: 'Joji Varkey', gender: 'm' })]));
    expect(firstName(i2, i2.get('joji')!)).toBe('Joji Antony');
  });
});

describe('relation phrases', () => {
  const index = new TreeIndex(tree(people()));
  it('a husband or wife by first name; a father or mother always in full', () => {
    expect(spouseLine(index, index.get('lissy')!)).toBe("Joji's wife");
    expect(spouseLine(index, index.get('memma')!)).toBe("Antony's wife");
    expect(parentLine(index, index.get('joji')!)).toBe("Antony Ittoop's son");
    // Search: no parent on screen, so the whole name.
    expect(searchLine(index, index.get('tony')!)).toBe("Joji Antony's son · Kokkad family");
  });

  it('family page: "Son · age 51" on the row; the screen-reader label keeps "Antony Ittoop\'s son"', () => {
    const rows = threadView(index, 'kok')[0].rows;
    const m = rows.find((r) => isMember(r.row) && r.row.person.id === 'joji')!.row as PageMember;
    expect(nb(memberInfo(index, m, 'kok', today, { short: true }).text)).toBe('Son · age 51');
    expect(nb(memberInfo(index, m, 'kok', today).text)).toBe("Antony Ittoop's son · age 51");
    const w = rows.find((r) => isMember(r.row) && r.row.person.id === 'lissy')!.row as PageMember;
    expect(nb(memberInfo(index, w, 'kok', today, { short: true }).text)).toBe("Joji's wife · age 48");
    expect(familyCardInfo(index, index.get('tony')!, 'kok', today, undefined, { short: true }).relation).toBe(true);
  });
});

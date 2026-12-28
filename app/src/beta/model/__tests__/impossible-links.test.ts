import { describe, expect, it } from 'vitest';

import { linkExisting, linkRefusal } from '../edits';
import { TreeIndex } from '../graph';
import { cantLink, findRows, suggestRelatives } from '../suggest';
import type { Person, Snapshot } from '../types';

/**
 * Impossible links, on the phone (QA of a real tree, 28 Dec 2026; server rule 8): a wife offered and
 * linked as her husband's mother or daughter, a sister as her brother's wife, and a brother's wife
 * suggested as a mother. Sample names (UX-COPY.md "Sample names").
 */

const today = new Date('2026-12-28T12:00:00');
const FAMILIES = [
  { id: 'par', name: 'Parambil' },
  { id: 'gom', name: 'Gomez' },
];
function person(id: string, calledName: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'par', calledName, inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Parambil', createdAt: '' }, version: 1, families: FAMILIES, people });

/**
 * Paul Parambil's children Joseph Parambil and Rosa. Joseph's wife is Mary Joseph (a Gomez); their
 * son Ben has a wife, Lucy Ben (a Gomez). Annie is Joseph's daughter whose mother is not added yet.
 */
const family = () =>
  snap([
    person('paul', 'Paul Parambil', { gender: 'm', birthDate: '1930' }),
    person('joseph', 'Joseph Parambil', { gender: 'm', birthDate: '1955', fatherId: 'paul', spouseIds: ['mary'] }),
    person('rosa', 'Rosa', { gender: 'f', birthDate: '1958', fatherId: 'paul' }),
    person('mary', 'Mary Joseph', { gender: 'f', familyId: 'gom', birthDate: '1957', spouseIds: ['joseph'] }),
    person('ben', 'Ben', { gender: 'm', birthDate: '1980', fatherId: 'joseph', motherId: 'ph', spouseIds: ['lucy'] }),
    person('lucy', 'Lucy Ben', { gender: 'f', familyId: 'gom', birthDate: '1982', spouseIds: ['ben'] }),
    person('ph', '', { gender: 'f', isPlaceholder: true }),
    person('annie', 'Annie', { gender: 'f', birthDate: '1984', fatherId: 'joseph', motherId: 'ph' }),
  ]);

describe('A: a husband or wife is never linked as a father, mother, son or daughter', () => {
  it("his wife as his mother: refused, nothing changes (the find screen's repro)", () => {
    const r = linkExisting(family(), 'mary', 'joseph', 'mother');
    expect(r).toEqual({ edits: [], refused: 'spouse' });
  });
  it('his wife as his daughter: refused', () => {
    expect(linkExisting(family(), 'mary', 'joseph', 'daughter').refused).toBe('spouse');
  });
  it('her husband as her father or son: refused', () => {
    expect(linkExisting(family(), 'joseph', 'mary', 'father').refused).toBe('spouse');
    expect(linkExisting(family(), 'joseph', 'mary', 'son').refused).toBe('spouse');
  });
  it("a brother's wife as the mother they would share (a \"Name not added\" mother): refused", () => {
    expect(linkExisting(family(), 'lucy', 'annie', 'mother').refused).toBe('spouse');
  });
  it('his wife as his sister: refused', () => {
    expect(linkExisting(family(), 'mary', 'joseph', 'sister').refused).toBe('spouse');
  });
  it('the find screen says why, in the usual words', () => {
    const s = family();
    const index = new TreeIndex(s);
    const why = cantLink(s, index, index.get('joseph')!, index.get('mary')!, 'parent');
    expect(why).toEqual({
      kind: 'spouse',
      line: "Joseph Parambil's wife · can't be linked",
      title: "Mary Joseph can't be Joseph Parambil's mother",
      sentence: "Mary Joseph is Joseph Parambil's wife.",
    });
    const viaBrother = cantLink(s, index, index.get('annie')!, index.get('lucy')!, 'mother');
    expect(viaBrother?.sentence).toBe("Lucy Ben is Ben's wife.");
  });
  it('typed on the find screen, she is listed as "can\'t be linked", never as a choice', () => {
    const s = family();
    const index = new TreeIndex(s);
    const rows = findRows(s, index, 'joseph', 'parent', 'Mary', today, []);
    expect(rows.map((r) => [r.person.id, r.cant?.kind ?? null])).toEqual([['mary', 'spouse']]);
  });
  it('an ordinary mother still links', () => {
    expect(linkExisting(family(), 'mary', 'ben', 'mother').refused).toBeNull();
  });
});

describe('A: a brother or sister is never linked as husband or wife', () => {
  it('his sister as his wife: refused', () => {
    expect(linkExisting(family(), 'rosa', 'joseph', 'wife')).toEqual({ edits: [], refused: 'sibling' });
    expect(linkRefusal(new TreeIndex(family()), 'joseph', 'rosa', 'husband')).toBe('sibling');
  });
  it('the find screen says why', () => {
    const s = family();
    const index = new TreeIndex(s);
    const why = cantLink(s, index, index.get('joseph')!, index.get('rosa')!, 'wife');
    expect(why).toMatchObject({ kind: 'sibling', title: "Rosa can't be Joseph Parambil's wife", sentence: "Rosa is Joseph Parambil's sister." });
  });
  it('through a "Name not added" mother too', () => {
    expect(linkExisting(family(), 'annie', 'ben', 'wife').refused).toBe('sibling');
  });
});

describe("C: a brother's or sister's husband or wife is never suggested as a father or mother", () => {
  it("Annie's mother: her father's wife is suggested, her brother's wife is not", () => {
    const s = family();
    const ids = suggestRelatives(s, new TreeIndex(s), 'annie', 'mother', today).map((x) => x.person.id);
    expect(ids).toContain('mary');
    expect(ids).not.toContain('lucy');
  });
  it('typing her name still finds her, as a choice (only the guesses leave her out)', () => {
    const s = family();
    s.people = s.people.filter((p) => p.id !== 'annie');
    s.people.push(person('tom', 'Tom', { gender: 'm', birthDate: '1985', fatherId: 'joseph' }));
    const index = new TreeIndex(s);
    expect(suggestRelatives(s, index, 'tom', 'mother', today).map((x) => x.person.id)).not.toContain('lucy');
    expect(findRows(s, index, 'tom', 'mother', 'Lucy', today, []).map((r) => [r.person.id, r.cant])).toEqual([['lucy', null]]);
  });
});

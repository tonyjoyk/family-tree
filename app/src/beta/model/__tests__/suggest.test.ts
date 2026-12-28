import { describe, expect, it } from 'vitest';

import { TreeIndex } from '../graph';
import { foldName, matchName, sameNameSpelling } from '../names';
import { cantLink, findRows, lineageWord, nobodyToFind, relationFor, relationWord, suggestRelatives, type FindTarget } from '../suggest';
import type { Person, Snapshot } from '../types';

/** Search first: suggestions, reasons, close spellings (search-first-add-relative.md section 4). Sample names only. */

const today = new Date('2026-12-26T12:00:00');
const FAMILIES = [
  { id: 'kok', name: 'Kokkad' },
  { id: 'che', name: 'Chempakamattom' },
  { id: 'put', name: 'Puthenpurakkal' },
];
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families: FAMILIES, people });

/**
 * The sample family: Ouseph and Mariakutty with Baby and Joy; Joy and Mini with Tony. In the
 * Kokkad family but linked to no one: Jojy, Thomas, Lissy, Annie, Tina. Appachan in memory.
 */
const sample = () =>
  snap([
    person('ouseph', { gender: 'm', birthDate: '1938', spouseIds: ['mariakutty'] }),
    person('mariakutty', { gender: 'f', familyId: 'che', birthDate: '1940', spouseIds: ['ouseph'] }),
    person('baby', { gender: 'm', birthDate: '1958', fatherId: 'ouseph', motherId: 'mariakutty', spouseIds: ['molly'] }),
    person('molly', { gender: 'f', familyId: 'put', birthDate: '1960', spouseIds: ['baby'] }),
    person('kuttan', { gender: 'm', birthDate: '1985', fatherId: 'baby', motherId: 'molly' }),
    person('joy', { gender: 'm', birthDate: '1964', fatherId: 'ouseph', motherId: 'mariakutty', spouseIds: ['mini'] }),
    person('mini', { gender: 'f', familyId: 'che', birthDate: '1966', spouseIds: ['joy'] }),
    person('tony', { gender: 'm', birthDate: '1990', fatherId: 'joy', motherId: 'mini' }),
    person('jojy', { gender: 'm', birthDate: '1966' }),
    person('thomas', { gender: 'm', birthDate: '1967', fatherId: 'tonyph' }),
    person('tonyph', { gender: 'm', isPlaceholder: true, calledName: '' }),
    person('lissy', { gender: 'f', birthDate: '1960', fatherId: 'lissyph' }),
    person('lissyph', { gender: 'm', isPlaceholder: true, calledName: '' }),
    person('annie', { gender: 'f' }),
    person('tina', { gender: 'f', birthDate: '1993' }),
    person('appachan', { gender: 'm', birthDate: '1905', inMemory: true }),
  ]);

const suggest = (s: Snapshot, anchor: string, find: FindTarget) => suggestRelatives(s, new TreeIndex(s), anchor, find, today).map((x) => `${x.person.id}: ${x.line}`);

describe('close spellings (B-req 15)', () => {
  it('folds the ways elders spell one name', () => {
    expect(foldName('Jojy')).toBe(foldName('Joji'));
    expect(foldName('Lissy')).toBe(foldName('Lisy'));
    expect(foldName('Thomas')).toBe(foldName('Tomas'));
    expect(foldName('Ouseph')).toBe('ousef');
    expect(foldName('Chempaka\u00ADmattom')).toBe(foldName('Chempakamatom'));
  });
  it('matches from the start, inside, or one letter away', () => {
    expect(matchName('Joji', 'Jojy')).toBe('start');
    expect(matchName('tho', 'Thomas')).toBe('start');
    expect(matchName('kutty', 'Mariakutty')).toBe('contains');
    expect(matchName('Ousep', 'Ouseph')).toBe('close');
    expect(matchName('Jojo', 'Jojy')).toBe('close');
    expect(matchName('Jo', 'Mariakutty')).toBeNull();
    expect(matchName('xyz', 'Joy')).toBeNull();
    expect(sameNameSpelling('Joji', 'Jojy')).toBe(true);
    expect(sameNameSpelling('Jo', 'Ji')).toBe(false);
  });
});

describe('names in any script (code review M2)', () => {
  it('a Malayalam called name is found from its first letters, whole, or one letter off', () => {
    expect(matchName('ജോ', 'ജോയ്')).toBe('start');
    expect(matchName('ജോയ്', 'ജോയ്')).toBe('start');
    expect(matchName('കുട്ടി', 'മറിയക്കുട്ടി')).toBe('contains');
    expect(foldName('ജോയ്')).not.toBe('');
  });
  it('a Malayalam full name is found by any of its words, or typed in full', () => {
    expect(matchName('കൊക്കാ', 'ജോയ് കൊക്കാട്')).toBe('start');
    expect(matchName('ജോയ് കൊക്കാട്', 'ജോയ് കൊക്കാട്')).toBe('start');
  });
  it('diacritics and other Latin letters read as the plain letter, both ways', () => {
    expect(matchName('Jose', 'José')).toBe('start');
    expect(matchName('José', 'Jose Kokkad')).toBe('start');
    expect(matchName('Ouséph', 'Ouseph')).toBe('start');
    expect(foldName('Thomás')).toBe(foldName('Tomas'));
  });
  it('anything else falls back to a plain match on the called and full name', () => {
    expect(matchName('2', 'Kuttan 2')).toBe('start');
    expect(matchName('n2', 'Kuttan2')).toBe('contains');
    expect(matchName('jose k', 'Jose Kokkad')).toBe('start');
  });
  it('the find screen lists them', () => {
    const s = snap([person('joy', { gender: 'm' }), person('ml', { calledName: 'ജോയ്', legalName: 'ജോയ് കൊക്കാട്', gender: 'm' }), person('jose', { calledName: 'José', gender: 'm' })]);
    const idx = new TreeIndex(s);
    const ids = (q: string) => findRows(s, idx, 'joy', 'sibling', q, today, []).map((r) => r.person.id);
    expect(ids('ജോ')).toEqual(['ml']);
    expect(ids('കൊക്കാട്')).toEqual(['ml']);
    expect(ids('jose')).toEqual(['jose']);
  });
});

describe('suggestions: ten scripted cases on the sample tree', () => {
  it('1 Joy\'s brother or sister: Jojy first, "not linked yet"; then close ages; Tina, 29 years younger, is left out', () => {
    expect(suggest(sample(), 'joy', 'sibling')).toEqual(['jojy: Kokkad family · not linked yet', 'annie: Kokkad family · not linked yet', 'thomas: Kokkad family · age\u00A059']);
  });
  it('2 Joy\'s brother: men only', () => {
    expect(suggest(sample(), 'joy', 'brother')).toEqual(['jojy: Kokkad family · not linked yet', 'thomas: Kokkad family · age\u00A059']);
  });
  it('3 Joy\'s son or daughter: Tina, born in the family, not linked yet; never his father or brothers', () => {
    const s = suggest(sample(), 'joy', 'child');
    expect(s[0]).toBe('tina: Kokkad family · not linked yet');
    expect(s.join()).not.toMatch(/ouseph|baby|jojy/);
  });
  it('4 Mini\'s son or daughter: from her page, her husband\'s family', () => {
    expect(suggest(sample(), 'mini', 'child')[0]).toBe('tina: Kokkad family · not linked yet');
  });
  it('5 a child of the wife with the father\'s place open: "Mini\'s son" stands alone', () => {
    const s = snap([...sample().people.filter((p) => p.id !== 'tony'), person('tony', { gender: 'm', birthDate: '1990', motherId: 'mini' })]);
    expect(suggest(s, 'joy', 'child')[0]).toBe("tony: Mini's son");
  });
  it('6 Joy\'s wife: the mother of his child, when she is not linked to him', () => {
    const s = snap(sample().people.map((p) => (p.id === 'joy' || p.id === 'mini' ? { ...p, spouseIds: [] } : p)));
    expect(suggest(s, 'joy', 'wife')).toEqual(["mini: Tony's mother"]);
  });
  it('7 a father: the mother\'s husband first', () => {
    const s = snap([...sample().people, person('annu', { gender: 'f', birthDate: '1970', motherId: 'mariakutty' })]);
    expect(suggest(s, 'annu', 'parent')[0]).toBe("ouseph: Mariakutty's husband");
  });
  it('8 a mother: the father\'s wife, only while the mother\'s place is open', () => {
    const s = snap([...sample().people, person('annu', { gender: 'f', birthDate: '1970', fatherId: 'ouseph' })]);
    expect(suggest(s, 'annu', 'mother')[0]).toBe("mariakutty: Ouseph's wife");
    expect(suggest(sample(), 'joy', 'mother')).not.toContain("mariakutty: Ouseph's wife");
  });
  it('9 the father of someone who shares the mother: "Joy and Baby\'s father"', () => {
    const s = snap([
      ...sample().people.map((p) => (p.id === 'ouseph' ? { ...p, spouseIds: [] } : p.id === 'mariakutty' ? { ...p, spouseIds: [] } : p)),
      person('saji', { gender: 'm', birthDate: '1972', motherId: 'mariakutty' }),
    ]);
    expect(suggest(s, 'saji', 'father')[0]).toBe("ouseph: Baby and Joy's father");
  });
  it('10 Ouseph\'s father or mother: a man born in the family, old enough; no age shown in memory', () => {
    expect(suggest(sample(), 'ouseph', 'parent')).toEqual(['appachan: Kokkad family']);
  });
  it('at most three, and never the person, a placeholder, a spouse, an ancestor or descendant', () => {
    const all = (['parent', 'father', 'mother', 'wife', 'husband', 'child', 'son', 'daughter', 'sibling', 'brother', 'sister'] as FindTarget[]).flatMap((f) =>
      suggestRelatives(sample(), new TreeIndex(sample()), 'joy', f, today).map((x) => x.person.id),
    );
    for (const f of ['parent', 'child', 'sibling'] as FindTarget[]) expect(suggestRelatives(sample(), new TreeIndex(sample()), 'joy', f, today).length).toBeLessThanOrEqual(3);
    expect(all).not.toContain('joy');
    expect(all).not.toContain('tonyph');
    expect(all).not.toContain('tony');
    expect(all).not.toContain('ouseph');
  });
  it('no guess beats a bad guess: an empty tree suggests nobody and skips the find screen', () => {
    const s = snap([person('joy', { gender: 'm' })]);
    expect(suggest(s, 'joy', 'sibling')).toEqual([]);
    expect(nobodyToFind(new TreeIndex(s), 'joy')).toBe(true);
    expect(nobodyToFind(new TreeIndex(sample()), 'joy')).toBe(false);
  });
});

describe('typing searches the whole tree', () => {
  const rows = (anchor: string, find: FindTarget, q: string, s = sample()) => {
    const idx = new TreeIndex(s);
    return findRows(s, idx, anchor, find, q, today, suggestRelatives(s, idx, anchor, find, today)).map((r) => `${r.person.id}: ${r.line}${r.cant ? ' (x)' : ''}`);
  };
  it('a close spelling is listed: "Joji" finds Jojy', () => {
    expect(rows('joy', 'sibling', 'Joji')[0]).toBe('jojy: Kokkad family · not linked yet');
  });
  it('people who can be linked come first; a grandson is listed lower with the reason', () => {
    const s = snap([...sample().people, person('thomas2', { calledName: 'Thomas', gender: 'm', birthDate: '2015', fatherId: 'tony' })]);
    const r = rows('joy', 'sibling', 'tho', s);
    expect(r[0]).toBe('thomas: Kokkad family · age\u00A059');
    expect(r).toContain("thomas2: Joy's grandson · can't be linked (x)");
    const firstCant = r.findIndex((x) => x.endsWith('(x)'));
    expect(r.slice(firstCant).every((x) => x.endsWith('(x)'))).toBe(true);
  });
  it('someone already that relative says so', () => {
    expect(rows('joy', 'sibling', 'Baby')).toEqual(["baby: Already Joy's brother (x)"]);
  });
  it('a woman for a father\'s place, chosen in words, can\'t be linked', () => {
    expect(rows('jojy', 'father', 'Lissy')[0]).toBe("lissy: Added as a woman · can't be linked (x)");
  });
  it('a family name finds the family, and those who married into it, as Search does; the anchor is never listed', () => {
    const r = rows('joy', 'sibling', 'Chempakamattom');
    expect(r.map((x) => x.split(':')[0]).sort()).toEqual(['mariakutty', 'mini', 'ouseph']);
  });
  it('two people with one name are told apart by the second line', () => {
    const s = snap([...sample().people, person('jojy2', { calledName: 'Jojy', gender: 'm', familyId: 'che' })]);
    const r = rows('joy', 'sibling', 'Jojy', s);
    expect(new Set(r.map((x) => x.split(': ')[1])).size).toBe(r.length);
  });
});

describe('ancestors and descendants (UX audit M1, code review minor 8)', () => {
  const rows = (anchor: string, find: FindTarget, q: string, s = sample()) => {
    const idx = new TreeIndex(s);
    return findRows(s, idx, anchor, find, q, today, suggestRelatives(s, idx, anchor, find, today)).map((r) => `${r.person.id}: ${r.line}${r.cant ? ' (x)' : ''}`);
  };
  it('a grandmother is never guessed as a mother: Tony\'s mother with Mini already added', () => {
    const s = suggest(sample(), 'tony', 'mother');
    expect(s.join()).not.toMatch(/mariakutty/);
    expect(s).toEqual(["molly: Baby's wife"]);
  });
  it('no ancestor or descendant is guessed for any place', () => {
    const kin = ['ouseph', 'mariakutty', 'joy', 'mini', 'baby', 'kuttan'];
    for (const f of ['parent', 'father', 'mother', 'wife', 'husband', 'child', 'son', 'daughter', 'sibling', 'brother', 'sister'] as FindTarget[]) {
      const ids = suggestRelatives(sample(), new TreeIndex(sample()), 'tony', f, today).map((x) => x.person.id);
      for (const k of ['ouseph', 'mariakutty', 'joy', 'mini']) expect(ids, f).not.toContain(k);
      const down = suggestRelatives(sample(), new TreeIndex(sample()), 'ouseph', f, today).map((x) => x.person.id);
      for (const k of ['baby', 'joy', 'kuttan', 'tony']) expect(down, f).not.toContain(k);
    }
    void kin;
  });
  it('found by typing, the second line says the tie first, and the link stays possible where it is no loop', () => {
    expect(rows('tony', 'mother', 'Mari')).toEqual(["mariakutty: Tony's grandmother"]);
    expect(rows('ouseph', 'child', 'Kuttan')).toEqual(["kuttan: Ouseph's grandson"]);
  });
  it('an ancestor or descendant is never a husband or wife: refused with the reason', () => {
    expect(rows('tony', 'wife', 'Mari')).toEqual(["mariakutty: Tony's grandmother · can't be linked (x)"]);
    expect(rows('mariakutty', 'husband', 'Tony')).toEqual(["tony: Mariakutty's grandson · can't be linked (x)"]);
    const idx = new TreeIndex(sample());
    const c = cantLink(sample(), idx, idx.get('tony')!, idx.get('mariakutty')!, 'wife')!;
    expect([c.title, c.sentence]).toEqual(["Mariakutty can't be Tony's wife", 'Mariakutty is Tony\'s grandmother.']);
  });
});

describe('a not-linked person is guessed only when the age fits (UX audit m3)', () => {
  it('a father or mother: ranked, not filtered (Tony, 28 Dec 2026): an age that fits first, then unknown ages', () => {
    const s = snap([...sample().people, person('saji', { gender: 'm' })]);
    expect(suggest(s, 'ouseph', 'parent')).toEqual(['appachan: Kokkad family', 'saji: Kokkad family']);
  });
  it('the patriarch\'s father or mother: never his sons\' wives; an unknown age may be; a known younger one may not (Tony, 28 Dec 2026)', () => {
    const s = snap([
      person('antony', { calledName: 'Antony Ittoop', gender: 'm', birthDate: '1948' }),
      person('joy', { gender: 'm', birthDate: '1972', fatherId: 'antony', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] }),
      person('jojy', { gender: 'm', birthDate: '1975', fatherId: 'antony', spouseIds: ['jaya'] }),
      person('jaya', { calledName: 'Jaya Jojy', gender: 'f', familyId: 'put', spouseIds: ['jojy'] }),
      person('mathai', { gender: 'm', spouseIds: ['eliamma'] }),
      person('eliamma', { gender: 'f', familyId: 'che', birthDate: '1923', spouseIds: ['mathai'] }),
      person('kuttan', { gender: 'm', spouseIds: ['annamma'] }),
      person('annamma', { gender: 'f', familyId: 'put', spouseIds: ['kuttan'] }),
      person('baby', { gender: 'm', birthDate: '1980' }),
    ]);
    const all = suggest(s, 'antony', 'parent').join();
    // His sons' wives (unknown ages) never show; nor Baby, known to be younger.
    expect(all).not.toMatch(/mini|jaya|baby/);
    // An unknown-age man born in the family is a guess for his father.
    expect(suggest(s, 'antony', 'father').join()).toMatch(/mathai/);
    // Eliamma (25 years older) ranks above Annamma (age unknown).
    const mothers = suggest(s, 'antony', 'mother').map((x) => x.split(':')[0]);
    expect(mothers.indexOf('eliamma')).toBeGreaterThanOrEqual(0);
    expect(mothers.indexOf('eliamma')).toBeLessThan(mothers.indexOf('annamma'));
  });
  it('a son or daughter: 16 to 60 years younger, and known', () => {
    const s = suggest(sample(), 'joy', 'child');
    expect(s[0]).toBe('tina: Kokkad family · not linked yet');
    expect(s.join()).not.toMatch(/annie/);
  });
});

describe('why a link can\'t be made, and the words', () => {
  it('a loop names the relation: "Thomas is Joy\'s grandson."', () => {
    const s = snap([...sample().people, person('thomas2', { calledName: 'Thomas', gender: 'm', fatherId: 'tony' })]);
    const idx = new TreeIndex(s);
    const c = cantLink(s, idx, idx.get('joy')!, idx.get('thomas2')!, 'sibling')!;
    expect([c.title, c.sentence]).toEqual(["Thomas can't be Joy's brother", 'Thomas is Joy\'s grandson.']);
    expect(lineageWord(idx, idx.get('thomas2')!, idx.get('ouseph')!)).toBe('great-grandfather');
  });
  it('the relation follows Man or Woman; with neither, a parent needs the sheet', () => {
    expect(relationFor('parent', null)).toBeNull();
    expect(relationFor('parent', 'f')).toBe('mother');
    expect(relationFor('sibling', null)).toBe('brother');
    expect(relationWord('sibling', null)).toBe('brother or sister');
    expect(relationWord('sibling', 'f')).toBe('sister');
  });
});

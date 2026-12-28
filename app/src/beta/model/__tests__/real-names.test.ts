import { describe, expect, it } from 'vitest';

import { TreeIndex } from '../graph';
import { familyCardLine, join, lineBreaks, lineWords, realName, roleLine, searchLine } from '../labels';
import type { Person, Snapshot } from '../types';

/**
 * Real names, option 3 (Tony 28 Dec 2026; audit F1, F3): the real given name is the first phrase of
 * a row's second line, "Monamma · Achachen's wife · age 80", only when it differs from the pet name.
 */

function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}

const pet = (calledName: string, legalName?: string | null, over: Partial<Person> = {}) => realName({ calledName, legalName, isPlaceholder: false, ...over });

describe('realName: which word', () => {
  it('differs: the first word of the full name', () => {
    expect(pet('Peramachi', 'Monamma Varkey')).toBe('Monamma');
    expect(pet('Baby', 'Elizabeth Joseph Kokkad')).toBe('Elizabeth');
  });

  it('same: nothing when it is any word of the pet name, ignoring case and accents', () => {
    expect(pet('Tony', 'Tony Joseph Kokkad')).toBeNull();
    expect(pet('Tony', 'tony joseph')).toBeNull();
    expect(pet('Kunju Mol', 'Mol Thomas')).toBeNull();
    expect(pet('Mary-Ann', 'Ann Mathew')).toBeNull();
    expect(pet('Jose', 'José Kokkad')).toBeNull();
  });

  it('missing: nothing without a full name, or for "Name not added"', () => {
    expect(pet('Joy', undefined)).toBeNull();
    expect(pet('Joy', null)).toBeNull();
    expect(pet('Joy', '   ')).toBeNull();
    expect(pet('', 'Joseph Mathew')).toBeNull();
    expect(pet('Joy', 'Joseph Mathew', { isPlaceholder: true })).toBeNull();
  });

  it('initials: leading initials are skipped, with or without full stops', () => {
    expect(pet('Achachen', 'C T Varkey')).toBe('Varkey');
    expect(pet('Achachen', 'C. T. Varkey')).toBe('Varkey');
    expect(pet('Achachen', 'C.T. Varkey')).toBe('Varkey');
    expect(pet('Achachen', 'K.M. Joseph Mathew')).toBe('Joseph');
    // Only initials: nothing to show.
    expect(pet('Achachen', 'C. T.')).toBeNull();
    // An initial that matches the pet name's word is skipped before the comparison.
    expect(pet('Varkey', 'C T Varkey')).toBeNull();
  });

  it('Malayalam: vowel signs and the virama stay (code review 1)', () => {
    expect(pet('Kunju', 'ജോണി വർഗീസ്')).toBe('ജോണി');
    expect(pet('Kunju', 'വർഗീസ്')).toBe('വർഗീസ്');
    expect(pet('ജോണി', 'ജോണി വർഗീസ്')).toBeNull();
  });

  it('hyphens (code review 2): the whole pet name or a part of a hyphenated word counts as the same', () => {
    expect(pet('Mary-Ann', 'Mary-Ann Joseph')).toBeNull();
    expect(pet('Babu', 'Babu-Joseph Kokkad')).toBeNull();
    expect(pet('Kunju', 'Babu-Joseph Kokkad')).toBe('Babu-Joseph');
  });

  it('titles and run-together initials are skipped (code review 4)', () => {
    for (const legal of ['Fr Varkey Kokkad', 'Fr. Varkey Kokkad', 'Dr. C T Varkey', 'Rev Varkey', 'Mar Varkey', 'Mrs. Varkey', 'CT Varkey', 'C.T.Varkey', 'C.T. Varkey']) expect(pet('Achachen', legal), legal).toBe('Varkey');
    // A name typed all in capitals keeps its short words.
    expect(pet('Achachen', 'JOY VARKEY')).toBe('JOY');
    expect(pet('Achachen', 'Mary Varkey')).toBe('Mary');
  });

  it('long: the whole word, never shortened; a trailing comma is not part of it', () => {
    expect(pet('Kunju', 'Kunjoonjamma Chempakamattom')).toBe('Kunjoonjamma');
    expect(pet('Kunju', 'Kunjoonjamma, Chempakamattom')).toBe('Kunjoonjamma');
  });
});

describe('the second line with the real name', () => {
  // Achachen (Varkey) and Peramachi (Monamma) married in; their son Joy; Tony whose full name starts with Tony.
  const s: Snapshot = {
    tree: { key: 'k', name: 'Kokkad', createdAt: '' },
    version: 1,
    families: [{ id: 'kok', name: 'Kokkad' }],
    people: [
      person('achachen', { gender: 'm', legalName: 'C T Varkey', birthDate: '1942', spouseIds: ['peramachi'] }),
      person('peramachi', { gender: 'f', familyId: null, legalName: 'Monamma Varkey', birthDate: '1946', spouseIds: ['achachen'] }),
      person('joy', { gender: 'm', birthDate: '1968', fatherId: 'achachen', motherId: 'peramachi' }),
      person('tony', { gender: 'm', legalName: 'Tony Joseph Kokkad', birthDate: '1990', fatherId: 'joy' }),
    ],
  };
  const idx = new TreeIndex(s);
  const today = new Date(2026, 11, 28);
  const get = (id: string) => idx.get(id)!;
  /** What a row shows: PersonRow's `join(realName, line)`. */
  const shown = (p: Person, line: string) => join(realName(p), line).replace(/\u00A0/g, ' ');

  it('differs: the real name leads ("Monamma · Achachen\'s wife · age 80")', () => {
    expect(shown(get('peramachi'), familyCardLine(idx, get('peramachi'), 'kok', today, get('achachen')))).toBe("Monamma · Achachen's wife · age 80");
    expect(shown(get('achachen'), familyCardLine(idx, get('achachen'), 'kok', today))).toBe('Varkey · Kokkad family · age 84');
    // Person page relation rows and Search use the same first phrase.
    expect(shown(get('peramachi'), roleLine(idx, get('joy'), get('peramachi'), 'parent', today))).toBe('Monamma · Mother · age 80');
    expect(shown(get('peramachi'), searchLine(idx, get('peramachi')))).toBe("Monamma · Achachen's wife");
  });

  it('same or missing: the line is unchanged', () => {
    expect(shown(get('tony'), familyCardLine(idx, get('tony'), 'kok', today))).toBe("Joy's son · age 36");
    expect(shown(get('joy'), familyCardLine(idx, get('joy'), 'kok', today))).toBe("Achachen's son · age 58");
  });
});

/**
 * Wrapping (audit F1): the real name is an ordinary phrase, so it may stand alone ("Sebastian ·")
 * but never splits the phrase after it. Widths are 8 a character and 4 a space, as in phrases.test.ts.
 */
describe('wrapping with the real name first', () => {
  const lay = (line: string, room: number) => {
    const words = lineWords(line);
    const starts = lineBreaks(words, words.map((w) => w.text.length * 8), 4, room);
    const lines: string[][] = [[]];
    words.forEach((w, i) => {
      if (starts.includes(i)) lines.push([]);
      lines[lines.length - 1].push(w.text);
    });
    return lines.map((l) => l.join(' ').replace(/\u00A0/g, ' '));
  };

  it('375: "Monamma · Achachen\'s wife ·" / "age 80"', () => {
    expect(lay("Monamma · Achachen's wife · age 80", 210)).toEqual(["Monamma · Achachen's wife ·", 'age 80']);
    expect(lay("Monamma · Achachen's wife · age 80", 300)).toEqual(["Monamma · Achachen's wife · age 80"]);
  });

  it('320: "Sebastian ·" / "Baby\'s husband · age 54", never "Sebastian · Baby\'s" / "husband"', () => {
    expect(lay("Sebastian · Baby's husband · age 54", 180)).toEqual(['Sebastian ·', "Baby's husband · age 54"]);
    expect(lay("Annamma · Achachen's mother", 160)).toEqual(['Annamma ·', "Achachen's mother"]);
  });

  it('375 stepped: "Elizabeth ·" / "Achachen\'s daughter ·" / "age 52", every phrase whole', () => {
    expect(lay("Elizabeth · Achachen's daughter · age 52", 170)).toEqual(['Elizabeth ·', "Achachen's daughter ·", 'age 52']);
  });

  it('200%: the dot ends its phrase, never starts a line', () => {
    for (const room of [60, 90, 120, 150]) {
      for (const l of lay("Sebastian · Baby's husband · age 54", room)) expect(l.startsWith('·')).toBe(false);
    }
  });
});

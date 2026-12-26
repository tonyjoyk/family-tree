import { describe, expect, it } from 'vitest';
import { houseTagText, lineWithAge, searchLine } from '../labels';
import { callText, relationsFor, seedGraph } from './helpers';

/**
 * Viewer: Tony. Every "You call" line and relationship line drawn on the
 * Round 2 wireframes (A1 to A8, B1 to B6, C1 to C5, D5, D6, E1 to E3, D11).
 */
const graph = seedGraph();
const rel = relationsFor('tony', graph);
const row = (id: string) => rel.require(id);
const call = (id: string) => callText(graph, rel, id);

describe('Tony: "You call" and relationship line, as on the wireframes', () => {
  const cases: [id: string, call: string, line: string][] = [
    // A1 My household, Grandparents
    ['joymon', 'You call him Appa', 'Your father'],
    ['mini', 'You call her Amma', 'Your mother'],
    ['tinu', 'You call her Tinu', 'Your younger sister'],
    ['ittoop', 'You call him Appachan', "Dad's father"],
    ['ammachi', 'You call her Ammachi', "Dad's mother"],
    ['varkeychan', 'You call him Valiyappachan', "Mom's father"],
    ['mariakutty', 'You call her Valiyammachi', "Mom's mother"],
    // A2 Dad's side, Mom's side
    ['josekutty', 'You call him Achachan', "Dad's eldest brother"],
    ['lissy', 'You call her Valiyamma', "Achachan's wife"],
    ['kunjumol', 'You call her Ammayi', "Dad's younger sister"],
    ['thomachan', 'You call him Thomachan', "Ammayi's husband"],
    ['kunjumon', 'You call him Kochachan', "Dad's youngest brother"],
    ['sheeba', 'You call her Sheeba', "Kochachan's wife"],
    ['sunny', 'You call him Ammachan', "Mom's brother"],
    // A4, A5, A6
    ['annu', 'You call her Annu Chechi', 'Your cousin'],
    ['appu', 'You call him Appu Chettan', 'Your cousin'],
    ['bibin', 'You call him Bibin Chettan', "Annu Chechi's husband"],
    ['kunjoottan', 'You call him Kunjoottan', "Annu Chechi's elder son"],
    ['chikku', 'You call him Chikku', "Annu Chechi's younger son"],
    // C2, C3
    ['ouseph', 'You call him Ouseph', "Valiyamma's father"],
    ['shaju', 'You call him Shaju', "Valiyamma's brother"],
    // B2, B3, B5
    ['chinnu', 'You call her Chinnu Chechi', 'Your cousin'],
    ['kuttan', 'You call him Kuttan', 'Your cousin'],
    ['chikku-k', 'You call him Chikku', "Kuttan's son"],
    ['ponnu', 'You call her Ponnu', 'Your cousin'],
    ['unni', 'You call him Unni', 'Your cousin'],
  ];
  it.each(cases)('%s', (id, expectedCall, expectedLine) => {
    expect(call(id)).toBe(expectedCall);
    expect(row(id).relationshipLine).toBe(expectedLine);
  });

  it('the viewer has no "You call" line', () => {
    expect(call('tony')).toBeNull();
    expect(row('tony').isSelf).toBe(true);
    expect(row('tony').category).toBe('self');
  });
});

describe('Tony: ages on the relationship line (under-18s only)', () => {
  it('shows "age 8" and "age 5" for Annu Chechi\'s sons (A5)', () => {
    expect(lineWithAge(row('kunjoottan'))).toBe("Annu Chechi's elder son, age 8");
    expect(lineWithAge(row('chikku'))).toBe("Annu Chechi's younger son, age 5");
    expect(lineWithAge(row('chikku-k'))).toBe("Kuttan's son, age 2");
  });
  it('shows no age for adults', () => {
    expect(lineWithAge(row('annu'))).toBe('Your cousin');
    expect(lineWithAge(row('tinu'))).toBe('Your younger sister');
  });
});

describe('Tony: search row lines (B1 to B6)', () => {
  it.each([
    ['annu', "Your cousin. Achachan's daughter"],
    ['appu', "Your cousin. Achachan's son"],
    ['unni', "Your cousin. Ammachan's son"],
    ['ponnu', "Your cousin. Kochachan's daughter"],
    ['chinnu', "Your cousin. Ammayi's daughter"],
    ['chikku', "Annu Chechi's younger son, age 5"],
    ['chikku-k', "Kuttan's son, age 2"],
    ['josekutty', "Dad's eldest brother"],
  ])('%s', (id, expected) => {
    expect(searchLine(row(id))).toBe(expected);
  });
});

describe('Tony: kin codes', () => {
  it.each([
    ['joymon', 'F'],
    ['tinu', 'yZ'],
    ['ittoop', 'FF'],
    ['mariakutty', 'MM'],
    ['josekutty', 'FeB'],
    ['kunjumol', 'FyZ'],
    ['kunjumon', 'FyB'],
    ['sunny', 'MyB'],
    ['annu', 'FeBD'],
    ['kunjoottan', 'FeBDS'],
    ['lissy', 'FeBW'],
    ['bibin', 'FeBDH'],
    ['ouseph', 'FeBWF'],
    ['shaju', 'FeBWyB'],
    ['chikku-k', 'FyZSS'],
  ])('%s is %s', (id, code) => {
    expect(row(id).kinCode).toBe(code);
  });

  it('reaches Achachan\'s wife through the marriage, not through her daughter', () => {
    expect(row('lissy').path).toEqual(['joymon', 'josekutty', 'lissy']);
    expect(row('lissy').cost).toEqual([1, 4]);
  });

  it('prefers the blood path (no marriage hops) for blood relatives', () => {
    for (const id of ['annu', 'kunjoottan', 'sunny', 'mariakutty', 'chikku-k']) {
      expect(row(id).cost[0]).toBe(0);
    }
  });
});

describe('Tony: side and married in', () => {
  it.each([
    ['joymon', 'immediate'],
    ['tinu', 'immediate'],
    ['ittoop', 'dad'],
    ['josekutty', 'dad'],
    ['lissy', 'dad'],
    ['kunjoottan', 'dad'],
    ['ouseph', 'dad'],
    ['varkeychan', 'mom'],
    ['sunny', 'mom'],
    ['unni', 'mom'],
  ])('%s is on side %s', (id, side) => {
    expect(row(id).side).toBe(side);
  });

  it('tags people who married into the family', () => {
    for (const id of ['lissy', 'bibin', 'thomachan', 'sheeba', 'merin']) {
      expect(row(id).marriedIn).toBe(true);
      expect(row(id).category).toBe('marriedIn');
    }
  });

  it('never tags Tony\'s mother as married in (D10); she is "From the Chempakamattom family" (C4)', () => {
    expect(row('mini').marriedIn).toBe(false);
    expect(row('mini').category).toBe('blood');
    expect(houseTagText(row('mini').houseTag)).toBe('From the Chempakamattom family');
  });

  it('shows the married-in tag on the FocusCard text (C1, C5)', () => {
    expect(houseTagText(row('lissy').houseTag)).toBe('Married in, from the Chiramel family');
    expect(houseTagText(row('bibin').houseTag)).toBe('Married in, from the Puthenpurakkal family');
  });

  it('an in-law\'s brother did not marry in: "From the Chiramel family" (C3)', () => {
    expect(row('shaju').marriedIn).toBe(false);
    expect(row('shaju').category).toBe('inLawFamily');
    expect(houseTagText(row('shaju').houseTag)).toBe('From the Chiramel family');
    expect(row('ouseph').category).toBe('inLawFamily');
  });

  it('blood relatives of the same house, and a child of another house, get no tag (A4, A6)', () => {
    expect(row('josekutty').houseTag).toBeNull();
    expect(row('annu').houseTag).toBeNull();
    expect(row('kunjoottan').houseTag).toBeNull();
    expect(row('sunny').houseTag).toBeNull();
  });

  it('marks blood relatives as blood', () => {
    for (const id of ['joymon', 'ammachi', 'annu', 'kunjoottan', 'chikku', 'unni', 'chikku-k', 'varkeychan']) {
      expect(row(id).category).toBe('blood');
    }
  });
});

describe('Tony: "How you are related" chains (A7, D6, E2)', () => {
  it('Kunjoottan (A7)', () => {
    expect(row('kunjoottan').chain.map((c) => `${c.text}, ${c.word}`)).toEqual([
      'Your father, Appa',
      'his eldest brother, Achachan',
      'his daughter, Annu Chechi',
      'her elder son, Kunjoottan',
    ]);
  });
  it('Chikku (D6)', () => {
    expect(row('chikku').chain.at(-1)).toMatchObject({ text: 'her younger son', word: 'Chikku' });
  });
  it('Appa (E2)', () => {
    expect(row('joymon').chain.map((c) => `${c.text}, ${c.word}`)).toEqual(['Your father, Appa']);
  });
  it('chain person ids follow the path', () => {
    expect(row('kunjoottan').chain.map((c) => c.personId)).toEqual(['joymon', 'josekutty', 'annu', 'kunjoottan']);
  });
});

describe('Tony: birth families of people who married in (seed additions)', () => {
  it.each([
    ['mathai', "Ammayi's husband's father"],
    ['jomon', "Ammayi's husband's brother"],
    ['binu', "Kochachan's wife's brother"],
    ['merin', "Kuttan's wife"],
    // Merin is someone Tony calls by name, so she anchors the line.
    ['babu', "Merin's father"],
  ])('%s: %s', (id, line) => {
    expect(row(id).relationshipLine).toBe(line);
    expect(callText(graph, rel, id)).toMatch(/^You call (him|her) /);
  });
  it('the second Chikku is younger than Tony\'s generation: by name', () => {
    expect(row('chikku-k').term).toEqual({ kind: 'word', word: 'Chikku', source: 'byName' });
  });
});

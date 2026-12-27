import { describe, expect, it } from 'vitest';

import { TreeIndex } from '../graph';
import { findRows, linkChecker, suggestRelatives, type FindTarget } from '../suggest';
import type { Person, Snapshot } from '../types';

/**
 * Code review M3: the find screen stays quick on a big tree. 500 people, typing a name one letter at
 * a time: each keystroke under about 10 ms in Node (the review measured 84 ms on a desktop before).
 * Sample names only, repeated; made-up years.
 */

const NAMES_M = ['Ouseph', 'Baby', 'Kuttan', 'Joy', 'Tony', 'Jojy', 'Thomas', 'Appachan', 'Saji'];
const NAMES_F = ['Mariakutty', 'Molly', 'Mini', 'Lissy', 'Annie', 'Tina', 'Rosamma', 'Kunjamma', 'Annu'];
const FAMILIES = [
  { id: 'kok', name: 'Kokkad' },
  { id: 'che', name: 'Chempakamattom' },
  { id: 'put', name: 'Puthenpurakkal' },
];

/** About 500 people: twelve founding couples, then three children a couple, each married in from outside. */
function bigTree(size = 500): Snapshot {
  const people: Person[] = [];
  let n = 0;
  const make = (gender: 'm' | 'f', year: number, familyId: string, over: Partial<Person> = {}): Person => {
    const names = gender === 'm' ? NAMES_M : NAMES_F;
    const p: Person = { id: `p${n}`, familyId, calledName: names[n % names.length], gender, birthDate: String(year), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
    n++;
    people.push(p);
    return p;
  };
  let couples: [Person, Person][] = [];
  for (let i = 0; i < 12; i++) {
    const h = make('m', 1900 + i, FAMILIES[i % 3].id);
    const w = make('f', 1902 + i, FAMILIES[(i + 1) % 3].id);
    h.spouseIds = [w.id];
    w.spouseIds = [h.id];
    couples.push([h, w]);
  }
  while (people.length < size) {
    const next: [Person, Person][] = [];
    for (const [h, w] of couples) {
      for (let k = 0; k < 3 && people.length < size; k++) {
        const year = Number(h.birthDate) + 25 + k * 2;
        const kid = make(k % 2 ? 'f' : 'm', year, h.familyId!, { fatherId: h.id, motherId: w.id });
        if (people.length >= size) break;
        const spouse = make(kid.gender === 'm' ? 'f' : 'm', year + 1, FAMILIES[(n + 1) % 3].id);
        kid.spouseIds = [spouse.id];
        spouse.spouseIds = [kid.id];
        next.push(kid.gender === 'm' ? [kid, spouse] : [spouse, kid]);
      }
    }
    couples = next;
  }
  return { tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families: FAMILIES, people };
}

const today = new Date('2026-12-26T12:00:00');

describe('find screen speed (code review M3)', () => {
  it('500 people: each keystroke takes under about 10 ms', () => {
    const s = bigTree();
    expect(s.people.length).toBe(500);
    const index = new TreeIndex(s);
    // A person in the middle generations, and one at the top (most descendants).
    for (const anchorId of ['p120', 'p0']) {
      for (const find of ['sibling', 'parent', 'child', 'wife'] as FindTarget[]) {
        const check = linkChecker(s, index, index.get(anchorId)!, find);
        const suggestions = suggestRelatives(s, index, anchorId, find, today, check);
        const times: number[] = [];
        for (const q of ['a', 'an', 'ann', 'anni', 'annie', 'j', 'jo', 'joy', 'm', 'ma', 'mar', 'mari']) {
          const t0 = performance.now();
          findRows(s, index, anchorId, find, q, today, suggestions, check);
          times.push(performance.now() - t0);
        }
        // After the first letter (which also warms the code up): under 10 ms a keystroke on average,
        // and no keystroke over 20 ms even while the other test files run beside this one.
        const label = `${anchorId} ${find}: ${times.map((t) => t.toFixed(1)).join(', ')}`;
        if (process.env.SPEED_LOG) console.log(label);
        const rest = times.slice(1);
        expect(rest.reduce((a, b) => a + b, 0) / rest.length, label).toBeLessThan(10);
        expect(Math.max(...rest), label).toBeLessThan(20);
        expect(times[0], label).toBeLessThan(40);
      }
    }
  });
});

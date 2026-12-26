import type { FamilyData, ParentOf, Person, Union } from './types';

/**
 * Sample family, taken from the Round 2 wireframes and the kickoff brief.
 * Viewer in every wireframe: Tony. Today in the wireframes: 6 Dec 2026.
 *
 * Every fact drawn on a wireframe is kept exactly (names, full names, ages,
 * birth order, counts such as "See Achachan's family, 7 people").
 * The only additions are the birth families of three people who married in
 * (Thomachan, Sheeba, Merin). No drawn screen shows them, so no drawn count
 * changes. They make the seed 35 people across 4 generations.
 */

const RECORDED = '2026-12-01';

const p = (person: Omit<Person, 'lifeStatus'> & Partial<Pick<Person, 'lifeStatus'>>): Person => ({
  lifeStatus: 'living',
  ...person,
});

const people: Person[] = [
  // Generation 1
  p({ id: 'ittoop', calledName: 'Ittoop', legalName: 'Antony Ittoop', gender: 'male', houseId: 'kokkad',
      birth: { year: 1928 }, lifeStatus: 'inMemory', death: { date: '2010-03-03' } }),
  p({ id: 'ammachi', calledName: null, isPlaceholder: true, gender: 'female', lifeStatus: 'inMemory' }),
  p({ id: 'varkeychan', calledName: 'Varkeychan', legalName: 'C T Varkey', gender: 'male', houseId: 'chempakamattom',
      birth: { year: 1940 } }),
  p({ id: 'mariakutty', calledName: 'Mariakutty', legalName: 'Mariam Varkey', gender: 'female',
      birth: { ageRecorded: 82, ageRecordedOn: RECORDED } }),
  p({ id: 'ouseph', calledName: 'Ouseph', legalName: 'Ouseph Chiramel', gender: 'male', houseId: 'chiramel',
      lifeStatus: 'inMemory' }),

  // Generation 2: Appachan's children, in birth order Jose 1954, Joy 1958, Mary 1961, Paul 1964
  p({ id: 'josekutty', calledName: 'Josekutty', legalName: 'Jose Antony Kokkad', gender: 'male', houseId: 'kokkad',
      birth: { year: 1954 } }),
  p({ id: 'joymon', calledName: 'Joymon', legalName: 'Joy Antony', gender: 'male', houseId: 'kokkad',
      birth: { year: 1958 }, lifeStatus: 'inMemory', death: { date: '2019-01-12' } }),
  p({ id: 'kunjumol', calledName: 'Kunjumol', legalName: 'Mary Thomas', gender: 'female', houseId: 'kokkad',
      birth: { year: 1961 } }),
  p({ id: 'kunjumon', calledName: 'Kunjumon', legalName: 'Paul Antony', gender: 'male', houseId: 'kokkad',
      birth: { year: 1964 } }),
  // Married in
  p({ id: 'lissy', calledName: 'Lissy', legalName: 'Lissy Jose', gender: 'female', houseId: 'chiramel',
      birth: { year: 1960 } }),
  p({ id: 'mini', calledName: 'Mini', legalName: 'Minimol Antony', gender: 'female', houseId: 'chempakamattom',
      birth: { date: '1968-05-09' } }),
  p({ id: 'thomachan', calledName: 'Thomachan', legalName: 'Thomas Mathew', gender: 'male', houseId: 'kalarickal',
      birth: { year: 1957 } }),
  p({ id: 'sheeba', calledName: 'Sheeba', legalName: 'Sheeba Paul', gender: 'female', houseId: 'thekkedath',
      birth: { year: 1970 } }),
  // Mom's side
  p({ id: 'sunny', calledName: 'Sunny', legalName: 'Sunny Varkey', gender: 'male', houseId: 'chempakamattom',
      birth: { year: 1971 } }),
  // Valiyamma's brother
  p({ id: 'shaju', calledName: 'Shaju', legalName: 'Shaju Chiramel', gender: 'male', houseId: 'chiramel',
      birth: { year: 1965 } }),

  // Generation 3
  p({ id: 'annu', calledName: 'Annu', legalName: 'Ann Mary Jose', gender: 'female', houseId: 'kokkad',
      birth: { year: 1990 } }),
  p({ id: 'appu', calledName: 'Appu', legalName: 'Arun Jose', gender: 'male', houseId: 'kokkad',
      birth: { year: 1994 } }),
  p({ id: 'bibin', calledName: 'Bibin', legalName: 'Bibin George', gender: 'male', houseId: 'puthenpurakkal',
      birth: { year: 1987 } }),
  p({ id: 'tony', calledName: 'Tony', legalName: 'Tony Joy', gender: 'male', houseId: 'kokkad',
      birth: { year: 1999 } }),
  p({ id: 'tinu', calledName: 'Tinu', legalName: 'Tina Joy', gender: 'female', houseId: 'kokkad',
      birth: { date: '2002-09-21' } }),
  p({ id: 'chinnu', calledName: 'Chinnu', legalName: 'Riya Thomas', gender: 'female', houseId: 'kalarickal',
      birth: { year: 1996 } }),
  p({ id: 'kuttan', calledName: 'Kuttan', legalName: 'Rohan Thomas', gender: 'male', houseId: 'kalarickal',
      birth: { year: 2000 } }),
  p({ id: 'merin', calledName: 'Merin', legalName: 'Merin Rohan', gender: 'female', houseId: 'pallathu',
      birth: { year: 2001 } }),
  p({ id: 'ponnu', calledName: 'Ponnu', legalName: 'Neha Paul', gender: 'female', houseId: 'kokkad',
      birth: { year: 2003 } }),
  p({ id: 'unni', calledName: 'Unni', legalName: 'Alan Sunny', gender: 'male', houseId: 'chempakamattom',
      birth: { year: 2005 } }),

  // Generation 4
  p({ id: 'kunjoottan', calledName: 'Kunjoottan', legalName: 'Aaron Bibin', gender: 'male', houseId: 'puthenpurakkal',
      birth: { ageRecorded: 8, ageRecordedOn: RECORDED } }),
  p({ id: 'chikku', calledName: 'Chikku', legalName: 'Ethan Bibin', gender: 'male', houseId: 'puthenpurakkal',
      birth: { date: '2021-08-14' } }),
  // Kuttan's son, the second Chikku (B5, D3). No full name recorded.
  p({ id: 'chikku-k', calledName: 'Chikku', gender: 'male', houseId: 'kalarickal',
      birth: { ageRecorded: 2, ageRecordedOn: RECORDED } }),

  // Birth families of people who married in (not drawn on any screen)
  p({ id: 'mathai', calledName: 'Mathai', legalName: 'K M Mathai', gender: 'male', houseId: 'kalarickal',
      lifeStatus: 'inMemory' }),
  p({ id: 'annamma', calledName: 'Annamma', legalName: 'Annamma Mathai', gender: 'female', birth: { year: 1935 } }),
  p({ id: 'jomon', calledName: 'Jomon', legalName: 'Jomon Mathew', gender: 'male', houseId: 'kalarickal',
      birth: { year: 1960 } }),
  p({ id: 'kunjachan', calledName: 'Kunjachan', legalName: 'Varghese Thekkedath', gender: 'male',
      houseId: 'thekkedath', birth: { year: 1942 } }),
  p({ id: 'thresiamma', calledName: 'Thresiamma', gender: 'female', birth: { year: 1946 } }),
  p({ id: 'binu', calledName: 'Binu', legalName: 'Binu Varghese', gender: 'male', houseId: 'thekkedath',
      birth: { year: 1974 } }),
  p({ id: 'babu', calledName: 'Babu', legalName: 'Babu Pallathu', gender: 'male', houseId: 'pallathu',
      birth: { year: 1972 } }),
];

const child = (parentId: string, childId: string): ParentOf => ({ parentId, childId, kind: 'birth' });
const both = (a: string, b: string, kids: string[]): ParentOf[] =>
  kids.flatMap((k) => [child(a, k), child(b, k)]);

const parentOf: ParentOf[] = [
  ...both('ittoop', 'ammachi', ['josekutty', 'joymon', 'kunjumol', 'kunjumon']),
  ...both('varkeychan', 'mariakutty', ['mini', 'sunny']),
  ...both('joymon', 'mini', ['tony', 'tinu']),
  ...both('josekutty', 'lissy', ['annu', 'appu']),
  child('ouseph', 'lissy'),
  child('ouseph', 'shaju'),
  ...both('annu', 'bibin', ['kunjoottan', 'chikku']),
  ...both('kunjumol', 'thomachan', ['chinnu', 'kuttan']),
  ...both('kuttan', 'merin', ['chikku-k']),
  ...both('kunjumon', 'sheeba', ['ponnu']),
  child('sunny', 'unni'),
  ...both('mathai', 'annamma', ['thomachan', 'jomon']),
  ...both('kunjachan', 'thresiamma', ['sheeba', 'binu']),
  child('babu', 'merin'),
];

const u = (id: string, a: string, b: string, extra: Partial<Union> = {}): Union => ({
  id,
  partnerA: a,
  partnerB: b,
  end: 'none',
  ...extra,
});

const unions: Union[] = [
  u('u-ittoop', 'ittoop', 'ammachi'),
  u('u-varkeychan', 'varkeychan', 'mariakutty'),
  u('u-joymon', 'joymon', 'mini', { end: 'death', endDate: '2019-01-12' }),
  u('u-josekutty', 'josekutty', 'lissy'),
  u('u-annu', 'bibin', 'annu'),
  u('u-kunjumol', 'thomachan', 'kunjumol'),
  u('u-kuttan', 'kuttan', 'merin'),
  u('u-kunjumon', 'kunjumon', 'sheeba'),
  u('u-mathai', 'mathai', 'annamma'),
  u('u-kunjachan', 'kunjachan', 'thresiamma'),
];

export const SEED_VIEWER_ID = 'tony';

/** People who have used this phone, for "Who is using the app?" (F1). */
export const SEED_RECENT_VIEWERS = ['tony', 'mini', 'tinu', 'mariakutty'];

export function createSeedData(): FamilyData {
  return {
    schemaVersion: 1,
    // Tony's Dad's side is the Kokkad house; his mother Mini was born a Chempakamattom.
    meta: { defaultTermPackId: 'ml-christian' },
    houses: [
      { id: 'kokkad', name: 'Kokkad' },
      { id: 'chempakamattom', name: 'Chempakamattom' },
      { id: 'chiramel', name: 'Chiramel' },
      { id: 'puthenpurakkal', name: 'Puthenpurakkal' },
      { id: 'kalarickal', name: 'Kalarickal' },
      { id: 'thekkedath', name: 'Thekkedath' },
      { id: 'pallathu', name: 'Pallathu' },
    ],
    // Deep copies, so callers can never mutate the module constant.
    people: people.map((x) => JSON.parse(JSON.stringify(x)) as Person),
    parentOf: parentOf.map((x) => ({ ...x })),
    unions: unions.map((x) => ({ ...x })),
  };
}

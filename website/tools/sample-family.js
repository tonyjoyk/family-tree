'use strict';
/**
 * The sample family for the website clips: the Parambil family, four generations, with two wives
 * born in the Gomez family. Generic first names only; no real family. Birthdays fall in January to
 * April so Dates has something coming up whenever the clips are recorded in winter.
 *
 * makeSampleTree(h) creates the tree through the local API (POST /api/trees with a family code) and
 * seeds it. `h` is app/e2e/helpers.js.
 */
const CODE = '48213';

function people(P, G) {
  // P: Parambil family id, G: Gomez family id
  return [
    { id: 'varghese', calledName: 'Varghese', legalName: 'Varghese Parambil', gender: 'm', familyId: P, birthDate: '1934-02-11', inMemory: true, deathDate: '2012-01-19', spouseIds: ['rosa'] },
    { id: 'rosa', calledName: 'Rosa', legalName: 'Rosa Gomez', gender: 'f', familyId: G, birthDate: '1939-01-07', spouseIds: ['varghese'] },

    { id: 'thomas', calledName: 'Thomas', gender: 'm', familyId: P, birthDate: '1960-01-14', fatherId: 'varghese', motherId: 'rosa', spouseIds: ['elsa'] },
    { id: 'elsa', calledName: 'Elsa', legalName: 'Elsa Gomez', gender: 'f', familyId: G, birthDate: '1964-02-03', spouseIds: ['thomas'] },
    { id: 'mary', calledName: 'Mary', gender: 'f', familyId: P, birthDate: '1962-03-30', fatherId: 'varghese', motherId: 'rosa' },
    { id: 'josekutty', calledName: 'Josekutty', legalName: 'Joseph Varghese', gender: 'm', familyId: P, birthDate: '1965-02-20', fatherId: 'varghese', motherId: 'rosa', spouseIds: ['leela'] },
    { id: 'leela', calledName: 'Leela', gender: 'f', familyId: null, birthDate: '1969-01-25', spouseIds: ['josekutty'] },
    { id: 'annie', calledName: 'Annie', gender: 'f', familyId: P, birthDate: '1968-04-12', fatherId: 'varghese', motherId: 'rosa' },
    { id: 'paul', calledName: 'Paul', gender: 'm', familyId: P, birthDate: '1971-01-30', fatherId: 'varghese', motherId: 'rosa', spouseIds: ['nisha'] },
    { id: 'nisha', calledName: 'Nisha', gender: 'f', familyId: null, birthDate: '1975-03-08', spouseIds: ['paul'] },

    { id: 'anil', calledName: 'Anil', gender: 'm', familyId: P, birthDate: '1988-01-09', fatherId: 'thomas', motherId: 'elsa', spouseIds: ['sneha'] },
    { id: 'sneha', calledName: 'Sneha', gender: 'f', familyId: null, birthDate: '1990-02-22', spouseIds: ['anil'] },
    { id: 'divya', calledName: 'Divya', gender: 'f', familyId: P, birthDate: '1990-02-14', fatherId: 'thomas', motherId: 'elsa' },
    { id: 'rahul', calledName: 'Rahul', gender: 'm', familyId: P, birthDate: '1994-03-05', fatherId: 'thomas', motherId: 'elsa' },
    { id: 'neethu', calledName: 'Neethu', gender: 'f', familyId: P, birthDate: '1993-01-17', fatherId: 'josekutty', motherId: 'leela' },
    { id: 'kevin', calledName: 'Kevin', gender: 'm', familyId: P, birthDate: '1997-02-27', fatherId: 'josekutty', motherId: 'leela' },
    { id: 'riya', calledName: 'Riya', gender: 'f', familyId: P, birthDate: '2003-01-12', fatherId: 'paul', motherId: 'nisha' },

    { id: 'aarav', calledName: 'Aarav', gender: 'm', familyId: P, birthDate: '2018-01-20', fatherId: 'anil', motherId: 'sneha' },
    { id: 'ivy', calledName: 'Ivy', gender: 'f', familyId: P, birthDate: '2021-02-08', fatherId: 'anil', motherId: 'sneha' },
  ];
}

async function makeSampleTree(h) {
  const r = await h.api('POST', '/api/trees', { name: 'Parambil', familyName: 'Parambil', code: CODE });
  if (r.status !== 201) throw new Error(`create tree: ${r.status} ${r.text}`);
  const key = r.json.key;
  const P = r.json.snapshot.families[0].id;
  const G = h.uid();
  await h.seed(key, [{ op: 'putFamily', family: { id: G, name: 'Gomez' } }, ...people(P, G).map((f) => h.put(h.person(f)))]);
  return { key, adminToken: r.json.adminToken, P, G, code: CODE };
}

module.exports = { makeSampleTree, CODE };

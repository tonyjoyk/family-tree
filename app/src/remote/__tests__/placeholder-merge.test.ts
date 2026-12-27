import { describe, expect, it } from 'vitest';

import { addPersonEdits, applyEdits as clientApplyEdits, linkExistingEdits, removePersonEdits, updatePersonEdits } from '@/beta/model/edits';
import type { Edit, Person, Snapshot } from '@/beta/model/types';

import { applyEdits as serverApplyEdits } from '../../../api/_lib/applyEdits';
import type { TreeDoc } from '../../../api/_lib/types';
import { personFromWire } from '../api';
import { rejectedMessage } from '../RemoteTreeStore';

/**
 * Code review C1: a stale phone must never delete a named father or mother, or lose a child, when
 * it merges a "Name not added" placeholder. The edits come from the real client code (made from
 * phone A's old copy) and go through the real server merge, over the tree phone B already changed.
 * Also: the client and the server apply the same edit list to the same snapshot alike (parity).
 */

const T0 = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-27T10:00:00.000Z';

function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: T0, ...over };
}
const ph = (id: string, over: Partial<Person> = {}) => person(id, { calledName: '', gender: 'm', isPlaceholder: true, ...over });

function snap(people: Person[]): Snapshot {
  return { tree: { key: 'k', name: 'Kokkad', createdAt: T0 }, version: 1, families: [{ id: 'kok', name: 'Kokkad', updatedAt: T0 }], people };
}
const toDoc = (s: Snapshot): TreeDoc => ({ schemaVersion: 1, tree: s.tree, version: s.version, families: s.families.map((f) => ({ ...f, updatedAt: f.updatedAt ?? T0 })), people: structuredClone(s.people) as TreeDoc['people'], deleted: {}, stats: { month: '2026-12', writes: 0 } });
/** As the phone reads the server's answer (api.ts). */
const fromDoc = (d: TreeDoc): Snapshot => ({ tree: d.tree, version: d.version, families: d.families, people: d.people.map((p) => personFromWire(p)) });
/** The server applies `edits` to `s`, as POST /edits does. */
function server(s: Snapshot, edits: Edit[]) {
  const r = serverApplyEdits(toDoc(s), edits, NOW);
  return { s: fromDoc(r.doc), rejected: r.rejected };
}
const get = (s: Snapshot, id: string) => s.people.find((p) => p.id === id);
/** Comparable people: no server times, no empty or cleared fields, sorted. */
const norm = (s: Snapshot) =>
  [...s.people]
    .map((p) => {
      const { updatedAt: _u, ...rest } = p as Person & Record<string, unknown>;
      return Object.fromEntries(Object.entries({ ...rest, calledName: rest.calledName ?? '' }).filter(([, v]) => v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0)).sort(([a], [b]) => a.localeCompare(b)));
    })
    .sort((a, b) => String(a.id).localeCompare(String(b.id)));
/** Phone A's queued edits over the newer server copy: the server's result, which the phone's own view (replay) must match. */
function sendA(s: Snapshot, edits: Edit[]) {
  const r = server(s, edits);
  expect(norm(clientApplyEdits(s, edits))).toEqual(norm(r.s));
  return r;
}

describe('merging a "Name not added" parent on the server (C1)', () => {
  it('phone B named the placeholder Thomas; phone A (old copy) links Ouseph as Joy\'s father: Thomas stays, Joy and Jojy keep him', () => {
    const before = snap([ph('ph'), person('joy', { gender: 'm', fatherId: 'ph' }), person('jojy', { gender: 'm', fatherId: 'ph' }), person('ouseph', { gender: 'm', birthDate: '1938' })]);
    // Phone B: "Add the name" on the placeholder.
    const b = server(before, updatePersonEdits(before, 'ph', { calledName: 'Thomas', gender: 'm', inMemory: false, familyId: 'kok' })).s;
    expect(get(b, 'ph')!.isPlaceholder).toBe(false);
    // Phone A, offline with the old copy: "Add Joy's father" → "Yes, it's the same Ouseph".
    const edits = linkExistingEdits(before, 'ouseph', 'joy', 'father');
    expect(edits.length).toBeGreaterThan(0);
    const r = sendA(b, edits);
    expect(get(r.s, 'ph')?.calledName).toBe('Thomas');
    expect(get(r.s, 'joy')!.fatherId).toBe('ph');
    expect(get(r.s, 'jojy')!.fatherId).toBe('ph');
    expect(r.rejected).toHaveLength(1);
    expect(rejectedMessage(edits, r.rejected, b, r.s)).toBe("Someone else added Joy's father first. Nothing was changed.");
  });

  it('a new father added on the old copy is saved but not linked, and the status line says so', () => {
    const before = snap([ph('ph'), person('joy', { gender: 'm', fatherId: 'ph' }), person('jojy', { gender: 'm', fatherId: 'ph' })]);
    const b = server(before, updatePersonEdits(before, 'ph', { calledName: 'Thomas', gender: 'm', inMemory: false, familyId: 'kok' })).s;
    const add = addPersonEdits(before, { calledName: 'Ouseph', gender: 'm', inMemory: false, familyId: 'kok' }, 'joy', 'father');
    const r = sendA(b, add.edits);
    expect(get(r.s, 'ph')?.calledName).toBe('Thomas');
    expect([get(r.s, 'joy')!.fatherId, get(r.s, 'jojy')!.fatherId]).toEqual(['ph', 'ph']);
    expect(get(r.s, add.personId)?.calledName).toBe('Ouseph');
    expect(rejectedMessage(add.edits, r.rejected, b, r.s)).toBe("Someone else added Joy's father first. Ouseph was added to the tree but not linked to Joy.");
  });

  it('two placeholders, B names the second as Thomas; A (old copy) links Jojy as Joy\'s brother: Thomas stays, nothing changes', () => {
    const before = snap([ph('ph1'), ph('ph2'), person('joy', { gender: 'm', fatherId: 'ph1' }), person('jojy', { gender: 'm', fatherId: 'ph2' })]);
    const b = server(before, updatePersonEdits(before, 'ph2', { calledName: 'Thomas', gender: 'm', inMemory: false, familyId: 'kok' })).s;
    const edits = linkExistingEdits(before, 'jojy', 'joy', 'brother');
    expect(edits.length).toBeGreaterThan(0);
    const r = sendA(b, edits);
    expect(get(r.s, 'ph2')?.calledName).toBe('Thomas');
    expect(get(r.s, 'jojy')!.fatherId).toBe('ph2');
    expect(get(r.s, 'joy')!.fatherId).toBe('ph1');
    expect(get(r.s, 'ph1')).toBeDefined();
    expect(rejectedMessage(edits, r.rejected, b, r.s)).toBe("Someone else added Jojy's father first. Nothing was changed.");
  });

  it('B adds Jaimy under the placeholder while A merges it into Ouseph: Jaimy moves to Ouseph too', () => {
    const before = snap([ph('ph'), person('joy', { gender: 'm', fatherId: 'ph' }), person('jojy', { gender: 'm', fatherId: 'ph' }), person('ouseph', { gender: 'm' })]);
    const b = server(before, addPersonEdits(before, { calledName: 'Jaimy', gender: 'f', inMemory: false, familyId: 'kok' }, 'jojy', 'sister').edits).s;
    const jaimy = b.people.find((p) => p.calledName === 'Jaimy')!;
    expect(jaimy.fatherId).toBe('ph');
    const r = sendA(b, linkExistingEdits(before, 'ouseph', 'joy', 'father'));
    expect(r.rejected).toEqual([]);
    expect(get(r.s, 'ph')).toBeUndefined();
    expect(['joy', 'jojy', jaimy.id].map((id) => get(r.s, id)!.fatherId)).toEqual(['ouseph', 'ouseph', 'ouseph']);
  });

  it('removing Joy also removes his unused placeholder father, but not once B has named him or added a child under him', () => {
    const before = snap([ph('ph'), person('joy', { gender: 'm', fatherId: 'ph' })]);
    const edits = removePersonEdits(before, 'joy');
    // Nothing changed meanwhile: both go.
    expect(server(before, edits).s.people).toEqual([]);
    // B named him: Thomas stays.
    const named = server(before, updatePersonEdits(before, 'ph', { calledName: 'Thomas', gender: 'm', inMemory: false, familyId: 'kok' })).s;
    const r1 = sendA(named, edits);
    expect(r1.s.people.map((p) => p.calledName)).toEqual(['Thomas']);
    expect(r1.rejected).toEqual([]);
    // B added Jojy as Joy's brother (sharing the placeholder): the placeholder stays for Jojy.
    const kid = server(before, addPersonEdits(before, { calledName: 'Jojy', gender: 'm', inMemory: false, familyId: 'kok' }, 'joy', 'brother').edits).s;
    const r2 = sendA(kid, edits);
    expect(get(r2.s, 'ph')).toBeDefined();
    expect(r2.s.people.find((p) => p.calledName === 'Jojy')!.fatherId).toBe('ph');
  });

  it('an older phone\'s queued batch (put the children, then delete the placeholder) cannot delete the named father', () => {
    const before = snap([ph('ph'), person('joy', { gender: 'm', fatherId: 'ph' }), person('jojy', { gender: 'm', fatherId: 'ph' }), person('ouseph', { gender: 'm' })]);
    const b = server(before, updatePersonEdits(before, 'ph', { calledName: 'Thomas', gender: 'm', inMemory: false, familyId: 'kok' })).s;
    const old: Edit[] = [
      { op: 'putPerson', person: { id: 'joy', fatherId: 'ouseph' } },
      { op: 'putPerson', person: { id: 'jojy', fatherId: 'ouseph' } },
      { op: 'deletePerson', id: 'ph' },
    ];
    const r = sendA(b, old);
    expect(get(r.s, 'ph')?.calledName).toBe('Thomas');
    expect([get(r.s, 'joy')!.fatherId, get(r.s, 'jojy')!.fatherId]).toEqual(['ph', 'ph']);
  });
});

describe('client and server apply the same edits alike (parity)', () => {
  const base = () =>
    snap([
      ph('ph'),
      person('joy', { gender: 'm', fatherId: 'ph', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: null, spouseIds: ['joy'] }),
      person('jojy', { gender: 'm', fatherId: 'ph' }),
      person('thomas', { gender: 'm', fatherId: 'mathew' }),
      person('mathew', { gender: 'm' }),
      person('ouseph', { gender: 'm' }),
      person('tony', { gender: 'm', fatherId: 'joy', motherId: 'mini' }),
    ]);
  const lists: [string, Edit[]][] = [
    ['merge a placeholder', [{ op: 'mergePlaceholder', from: 'ph', into: 'ouseph', slot: 'fatherId' }]],
    ['merge a named person (refused)', [{ op: 'mergePlaceholder', from: 'thomas', into: 'ouseph', slot: 'fatherId' }]],
    ['replace a real father (rule 9, refused)', [{ op: 'putPerson', person: { id: 'thomas', fatherId: 'ouseph' } }]],
    ['a loop (rule 6, refused)', [{ op: 'putPerson', person: { id: 'mathew', fatherId: 'thomas' } }]],
    ['a merge that would make a loop (refused)', [{ op: 'mergePlaceholder', from: 'ph', into: 'tony', slot: 'fatherId' }]],
    ['delete an unused placeholder (kept: it has children)', [{ op: 'deletePlaceholder', id: 'ph' }]],
    ['a legacy placeholder flag', [{ op: 'putPerson', person: { id: 'x', calledName: '', placeholder: true } as Partial<Person> & { id: string } }, { op: 'putPerson', person: { id: 'joy', fatherId: 'x' } }]],
    ['clear a field, add and link', [{ op: 'putPerson', person: { id: 'joy', legalName: 'Joy Antony' } }, { op: 'putPerson', person: { id: 'joy', legalName: null } }, { op: 'linkSpouse', id: 'jojy', spouseId: 'mini' }]],
    ['remove a person', [{ op: 'deletePerson', id: 'joy' }]],
  ];
  for (const [name, edits] of lists) {
    it(name, () => {
      const s = base();
      expect(norm(clientApplyEdits(s, edits))).toEqual(norm(server(s, edits).s));
    });
  }
  it('random edit lists', () => {
    let seed = 7;
    const rnd = (n: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), seed % n);
    const ids = ['ph', 'joy', 'mini', 'jojy', 'thomas', 'mathew', 'ouseph', 'tony', 'new1'];
    for (let round = 0; round < 200; round++) {
      const edits: Edit[] = [];
      for (let i = 0; i < 1 + rnd(5); i++) {
        const a = ids[rnd(ids.length)];
        const b2 = ids[rnd(ids.length)];
        const k = rnd(6);
        if (k === 0) edits.push({ op: 'putPerson', person: { id: a, [rnd(2) ? 'fatherId' : 'motherId']: rnd(4) ? b2 : null } });
        else if (k === 1) edits.push({ op: 'mergePlaceholder', from: a, into: b2, slot: rnd(2) ? 'fatherId' : 'motherId' });
        else if (k === 2) edits.push({ op: 'deletePerson', id: a });
        else if (k === 3) edits.push({ op: 'deletePlaceholder', id: a });
        else if (k === 4) edits.push({ op: 'linkSpouse', id: a, spouseId: b2 });
        else edits.push({ op: 'putPerson', person: { id: a, calledName: rnd(2) ? 'Named' : '', isPlaceholder: rnd(2) === 1 } });
      }
      const s = base();
      expect(norm(clientApplyEdits(s, edits)), JSON.stringify(edits)).toEqual(norm(server(s, edits).s));
    }
  });
});

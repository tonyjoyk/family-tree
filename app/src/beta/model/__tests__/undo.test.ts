import { describe, expect, it } from 'vitest';

import { applyEdits, applyEditsResult, linkExistingEdits } from '../edits';
import { undoEdits, undoOp } from '../undo';
import type { Person, Relation, Snapshot } from '../types';

/** Undo takes back every change a link made (audit B-req 3), for every row of the plan's level 1 table. */

const FAMILIES = [
  { id: 'kok', name: 'Kokkad' },
  { id: 'che', name: 'Chempakamattom' },
];
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families: FAMILIES, people });

/**
 * The tree in a form that ignores the server's stamps and the ids of "Name not added" parents
 * (one made again has a new id): each placeholder is named by the children who point at it.
 */
function shape(s: Snapshot): string[] {
  const ph = new Map<string, string>();
  for (const p of s.people) {
    if (!p.isPlaceholder) continue;
    const kids = s.people.filter((c) => c.fatherId === p.id || c.motherId === p.id || (c.extraFatherIds ?? []).includes(p.id) || (c.extraMotherIds ?? []).includes(p.id)).map((c) => c.id).sort();
    ph.set(p.id, `ph(${kids.join('+')})`);
  }
  const id = (x: string | null | undefined) => (x ? (ph.get(x) ?? x) : '-');
  return s.people
    .map((p) => {
      const lists = [p.spouseIds, p.extraFatherIds ?? [], p.extraMotherIds ?? []].map((l) => l.map(id).sort().join(','));
      return [id(p.id), p.calledName, p.gender ?? '-', p.familyId ?? '-', p.joinedFamilyId ?? '-', id(p.fatherId), id(p.motherId), ...lists].join('|');
    })
    .sort();
}

function roundTrip(s: Snapshot, existing: string, anchor: string, rel: Relation) {
  const edits = linkExistingEdits(s, existing, anchor, rel);
  expect(edits.length).toBeGreaterThan(0);
  const after = applyEdits(s, edits);
  const inverse = undoEdits(s, after, after)!;
  expect(inverse).not.toBeNull();
  const back = applyEditsResult(after, inverse);
  expect(back.rejected).toEqual([]);
  expect(shape(back.snapshot)).toEqual(shape(s));
  return { after, back: back.snapshot };
}

describe('Undo puts the tree back as it was (level 1 table)', () => {
  it('row 1: Jojy took Joy\'s father and mother', () => {
    const s = snap([
      person('ouseph', { gender: 'm', spouseIds: ['mariakutty'] }),
      person('mariakutty', { gender: 'f', familyId: 'che', spouseIds: ['ouseph'] }),
      person('joy', { gender: 'm', fatherId: 'ouseph', motherId: 'mariakutty' }),
      person('jojy', { gender: 'm' }),
    ]);
    const { after } = roundTrip(s, 'jojy', 'joy', 'brother');
    expect(after.people.find((p) => p.id === 'jojy')!.fatherId).toBe('ouseph');
  });

  it('row 2: an unnamed father made for the two is removed again', () => {
    const s = snap([person('joy', { gender: 'm' }), person('jojy', { gender: 'm' })]);
    const { after, back } = roundTrip(s, 'jojy', 'joy', 'brother');
    expect(after.people.some((p) => p.isPlaceholder)).toBe(true);
    expect(back.people.some((p) => p.isPlaceholder)).toBe(false);
  });

  it('row 3: Jojy\'s unnamed father, shared with Thomas, became Joy\'s; undone, Joy has none again', () => {
    const s = snap([
      person('ph', { gender: 'm', isPlaceholder: true, calledName: '' }),
      person('jojy', { gender: 'm', fatherId: 'ph' }),
      person('thomas', { gender: 'm', fatherId: 'ph' }),
      person('joy', { gender: 'm' }),
    ]);
    roundTrip(s, 'jojy', 'joy', 'brother');
  });

  it('row 5: Ouseph merged into an unnamed father shared with Jojy; undone, the unnamed father is back for both', () => {
    const s = snap([
      person('ph', { gender: 'm', isPlaceholder: true, calledName: '' }),
      person('joy', { gender: 'm', fatherId: 'ph' }),
      person('jojy', { gender: 'm', fatherId: 'ph' }),
      person('ouseph', { gender: 'm' }),
    ]);
    const { after, back } = roundTrip(s, 'ouseph', 'joy', 'father');
    expect(after.people.some((p) => p.id === 'ph')).toBe(false);
    const ph = back.people.find((p) => p.isPlaceholder)!;
    expect(back.people.filter((p) => p.fatherId === ph.id).map((p) => p.id).sort()).toEqual(['jojy', 'joy']);
  });

  it('a photo never goes into an Undo: the unnamed father made again has none, and a changed person is not given one back', () => {
    const photo = { id: 'AbCdEfGhIjKlMnOpQrStUv', hash: 'YJqGPQw7sFlslqhFafSE+Q6oJ1h2iHB2Rw', w: 512, local: 'blob:x' };
    const s = snap([
      person('ph', { gender: 'm', isPlaceholder: true, calledName: '', photo }),
      person('joy', { gender: 'm', fatherId: 'ph', photo }),
      person('jojy', { gender: 'm', fatherId: 'ph' }),
      person('ouseph', { gender: 'm' }),
    ]);
    const edits = linkExistingEdits(s, 'ouseph', 'joy', 'father');
    const after = applyEdits(s, edits);
    const inverse = undoEdits(s, after, after)!;
    for (const e of inverse) if (e.op === 'putPerson') expect('photo' in e.person).toBe(false);
  });

  it('row 6: Ouseph as Joy\'s father passed to Mariakutty\'s other children and made them husband and wife', () => {
    const s = snap([
      person('mariakutty', { gender: 'f', familyId: 'che' }),
      person('joy', { gender: 'm', motherId: 'mariakutty' }),
      person('lissy', { gender: 'f', motherId: 'mariakutty' }),
      person('ouseph', { gender: 'm' }),
    ]);
    const { after } = roundTrip(s, 'ouseph', 'joy', 'father');
    expect(after.people.find((p) => p.id === 'lissy')!.fatherId).toBe('ouseph');
    expect(after.people.find((p) => p.id === 'ouseph')!.spouseIds).toEqual(['mariakutty']);
  });

  it('row 7: Tony as Joy\'s son also got Mini as his mother', () => {
    const s = snap([
      person('joy', { gender: 'm', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] }),
      person('tony', { gender: 'm' }),
    ]);
    const { after } = roundTrip(s, 'tony', 'joy', 'son');
    expect(after.people.find((p) => p.id === 'tony')!.motherId).toBe('mini');
  });

  it('a wife: the husband-and-wife link is taken back', () => {
    const s = snap([person('joy', { gender: 'm' }), person('mini', { gender: 'f', familyId: 'che' })]);
    roundTrip(s, 'mini', 'joy', 'wife');
  });

  it('a second mother: the extra mother is taken back, the real one stays', () => {
    const s = snap([person('ma', { gender: 'f' }), person('lissy', { gender: 'f' }), person('joy', { gender: 'm', motherId: 'ma' })]);
    const { back } = roundTrip(s, 'lissy', 'joy', 'mother');
    expect(back.people.find((p) => p.id === 'joy')!.motherId).toBe('ma');
  });

  it('a father with one wife: both come off', () => {
    const s = snap([person('baby', { gender: 'm', spouseIds: ['molly'] }), person('molly', { gender: 'f', familyId: 'che', spouseIds: ['baby'] }), person('annu', { gender: 'f' })]);
    roundTrip(s, 'baby', 'annu', 'father');
  });
});

describe('when Undo can\'t be done cleanly', () => {
  it('someone else changed one of the people meanwhile: nothing is undone', () => {
    const s = snap([person('joy', { gender: 'm' }), person('jojy', { gender: 'm' })]);
    const after = applyEdits(s, linkExistingEdits(s, 'jojy', 'joy', 'brother'));
    const now = applyEdits(after, [{ op: 'putPerson', person: { id: 'jojy', legalName: 'Joseph' } }]);
    expect(undoEdits(s, after, now)).toBeNull();
  });
  it('a change to someone the link did not touch does not matter; the stamp alone does not either', () => {
    const s = snap([person('joy', { gender: 'm' }), person('jojy', { gender: 'm' }), person('tina', { gender: 'f' })]);
    const after = applyEdits(s, linkExistingEdits(s, 'jojy', 'joy', 'brother'));
    const now = applyEdits(after, [{ op: 'putPerson', person: { id: 'tina', legalName: 'Tina K' } }]);
    const restamped = { ...now, people: now.people.map((p) => ({ ...p, updatedAt: '2027-01-01' })) };
    expect(undoEdits(s, after, restamped)).not.toBeNull();
  });
});

describe('the Undo is conditional on the server (code review M1)', () => {
  /** Build the Undo on the phone's view, then apply it to a server copy someone else changed meanwhile. */
  function onMovedServer(s: Snapshot, existing: string, anchor: string, rel: Relation, elsewhere: Parameters<typeof applyEdits>[1]) {
    const after = applyEdits(s, linkExistingEdits(s, existing, anchor, rel));
    const undo = undoOp(undoEdits(s, after, after)!, anchor);
    const server = applyEdits(after, elsewhere);
    const r = applyEditsResult(server, undo);
    return { server, r };
  }

  it('a father another phone replaced: the whole Undo is refused and the new father stays', () => {
    const s = snap([person('mariakutty', { gender: 'f', familyId: 'che' }), person('jojy', { gender: 'm', motherId: 'mariakutty' }), person('ouseph', { gender: 'm' }), person('thomas', { gender: 'm' })]);
    const { server, r } = onMovedServer(s, 'ouseph', 'jojy', 'father', [
      { op: 'deletePerson', id: 'ouseph' },
      { op: 'putPerson', person: { id: 'jojy', fatherId: 'thomas' } },
    ]);
    expect(r.rejected).toHaveLength(1);
    expect(shape(r.snapshot)).toEqual(shape(server));
  });

  it('a wife link another phone took back: refused whole', () => {
    const s = snap([person('joy', { gender: 'm' }), person('mini', { gender: 'f', familyId: 'che' })]);
    const { server, r } = onMovedServer(s, 'mini', 'joy', 'wife', [{ op: 'unlinkSpouse', id: 'joy', spouseId: 'mini' }]);
    expect(r.rejected).toHaveLength(1);
    expect(shape(r.snapshot)).toEqual(shape(server));
  });

  it('a second mother another phone unlinked: refused whole', () => {
    const s = snap([person('ma', { gender: 'f' }), person('lissy', { gender: 'f' }), person('joy', { gender: 'm', motherId: 'ma' })]);
    const { server, r } = onMovedServer(s, 'lissy', 'joy', 'mother', [{ op: 'unlinkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }]);
    expect(r.rejected).toHaveLength(1);
    expect(shape(r.snapshot)).toEqual(shape(server));
  });

  it('an unnamed father made by the link and named meanwhile: refused whole', () => {
    const s = snap([person('joy', { gender: 'm' }), person('jojy', { gender: 'm' })]);
    const after = applyEdits(s, linkExistingEdits(s, 'jojy', 'joy', 'brother'));
    const ph = after.people.find((p) => p.isPlaceholder)!;
    const { server, r } = onMovedServer(s, 'jojy', 'joy', 'brother', []);
    void server;
    const named = applyEdits(after, [{ op: 'putPerson', person: { id: ph.id, calledName: 'Kuttan', isPlaceholder: false } }]);
    const undo = undoOp(undoEdits(s, after, after)!, 'joy');
    const r2 = applyEditsResult(named, undo);
    expect(r.rejected).toEqual([]);
    expect(r2.rejected).toHaveLength(1);
    expect(r2.snapshot.people.filter((p) => p.fatherId === ph.id).map((p) => p.id).sort()).toEqual(['jojy', 'joy']);
  });
});

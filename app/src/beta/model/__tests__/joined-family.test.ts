import { describe, expect, it } from 'vitest';

import { addFamilyEdit, addPersonEdits, applyEdits, removePersonEdits, type PersonFields } from '../edits';
import { familyBornCount, familyRemoval, pagePeople } from '../familyPage';
import { TreeIndex } from '../graph';
import { birthFamilyId } from '../labels';
import { removeSheetText } from '../removeSheet';
import type { Edit, Person, Snapshot } from '../types';

/**
 * The joined-family bug (_bmad-output/planning-artifacts/joined-family-bug.md, 29 Dec 2026):
 * removing a wife or child born in another family marked the person left behind as "added from"
 * that family, so it showed them under "Not linked yet" and could not be removed.
 */

const FAMILIES = [
  { id: 'kok', name: 'Kokkad' },
  { id: 'mmm', name: 'Mathew' },
];
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[], families = FAMILIES): Snapshot => ({ tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families, people });
const apply = (s: Snapshot, edits: Edit[]): Snapshot => applyEdits(s, edits) as Snapshot;
/** The beta-12 family (remove-sheet.test.ts): Ouseph and Mariakutty, Joy, his wife Mini (born elsewhere), Tony and Tina. */
const beta12 = (): Snapshot =>
  snap(
    [
      person('ouseph', { gender: 'm', spouseIds: ['mariakutty'] }),
      person('mariakutty', { gender: 'f', familyId: null, inMemory: true, spouseIds: ['ouseph'] }),
      person('joy', { gender: 'm', birthDate: '1964', fatherId: 'ouseph', motherId: 'mariakutty', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'mmm', birthDate: '1967', spouseIds: ['joy'] }),
      person('tony', { gender: 'm', birthDate: '1990', fatherId: 'joy', motherId: 'mini' }),
      person('tina', { gender: 'f', birthDate: '1993', fatherId: 'joy', motherId: 'mini' }),
    ],
  );
const f = (over: Partial<PersonFields> = {}): PersonFields => ({ calledName: 'Test Wife', gender: 'f', inMemory: false, familyId: null, ...over });

describe('joined-family bug', () => {
  it('add a family and a wife born in it, then remove her: Joy is unchanged and the family can be removed', () => {
    // Joy, born a Kokkad, married to Mini (born a Mathew).
    let s = snap([
      person('ouseph', { gender: 'm', birthDate: '1938' }),
      person('joy', { gender: 'm', birthDate: '1964', fatherId: 'ouseph', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'mmm', birthDate: '1967', spouseIds: ['joy'] }),
    ]);
    const { family, edit } = addFamilyEdit('Test');
    s = apply(s, [edit]);
    const add = addPersonEdits(s, f({ familyId: family.id }), 'joy', 'wife');
    s = apply(s, add.edits);
    expect(s.people.find((p) => p.id === 'joy')!.joinedFamilyId).toBeUndefined();
    const joyBefore = JSON.stringify({ ...s.people.find((p) => p.id === 'joy'), spouseIds: undefined });

    const edits = removePersonEdits(s, add.personId);
    expect(edits.some((e) => e.op === 'putPerson' && e.person.id === 'joy')).toBe(false);
    s = apply(s, edits);
    const joy = s.people.find((p) => p.id === 'joy')!;
    expect(JSON.stringify({ ...joy, spouseIds: undefined })).toBe(joyBefore);
    const index = new TreeIndex(s);
    expect(pagePeople(index, family.id).ids).not.toContain('joy');
    expect(familyRemoval(familyBornCount(index, family.id), index.families.length)).toBe('remove');
  });

  it('removing a child born elsewhere does not give the child\'s family to a parent born in another family', () => {
    // Anu, born a Mathew, with no husband in the tree; her daughter Tina was born a Kokkad.
    const s = snap([person('anu', { gender: 'f', familyId: 'mmm', birthDate: '1960' }), person('tina', { gender: 'f', birthDate: '1993', motherId: 'anu' })]);
    const edits = removePersonEdits(s, 'tina');
    expect(edits).toEqual([{ op: 'deletePerson', id: 'tina' }]);
    expect(new TreeIndex(apply(s, edits)).get('anu')!.joinedFamilyId).toBeUndefined();
  });

  it('a stranded person with no family of their own is still kept, as "Not linked yet"', () => {
    const s = snap([person('anu', { gender: 'f', familyId: null, birthDate: '1960' }), person('tina', { gender: 'f', birthDate: '1993', motherId: 'anu' })]);
    expect(removePersonEdits(s, 'tina')).toEqual([
      { op: 'putPerson', person: { id: 'anu', joinedFamilyId: 'kok' } },
      { op: 'deletePerson', id: 'tina' },
    ]);
    expect(pagePeople(new TreeIndex(apply(s, removePersonEdits(s, 'tina'))), 'kok').joined.map((p) => p.id)).toEqual(['anu']);
  });

  it('the Remove sheet and the edits agree: the people it says stay "in the X family, not linked yet" are exactly the ones kept there', () => {
    const fixtures = [beta12(), snap([person('anu', { gender: 'f', familyId: null }), person('tina', { gender: 'f', motherId: 'anu' }), person('roy', { gender: 'm', spouseIds: ['tina'] })])];
    // beta12 with Mariakutty born elsewhere and with no family.
    const b = beta12();
    b.people.find((p) => p.id === 'mini')!.familyId = null;
    fixtures.push(b);
    for (const s of fixtures) {
      const index = new TreeIndex(s);
      for (const p of s.people) {
        const text = removeSheetText(s, p.id);
        const said = new Set(
          s.people.filter((q) => q.id !== p.id && q.calledName.trim() && new RegExp(`\\b${q.calledName.trim()} stays in the .* family, not linked yet`).test(text)).map((q) => q.id),
        );
        const kept = new Set(removePersonEdits(s, p.id).flatMap((e) => (e.op === 'putPerson' && e.person.joinedFamilyId ? [e.person.id] : [])));
        expect([...said].sort(), `${p.id}: ${text}`).toEqual([...kept].sort());
        // Nobody born in a family is ever kept on another family's page.
        for (const id of kept) expect(birthFamilyId(index, index.get(id)!)).toBeNull();
      }
    }
  });

  it('the family can be removed while only people added from it (not born in it) show on its page', () => {
    const s = snap([person('joy', { gender: 'm', birthDate: '1964' }), person('rita', { gender: 'f', familyId: null, joinedFamilyId: 'mmm' })]);
    const index = new TreeIndex(s);
    expect(pagePeople(index, 'mmm').ids).toContain('rita');
    expect(familyBornCount(index, 'mmm')).toBe(0);
    expect(familyRemoval(familyBornCount(index, 'mmm'), index.families.length)).toBe('remove');
    expect(familyRemoval(familyBornCount(index, 'kok'), index.families.length)).toBe('has-people');
  });
});

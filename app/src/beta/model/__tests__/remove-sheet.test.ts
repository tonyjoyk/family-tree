import { describe, expect, it } from 'vitest';

import { applyEdits, removePersonEdits } from '../edits';
import { isMember, threadView } from '../familyPage';
import { TreeIndex } from '../graph';
import { removeSheetText } from '../removeSheet';
import type { Person, Snapshot } from '../types';

/** The Remove sheet body (backlog batch 1, spec section 3): one row of the table per test. */

const FAMILIES = [
  { id: 'kok', name: 'Kokkad' },
  { id: 'che', name: 'Chempakamattom' },
];
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families: FAMILIES, people });

/** The beta-12 family: Ouseph and Mariakutty, their son Joy, his wife Mini, Tony and Tina. Made-up dates. */
export function beta12(): Snapshot {
  return snap([
    person('ouseph', { gender: 'm', ageRecorded: 88, ageRecordedOn: '2026-12-26', spouseIds: ['mariakutty'] }),
    person('mariakutty', { gender: 'f', familyId: null, ageRecorded: 84, ageRecordedOn: '2026-12-26', inMemory: true, spouseIds: ['ouseph'] }),
    person('joy', { gender: 'm', birthDate: '1964-08-14', fatherId: 'ouseph', motherId: 'mariakutty', spouseIds: ['mini'] }),
    person('mini', { gender: 'f', familyId: 'che', birthDate: '1967-01-05', spouseIds: ['joy'] }),
    person('tony', { gender: 'm', birthDate: '1990-12-26', fatherId: 'joy', motherId: 'mini' }),
    person('tina', { gender: 'f', birthDate: '1993-03-09', fatherId: 'joy', motherId: 'mini' }),
  ]);
}

/** Joy, Mini and their children, with no one above Joy. */
const joyFamily = (kids: string[]) =>
  snap([
    person('joy', { gender: 'm', birthDate: '1964', spouseIds: ['mini'] }),
    person('mini', { gender: 'f', familyId: 'che', birthDate: '1967', spouseIds: ['joy'] }),
    ...kids.map((k, i) => person(k, { gender: i % 2 ? 'f' : 'm', birthDate: String(1990 + i), fatherId: 'joy', motherId: 'mini' })),
  ]);

describe('removeSheetText', () => {
  it('nobody stays: one sentence', () => {
    expect(removeSheetText(snap([person('solo', { gender: 'm' })]), 'solo')).toBe("This removes Solo for everyone and can't be undone.");
  });

  it('wife and children stay, three or fewer, the page stays whole: their names', () => {
    expect(removeSheetText(joyFamily(['tony', 'tina']), 'joy')).toBe("Mini, Tony and Tina stay in the tree. Removing Joy can't be undone.");
  });

  it('the beta-12 family splits when Joy goes: the sentence says so', () => {
    expect(removeSheetText(beta12(), 'joy')).toBe("Mini, Tony and Tina stay in the tree, not linked to the rest of the family. Removing Joy can't be undone.");
  });

  it('one person stays', () => {
    const s = snap([person('joy', { gender: 'm', birthDate: '1964' }), person('tony', { gender: 'm', birthDate: '1990', fatherId: 'joy' })]);
    expect(removeSheetText(s, 'joy')).toBe("Tony stays in the tree. Removing Joy can't be undone.");
  });

  it('more than three stay: the roles, not "5 of Joy\'s relatives"', () => {
    expect(removeSheetText(joyFamily(['tony', 'tina', 'appu', 'anu']), 'joy')).toBe("Joy's wife and 4 children stay in the tree. Removing Joy can't be undone.");
  });

  it('one of three or fewer has no name: the roles', () => {
    const s = joyFamily(['tony', 'tina']);
    s.people.find((p) => p.id === 'tina')!.calledName = '';
    expect(removeSheetText(s, 'joy')).toBe("Joy's wife and 2 children stay in the tree. Removing Joy can't be undone.");
  });

  it('the wife would drop off the page: she stays in the family, not linked yet; she is not counted twice', () => {
    const s = snap([
      person('ouseph', { gender: 'm', birthDate: '1938' }),
      person('joy', { gender: 'm', birthDate: '1964', fatherId: 'ouseph', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'che', birthDate: '1967', spouseIds: ['joy'] }),
    ]);
    const text = removeSheetText(s, 'joy');
    expect(text).toBe("Mini stays in the Kokkad family, not linked yet. Removing Joy can't be undone.");
    expect(text.match(/Mini/g)).toHaveLength(1);
    // And the page after says the same: Mini under "Not linked yet" on the Kokkad page.
    const after = new TreeIndex(applyEdits(s, removePersonEdits(s, 'joy')));
    const loose = threadView(after, 'kok').find((sec) => sec.key === 'loose')!;
    expect(loose.rows.filter((r) => isMember(r.row)).map((r) => isMember(r.row) && r.row.person.id)).toEqual(['mini']);
  });

  it('a mother would drop off the page (removing Tina; her mother is Anu)', () => {
    const s = snap([person('anu', { gender: 'f', familyId: 'che', birthDate: '1960' }), person('tina', { gender: 'f', birthDate: '1993', motherId: 'anu' })]);
    expect(removeSheetText(s, 'tina')).toBe("Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone.");
  });

  it('both kinds at once: the plain sentence first', () => {
    const s = snap([
      person('anu', { gender: 'f', familyId: 'che', birthDate: '1960' }),
      person('tina', { gender: 'f', birthDate: '1993', motherId: 'anu', spouseIds: ['roy'] }),
      person('roy', { gender: 'm', birthDate: '1990', spouseIds: ['tina'] }),
    ]);
    expect(removeSheetText(s, 'tina')).toBe("Roy stays in the tree. Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone.");
  });

  it('no name: "This removes them…", never "this person" twice', () => {
    const s = snap([person('x', { calledName: '', gender: 'm' }), person('tony', { gender: 'm', fatherId: 'x' })]);
    expect(removeSheetText(s, 'x')).toBe("This removes them for everyone and can't be undone.");
  });

  it('never "but will no longer be linked", at most three sentences, straight apostrophes', () => {
    for (const [s, id] of [
      [beta12(), 'joy'],
      [joyFamily(['tony', 'tina', 'appu', 'anu']), 'joy'],
      [beta12(), 'tina'],
      [beta12(), 'ouseph'],
    ] as const) {
      const text = removeSheetText(s, id);
      expect(text).not.toMatch(/no longer be linked|\u2019/);
      expect(text.split('. ').length).toBeLessThanOrEqual(3);
    }
  });
});

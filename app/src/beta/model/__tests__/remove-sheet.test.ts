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

  it('a father: what his children lose, in place of who stays (audit L1)', () => {
    expect(removeSheetText(joyFamily(['tony', 'tina']), 'joy')).toBe("Tony and Tina will have no father. Removing Joy can't be undone.");
  });

  it('the beta-12 family splits when Joy goes: what the children lose comes first (audit L1)', () => {
    expect(removeSheetText(beta12(), 'joy')).toBe("Tony and Tina will have no father. Removing Joy can't be undone.");
  });

  it('one person stays', () => {
    const s = snap([person('joy', { gender: 'm', birthDate: '1964' }), person('tony', { gender: 'm', birthDate: '1990', fatherId: 'joy' })]);
    expect(removeSheetText(s, 'joy')).toBe("Tony will have no father. Removing Joy can't be undone.");
  });

  it('more than two children: counted (UX-COPY 8)', () => {
    expect(removeSheetText(joyFamily(['tony', 'tina', 'appu', 'anu']), 'joy')).toBe("Tony and 3 others will have no father. Removing Joy can't be undone.");
  });

  it('a child with no name: the role', () => {
    const s = joyFamily(['tony', 'tina']);
    s.people.find((p) => p.id === 'tina')!.calledName = '';
    expect(removeSheetText(s, 'joy')).toBe("Joy's 2 children will have no father. Removing Joy can't be undone.");
  });

  it('the wife with no family of her own would drop off the page: she stays in the family, not linked yet; she is not counted twice', () => {
    const s = snap([
      person('ouseph', { gender: 'm', birthDate: '1938' }),
      person('joy', { gender: 'm', birthDate: '1964', fatherId: 'ouseph', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: null, birthDate: '1967', spouseIds: ['joy'] }),
    ]);
    const text = removeSheetText(s, 'joy');
    expect(text).toBe("Mini stays in the Kokkad family, not linked yet. Removing Joy can't be undone.");
    expect(text.match(/Mini/g)).toHaveLength(1);
    // And the page after says the same: Mini under "Not linked yet" on the Kokkad page.
    const after = new TreeIndex(applyEdits(s, removePersonEdits(s, 'joy')));
    const loose = threadView(after, 'kok').find((sec) => sec.key === 'loose')!;
    expect(loose.rows.filter((r) => isMember(r.row)).map((r) => isMember(r.row) && r.row.person.id)).toEqual(['mini']);
  });

  it('a mother with no family of her own would drop off the page (removing Tina; her mother is Anu)', () => {
    const s = snap([person('anu', { gender: 'f', familyId: null, birthDate: '1960' }), person('tina', { gender: 'f', birthDate: '1993', motherId: 'anu' })]);
    expect(removeSheetText(s, 'tina')).toBe("Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone.");
  });

  it('both kinds at once: the plain sentence first', () => {
    const s = snap([
      person('anu', { gender: 'f', familyId: null, birthDate: '1960' }),
      person('tina', { gender: 'f', birthDate: '1993', motherId: 'anu', spouseIds: ['roy'] }),
      person('roy', { gender: 'm', birthDate: '1990', spouseIds: ['tina'] }),
    ]);
    expect(removeSheetText(s, 'tina')).toBe("Roy stays in the tree. Anu stays in the Kokkad family, not linked yet. Removing Tina can't be undone.");
  });

  it('a stranded person with no name: the role names them (code review m3)', () => {
    const wife = snap([
      person('ouseph', { gender: 'm', birthDate: '1938' }),
      person('joy', { gender: 'm', birthDate: '1964', fatherId: 'ouseph', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: null, calledName: '', spouseIds: ['joy'] }),
    ]);
    expect(removeSheetText(wife, 'joy')).toBe("Joy's wife stays in the Kokkad family, not linked yet. Removing Joy can't be undone.");
    const mother = snap([person('anu', { gender: 'f', familyId: null, calledName: ' ' }), person('tina', { gender: 'f', birthDate: '1993', motherId: 'anu' })]);
    expect(removeSheetText(mother, 'tina')).toBe("Tina's mother stays in the Kokkad family, not linked yet. Removing Tina can't be undone.");
  });

  it('QA of batch 1: someone born in another family is never "in the X family, not linked yet" for their husband\'s or wife\'s family; they stay in the tree', () => {
    // Removing Mini (born a Chempakamattom): Joy, a Kokkad with his parents there, only leaves her family page.
    const s = beta12();
    s.people.find((p) => p.id === 'mariakutty')!.familyId = 'kok';
    const mini = removeSheetText(s, 'mini');
    expect(mini).toBe("Tony and Tina will have no mother. Removing Mini can't be undone.");
    expect(mini).not.toMatch(/Chempakamattom|not linked/);
    // The data agrees with the sheet (joined-family bug, 29 Dec 2026): Joy is not kept on her family page.
    const after = new TreeIndex(applyEdits(s, removePersonEdits(s, 'mini')));
    expect(after.get('joy')!.joinedFamilyId).toBeUndefined();
    // Removing Joy: Mini, born a Chempakamattom, stays in the tree (her own family is unchanged).
    const wife = snap([
      person('ouseph', { gender: 'm', birthDate: '1938' }),
      person('joy', { gender: 'm', birthDate: '1964', fatherId: 'ouseph', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'che', birthDate: '1967', spouseIds: ['joy'] }),
    ]);
    expect(removeSheetText(wife, 'joy')).toBe("Mini stays in the tree. Removing Joy can't be undone.");
  });

  it('QA of batch 1: a married-in wife removed (Leela, Rosamma): her Kokkad husband just stays in the tree', () => {
    const s = snap([
      person('ouseph', { gender: 'm', birthDate: '1938' }),
      person('baby', { gender: 'm', birthDate: '1968', fatherId: 'ouseph', spouseIds: ['leela'] }),
      person('leela', { gender: 'f', familyId: 'che', birthDate: '1970', spouseIds: ['baby'] }),
      person('varkey', { gender: 'm', birthDate: '1960', fatherId: 'ouseph', spouseIds: ['rosamma'] }),
      person('rosamma', { gender: 'f', familyId: 'che', birthDate: '1962', spouseIds: ['varkey'] }),
      ...['anu', 'biju', 'cicily', 'dani'].map((k, i) => person(k, { gender: i % 2 ? 'm' : 'f', birthDate: String(1985 + i), fatherId: 'varkey', motherId: 'rosamma' })),
    ]);
    expect(removeSheetText(s, 'leela')).toBe("Baby stays in the tree. Removing Leela can't be undone.");
    expect(removeSheetText(s, 'rosamma')).toBe("Anu and 3 others will have no mother. Removing Rosamma can't be undone.");
  });

  it('QA of batch 1: a mother born in another family is not mentioned when her daughter is removed', () => {
    const s = snap([person('anu', { gender: 'f', familyId: 'che', birthDate: '1960' }), person('tina', { gender: 'f', birthDate: '1993', motherId: 'anu' })]);
    expect(removeSheetText(s, 'tina')).toBe("This removes Tina for everyone and can't be undone.");
  });

  it('QA of batch 1: leaving a husband\'s family page is not "not linked to the rest of the family"', () => {
    // Mini's parents are on the Chempakamattom page; without her, Joy (a Kokkad) leaves its main lines.
    const s = beta12();
    s.people.push(person('appan', { gender: 'm', familyId: 'che', birthDate: '1940' }));
    s.people.find((p) => p.id === 'mini')!.fatherId = 'appan';
    expect(removeSheetText(s, 'mini')).toBe("Tony and Tina will have no mother. Removing Mini can't be undone.");
  });

  it('the people who stay keep the main lines while the rest leave them: no "not linked to the rest of the family" (code review m4)', () => {
    // Joy and Annie both born here; Annie has no parents. Without Joy, Annie and the children (three born
    // here) stay on top and Ouseph alone goes under "Not linked yet": it is not Annie who is cut off.
    const s = snap([
      person('ouseph', { gender: 'm', birthDate: '1938' }),
      person('joy', { gender: 'm', birthDate: '1964', fatherId: 'ouseph', spouseIds: ['annie'] }),
      person('annie', { gender: 'f', birthDate: '1967', spouseIds: ['joy'] }),
      person('tony', { gender: 'm', birthDate: '1990', fatherId: 'joy', motherId: 'annie' }),
      person('tina', { gender: 'f', birthDate: '1993', fatherId: 'joy', motherId: 'annie' }),
    ]);
    expect(removeSheetText(s, 'joy')).toBe("Tony and Tina will have no father. Removing Joy can't be undone.");
    const after = new TreeIndex(applyEdits(s, removePersonEdits(s, 'joy')));
    expect(threadView(after, 'kok').map((sec) => sec.key)).toEqual(['main', 'loose']);
  });

  it('no name: "This removes them…", never "this person" twice', () => {
    const s = snap([person('x', { calledName: '', gender: 'm' }), person('tony', { gender: 'm', fatherId: 'x', extraFatherIds: [] }), person('dad', { gender: 'm' })]);
    s.people.find((p) => p.id === 'tony')!.extraFatherIds = ['dad'];
    expect(removeSheetText(s, 'x')).toBe("This removes them for everyone and can't be undone.");
  });

  it('no name, with children who would have no father or mother: what they lose (UX audit B1)', () => {
    const s = snap([person('x', { calledName: '', gender: 'f' }), ...['annie', 'ben', 'clara'].map((k) => person(k, { motherId: 'x' }))]);
    expect(removeSheetText(s, 'x')).toBe("Annie and 2 others will have no mother. This can't be undone.");
    const one = snap([person('x', { calledName: '', gender: 'f', isPlaceholder: true }), person('annie', { motherId: 'x' })]);
    expect(removeSheetText(one, 'x')).toBe("Annie will have no mother. This can't be undone.");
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

describe('audit L1: the Remove sheet says what the children lose (sample names)', () => {
  const rosa = (kids: number, extra = false) =>
    snap([
      person('thomas', { calledName: 'Thomas Gomez', gender: 'm', spouseIds: ['rosa'] }),
      person('rosa', { calledName: 'Rosa', gender: 'f', familyId: 'che', spouseIds: ['thomas'] }),
      person('lucy', { calledName: 'Lucy Paul', gender: 'f' }),
      ...['Annie', 'Ben', 'Clara', 'David', 'Elsa', 'Fred', 'Gina', 'Hari', 'Ivan', 'Jaya'].slice(0, kids).map((n, i) =>
        person(n.toLowerCase(), { calledName: n, gender: i % 2 ? 'm' : 'f', birthDate: String(1980 + i), fatherId: 'thomas', motherId: 'rosa', ...(extra && i === 0 ? { extraMotherIds: ['lucy'] } : {}) }),
      ),
    ]);
  it('one line: "Annie and 9 others will have no mother."', () => {
    expect(removeSheetText(rosa(10), 'rosa')).toBe("Annie and 9 others will have no mother. Removing Rosa can't be undone.");
  });
  it('one child, two children', () => {
    expect(removeSheetText(rosa(1), 'rosa')).toBe("Annie will have no mother. Removing Rosa can't be undone.");
    expect(removeSheetText(rosa(2), 'rosa')).toBe("Annie and Ben will have no mother. Removing Rosa can't be undone.");
  });
  it('a child who keeps a second mother is not counted; none left: who stays, as before', () => {
    expect(removeSheetText(rosa(2, true), 'rosa')).toBe("Ben will have no mother. Removing Rosa can't be undone.");
    expect(removeSheetText(rosa(1, true), 'rosa')).toBe("Thomas Gomez and Annie stay in the tree. Removing Rosa can't be undone.");
  });
});

describe('the split fix (code review C1): the part with a born-here head of a line, then the most born-here people, stays on top', () => {
  const sections = (s: Snapshot) =>
    threadView(new TreeIndex(s), 'kok').map((sec) => ({ key: sec.key, title: sec.title, ids: sec.rows.filter((r) => isMember(r.row)).map((r) => (isMember(r.row) ? r.row.person.id : '')), labels: sec.rows.map((r) => r.household?.label ?? null).filter(Boolean) }));

  it('removing Joy from the beta-12 family: Ouseph and Mariakutty stay under ELDEST FIRST; Mini, Tony and Tina are a household under NOT LINKED YET', () => {
    const s = beta12();
    const after = applyEdits(s, removePersonEdits(s, 'joy'));
    expect(sections(after)).toEqual([
      { key: 'main', title: 'Eldest first', ids: ['ouseph', 'mariakutty'], labels: [] },
      { key: 'loose', title: 'Not linked yet · 3 people', ids: ['mini', 'tony', 'tina'], labels: ['Mini, Tony and Tina'] },
    ]);
    // The sheet says what the children lose (audit L1).
    expect(removeSheetText(s, 'joy')).toContain('Tony and Tina will have no father.');
  });

  it('before removing anyone the page is whole, as before', () => {
    expect(sections(beta12()).map((x) => x.ids)).toEqual([['ouseph', 'mariakutty', 'joy', 'mini', 'tony', 'tina']]);
  });

  it('a lone elder born here never takes the top from the family: the most born-here people win, not the eldest head', () => {
    const s = snap([
      person('ouseph', { gender: 'm', birthDate: '1930' }),
      person('jojy', { gender: 'm', birthDate: '1962', spouseIds: ['jaya'] }),
      person('jaya', { gender: 'f', familyId: null, spouseIds: ['jojy'] }),
      person('kiran', { gender: 'm', birthDate: '1992', fatherId: 'jojy', motherId: 'jaya' }),
    ]);
    expect(sections(s).map((x) => x.ids)).toEqual([['jojy', 'jaya', 'kiran'], ['ouseph']]);
  });

  it('a stray elder added to the beta-12 family goes under NOT LINKED YET', () => {
    const s = beta12();
    s.people.push(person('kunjappan', { gender: 'm', birthDate: '1925' }));
    expect(sections(s).map((x) => x.ids)).toEqual([['ouseph', 'mariakutty', 'joy', 'mini', 'tony', 'tina'], ['kunjappan']]);
  });

  it('an undated founder keeps the top over a dated stray', () => {
    const s = snap([
      person('ouseph', { gender: 'm', spouseIds: ['mariakutty'] }),
      person('mariakutty', { gender: 'f', familyId: 'che', spouseIds: ['ouseph'] }),
      person('joy', { gender: 'm', fatherId: 'ouseph', motherId: 'mariakutty' }),
      person('kunjappan', { gender: 'm', birthDate: '1925' }),
    ]);
    expect(sections(s).map((x) => x.ids)).toEqual([['ouseph', 'mariakutty', 'joy'], ['kunjappan']]);
  });

  it('an unlinked older couple never takes the top from the family', () => {
    const s = beta12();
    s.people.push(
      person('varkey', { gender: 'm', birthDate: '1920', spouseIds: ['eliamma'] }),
      person('eliamma', { gender: 'f', familyId: 'che', birthDate: '1922', spouseIds: ['varkey'] }),
    );
    const secs = sections(s);
    expect(secs.map((x) => x.ids)).toEqual([['ouseph', 'mariakutty', 'joy', 'mini', 'tony', 'tina'], ['varkey', 'eliamma']]);
    expect(secs[1].labels).toEqual(['Varkey and Eliamma']);
  });

  it('after removing Joy, Ouseph stays on top even with a dated stray elder on the page', () => {
    const s = beta12();
    s.people.push(person('kunjappan', { gender: 'm', birthDate: '1925' }));
    const after = applyEdits(s, removePersonEdits(s, 'joy'));
    expect(sections(after).map((x) => x.ids)).toEqual([['ouseph', 'mariakutty'], ['kunjappan', 'mini', 'tony', 'tina']]);
  });

  it('ties (heads with no age): the most people born here, then the most people', () => {
    // Born here: Babu and his son (2) against Lissy alone with a married-in husband and his mother (1).
    const born = snap([
      person('lissy', { gender: 'f', spouseIds: ['roy'] }),
      person('roy', { gender: 'm', familyId: 'che', spouseIds: ['lissy'], motherId: 'roymother' }),
      person('roymother', { gender: 'f', familyId: 'che' }),
      person('babu', { gender: 'm' }),
      person('binu', { gender: 'm', fatherId: 'babu' }),
    ]);
    expect(sections(born)[0].ids).toEqual(['babu', 'binu']);
    // Same number born here (1 each): the group with more people on the page.
    const people = snap([person('babu', { gender: 'm' }), person('lissy', { gender: 'f', spouseIds: ['roy'] }), person('roy', { gender: 'm', familyId: 'che', spouseIds: ['lissy'] })]);
    expect(sections(people)[0].ids).toEqual(['lissy', 'roy']);
  });

  it('a group with no born-here head (a married-in mother over her children) never beats one with a head', () => {
    const s = snap([
      person('kunjamma', { gender: 'f' }),
      person('mini', { gender: 'f', familyId: 'che', birthDate: '1967' }),
      person('tony', { gender: 'm', birthDate: '1990', motherId: 'mini' }),
      person('tina', { gender: 'f', birthDate: '1993', motherId: 'mini' }),
    ]);
    expect(sections(s).map((x) => x.ids)).toEqual([['kunjamma'], ['mini', 'tony', 'tina']]);
  });
});

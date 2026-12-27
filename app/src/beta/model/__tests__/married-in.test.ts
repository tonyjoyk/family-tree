import { describe, expect, it } from 'vitest';

import { addPersonEdits, applyEdits, joinLinkEdits, removePersonEdits, setJoinedFamilyEdits, strandedByRemoval, updatePersonEdits, type PersonFields } from '../edits';
import { ageView, childrenFamilies, familyCards, familyCount, isMember, joinCandidates, memberLine, pagePeople, seniorityView, type ChildrenRow, type PageMember, type PageRow } from '../familyPage';
import { TreeIndex } from '../graph';
import { otherFamilies, searchLine } from '../labels';
import { searchPeople } from '../search';
import type { Person, Snapshot } from '../types';

/** Placement rules for people who married in (beta-married-in-flow.md). */

const today = new Date('2026-12-26T12:00:00');
const FAMILIES = [
  { id: 'kok', name: 'Kokkad' },
  { id: 'che', name: 'Chempakamattom' },
  { id: 'put', name: 'Puthenpurakkal' },
];

function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families: FAMILIES, people });
const ids = (rows: PageRow[]) => rows.filter(isMember).map((r) => r.person.id);
const after = (s: Snapshot, edits: ReturnType<typeof setJoinedFamilyEdits>) => applyEdits(s, edits);

describe('the four placement rules', () => {
  it('1 born in, 2 husband or wife: both on the page and counted', () => {
    const s = snap([person('joy', { gender: 'm', spouseIds: ['mini'] }), person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] })]);
    const index = new TreeIndex(s);
    const page = pagePeople(index, 'kok');
    expect(page.bornIn.map((p) => p.id)).toEqual(['joy']);
    expect(page.under.get('joy')?.map((m) => [m.kind, m.person.id])).toEqual([['spouse', 'mini']]);
    expect(familyCount(index, 'kok')).toBe(2);
    expect(familyCount(index, 'che')).toBe(2); // Mini counts in both; Joy is on her page too.
  });

  it('3 a mother of a child born here, with no husband link, gets her own row one generation up', () => {
    const s = snap([
      person('ouseph', { gender: 'm', birthDate: '1930' }),
      person('tony', { gender: 'm', birthDate: '1990', fatherId: 'joy', motherId: 'mini' }),
      person('joy', { gender: 'm', birthDate: '1960', fatherId: 'ouseph', familyId: 'put' }),
      person('mini', { gender: 'f', familyId: 'che', birthDate: '1962' }),
    ]);
    // Tony is born in Kokkad; his father Joy is (oddly) Puthenpurakkal, his mother Mini Chempakamattom.
    const index = new TreeIndex(s);
    const page = pagePeople(index, 'kok');
    expect(page.parents.map((m) => m.person.id).sort()).toEqual(['joy', 'mini']);
    expect(familyCount(index, 'kok')).toBe(4);
    const sections = seniorityView(index, 'kok');
    const tonyGen = sections.find((sec) => ids(sec.rows).includes('tony'))!;
    const miniGen = sections.find((sec) => ids(sec.rows).includes('mini'))!;
    expect(sections.indexOf(miniGen)).toBe(sections.indexOf(tonyGen) - 1);
    const mini = miniGen.rows.find((r) => isMember(r) && r.person.id === 'mini') as PageMember;
    expect(memberLine(index, mini, 'kok', today)).toBe("Tony's mother · from the Chempakamattom family");
    expect(memberLine(index, mini, 'kok', today, true)).toBe("Tony's mother · age 64");
  });

  it('3 a mother sits under the child\'s other parent when that parent is on the page', () => {
    const s = snap([person('joy', { gender: 'm' }), person('mini', { gender: 'f', familyId: 'che' }), person('tony', { gender: 'm', fatherId: 'joy', motherId: 'mini' })]);
    const index = new TreeIndex(s);
    expect(pagePeople(index, 'kok').under.get('joy')?.map((m) => [m.kind, m.person.id, m.child?.id])).toEqual([['parent', 'mini', 'tony']]);
    const g1 = seniorityView(index, 'kok')[0];
    expect(ids(g1.rows)).toEqual(['joy', 'mini']);
  });

  it('4 added here and not linked: under "Not linked yet", counted, with the family line', () => {
    const s = snap([
      person('ouseph', { gender: 'm', birthDate: '1938', spouseIds: ['mariakutty'] }),
      person('mariakutty', { gender: 'f', familyId: null, spouseIds: ['ouseph'] }),
      person('mini', { gender: 'f', familyId: 'che', joinedFamilyId: 'kok', birthDate: '1968' }),
      person('thomas', { gender: 'm' }),
      person('rosamma', { gender: 'f', familyId: null, joinedFamilyId: 'kok' }),
    ]);
    const index = new TreeIndex(s);
    expect(familyCount(index, 'kok')).toBe(5);
    const sections = seniorityView(index, 'kok');
    const loose = sections[sections.length - 1];
    expect(loose.title).toBe('Not linked yet · 3 people');
    expect(loose.hint).toBe('Tap a person to link them to this family.');
    expect(ids(loose.rows)).toEqual(['mini', 'thomas', 'rosamma']);
    const line = (id: string, byAge = false) => memberLine(index, loose.rows.find((r) => isMember(r) && r.person.id === id) as PageMember, 'kok', today, byAge);
    expect(line('mini')).toBe('from the Chempakamattom family');
    expect(line('mini', true)).toBe('from the Chempakamattom family · age 58');
    expect(line('rosamma')).toBe('No family yet');
    expect(line('thomas')).toBe('Kokkad family');
    // Still on her birth family's page, and Rosamma on "No family yet".
    expect(familyCount(index, 'che')).toBe(1);
    expect(pagePeople(index, null).bornIn.map((p) => p.id)).toContain('rosamma');
  });

  it('4 is read only when rules 1 to 3 do not place the person', () => {
    const s = snap([person('joy', { gender: 'm', spouseIds: ['mini'] }), person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'], joinedFamilyId: 'kok' })]);
    const index = new TreeIndex(s);
    const page = pagePeople(index, 'kok');
    expect(page.joined).toEqual([]);
    expect(page.ids).toEqual(['joy', 'mini']);
  });

  it('4 ignores a family that no longer exists, and a missing field changes nothing (old data)', () => {
    const s = snap([person('mini', { familyId: 'che', joinedFamilyId: 'gone' }), person('joy')]);
    const index = new TreeIndex(s);
    expect(familyCount(index, 'kok')).toBe(1);
    expect(otherFamilies(index, index.get('mini')!)).toEqual({ linked: [], notLinked: null });
  });

  it('4 a person added here waits under "Not linked yet" even when the graph connects them', () => {
    // Mini's brother married a Kokkad girl, so Mini is connected, but she is not linked to Kokkad herself.
    const s = snap([
      person('ph', { familyId: 'che', isPlaceholder: true, calledName: '' }),
      person('mini', { gender: 'f', familyId: 'che', fatherId: 'ph', joinedFamilyId: 'kok' }),
      person('bro', { gender: 'm', familyId: 'che', fatherId: 'ph', spouseIds: ['ammu'] }),
      person('ammu', { gender: 'f', spouseIds: ['bro'] }),
    ]);
    const sections = seniorityView(new TreeIndex(s), 'kok');
    expect(sections.map((sec) => sec.title)).toEqual(['Generation 1 · the eldest', 'Not linked yet']);
    expect(ids(sections[1].rows)).toEqual(['mini']);
  });

  it('home cards count rules 1 to 4; a married-in person counts in both families', () => {
    const s = snap([person('joy', { gender: 'm', spouseIds: ['mini'] }), person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] })]);
    const cards = familyCards(new TreeIndex(s)).map((c) => [c.family?.id ?? null, c.count]);
    expect(cards).toEqual([
      ['kok', 2],
      ['che', 2],
      ['put', 0],
    ]);
  });
});

describe('the "Children" row under a daughter who married out', () => {
  const tree = () =>
    snap([
      person('ph', { gender: 'm', isPlaceholder: true, calledName: '' }),
      person('joy', { gender: 'm', birthDate: '1960', fatherId: 'ph' }),
      person('annu', { gender: 'f', birthDate: '1963', fatherId: 'ph', spouseIds: ['saji'] }),
      person('saji', { gender: 'm', familyId: 'put', spouseIds: ['annu'] }),
      person('bibin', { gender: 'm', familyId: 'put', birthDate: '1990', fatherId: 'saji', motherId: 'annu' }),
      person('binu', { gender: 'm', familyId: 'put', birthDate: '1993', fatherId: 'saji', motherId: 'annu' }),
      person('baby', { gender: 'f', familyId: null, motherId: 'annu' }),
    ]);

  it('one row under the couple, elder first, with the family; the children are not counted', () => {
    const index = new TreeIndex(tree());
    expect(familyCount(index, 'kok')).toBe(3); // Joy, Annu, Saji
    const g1 = seniorityView(index, 'kok')[0];
    expect(g1.rows.map((r) => (isMember(r) ? r.person.id : `children:${r.children.map((c) => c.id).join(',')}`))).toEqual(['joy', 'annu', 'saji', 'children:bibin,binu']);
    const row = g1.rows[3] as ChildrenRow;
    expect(row.parent.id).toBe('annu');
    expect(childrenFamilies(index, row)).toBe('Puthenpurakkal family');
  });

  it('is not shown By age, nor for children with no family yet, nor on the children\'s own page', () => {
    const index = new TreeIndex(tree());
    expect(ageView(index, 'kok').flatMap((sec) => sec.rows).every(isMember)).toBe(true);
    expect(seniorityView(index, 'put').flatMap((sec) => sec.rows).every(isMember)).toBe(true);
  });

  it('a person linked as a daughter shows as a name, not a card', () => {
    const s = snap([person('tina', { gender: 'f' }), person('anu', { gender: 'f', familyId: 'che', motherId: 'tina' })]);
    const index = new TreeIndex(s);
    expect(familyCount(index, 'kok')).toBe(1);
    const rows = seniorityView(index, 'kok')[0].rows;
    expect(rows.map((r) => r.kind)).toEqual(['born', 'children']);
  });
});

describe('search and the person\'s other families', () => {
  it('finds people by the families they married into or were added from, with the result lines', () => {
    const s = snap([
      person('joy', { gender: 'm', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] }),
      person('rosa', { gender: 'f', familyId: 'che', joinedFamilyId: 'kok' }),
    ]);
    const index = new TreeIndex(s);
    expect(searchPeople(index, 'kokkad').map((p) => p.id)).toEqual(['joy', 'mini', 'rosa']);
    expect(searchLine(index, index.get('mini')!)).toBe("Joy's wife · from the Chempakamattom family");
    expect(searchLine(index, index.get('rosa')!)).toBe('Chempakamattom family · also in the Kokkad family');
    expect(otherFamilies(index, index.get('mini')!)).toEqual({ linked: ['kok'], notLinked: null });
    expect(otherFamilies(index, index.get('rosa')!)).toEqual({ linked: [], notLinked: 'kok' });
  });
});

describe('S4c candidates', () => {
  const s = snap([
    person('ouseph', { gender: 'm', birthDate: '1930', spouseIds: ['maria'] }),
    person('maria', { gender: 'f', familyId: null, spouseIds: ['ouseph'] }),
    person('joy', { gender: 'm', birthDate: '1960', fatherId: 'ouseph' }),
    person('thomas', { gender: 'm', birthDate: '1955' }),
    person('lissy', { gender: 'f', birthDate: '1965' }),
    person('mini', { gender: 'f', familyId: 'che', joinedFamilyId: 'kok' }),
  ]);
  const index = new TreeIndex(s);
  it('husband: men born here with no wife, elder first', () => {
    expect(joinCandidates(index, 'mini', 'kok', 'spouse').map((p) => p.id)).toEqual(['thomas', 'joy']);
  });
  it('son or daughter: people born here with no mother', () => {
    expect(joinCandidates(index, 'mini', 'kok', 'parent').map((p) => p.id)).toEqual(['ouseph', 'thomas', 'joy', 'lissy']);
  });
  it('father or mother: anyone born here', () => {
    expect(joinCandidates(index, 'mini', 'kok', 'child').map((p) => p.id)).toEqual(['ouseph', 'thomas', 'joy', 'lissy']);
  });
  it('none for husband once she has one', () => {
    const s2 = snap([...s.people.filter((p) => p.id !== 'mini'), person('mini', { gender: 'f', familyId: 'che', spouseIds: ['x'] }), person('x', { gender: 'm', familyId: 'put', spouseIds: ['mini'] })]);
    expect(joinCandidates(new TreeIndex(s2), 'mini', 'kok', 'spouse')).toEqual([]);
  });
});

describe('joinedFamilyId edits', () => {
  const base = () => snap([person('joy', { gender: 'm' }), person('mini', { gender: 'f', familyId: 'che' })]);
  const f = (over: Partial<PersonFields> = {}): PersonFields => ({ calledName: 'Mini', gender: 'f', inMemory: false, familyId: 'che', ...over });

  it('a new person added from another family\'s page carries it; one born there does not', () => {
    const r = addPersonEdits(base(), f({ joinedFamilyId: 'kok' }));
    expect(r.edits[0]).toMatchObject({ op: 'putPerson', person: { joinedFamilyId: 'kok', familyId: 'che' } });
    const same = addPersonEdits(base(), f({ familyId: 'kok', joinedFamilyId: 'kok' }));
    expect('joinedFamilyId' in (same.edits[0] as { person: object }).person).toBe(false);
  });

  it('"Not now" sets it, "not in this family" clears it with null, and no-ops send nothing', () => {
    const s = base();
    const set = setJoinedFamilyEdits(s, 'mini', 'kok');
    expect(set).toEqual([{ op: 'putPerson', person: { id: 'mini', joinedFamilyId: 'kok' } }]);
    const s2 = after(s, set);
    expect(setJoinedFamilyEdits(s2, 'mini', 'kok')).toEqual([]);
    expect(setJoinedFamilyEdits(s2, 'mini', null)).toEqual([{ op: 'putPerson', person: { id: 'mini', joinedFamilyId: null } }]);
    expect(setJoinedFamilyEdits(s, 'mini', null)).toEqual([]);
  });

  it('the S5 form never touches it', () => {
    const s = after(base(), setJoinedFamilyEdits(base(), 'mini', 'kok'));
    const edits = updatePersonEdits(s, 'mini', f({ calledName: 'Minikutty' }));
    expect(JSON.stringify(edits)).not.toContain('joinedFamilyId');
  });

  it('linking as wife, mother or daughter makes the link and clears it', () => {
    const s = after(base(), setJoinedFamilyEdits(base(), 'mini', 'kok'));
    const wife = joinLinkEdits(s, 'mini', 'joy', 'spouse');
    expect(wife).toContainEqual({ op: 'linkSpouse', id: 'joy', spouseId: 'mini' });
    expect(wife).toContainEqual({ op: 'putPerson', person: { id: 'mini', joinedFamilyId: null } });
    const linked = new TreeIndex(applyEdits(s, wife));
    expect(pagePeople(linked, 'kok').under.get('joy')?.[0].person.id).toBe('mini');

    const mother = applyEdits(s, joinLinkEdits(s, 'mini', 'joy', 'parent'));
    expect(mother.people.find((p) => p.id === 'joy')!.motherId).toBe('mini');
    expect(mother.people.find((p) => p.id === 'mini')!.joinedFamilyId).toBeNull();

    const daughter = applyEdits(s, joinLinkEdits(s, 'mini', 'joy', 'child'));
    expect(daughter.people.find((p) => p.id === 'mini')!.fatherId).toBe('joy');
    expect(familyCount(new TreeIndex(daughter), 'kok')).toBe(1); // a name in Joy's Children row
  });

  it('removing her husband keeps her in his family as "Not linked yet"', () => {
    const s = snap([person('joy', { gender: 'm', spouseIds: ['mini'] }), person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] })]);
    expect(strandedByRemoval(s, 'joy').map((x) => [x.person.id, x.familyId])).toEqual([['mini', 'kok']]);
    const edits = removePersonEdits(s, 'joy');
    expect(edits).toEqual([
      { op: 'putPerson', person: { id: 'mini', joinedFamilyId: 'kok' } },
      { op: 'deletePerson', id: 'joy' },
    ]);
    const index = new TreeIndex(applyEdits(s, edits));
    expect(pagePeople(index, 'kok').joined.map((p) => p.id)).toEqual(['mini']);
  });

  it('removing him changes nothing for her when a child still ties her to the family', () => {
    const s = snap([
      person('joy', { gender: 'm', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] }),
      person('tony', { gender: 'm', fatherId: 'joy', motherId: 'mini' }),
    ]);
    expect(strandedByRemoval(s, 'joy')).toEqual([]);
    expect(removePersonEdits(s, 'joy')).toEqual([{ op: 'deletePerson', id: 'joy' }]);
  });
});

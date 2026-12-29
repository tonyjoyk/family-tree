import { describe, expect, it } from 'vitest';

import {
  addPersonEdits,
  applyEdits,
  clearJoinIfShownEdits,
  joinLinkEdits,
  linkExistingEdits,
  openParentSlots,
  removePersonEdits,
  setJoinedFamilyEdits,
  strandedByRemoval,
  updatePersonEdits,
  type PersonFields,
} from '../edits';
import {
  childrenFamilies,
  coupleLine,
  familyCards,
  familyCount,
  isMember,
  joinAlreadyDone,
  joinCandidates,
  memberLine,
  openParentWord,
  pagePeople,
  threadView,
  type ChildrenRow,
  type PageMember,
  type PageRow,
  type ThreadRow,
  type ThreadSection,
  type UnnamedRow,
} from '../familyPage';
import { TreeIndex } from '../graph';
import { otherFamilies, roleLine, searchLine } from '../labels';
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
const ids = (rows: ThreadRow["row"][]) => rows.filter(isMember).map((r) => r.person.id);
/** The rows of a thread section, without the step and line marks. */
const plain = (sec: ThreadSection) => sec.rows.map((r) => r.row);
const depthOf = (secs: ThreadSection[], id: string) => secs.flatMap((sec) => sec.rows).find((r) => isMember(r.row) && r.row.person.id === id)!.depth;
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

  it('3 a mother of a child born here, with no husband link, gets her own row; the child is on the father\'s line', () => {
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
    const sections = threadView(index, 'kok');
    expect(sections).toHaveLength(1);
    expect(ids(plain(sections[0]))).toEqual(['ouseph', 'joy', 'tony', 'mini']);
    expect(['ouseph', 'joy', 'tony', 'mini'].map((id) => depthOf(sections, id))).toEqual([0, 1, 2, 0]);
    const mini = plain(sections[0]).find((r) => isMember(r) && r.person.id === 'mini') as PageMember;
    expect(memberLine(index, mini, 'kok', today)).toBe("Tony's mother · from the Chempakamattom family");
  });

  it('3 a mother sits under the child\'s other parent when that parent is on the page', () => {
    const s = snap([person('joy', { gender: 'm' }), person('mini', { gender: 'f', familyId: 'che' }), person('tony', { gender: 'm', fatherId: 'joy', motherId: 'mini' })]);
    const index = new TreeIndex(s);
    expect(pagePeople(index, 'kok').under.get('joy')?.map((m) => [m.kind, m.person.id, m.child?.id])).toEqual([['parent', 'mini', 'tony']]);
    const main = threadView(index, 'kok')[0];
    expect(ids(plain(main))).toEqual(['joy', 'mini', 'tony']);
    expect(main.rows.map((r) => r.depth)).toEqual([0, 0, 1]);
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
    const sections = threadView(index, 'kok');
    const loose = sections[sections.length - 1];
    expect(loose.title).toBe('Not linked yet · 3 people');
    expect(loose.hint).toBe('Tap a person to link them.');
    // Each on a line of their own, eldest first, no age last.
    expect(ids(plain(loose))).toEqual(['mini', 'thomas', 'rosamma']);
    const line = (id: string) => memberLine(index, plain(loose).find((r) => isMember(r) && r.person.id === id) as PageMember, 'kok', today);
    expect(line('mini')).toBe('from the Chempakamattom family');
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
    const sections = threadView(new TreeIndex(s), 'kok');
    expect(sections.map((sec) => sec.title)).toEqual(['Eldest first', 'Not linked yet']);
    expect(ids(plain(sections[1]))).toEqual(['mini']);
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
    const main = plain(threadView(index, 'kok')[0]);
    // Joy and Annu share a "Name not added" father, who heads their line.
    const label = (r: (typeof main)[number]) => (isMember(r) ? r.person.id : r.kind === 'unnamed' ? `unnamed:${r.children.map((c) => c.id).join(',')}` : `children:${r.children.map((c) => c.id).join(',')}`);
    expect(main.map(label)).toEqual(['unnamed:joy,annu', 'joy', 'annu', 'saji', 'children:bibin,binu,baby']);
    const row = main[4] as ChildrenRow;
    expect(row.parent.id).toBe('annu');
    // Baby has no family yet: still listed, so she shows somewhere on her mother's page (Tony, 28 Dec 2026).
    expect(childrenFamilies(index, row)).toBe('Puthenpurakkal family · No family yet');
  });

  it('is not shown on the children\'s own page', () => {
    const index = new TreeIndex(tree());
    expect(threadView(index, 'put').flatMap((sec) => plain(sec)).every(isMember)).toBe(true);
  });

  it('Prema\'s case: a daughter married to someone with no family; their children with no family yet are a Children row, "No family yet"', () => {
    const s = snap([
      person('antony', { gender: 'm', birthDate: '1948' }),
      person('prema', { gender: 'f', birthDate: '1972', fatherId: 'antony', spouseIds: ['thankachan'] }),
      person('thankachan', { gender: 'm', familyId: null, birthDate: '1970', spouseIds: ['prema'] }),
      person('vinukuttan', { gender: 'm', familyId: null, birthDate: '1996', fatherId: 'thankachan', motherId: 'prema' }),
      person('josuttan', { gender: 'm', familyId: null, birthDate: '1998', fatherId: 'thankachan', motherId: 'prema' }),
      person('vavachi', { gender: 'f', familyId: null, birthDate: '2001', fatherId: 'thankachan', motherId: 'prema' }),
    ]);
    const index = new TreeIndex(s);
    expect(familyCount(index, 'kok')).toBe(3); // Antony, Prema, Thankachan
    const rows = plain(threadView(index, 'kok')[0]);
    const kids = rows.find((r) => r.kind === 'children') as ChildrenRow;
    expect(kids.parent.id).toBe('prema');
    expect(kids.children.map((c) => c.id)).toEqual(['vinukuttan', 'josuttan', 'vavachi']);
    expect(childrenFamilies(index, kids)).toBe('No family yet');
    // Not a fold row: it stays when lines fold.
    const folded = threadView(index, 'kok', { folded: () => true })[0].rows.map((r) => r.row.kind);
    expect(folded).toContain('fold');
    expect(threadView(index, 'kok', { folded: () => false })[0].rows.some((r) => r.row.kind === 'children')).toBe(true);
  });

  it('a person linked as a daughter shows as a name, not a card', () => {
    const s = snap([person('tina', { gender: 'f' }), person('anu', { gender: 'f', familyId: 'che', motherId: 'tina' })]);
    const index = new TreeIndex(s);
    expect(familyCount(index, 'kok')).toBe(1);
    const rows = plain(threadView(index, 'kok')[0]);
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
  it('a wife married in with no family of her own: the relation alone, never "No family yet" (built audit fix 4)', () => {
    const s = snap([person('jojy', { gender: 'm', spouseIds: ['jaya'] }), person('jaya', { gender: 'f', familyId: null, spouseIds: ['jojy'] }), person('kiran', { gender: 'm', familyId: null, fatherId: 'jojy' })]);
    const index = new TreeIndex(s);
    expect(searchLine(index, index.get('jaya')!)).toBe("Jojy's wife");
    expect(searchLine(index, index.get('jojy')!)).toBe("Jaya's husband · Kokkad family");
    // A son with no family keeps the plain fact (not married in).
    expect(searchLine(index, index.get('kiran')!)).toBe("Jojy's son · No family yet");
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
  it('a second husband can be chosen once she has one (code review M3); the one she has is not offered again', () => {
    const s2 = snap([...s.people.filter((p) => p.id !== 'mini'), person('mini', { gender: 'f', familyId: 'che', spouseIds: ['x'] }), person('x', { gender: 'm', familyId: 'put', spouseIds: ['mini'] })]);
    const first = joinCandidates(new TreeIndex(s), 'mini', 'kok', 'spouse').map((p) => p.id);
    expect(first.length).toBeGreaterThan(0);
    expect(joinCandidates(new TreeIndex(s2), 'mini', 'kok', 'spouse').map((p) => p.id)).toEqual(first);
    const s3 = snap([...s.people.filter((p) => p.id !== 'mini' && p.id !== first[0]), person('mini', { gender: 'f', familyId: 'che', spouseIds: [first[0]] }), { ...s.people.find((p) => p.id === first[0])!, spouseIds: ['mini'] }]);
    expect(joinCandidates(new TreeIndex(s3), 'mini', 'kok', 'spouse').map((p) => p.id)).not.toContain(first[0]);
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
    // Cleared, as the server clears it (the field is gone).
    expect(mother.people.find((p) => p.id === 'mini')!.joinedFamilyId ?? null).toBeNull();

    const daughter = applyEdits(s, joinLinkEdits(s, 'mini', 'joy', 'child'));
    expect(daughter.people.find((p) => p.id === 'mini')!.fatherId).toBe('joy');
    expect(familyCount(new TreeIndex(daughter), 'kok')).toBe(1); // a name in Joy's Children row
  });

  it('removing her husband: born in another family, she stays on her own family page only (joined-family bug, owner default)', () => {
    const s = snap([person('joy', { gender: 'm', spouseIds: ['mini'] }), person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] })]);
    expect(strandedByRemoval(s, 'joy')).toEqual([]);
    expect(removePersonEdits(s, 'joy')).toEqual([{ op: 'deletePerson', id: 'joy' }]);
    const index = new TreeIndex(applyEdits(s, removePersonEdits(s, 'joy')));
    expect(pagePeople(index, 'kok').joined).toEqual([]);
    expect(pagePeople(index, 'che').ids).toContain('mini');
  });

  it('removing her husband keeps her in his family as "Not linked yet" when she has no family of her own', () => {
    const s = snap([person('joy', { gender: 'm', spouseIds: ['mini'] }), person('mini', { gender: 'f', familyId: null, spouseIds: ['joy'] })]);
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

describe('code review M1: a real father or mother is never replaced', () => {
  // Mini already has a real father and mother; Kokkad has no one who could be her parent.
  const tree = () =>
    snap([
      person('appan', { gender: 'm', familyId: 'che', spouseIds: ['amma'] }),
      person('amma', { gender: 'f', familyId: 'che', spouseIds: ['appan'] }),
      person('mini', { gender: 'f', familyId: 'che', fatherId: 'appan', motherId: 'amma', joinedFamilyId: 'kok' }),
      person('tom', { gender: 'm' }),
    ]);
  const f = (over: Partial<PersonFields> = {}): PersonFields => ({ calledName: 'Pa', gender: 'm', inMemory: false, familyId: 'kok', ...over });
  const mini = (s: Snapshot) => s.people.find((p) => p.id === 'mini')!;

  it('S4b: with both parents real, "She is someone\'s daughter" is not offered; a "Name not added" parent leaves the row', () => {
    const index = new TreeIndex(tree());
    expect(openParentSlots(index, index.get('mini')!)).toEqual({ father: false, mother: false });
    expect(openParentWord(index, index.get('mini')!).open).toBe(false);
    const ph = snap([...tree().people.filter((p) => p.id !== 'appan'), person('appan', { gender: 'm', familyId: 'che', isPlaceholder: true, calledName: '' })]);
    const i2 = new TreeIndex(ph);
    expect(openParentWord(i2, i2.get('mini')!)).toEqual({ word: 'father', open: true });
  });

  it('the add form: with only the mother\'s place free, the form can only add her mother', () => {
    const s = snap([person('appan', { gender: 'm', familyId: 'che' }), person('mini', { gender: 'f', familyId: 'che', fatherId: 'appan' })]);
    const index = new TreeIndex(s);
    expect(openParentSlots(index, index.get('mini')!)).toEqual({ father: false, mother: true });
    expect(openParentWord(index, index.get('mini')!).word).toBe('mother');
    expect(joinCandidates(new TreeIndex(snap([...s.people, person('tom', { gender: 'm' }), person('tina', { gender: 'f' })])), 'mini', 'kok', 'child').map((p) => p.id)).toEqual(['tina']);
  });

  it('adding a father to someone with a real father: the new one is a second father; hers stays (rule 12)', () => {
    const s = tree();
    const r = addPersonEdits(s, f(), 'mini', 'father');
    expect(r.linked).toBe(true);
    const after = applyEdits(s, r.edits);
    expect(mini(after).fatherId).toBe('appan');
    expect(mini(after).extraFatherIds).toEqual([r.personId]);
    expect(mini(after).motherId).toBe('amma');
    expect(after.people.some((p) => p.id === r.personId)).toBe(true);
  });

  it('a "Name not added" father is still replaced, as before', () => {
    const s = snap([person('ph', { gender: 'm', familyId: 'che', isPlaceholder: true, calledName: '' }), person('mini', { gender: 'f', familyId: 'che', fatherId: 'ph' })]);
    const r = addPersonEdits(s, f(), 'mini', 'father');
    expect(r.linked).toBe(true);
    const after = applyEdits(s, r.edits);
    expect(mini(after).fatherId).toBe(r.personId);
    expect(after.people.some((p) => p.id === 'ph')).toBe(false);
  });

  it('S4c: linking her as a daughter does nothing when that parent is already a real person', () => {
    expect(joinLinkEdits(tree(), 'mini', 'tom', 'child')).toEqual([]);
    // As someone's mother: the child's real mother is kept too.
    const s = snap([...tree().people, person('lissy', { gender: 'f', familyId: 'che' }), person('kid', { gender: 'm', motherId: 'lissy' })]);
    expect(joinLinkEdits(s, 'mini', 'kid', 'parent')).toEqual([]);
  });

  it('linking an existing person never replaces a real father or mother: they are added beside them (rule 12)', () => {
    const s = tree();
    // "Add her father or mother", then Tom: Appan stays her father, Tom is a second one.
    const a = applyEdits(s, linkExistingEdits(s, 'tom', 'mini', 'father'));
    expect(mini(a).fatherId).toBe('appan');
    expect(mini(a).extraFatherIds).toEqual(['tom']);
    // Already her father: no change.
    expect(linkExistingEdits(s, 'appan', 'mini', 'father')).toEqual([]);
    // "Add a child", then Kid: Kid's real mother stays, Mini is a second mother.
    const s2 = snap([...s.people, person('lissy', { gender: 'f', familyId: 'che' }), person('kid', { gender: 'm', motherId: 'lissy' })]);
    const k = applyEdits(s2, linkExistingEdits(s2, 'kid', 'mini', 'son')).people.find((p) => p.id === 'kid')!;
    expect([k.motherId, k.extraMotherIds]).toEqual(['lissy', ['mini']]);
  });

  it('an existing son linked to a father keeps his real mother; an empty mother place takes the wife', () => {
    const s = snap([
      person('joy', { gender: 'm', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] }),
      person('rosa', { gender: 'f', familyId: 'put' }),
      person('appu', { gender: 'm', motherId: 'rosa' }),
      person('binu', { gender: 'm' }),
    ]);
    const a = applyEdits(s, linkExistingEdits(s, 'appu', 'joy', 'son')).people.find((p) => p.id === 'appu')!;
    expect([a.fatherId, a.motherId]).toEqual(['joy', 'rosa']);
    const b = applyEdits(s, linkExistingEdits(s, 'binu', 'joy', 'son')).people.find((p) => p.id === 'binu')!;
    expect([b.fatherId, b.motherId]).toEqual(['joy', 'mini']);
  });
});

describe('code review M2: someone with no birth family linked as a daughter stays on the page', () => {
  const tree = () =>
    snap([
      person('ouseph', { gender: 'm', birthDate: '1940' }),
      person('tina', { gender: 'f', birthDate: '1965', fatherId: 'ouseph' }),
      person('anu', { gender: 'f', familyId: null, birthDate: '1990', joinedFamilyId: 'kok' }),
    ]);

  it('S4c: the link keeps joinedFamilyId; she is Tina\'s daughter on the Kokkad page, a normal card, counted', () => {
    const s = tree();
    expect(familyCount(new TreeIndex(s), 'kok')).toBe(3);
    const edits = joinLinkEdits(s, 'anu', 'tina', 'child');
    expect(JSON.stringify(edits)).not.toContain('joinedFamilyId');
    const after = applyEdits(s, edits);
    const anu = after.people.find((p) => p.id === 'anu')!;
    expect(anu.motherId).toBe('tina');
    expect(anu.joinedFamilyId).toBe('kok');
    const index = new TreeIndex(after);
    expect(familyCount(index, 'kok')).toBe(3);
    const page = pagePeople(index, 'kok');
    expect(page.joined).toEqual([]);
    expect(page.childOf.map((m) => m.person.id)).toEqual(['anu']);
    const sections = threadView(index, 'kok');
    expect(sections.map((sec) => sec.title)).toEqual(['Eldest first']);
    expect(ids(plain(sections[0]))).toEqual(['ouseph', 'tina', 'anu']);
    expect(sections[0].rows.map((r) => r.depth)).toEqual([0, 1, 2]);
    expect(memberLine(index, plain(sections[0])[2] as PageMember, 'kok', today)).toBe("Tina's daughter · age\u00A036");
    // Her page: "Also in the Kokkad family", no "not linked" panel; Search finds her by Kokkad.
    expect(otherFamilies(index, index.get('anu')!)).toEqual({ linked: ['kok'], notLinked: null });
    expect(searchPeople(index, 'kokkad').map((p) => p.id)).toContain('anu');
    // Still on the "No family yet" card until a birth family is set.
    expect(pagePeople(index, null).bornIn.map((p) => p.id)).toEqual(['anu']);
  });

  it('"Add her father or mother" on the spot: the new mother is born here, so Anu stays', () => {
    const s = tree();
    const r = addPersonEdits(s, { calledName: 'Leela', gender: 'f', inMemory: false, familyId: 'kok' }, 'anu', 'mother');
    expect(clearJoinIfShownEdits(s, r.edits, 'anu')).toEqual([]);
    expect(pagePeople(new TreeIndex(applyEdits(s, r.edits)), 'kok').ids).toContain('anu');
  });

  it('a husband added on the spot in another family does not take her off the page either', () => {
    const s = tree();
    const r = addPersonEdits(s, { calledName: 'Saji', gender: 'm', inMemory: false, familyId: 'put' }, 'anu', 'husband');
    expect(clearJoinIfShownEdits(s, r.edits, 'anu')).toEqual([]);
    const ok = addPersonEdits(s, { calledName: 'Joy', gender: 'm', inMemory: false, familyId: 'kok' }, 'anu', 'husband');
    expect(clearJoinIfShownEdits(s, ok.edits, 'anu')).toEqual([{ op: 'putPerson', person: { id: 'anu', joinedFamilyId: null } }]);
  });

  it('with a birth family of her own she is still cleared and shows as a name in Tina\'s Children row', () => {
    const s = snap([...tree().people.filter((p) => p.id !== 'anu'), person('anu', { gender: 'f', familyId: 'che', joinedFamilyId: 'kok' })]);
    const after = applyEdits(s, joinLinkEdits(s, 'anu', 'tina', 'child'));
    expect(after.people.find((p) => p.id === 'anu')!.joinedFamilyId ?? null).toBeNull();
    const rows = threadView(new TreeIndex(after), 'kok').flatMap((sec) => plain(sec));
    expect(rows.some((r) => r.kind === 'children' && r.children[0].id === 'anu')).toBe(true);
  });

  it('removing Tina moves Anu to "Not linked yet"; she does not vanish', () => {
    const s = applyEdits(tree(), joinLinkEdits(tree(), 'anu', 'tina', 'child'));
    const index = new TreeIndex(applyEdits(s, removePersonEdits(s, 'tina')));
    expect(pagePeople(index, 'kok').joined.map((p) => p.id)).toEqual(['anu']);
  });
});

describe('code review 3: S4c opened after the link was made', () => {
  it('husband: says she is already linked; no second husband is offered', () => {
    const s = snap([person('joy', { gender: 'm', spouseIds: ['mini'] }), person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] })]);
    const index = new TreeIndex(s);
    expect(joinAlreadyDone(index, 'mini', 'spouse')).toBe("Mini is already linked as Joy's wife.");
    expect(joinAlreadyDone(index, 'mini', 'parent')).toBeNull();
  });
  it('father or mother: both real is "already in the tree"; one free place is still a choice', () => {
    const both = snap([person('a', { gender: 'm', familyId: 'che' }), person('b', { gender: 'f', familyId: 'che' }), person('mini', { gender: 'f', familyId: 'che', fatherId: 'a', motherId: 'b' })]);
    expect(joinAlreadyDone(new TreeIndex(both), 'mini', 'child')).toBe("Mini's father and mother are already in the tree.");
    const one = snap([person('a', { gender: 'm', familyId: 'che' }), person('mini', { gender: 'f', familyId: 'che', fatherId: 'a' })]);
    expect(joinAlreadyDone(new TreeIndex(one), 'mini', 'child')).toBeNull();
    expect(joinAlreadyDone(new TreeIndex(one), 'mini', 'spouse')).toBeNull();
  });
});

describe('code review 5 and 2: joinedFamilyId when a family goes, and never over another family', () => {
  it('removing a family on this phone clears joinedFamilyId, as the server does', () => {
    const s = snap([person('mini', { gender: 'f', familyId: 'che', joinedFamilyId: 'put' }), person('rosa', { gender: 'f', familyId: 'che', joinedFamilyId: 'kok' })]);
    const after = applyEdits(s, [{ op: 'deleteFamily', id: 'put' }]);
    expect('joinedFamilyId' in after.people.find((p) => p.id === 'mini')!).toBe(false);
    expect(after.people.find((p) => p.id === 'rosa')!.joinedFamilyId).toBe('kok');
  });

  it('keepOther: not over a family where she is still "Not linked yet"; over a stale one, or none, yes', () => {
    const waiting = snap([person('mini', { gender: 'f', familyId: 'che', joinedFamilyId: 'put' })]);
    expect(setJoinedFamilyEdits(waiting, 'mini', 'kok', { keepOther: true })).toEqual([]);
    // Without keepOther ("Not now", S5 Close) it is set: one slot, so Puthenpurakkal loses her (reported).
    expect(setJoinedFamilyEdits(waiting, 'mini', 'kok')).toEqual([{ op: 'putPerson', person: { id: 'mini', joinedFamilyId: 'kok' } }]);
    // Linked in Puthenpurakkal by her husband: the old value places no one, so it may go.
    const stale = snap([person('mini', { gender: 'f', familyId: 'che', joinedFamilyId: 'put', spouseIds: ['saji'] }), person('saji', { gender: 'm', familyId: 'put', spouseIds: ['mini'] })]);
    expect(setJoinedFamilyEdits(stale, 'mini', 'kok', { keepOther: true })).toEqual([{ op: 'putPerson', person: { id: 'mini', joinedFamilyId: 'kok' } }]);
    const none = snap([person('mini', { gender: 'f', familyId: 'che' })]);
    expect(setJoinedFamilyEdits(none, 'mini', 'kok', { keepOther: true })).toHaveLength(1);
  });

  it('a link clears joinedFamilyId only when it now shows her on that family\'s page', () => {
    // Waiting in Puthenpurakkal, linked as wife of a Kokkad man: Puthenpurakkal keeps her.
    const s = snap([person('joy', { gender: 'm' }), person('mini', { gender: 'f', familyId: 'che', joinedFamilyId: 'put' })]);
    const edits = joinLinkEdits(s, 'mini', 'joy', 'spouse');
    expect(JSON.stringify(edits)).not.toContain('joinedFamilyId');
    expect(pagePeople(new TreeIndex(applyEdits(s, edits)), 'put').joined.map((p) => p.id)).toEqual(['mini']);
  });
});

describe('batch 1, item 2: a label for each household under "Not linked yet"', () => {
  /** Ouseph's line (the bigger group, so it stays on top), then households joined to no one else on the page. */
  const page = (extra: Person[]) =>
    snap([person('ouseph', { gender: 'm', birthDate: '1938' }), ...['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((c, i) => person(c, { gender: 'm', birthDate: String(1960 + i), fatherId: 'ouseph' })), ...extra]);
  const loose = (s: Snapshot) => threadView(new TreeIndex(s), 'kok').find((sec) => sec.key === 'loose')!;
  /** [first person of each household, its label] in page order. */
  const households = (sec: ThreadSection) => sec.rows.filter((r) => r.start).map((r) => [isMember(r.row) ? r.row.person.id : '?', r.household?.label ?? null]);
  const jojy = (kids: string[] = []) => [
    person('jojy', { gender: 'm', birthDate: '1962', spouseIds: ['jaya'] }),
    person('jaya', { gender: 'f', familyId: null, birthDate: '1965', spouseIds: ['jojy'] }),
    ...kids.map((k, i) => person(k, { gender: 'm', birthDate: String(1992 + i), fatherId: 'jojy', motherId: 'jaya' })),
  ];

  it('one person alone: no label', () => {
    expect(households(loose(page([person('kunjamma', { gender: 'f', birthDate: '1950' })])))).toEqual([['kunjamma', null]]);
  });

  it('two: "Jojy and Jaya"', () => {
    expect(households(loose(page(jojy())))).toEqual([['jojy', 'Jojy and Jaya']]);
  });

  it('three: "Jojy, Jaya and Kiran", and the group sentence', () => {
    const sec = loose(page(jojy(['kiran'])));
    expect(households(sec)).toEqual([['jojy', 'Jojy, Jaya and Kiran']]);
    expect(sec.rows[0].household?.sentence).toBe('Jojy, Jaya and Kiran. Not linked to the rest of the family yet.');
    // Only the first row carries it.
    expect(sec.rows.slice(1).every((r) => !r.household)).toBe(true);
  });

  it('five: "Jojy, Jaya and 3 more"; every person is still a row', () => {
    const sec = loose(page(jojy(['kiran', 'anil', 'arun'])));
    expect(households(sec)).toEqual([['jojy', 'Jojy, Jaya and 3 more']]);
    expect(ids(plain(sec))).toEqual(['jojy', 'jaya', 'kiran', 'anil', 'arun']);
    expect(sec.title).toBe('Not linked yet · 5 people');
  });

  it('a household then a lone person: the label on the household only, each a household of its own, names in row order', () => {
    const sec = loose(page([...jojy(['kiran']), person('rosamma', { gender: 'f', familyId: null, joinedFamilyId: 'kok' })]));
    expect(households(sec)).toEqual([
      ['jojy', 'Jojy, Jaya and Kiran'],
      ['rosamma', null],
    ]);
    expect(sec.rows.map((r) => !!r.start)).toEqual([true, false, false, true]);
  });

  it('a lone person then a household: the label sits on the household\'s first row', () => {
    const sec = loose(page([person('kunjamma', { gender: 'f', birthDate: '1950' }), ...jojy(['kiran'])]));
    expect(households(sec)).toEqual([
      ['kunjamma', null],
      ['jojy', 'Jojy, Jaya and Kiran'],
    ]);
    expect(sec.rows[1].household?.label).toBe('Jojy, Jaya and Kiran');
  });
});

describe('batch 1, item 4: a couple both born in the same family', () => {
  const shapeOf = (secs: ThreadSection[]) => secs.map((sec) => sec.rows.map((r) => (isMember(r.row) ? `${r.row.person.id}@${r.depth}` : r.row.kind === 'children' ? `children:${r.row.parent.id}` : 'unnamed')));
  const lineOf = (index: TreeIndex, secs: ThreadSection[], id: string) => memberLine(index, secs.flatMap((sec) => sec.rows).map((r) => r.row).find((r) => isMember(r) && r.person.id === id) as PageMember, 'kok', today);
  const extraOf = (index: TreeIndex, secs: ThreadSection[], id: string) => coupleLine(index, secs.flatMap((sec) => sec.rows).map((r) => r.row).find((r) => isMember(r) && r.person.id === id) as PageMember, 'kok');
  const onceEach = (index: TreeIndex, secs: ThreadSection[]) => {
    const all = secs.flatMap((sec) => ids(plain(sec)));
    expect(new Set(all).size).toBe(all.length);
    expect(all.length).toBe(familyCount(index, 'kok'));
  };
  const base = (over: { thomas?: Partial<Person>; annie?: Partial<Person> } = {}) => [
    person('ouseph', { gender: 'm', birthDate: '1938' }),
    person('thomas', { gender: 'm', birthDate: '1967-06-01', fatherId: 'ouseph', spouseIds: ['annie'], ...over.thomas }),
    person('annie', { gender: 'f', birthDate: '1971-05-01', spouseIds: ['thomas'], ...over.annie }),
  ];

  it('case A: Annie has no father or mother on the page, so she sits under Thomas with the thread: "Thomas\'s wife"', () => {
    const index = new TreeIndex(snap(base()));
    const page = pagePeople(index, 'kok');
    expect(page.under.get('thomas')?.map((m) => [m.kind, m.person.id, m.under])).toEqual([['spouse', 'annie', true]]);
    const secs = threadView(index, 'kok');
    expect(shapeOf(secs)).toEqual([['ouseph@0', 'thomas@1', 'annie@1']]);
    expect(lineOf(index, secs, 'annie')).toBe("Thomas's wife");
    expect(lineOf(index, secs, 'thomas')).toBe("Ouseph's son · age\u00A059");
    expect(extraOf(index, secs, 'thomas')).toBeNull();
    expect(familyCount(index, 'kok')).toBe(3);
    onceEach(index, secs);
  });

  it('case A, husband under wife: only Annie has a parent on the page, so Thomas sits under her: "Annie\'s husband"', () => {
    const index = new TreeIndex(snap([...base({ thomas: { fatherId: null } }), person('mathew', { gender: 'm', birthDate: '1940' })].map((p) => (p.id === 'annie' ? { ...p, fatherId: 'mathew' } : p))));
    const secs = threadView(index, 'kok');
    // Ouseph, no longer Thomas's father here, is not linked to them; the part with more born here stays on top (C1).
    expect(shapeOf(secs)).toEqual([['mathew@0', 'annie@1', 'thomas@1'], ['ouseph@0']]);
    expect(lineOf(index, secs, 'thomas')).toBe("Annie's husband");
    onceEach(index, secs);
  });

  it('case A, neither has a parent: the wife under the husband; no gender: the younger under the elder', () => {
    const index = new TreeIndex(snap(base({ thomas: { fatherId: null } }).filter((p) => p.id !== 'ouseph')));
    expect(shapeOf(threadView(index, 'kok'))).toEqual([['thomas@0', 'annie@0']]);
    const older = new TreeIndex(snap(base({ thomas: { fatherId: null, birthDate: '1975' } }).filter((p) => p.id !== 'ouseph')));
    expect(shapeOf(threadView(older, 'kok'))).toEqual([['thomas@0', 'annie@0']]);
    const noGender = new TreeIndex(snap(base({ thomas: { fatherId: null, gender: null, birthDate: '1975' }, annie: { gender: null } }).filter((p) => p.id !== 'ouseph')));
    expect(shapeOf(threadView(noGender, 'kok'))).toEqual([['annie@0', 'thomas@0']]);
    expect(lineOf(noGender, threadView(noGender, 'kok'), 'thomas')).toBe("Annie's husband or wife");
  });

  it('case A with two children: they hang from the lower avatar, the line starts under Annie', () => {
    const index = new TreeIndex(
      snap([...base(), person('anil', { gender: 'm', birthDate: '1995', fatherId: 'thomas', motherId: 'annie' }), person('asha', { gender: 'f', birthDate: '1998', fatherId: 'thomas', motherId: 'annie' })]),
    );
    const secs = threadView(index, 'kok');
    expect(shapeOf(secs)).toEqual([['ouseph@0', 'thomas@1', 'annie@1', 'anil@2', 'asha@2']]);
    const marks = secs[0].rows.map((r) => r.lines.filter((l) => l.level === 1).map((l) => l.kind).join(''));
    expect(marks).toEqual(['', '', 'start', 'pass', 'end']);
    expect(lineOf(index, secs, 'anil')).toBe("Thomas's son · age\u00A031");
    onceEach(index, secs);
  });

  it('case B: both have a parent on the page; each stays in their parents\' line, two lines each, the age kept', () => {
    const index = new TreeIndex(snap([...base({ annie: { fatherId: 'mathew' } }), person('mathew', { gender: 'm' })]));
    const secs = threadView(index, 'kok');
    expect(shapeOf(secs)).toEqual([['ouseph@0', 'thomas@1', 'mathew@0', 'annie@1']]);
    expect(lineOf(index, secs, 'thomas')).toBe("Ouseph's son · age\u00A059");
    expect(extraOf(index, secs, 'thomas')).toBe("Annie's husband");
    expect(lineOf(index, secs, 'annie')).toBe("Mathew's daughter · age\u00A055");
    expect(extraOf(index, secs, 'annie')).toBe("Thomas's wife");
    // No thread: neither sits under the other.
    expect([...pagePeople(index, 'kok').under.values()].flat()).toEqual([]);
    expect(extraOf(index, secs, 'ouseph')).toBeNull();
    expect(familyCount(index, 'kok')).toBe(4);
    onceEach(index, secs);
  });

  it('case B with two children: under the father only; Annie gets no "Children:" row', () => {
    const index = new TreeIndex(
      snap([
        ...base({ annie: { fatherId: 'mathew' } }),
        person('mathew', { gender: 'm' }),
        person('anil', { gender: 'm', birthDate: '1995', fatherId: 'thomas', motherId: 'annie' }),
        person('asha', { gender: 'f', birthDate: '1998', fatherId: 'thomas', motherId: 'annie' }),
      ]),
    );
    const secs = threadView(index, 'kok');
    expect(shapeOf(secs)).toEqual([['ouseph@0', 'thomas@1', 'anil@2', 'asha@2', 'mathew@0', 'annie@1']]);
    onceEach(index, secs);
  });

  it('more than one husband or wife born here: the extra line names the first', () => {
    const index = new TreeIndex(
      snap([
        ...base({ thomas: { spouseIds: ['annie', 'rosy'] }, annie: { fatherId: 'mathew' } }),
        person('mathew', { gender: 'm' }),
        person('rosy', { gender: 'f', birthDate: '1972', fatherId: 'mathew', spouseIds: ['thomas'] }),
      ]),
    );
    const secs = threadView(index, 'kok');
    expect(extraOf(index, secs, 'thomas')).toBe("Annie's husband");
    expect(extraOf(index, secs, 'rosy')).toBe("Thomas's wife");
    onceEach(index, secs);
  });

  it('code review m1: the extra line names the first husband or wife born here who has a parent (case B), not one sitting under them', () => {
    // Annie (no parent) sits under Thomas (case A); Rosy has a father, so she and Thomas are case B.
    const index = new TreeIndex(
      snap([
        ...base({ thomas: { spouseIds: ['annie', 'rosy'] } }),
        person('mathew', { gender: 'm' }),
        person('rosy', { gender: 'f', birthDate: '1972', fatherId: 'mathew', spouseIds: ['thomas'] }),
      ]),
    );
    const secs = threadView(index, 'kok');
    expect(shapeOf(secs)).toEqual([['ouseph@0', 'thomas@1', 'annie@1', 'mathew@0', 'rosy@1']]);
    expect(lineOf(index, secs, 'annie')).toBe("Thomas's wife");
    expect(extraOf(index, secs, 'thomas')).toBe("Rosy's husband");
    expect(extraOf(index, secs, 'rosy')).toBe("Thomas's wife");
    onceEach(index, secs);
  });

  it('code review m2: a second wife born here with parents, when Thomas already sits under the first: the case B words', () => {
    // Thomas has no parent: he sits under Annie (case A). Rosy, also Mathew's daughter, stays in her line and says the link.
    const index = new TreeIndex(
      snap([
        ...base({ thomas: { fatherId: null, spouseIds: ['annie', 'rosy'] }, annie: { fatherId: 'mathew' } }),
        person('mathew', { gender: 'm', birthDate: '1940' }),
        person('rosy', { gender: 'f', birthDate: '1972', fatherId: 'mathew', spouseIds: ['thomas'] }),
      ]),
    );
    const secs = threadView(index, 'kok');
    expect(shapeOf(secs)).toEqual([['mathew@0', 'annie@1', 'thomas@1', 'rosy@1'], ['ouseph@0']]);
    expect(lineOf(index, secs, 'thomas')).toBe("Annie's husband");
    expect(extraOf(index, secs, 'rosy')).toBe("Thomas's wife");
    expect(extraOf(index, secs, 'annie')).toBeNull();
    onceEach(index, secs);
  });

  it('from A to B: adding Annie\'s father moves her from under Thomas to Mathew\'s line', () => {
    const s = snap([...base(), person('mathew', { gender: 'm', birthDate: '1940' })]);
    expect(depthOf(threadView(new TreeIndex(s), 'kok'), 'annie')).toBe(1);
    const moved = applyEdits(s, [{ op: 'putPerson', person: { id: 'annie', fatherId: 'mathew' } }]);
    const index = new TreeIndex(moved);
    const secs = threadView(index, 'kok');
    expect(shapeOf(secs)).toEqual([['ouseph@0', 'thomas@1', 'mathew@0', 'annie@1']]);
    expect(extraOf(index, secs, 'annie')).toBe("Thomas's wife");
    onceEach(index, secs);
  });

  it('the person page: Thomas\'s wife is "Wife", with no "from the … family" part', () => {
    const index = new TreeIndex(snap(base()));
    expect(roleLine(index, index.get('thomas')!, index.get('annie')!, 'spouse', today)).toBe('Wife · age\u00A055');
  });
});

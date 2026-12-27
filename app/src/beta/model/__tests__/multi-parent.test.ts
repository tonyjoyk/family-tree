import { describe, expect, it } from 'vitest';

import { addPersonEdits, applyEdits, linkExisting, linkExistingEdits, type PersonFields } from '../edits';
import { threadView } from '../familyPage';
import { TreeIndex } from '../graph';
import { roleLine } from '../labels';
import type { Person, Snapshot } from '../types';

/** A second father or mother (server rule 12; Tony, 27 Dec 2026: "no limits"). Sample names only. */

const today = new Date('2026-12-26T12:00:00');
const FAMILIES = [
  { id: 'kok', name: 'Kokkad' },
  { id: 'che', name: 'Chempakamattom' },
];
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families: FAMILIES, people });
const fields = (over: Partial<PersonFields>): PersonFields => ({ calledName: '', gender: 'f', inMemory: false, familyId: 'che', ...over }) as PersonFields;
const get = (s: Snapshot, id: string) => s.people.find((p) => p.id === id)!;

/** Ouseph and Mariakutty, their sons Joy and Jojy; Lissy, a woman with no links. */
const family = () =>
  snap([
    person('ouseph', { gender: 'm', spouseIds: ['mariakutty'], birthDate: '1938' }),
    person('mariakutty', { gender: 'f', familyId: 'che', spouseIds: ['ouseph'], birthDate: '1940' }),
    person('joy', { gender: 'm', fatherId: 'ouseph', motherId: 'mariakutty', birthDate: '1964' }),
    person('jojy', { gender: 'm', fatherId: 'ouseph', motherId: 'mariakutty', birthDate: '1966' }),
    person('lissy', { gender: 'f', familyId: 'che', birthDate: '1945' }),
  ]);

describe('old snapshots load unchanged', () => {
  it('a snapshot with no extra lists reads exactly as before', () => {
    const s = family();
    const idx = new TreeIndex(s);
    expect(idx.parents(idx.get('joy')!).map((p) => p.id)).toEqual(['ouseph', 'mariakutty']);
    expect(idx.siblings(idx.get('joy')!).map((p) => p.id)).toEqual(['jojy']);
    expect(idx.children(idx.get('ouseph')!).map((p) => p.id)).toEqual(['joy', 'jojy']);
    // Applying an unrelated change leaves every person's shape alone (no new keys).
    const after = applyEdits(s, [{ op: 'putPerson', person: { id: 'joy', legalName: 'Joseph' } }]);
    expect(Object.keys(get(after, 'jojy')).sort()).toEqual(Object.keys(get(s, 'jojy')).sort());
    expect('extraMotherIds' in get(after, 'joy')).toBe(false);
  });
});

describe('a second mother', () => {
  it('linking an existing woman as Joy\'s mother adds her beside Mariakutty, as one linkParent op', () => {
    const s = family();
    const r = linkExisting(s, 'lissy', 'joy', 'mother');
    expect(r.refused).toBeNull();
    expect(r.edits).toEqual([{ op: 'linkParent', id: 'joy', parentId: 'lissy', slot: 'motherId' }]);
    const after = applyEdits(s, r.edits);
    expect([get(after, 'joy').motherId, get(after, 'joy').extraMotherIds]).toEqual(['mariakutty', ['lissy']]);
  });

  it('is never passed to brothers and sisters', () => {
    const after = applyEdits(family(), linkExistingEdits(family(), 'lissy', 'joy', 'mother'));
    expect(get(after, 'jojy').extraMotherIds ?? []).toEqual([]);
    expect(get(after, 'jojy').motherId).toBe('mariakutty');
  });

  it('shows in Joy\'s Parents with the word Mother, and Joy as her son', () => {
    const after = applyEdits(family(), linkExistingEdits(family(), 'lissy', 'joy', 'mother'));
    const idx = new TreeIndex(after);
    const joy = idx.get('joy')!;
    expect(idx.parents(joy).map((p) => p.id)).toEqual(['ouseph', 'mariakutty', 'lissy']);
    expect(roleLine(idx, joy, idx.get('lissy')!, 'parent', today)).toMatch(/^Mother/);
    expect(idx.children(idx.get('lissy')!).map((p) => p.id)).toEqual(['joy']);
  });

  it('a new person added as Joy\'s mother is a second mother too', () => {
    const r = addPersonEdits(family(), fields({ calledName: 'Annie' }), 'joy', 'mother');
    expect(r.linked).toBe(true);
    const after = applyEdits(family(), r.edits);
    expect(get(after, 'joy').motherId).toBe('mariakutty');
    expect(get(after, 'joy').extraMotherIds).toEqual([r.personId]);
  });

  it('the family page shows Joy once, under his main father', () => {
    const after = applyEdits(family(), linkExistingEdits(family(), 'lissy', 'joy', 'mother'));
    const rows = threadView(new TreeIndex(after), 'kok').flatMap((sec) => sec.rows.map((r) => r.row));
    const joyRows = rows.filter((r) => 'person' in r && r.person.id === 'joy');
    expect(joyRows).toHaveLength(1);
  });

  it('a loop is still refused: Joy\'s son cannot become his mother\'s… father', () => {
    const s = snap([...family().people, person('tony', { gender: 'm', fatherId: 'joy' })]);
    expect(linkExisting(s, 'tony', 'joy', 'father')).toEqual({ edits: [], refused: 'loop' });
  });
});

describe('automatic connections (Tony, answer 6)', () => {
  it('a father with one wife: she becomes the mother when that place is empty', () => {
    const s = snap([person('baby', { gender: 'm', spouseIds: ['molly'] }), person('molly', { gender: 'f', familyId: 'che', spouseIds: ['baby'] }), person('annu', { gender: 'f' })]);
    const after = applyEdits(s, linkExistingEdits(s, 'baby', 'annu', 'father'));
    expect([get(after, 'annu').fatherId, get(after, 'annu').motherId]).toEqual(['baby', 'molly']);
  });

  it('a mother with one husband: he becomes the father the same way', () => {
    const s = snap([person('baby', { gender: 'm', spouseIds: ['molly'] }), person('molly', { gender: 'f', familyId: 'che', spouseIds: ['baby'] }), person('annu', { gender: 'f' })]);
    const after = applyEdits(s, linkExistingEdits(s, 'molly', 'annu', 'mother'));
    expect([get(after, 'annu').fatherId, get(after, 'annu').motherId]).toEqual(['baby', 'molly']);
  });

  it('a father with two wives: nobody is guessed', () => {
    const s = snap([
      person('baby', { gender: 'm', spouseIds: ['molly', 'jaya'] }),
      person('molly', { gender: 'f', familyId: 'che', spouseIds: ['baby'] }),
      person('jaya', { gender: 'f', familyId: 'che', spouseIds: ['baby'] }),
      person('annu', { gender: 'f' }),
    ]);
    const after = applyEdits(s, linkExistingEdits(s, 'baby', 'annu', 'father'));
    expect([get(after, 'annu').fatherId, get(after, 'annu').motherId ?? null]).toEqual(['baby', null]);
  });

  it('adding a father passes to the mother\'s other children whose father place is empty', () => {
    const s = snap([person('molly', { gender: 'f', familyId: 'che' }), person('annu', { gender: 'f', motherId: 'molly' }), person('kiran', { gender: 'm', motherId: 'molly' }), person('baby', { gender: 'm' })]);
    const after = applyEdits(s, linkExistingEdits(s, 'baby', 'annu', 'father'));
    expect([get(after, 'annu').fatherId, get(after, 'kiran').fatherId]).toEqual(['baby', 'baby']);
  });

  it('a real parent is never replaced', () => {
    const s = family();
    const after = applyEdits(s, linkExistingEdits(s, 'lissy', 'joy', 'mother'));
    expect(get(after, 'joy').motherId).toBe('mariakutty');
    expect(get(after, 'joy').fatherId).toBe('ouseph');
  });
});

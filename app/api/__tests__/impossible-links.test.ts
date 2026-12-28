import { describe, expect, it } from 'vitest';
import { applyEdits } from '../_lib/applyEdits';
import type { Person, TreeDoc } from '../_lib/types';

/**
 * Impossible links (QA of a real tree, 28 Dec 2026): a wife was linked as her husband's mother and a
 * sister as her brother's wife. Rule 8 already stopped a parent or child as husband or wife; these are
 * the other half. Sample names (UX-COPY.md "Sample names").
 */

const T0 = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-28T10:00:00.000Z';
const person = (id: string, extra: Partial<Person> = {}): Person => ({ id, familyId: 'par', calledName: id, inMemory: false, spouseIds: [], updatedAt: T0, ...extra });
const doc = (people: Person[]): TreeDoc => ({
  schemaVersion: 1,
  tree: { key: 'k', name: 'Parambil', createdAt: T0 },
  version: 1,
  families: [{ id: 'par', name: 'Parambil', updatedAt: T0 }],
  people,
  deleted: {},
  stats: { month: '2026-12', writes: 1 },
});
const get = (d: TreeDoc, id: string) => d.people.find((p) => p.id === id)!;

/** Joseph and his wife Mary; their son Annie's brother Ben has a wife Lucy; Rosa is Joseph's sister. */
const family = () =>
  doc([
    person('paul', { gender: 'm' }),
    person('joseph', { gender: 'm', fatherId: 'paul', spouseIds: ['mary'] }),
    person('rosa', { gender: 'f', fatherId: 'paul' }),
    person('mary', { gender: 'f', spouseIds: ['joseph'] }),
    person('ben', { gender: 'm', fatherId: 'joseph', spouseIds: ['lucy'] }),
    person('lucy', { gender: 'f', spouseIds: ['ben'] }),
    person('unnamed', { gender: 'f', calledName: null, isPlaceholder: true }),
    person('annie', { gender: 'f', fatherId: 'joseph', motherId: 'unnamed' }),
    person('tom', { gender: 'm', motherId: 'unnamed' }),
  ]);

describe('a husband or wife is never a father or mother', () => {
  it('putPerson: his wife as his mother is refused', () => {
    const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'joseph', motherId: 'mary' } }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(r.rejected[0].reason).toMatch(/husband or wife/);
    expect(get(r.doc, 'joseph').motherId ?? null).toBeNull();
  });

  it('putPerson: his wife as his daughter is refused (her father place)', () => {
    const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'mary', fatherId: 'joseph' } }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(get(r.doc, 'mary').fatherId ?? null).toBeNull();
  });

  it('linkParent: refused the same way', () => {
    const d = family();
    get(d, 'joseph').motherId = 'rosa';
    const r = applyEdits(d, [{ op: 'linkParent', id: 'joseph', parentId: 'mary', slot: 'motherId' }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(get(r.doc, 'joseph').extraMotherIds ?? []).toEqual([]);
  });

  it('mergePlaceholder: refused when the new mother is the wife of one of the children', () => {
    const d = family();
    get(d, 'tom').spouseIds = ['lucy'];
    get(d, 'lucy').spouseIds = ['ben', 'tom'];
    const r = applyEdits(d, [{ op: 'mergePlaceholder', from: 'unnamed', into: 'lucy', slot: 'motherId' }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(get(r.doc, 'annie').motherId).toBe('unnamed');
  });

  it('a parent link and a husband-or-wife link in one save, either order: only the first lands', () => {
    const d = doc([person('a', { gender: 'm' }), person('b', { gender: 'f' })]);
    const one = applyEdits(d, [{ op: 'linkSpouse', id: 'a', spouseId: 'b' }, { op: 'putPerson', person: { id: 'a', motherId: 'b' } }], NOW);
    expect(one.rejected.map((x) => x.index)).toEqual([1]);
    const two = applyEdits(d, [{ op: 'putPerson', person: { id: 'a', motherId: 'b' } }, { op: 'linkSpouse', id: 'a', spouseId: 'b' }], NOW);
    expect(two.rejected.map((x) => x.index)).toEqual([1]);
  });

  it("her husband's mother when the link is held on one side only", () => {
    const d = doc([person('a', { gender: 'm' }), person('b', { gender: 'f', spouseIds: ['a'] })]);
    const r = applyEdits(d, [{ op: 'putPerson', person: { id: 'a', motherId: 'b' } }], NOW);
    expect(r.rejected).toHaveLength(1);
  });

  it('an ordinary mother still links', () => {
    expect(applyEdits(family(), [{ op: 'putPerson', person: { id: 'ben', motherId: 'mary' } }], NOW).rejected).toEqual([]);
  });
});

describe('brothers and sisters are never husband and wife', () => {
  it('linkSpouse between a brother and sister is refused', () => {
    const r = applyEdits(family(), [{ op: 'linkSpouse', id: 'joseph', spouseId: 'rosa' }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(r.rejected[0].reason).toMatch(/brother or sister/);
    expect(get(r.doc, 'rosa').spouseIds).toEqual([]);
  });

  it('through a "Name not added" parent too: they show as brother and sister', () => {
    const r = applyEdits(family(), [{ op: 'linkSpouse', id: 'tom', spouseId: 'annie' }], NOW);
    expect(r.rejected).toHaveLength(1);
  });

  it('a whole spouseIds list from an older phone is refused the same way', () => {
    const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'rosa', spouseIds: ['joseph'] } }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(get(r.doc, 'rosa').spouseIds).toEqual([]);
    expect(get(r.doc, 'joseph').spouseIds).toEqual(['mary']);
  });

  it('two people with no parent in common still marry', () => {
    expect(applyEdits(family(), [{ op: 'linkSpouse', id: 'tom', spouseId: 'rosa' }], NOW).rejected).toEqual([]);
  });
});

describe('the server is the source of truth: a stale or hand-made batch gets around nothing', () => {
  it('rule 8 counts second fathers and mothers, two generations, both ways', () => {
    const d = doc([
      person('gran', { gender: 'f' }),
      person('step', { gender: 'f', extraMotherIds: [] }),
      person('mid', { gender: 'm', motherId: 'gran' }),
      person('kid', { gender: 'm', fatherId: 'mid', motherId: 'x', extraMotherIds: ['step'] }),
      person('x', { gender: 'f' }),
    ]);
    for (const [a, b] of [['kid', 'step'], ['step', 'kid'], ['kid', 'gran'], ['gran', 'kid']]) {
      const r = applyEdits(d, [{ op: 'linkSpouse', id: a, spouseId: b }], NOW);
      expect(r.rejected, `${a} and ${b}`).toHaveLength(1);
    }
  });

  it('a husband or wife is never a second father or mother either (putPerson can not set the lists)', () => {
    const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'joseph', extraMotherIds: ['mary'] } as never }], NOW);
    expect(get(r.doc, 'joseph').extraMotherIds ?? []).toEqual([]);
  });

  it('a parent link that would make a husband and wife brother and sister is refused', () => {
    // Ben's wife Lucy gets Joseph, Ben's father, as her father.
    const one = applyEdits(family(), [{ op: 'putPerson', person: { id: 'lucy', fatherId: 'joseph' } }], NOW);
    expect(one.rejected).toHaveLength(1);
    expect(one.rejected[0].reason).toMatch(/brother or sister/);
    const d = family();
    get(d, 'lucy').fatherId = 'paul';
    const two = applyEdits(d, [{ op: 'linkParent', id: 'lucy', parentId: 'joseph', slot: 'fatherId' }], NOW);
    expect(two.rejected).toHaveLength(1);
  });

  describe('a father is never a woman, a mother never a man (when it is known)', () => {
    it('putPerson', () => {
      const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'ben', motherId: 'paul' } }, { op: 'putPerson', person: { id: 'rosa', motherId: null } }, { op: 'putPerson', person: { id: 'tom', fatherId: 'rosa' } }], NOW);
      expect(r.rejected.map((x) => [x.index, x.reason])).toEqual([
        [0, 'motherId: a man cannot be a mother'],
        [2, 'fatherId: a woman cannot be a father'],
      ]);
    });
    it('unknown man or woman is allowed', () => {
      const d = family();
      d.people.push(person('kim'));
      expect(applyEdits(d, [{ op: 'putPerson', person: { id: 'tom', fatherId: 'kim' } }], NOW).rejected).toEqual([]);
    });
    it('linkParent and mergePlaceholder', () => {
      const d = family();
      get(d, 'tom').fatherId = 'paul';
      expect(applyEdits(d, [{ op: 'linkParent', id: 'tom', parentId: 'rosa', slot: 'fatherId' }], NOW).rejected).toHaveLength(1);
      expect(applyEdits(family(), [{ op: 'mergePlaceholder', from: 'unnamed', into: 'joseph', slot: 'motherId' }], NOW).rejected).toHaveLength(1);
    });
    it('a person made later in the same save is checked at the end', () => {
      const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'tom', fatherId: 'newp' } }, { op: 'putPerson', person: { id: 'newp', calledName: 'Newp', gender: 'f' } }], NOW);
      expect(r.rejected.map((x) => x.index)).toEqual([0]);
      expect(get(r.doc, 'tom').fatherId ?? null).toBeNull();
    });
    it('unknown Man or Woman under a father place: Woman is saved, and the place moves to the mother place where it is empty (review 4)', () => {
      const d = family();
      d.people.push(person('kim', { gender: null }), person('k1', { fatherId: 'kim' }), person('k2', { fatherId: 'paul', extraFatherIds: ['kim'] }));
      const r = applyEdits(d, [{ op: 'putPerson', person: { id: 'kim', gender: 'f', legalName: 'Kim P' } }], NOW);
      expect(r.rejected).toEqual([]);
      expect(get(r.doc, 'kim')).toMatchObject({ gender: 'f', legalName: 'Kim P' });
      expect(get(r.doc, 'k1')).toMatchObject({ fatherId: null, motherId: 'kim' });
      expect(get(r.doc, 'k2').extraFatherIds).toEqual([]);
      expect(get(r.doc, 'k2').motherId).toBe('kim');
    });
    it('unknown Man or Woman, but the mother place holds someone: refused, nothing else changes', () => {
      const d = family();
      d.people.push(person('kim', { gender: null }), person('k1', { fatherId: 'kim', motherId: 'mary' }));
      const r = applyEdits(d, [{ op: 'putPerson', person: { id: 'kim', gender: 'f', legalName: 'Kim P' } }], NOW);
      expect(r.rejected.map((x) => x.reason)).toEqual(['gender: a father cannot be a woman']);
      expect(get(r.doc, 'kim')).toMatchObject({ gender: null, legalName: 'Kim P' });
      expect(get(r.doc, 'k1')).toMatchObject({ fatherId: 'kim', motherId: 'mary' });
    });
    it("a father's Man or woman is not changed to woman while he is someone's father", () => {
      const r = applyEdits(family(), [{ op: 'putPerson', person: { id: 'joseph', gender: 'f', legalName: 'Joseph P' } }], NOW);
      expect(r.rejected.map((x) => x.reason)).toEqual(['gender: a father cannot be a woman']);
      expect(get(r.doc, 'joseph')).toMatchObject({ gender: 'm', legalName: 'Joseph P' });
    });
  });

  it('mergePerson: a loop that does not pass through the kept one is refused too', () => {
    // Rosa (kept) has a "Name not added" father shared with Tom; the copy's named father is Tom's son.
    const d = doc([
      person('ph', { gender: 'm', calledName: null, isPlaceholder: true }),
      person('keep', { gender: 'f', fatherId: 'ph' }),
      person('tom', { gender: 'm', fatherId: 'ph' }),
      person('son', { gender: 'm', fatherId: 'tom' }),
      person('copy', { gender: 'f', fatherId: 'son' }),
    ]);
    const r = applyEdits(d, [{ op: 'mergePerson', keep: 'keep', copy: 'copy' }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(r.doc.people).toEqual(d.people);
  });
});

describe('an Undo is all or nothing, its links included (review 2)', () => {
  it('a link inside the Undo that the end-of-save check refuses rolls the whole Undo back', () => {
    const r = applyEdits(family(), [{ op: 'undo', who: 'tom', edits: [{ op: 'putPerson', person: { id: 'tom', legalName: 'Tom P' } }, { op: 'putPerson', person: { id: 'tom', fatherId: 'ghost' } }] }], NOW);
    expect(r.rejected).toHaveLength(1);
    expect(r.rejected[0].reason).toMatch(/^undo:/);
    expect(get(r.doc, 'tom').legalName).toBeUndefined();
  });
  it('a person the Undo makes again can be linked to, inside it', () => {
    const r = applyEdits(family(), [{ op: 'undo', edits: [{ op: 'putPerson', person: { id: 'tom', fatherId: 'newdad' } }, { op: 'putPerson', person: { id: 'newdad', calledName: 'Dad', gender: 'm' } }] }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'tom').fatherId).toBe('newdad');
  });
});

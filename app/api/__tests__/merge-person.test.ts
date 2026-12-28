import { describe, expect, it } from 'vitest';
import { applyEdits } from '../_lib/applyEdits';
import { checkEdit } from '../_lib/validate';
import type { Person, TreeDoc } from '../_lib/types';

/**
 * mergePerson { keep, copy } (design/wireframes/merge-person/README.md, rules 7 and 9): every link of
 * the copy moves to the one kept, its empty details fill the kept one's, and the copy goes. All or
 * nothing. Sample names: Rosa chechi (kept) and Rosa (an imported copy with a husband and 3 children).
 */

const T0 = '2026-12-01T00:00:00.000Z';
const NOW = '2026-12-28T10:00:00.000Z';
const person = (id: string, extra: Partial<Person> = {}): Person => ({ id, familyId: 'par', calledName: id, inMemory: false, spouseIds: [], updatedAt: T0, ...extra });
const doc = (people: Person[]): TreeDoc => ({
  schemaVersion: 1,
  tree: { key: 'k', name: 'Parambil', createdAt: T0 },
  version: 1,
  families: [
    { id: 'par', name: 'Parambil', updatedAt: T0 },
    { id: 'gom', name: 'Gomez', updatedAt: T0 },
  ],
  people,
  deleted: {},
  stats: { month: '2026-12', writes: 1 },
});
const get = (d: TreeDoc, id: string) => d.people.find((p) => p.id === id);

const rosas = () =>
  doc([
    person('paul', { gender: 'm', spouseIds: ['lucy'] }),
    person('lucy', { gender: 'f', spouseIds: ['paul'] }),
    person('chechi', { calledName: 'Rosa chechi', gender: 'f', fatherId: 'paul', motherId: 'lucy' }),
    person('rosa', { calledName: 'Rosa', gender: 'f', familyId: 'gom', legalName: 'Rosamma', birthDate: '1960-04-02', spouseIds: ['thomas'] }),
    person('rosy', { calledName: 'Rosy', gender: 'f', familyId: 'gom' }),
    person('thomas', { calledName: 'Thomas Gomez', gender: 'm', familyId: 'gom', spouseIds: ['rosa'] }),
    person('appu', { gender: 'm', familyId: 'gom', fatherId: 'thomas', motherId: 'rosa' }),
    person('sanu', { gender: 'm', familyId: 'gom', fatherId: 'thomas', motherId: 'rosa' }),
    person('sapna', { gender: 'f', familyId: 'gom', fatherId: 'thomas', extraMotherIds: ['rosa'], motherId: 'lucy' }),
  ]);

describe('mergePerson', () => {
  it('moves the children, the husband and the empty details to the one kept, then removes the copy', () => {
    const r = applyEdits(rosas(), [{ op: 'mergePerson', keep: 'chechi', copy: 'rosa' }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'rosa')).toBeUndefined();
    expect(r.doc.deleted.rosa).toBe(NOW);
    expect(get(r.doc, 'appu')!.motherId).toBe('chechi');
    expect(get(r.doc, 'sanu')!.motherId).toBe('chechi');
    expect(get(r.doc, 'sapna')!.extraMotherIds).toEqual(['chechi']);
    const kept = get(r.doc, 'chechi')!;
    expect(kept.spouseIds).toEqual(['thomas']);
    expect(get(r.doc, 'thomas')!.spouseIds).toEqual(['chechi']);
    // Empty details are filled, never overwritten: her own name, family and parents stay.
    expect(kept).toMatchObject({ calledName: 'Rosa chechi', legalName: 'Rosamma', birthDate: '1960-04-02', familyId: 'par', fatherId: 'paul', motherId: 'lucy', updatedAt: NOW });
  });

  it("fills the kept one's empty father and mother from the copy", () => {
    const d = rosas();
    const r = applyEdits(d, [{ op: 'mergePerson', keep: 'rosa', copy: 'chechi' }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'rosa')).toMatchObject({ fatherId: 'paul', motherId: 'lucy', calledName: 'Rosa', familyId: 'gom' });
  });

  it('a "Name not added" father of the kept one takes the named father of the copy, for his other children too', () => {
    const d = rosas();
    d.people.push(person('ph', { calledName: null, gender: 'm', isPlaceholder: true }), person('tina', { gender: 'f', fatherId: 'ph' }));
    get(d, 'rosa')!.fatherId = 'ph';
    const r = applyEdits(d, [{ op: 'mergePerson', keep: 'rosa', copy: 'chechi' }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'rosa')!.fatherId).toBe('paul');
    expect(get(r.doc, 'tina')!.fatherId).toBe('paul');
    expect(get(r.doc, 'ph')).toBeUndefined();
  });

  it('a "Name not added" copy (case a) needs no confirm: its children and husband move', () => {
    const d = doc([
      person('joseph', { calledName: 'Joseph Parambil', gender: 'm', spouseIds: ['mary', 'ph'] }),
      person('mary', { calledName: 'Mary Joseph', gender: 'f', spouseIds: ['joseph'] }),
      person('ph', { calledName: null, gender: 'f', isPlaceholder: true, spouseIds: ['joseph'] }),
      person('annie', { gender: 'f', fatherId: 'joseph', motherId: 'ph' }),
    ]);
    const r = applyEdits(d, [{ op: 'mergePerson', keep: 'mary', copy: 'ph' }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'annie')!.motherId).toBe('mary');
    expect(get(r.doc, 'joseph')!.spouseIds).toEqual(['mary']);
    expect(get(r.doc, 'mary')!.isPlaceholder).toBeUndefined();
  });

  it('a retried save is a no-op once the copy is gone', () => {
    const once = applyEdits(rosas(), [{ op: 'mergePerson', keep: 'chechi', copy: 'rosa' }], NOW).doc;
    const again = applyEdits(once, [{ op: 'mergePerson', keep: 'chechi', copy: 'rosa' }], NOW);
    expect(again.rejected).toEqual([]);
    expect(again.changed).toBe(false);
  });

  describe('refused, with nothing changed (rule 9)', () => {
    const refused = (d: TreeDoc, keep: string, copy: string, re: RegExp) => {
      const r = applyEdits(d, [{ op: 'mergePerson', keep, copy }], NOW);
      expect(r.rejected).toHaveLength(1);
      expect(r.rejected[0].reason).toMatch(re);
      expect(r.doc.people).toEqual(d.people);
      expect(r.doc.deleted).toEqual({});
    };
    it('one would be their own mother', () => refused(rosas(), 'chechi', 'lucy', /loop/));
    it('one would be their own son', () => refused(rosas(), 'rosa', 'appu', /man and one is a woman|loop/));
    it('a grandchild', () => {
      const d = rosas();
      d.people.push(person('baby', { gender: 'f', motherId: 'sapna' }));
      refused(d, 'baby', 'rosa', /loop/);
    });
    it('husband and wife', () => {
      const d = rosas();
      get(d, 'thomas')!.gender = null;
      refused(d, 'rosa', 'thomas', /husband and wife/);
    });
    it('different named fathers', () => {
      const d = rosas();
      d.people.push(person('peter', { gender: 'm' }));
      get(d, 'rosa')!.fatherId = 'peter';
      refused(d, 'chechi', 'rosa', /different fathers/);
    });
    it('different named mothers', () => {
      const d = rosas();
      d.people.push(person('ann', { gender: 'f' }));
      get(d, 'rosa')!.motherId = 'ann';
      refused(d, 'chechi', 'rosa', /different mothers/);
    });
    it('a man and a woman', () => refused(rosas(), 'chechi', 'thomas', /man and one is a woman/));
    it("the copy's husband is the kept one's brother", () => {
      const d = rosas();
      get(d, 'thomas')!.fatherId = 'paul';
      refused(d, 'chechi', 'rosa', /brother or sister|husband or wife/);
    });
    it('one holds a father place and the other a mother place (review 3)', () => {
      const d = rosas();
      d.people.push(person('kid', { gender: 'm', fatherId: 'chechi' }));
      get(d, 'chechi')!.gender = null;
      refused(d, 'chechi', 'rosa', /father and one is a mother/);
    });
    it('a child has both of them as parents', () => {
      const d = rosas();
      get(d, 'chechi')!.gender = null;
      get(d, 'rosa')!.gender = null;
      get(d, 'appu')!.fatherId = 'chechi';
      refused(d, 'chechi', 'rosa', /father and one is a mother/);
    });
    it('a removed or missing person', () => {
      const r = applyEdits(rosas(), [{ op: 'mergePerson', keep: 'nobody', copy: 'rosa' }], NOW);
      expect(r.rejected).toHaveLength(1);
      expect(get(r.doc, 'rosa')).toBeDefined();
    });
    it('a "Name not added" person is never the one kept', () => {
      const d = rosas();
      d.people.push(person('ph', { calledName: null, gender: 'f', isPlaceholder: true }));
      refused(d, 'ph', 'rosa', /name/);
    });
  });

  it("Man or Woman is not filled from the copy when it would go against the kept one's places (review 3)", () => {
    const d = rosas();
    d.people.push(person('kid', { gender: 'm', fatherId: 'chechi' }));
    get(d, 'chechi')!.gender = null;
    const r = applyEdits(d, [{ op: 'mergePerson', keep: 'chechi', copy: 'rosy' }], NOW);
    expect(r.rejected).toEqual([]);
    expect(get(r.doc, 'chechi')!.gender ?? null).toBeNull();
  });

  it('old unrelated data never blocks a merge: only problems it makes are refused (review 6)', () => {
    const d = rosas();
    get(d, 'paul')!.gender = 'f'; // An old mistake: the kept one's father recorded as a woman.
    get(d, 'appu')!.spouseIds = ['sapna']; // Another: a brother and sister married in an old import.
    get(d, 'sapna')!.spouseIds = ['appu'];
    const r = applyEdits(d, [{ op: 'mergePerson', keep: 'chechi', copy: 'rosa' }], NOW);
    expect(r.rejected).toEqual([]);
  });

  it('is checked like any edit', () => {
    expect(checkEdit({ op: 'mergePerson', keep: 'a', copy: 'b' })).toEqual({ ok: true, value: { op: 'mergePerson', keep: 'a', copy: 'b' } });
    expect(checkEdit({ op: 'mergePerson', keep: 'a', copy: 'a' }).ok).toBe(false);
    expect(checkEdit({ op: 'mergePerson', keep: 'a' }).ok).toBe(false);
  });
});

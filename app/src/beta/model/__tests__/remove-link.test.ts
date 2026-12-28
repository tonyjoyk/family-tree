import { describe, expect, it } from 'vitest';

import { applyEdits, applyEditsResult } from '../edits';
import { TreeIndex } from '../graph';
import { hasNamedSiblings, linkRows, removalCopy, removalFor, removeLinkEdits, rowText, type LinkRow } from '../removeLink';
import { undoEdits, undoOp } from '../undo';
import { rejectedMessage } from '@/remote/RemoteTreeStore';
import type { Person, Snapshot } from '../types';

/** Remove a wrong link without removing the person (design/wireframes/remove-link/README.md). */

const FAMILIES = [
  { id: 'kok', name: 'Kokkad' },
  { id: 'che', name: 'Chempakamattom' },
];
function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families: FAMILIES, people });

/** Joy, wrongly father of five; Mini (married in) their mother and his wife; Rosamma, Tony's wife. */
function joyTree(): Snapshot {
  return snap([
    person('ouseph', { gender: 'm', birthDate: '1938' }),
    person('joy', { gender: 'm', birthDate: '1964', fatherId: 'ouseph', spouseIds: ['mini'] }),
    person('mini', { gender: 'f', familyId: 'che', birthDate: '1967', spouseIds: ['joy'] }),
    person('tony', { gender: 'm', birthDate: '1988', fatherId: 'joy', motherId: 'mini', spouseIds: ['rosamma'] }),
    person('tina', { gender: 'f', birthDate: '1990', fatherId: 'joy', motherId: 'mini' }),
    person('biju', { gender: 'm', birthDate: '1992', fatherId: 'joy', motherId: 'mini' }),
    person('anu', { gender: 'f', birthDate: '1994', fatherId: 'joy', motherId: 'mini' }),
    // Rosy has Joy as a second father (a stepfather), beside Sam.
    person('sam', { gender: 'm', birthDate: '1960' }),
    person('rosy', { gender: 'f', birthDate: '1996', fatherId: 'sam', extraFatherIds: ['joy'], motherId: 'mini' }),
    person('rosamma', { gender: 'f', familyId: 'che', birthDate: '1990', spouseIds: ['tony'] }),
  ]);
}

const row = (s: Snapshot, who: string, pick: (r: LinkRow) => boolean) => {
  const index = new TreeIndex(s);
  const p = index.get(who)!;
  const r = linkRows(index, p).find(pick)!;
  expect(r).toBeTruthy();
  return { index, p, r, removal: removalFor(index, p, r) };
};

/** Apply the removal, then its Undo as the server would (one undo edit), and return each step. */
function roundTrip(s: Snapshot, edits: ReturnType<typeof removeLinkEdits>) {
  const after = applyEditsResult(s, edits);
  expect(after.rejected).toEqual([]);
  const inverse = undoEdits(s, after.snapshot, after.snapshot)!;
  expect(inverse).not.toBeNull();
  const ops = undoOp(inverse, 'tony');
  expect(ops).toHaveLength(1);
  const back = applyEditsResult(after.snapshot, ops);
  expect(back.rejected).toEqual([]);
  return { after: after.snapshot, back: back.snapshot };
}

const links = (s: Snapshot) =>
  s.people
    .map((p) => [p.id, p.fatherId ?? '-', p.motherId ?? '-', (p.extraFatherIds ?? []).join(','), [...p.spouseIds].sort().join(','), p.joinedFamilyId ?? '-'].join('|'))
    .sort();

describe('"Linked to" rows', () => {
  it('lists fathers, mothers, wife or husband, then children as one row', () => {
    const s = joyTree();
    const index = new TreeIndex(s);
    const tony = linkRows(index, index.get('tony')!).map((r) => rowText(index.get('tony')!, r));
    expect(tony).toEqual([
      { name: 'Joy', line: 'Father', label: "Remove Joy as Tony's father" },
      { name: 'Mini', line: 'Mother', label: "Remove Mini as Tony's mother" },
      { name: 'Rosamma', line: 'Wife', label: "Remove Rosamma as Tony's wife" },
    ]);
    const joy = linkRows(index, index.get('joy')!).map((r) => rowText(index.get('joy')!, r));
    expect(joy).toEqual([
      { name: 'Ouseph', line: 'Father', label: "Remove Ouseph as Joy's father" },
      { name: 'Mini', line: 'Wife', label: "Remove Mini as Joy's wife" },
      { name: 'Tony, Tina and 3 more', line: 'Children · 5', label: 'Remove Joy as father of Tony, Tina and 3 more' },
    ]);
    // A second father is a row of his own.
    const rosy = linkRows(index, index.get('rosy')!).map((r) => rowText(index.get('rosy')!, r).name);
    expect(rosy).toEqual(['Sam', 'Joy', 'Mini']);
  });

  it('one child or two are named; nobody linked means no rows', () => {
    const s = snap([person('joy', { gender: 'm' }), person('tony', { gender: 'm', fatherId: 'joy' }), person('lone')]);
    const index = new TreeIndex(s);
    expect(rowText(index.get('joy')!, linkRows(index, index.get('joy')!)[0])).toEqual({ name: 'Tony', line: 'Son', label: "Remove Joy as Tony's father" });
    expect(linkRows(index, index.get('lone')!)).toEqual([]);
    const two = snap([person('mini', { gender: 'f' }), person('tony', { motherId: 'mini' }), person('tina', { motherId: 'mini' })]);
    const i2 = new TreeIndex(two);
    expect(rowText(i2.get('mini')!, linkRows(i2, i2.get('mini')!)[0]).name).toBe('Tony and Tina');
  });

  it('an unnamed father shows as the brothers and sisters he makes, not those who share a named parent too', () => {
    const s = snap([
      person('ph', { calledName: '', isPlaceholder: true, gender: 'm' }),
      person('mary', { gender: 'f' }),
      person('varghese', { gender: 'm', fatherId: 'ph' }),
      person('ouseph', { gender: 'm', fatherId: 'ph' }),
      person('lissy', { gender: 'f', fatherId: 'ph', motherId: 'mary' }),
    ]);
    const index = new TreeIndex(s);
    const v = index.get('varghese')!;
    expect(linkRows(index, v).map((r) => rowText(v, r))).toEqual([
      { name: 'Ouseph and Lissy', line: "Brothers and sisters · father's name not added", label: 'Remove Varghese as brother of Ouseph and Lissy' },
    ]);
    // Lissy shares Mary with nobody here, so she still lists both; with Mary shared, Ouseph is not listed.
    const s2 = snap([...s.people.filter((p) => p.id !== 'ouseph'), person('ouseph', { gender: 'm', fatherId: 'ph', motherId: 'mary' })]);
    const i2 = new TreeIndex(s2);
    expect(linkRows(i2, i2.get('lissy')!).filter((r) => r.kind === 'siblings')).toHaveLength(1);
    expect(rowText(i2.get('lissy')!, linkRows(i2, i2.get('lissy')!).find((r) => r.kind === 'siblings')!)).toMatchObject({ name: 'Varghese', line: "Brother · father's name not added" });
    // The placeholder's own form has no section.
    expect(linkRows(index, index.get('ph')!)).toEqual([]);
  });

  it('the hint shows only with a brother or sister through a named parent', () => {
    const index = new TreeIndex(joyTree());
    expect(hasNamedSiblings(index, index.get('tony')!)).toBe(true);
    expect(hasNamedSiblings(index, index.get('rosamma')!)).toBe(false);
  });
});

describe('Which edits each removal sends', () => {
  it('father of five: one edit per child, the main place cleared and a second father unlinked, in one batch', () => {
    const s = joyTree();
    const { removal } = row(s, 'tony', (r) => r.kind === 'parent' && r.parent.id === 'joy');
    const edits = removeLinkEdits(s, removal);
    expect(edits).toEqual([
      { op: 'unsetParent', id: 'tony', slot: 'fatherId', ifParentId: 'joy' },
      { op: 'unsetParent', id: 'tina', slot: 'fatherId', ifParentId: 'joy' },
      { op: 'unsetParent', id: 'biju', slot: 'fatherId', ifParentId: 'joy' },
      { op: 'unsetParent', id: 'anu', slot: 'fatherId', ifParentId: 'joy' },
      { op: 'unlinkParent', id: 'rosy', parentId: 'joy', slot: 'fatherId' },
    ]);
    const after = new TreeIndex(applyEdits(s, edits));
    expect(after.children(after.get('joy')!)).toEqual([]);
    // Nobody is deleted; Mini stays his wife and their mother (audit S4).
    expect(after.people).toHaveLength(s.people.length);
    expect(after.get('mini')!.spouseIds).toEqual(['joy']);
    expect(after.get('tony')!.motherId).toBe('mini');
    expect(after.get('rosy')!.fatherId).toBe('sam');
  });

  it("the children row on Joy's own form is the same removal", () => {
    const s = joyTree();
    const fromChild = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'parent' && r.parent.id === 'joy').removal);
    const fromJoy = removeLinkEdits(s, row(s, 'joy', (r) => r.kind === 'children').removal);
    expect(fromJoy).toEqual(fromChild);
  });

  it('wife: unlinkSpouse only; children keep both parents', () => {
    const s = joyTree();
    const edits = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'spouse').removal);
    expect(edits[0]).toEqual({ op: 'unlinkSpouse', id: 'tony', spouseId: 'rosamma' });
    const after = new TreeIndex(applyEdits(s, edits));
    expect(after.get('tony')!.spouseIds).toEqual([]);
    expect(after.get('rosamma')!.spouseIds).toEqual([]);
  });

  it('a wife with no family of her own, on no page otherwise, stays on his family page as "Not linked yet"; he is not kept on hers', () => {
    const s = snap([person('tony', { gender: 'm', spouseIds: ['ros'] }), person('ros', { gender: 'f', familyId: null, spouseIds: ['tony'] })]);
    const edits = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'spouse').removal);
    expect(edits).toEqual([
      { op: 'unlinkSpouse', id: 'tony', spouseId: 'ros' },
      { op: 'putPerson', person: { id: 'ros', joinedFamilyId: 'kok' } },
    ]);
  });

  it('a wife born in another family just drops off his page, and he off hers: the wrong link shows nowhere', () => {
    const s = joyTree();
    const edits = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'spouse').removal);
    expect(edits).toEqual([{ op: 'unlinkSpouse', id: 'tony', spouseId: 'rosamma' }]);
  });

  it('a married-in father removed from his children is not kept on their page', () => {
    const s = snap([person('joy', { gender: 'm', familyId: 'che' }), person('tony', { fatherId: 'joy' }), person('tina', { fatherId: 'joy' })]);
    const edits = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'parent').removal);
    expect(edits.every((e) => e.op === 'unsetParent')).toBe(true);
    // With no family of his own he would be on no page at all: then he stays, "Not linked yet".
    const s2 = snap([person('joy', { gender: 'm', familyId: null }), person('tony', { fatherId: 'joy' })]);
    expect(removeLinkEdits(s2, row(s2, 'tony', (r) => r.kind === 'parent').removal)).toContainEqual({ op: 'putPerson', person: { id: 'joy', joinedFamilyId: 'kok' } });
  });

  it('a second father removed from the main place: the server moves the other one up, and Undo puts both back', () => {
    const s = snap([person('joy', { gender: 'm' }), person('sam', { gender: 'm' }), person('tony', { fatherId: 'joy', extraFatherIds: ['sam'] })]);
    const edits = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'parent' && r.parent.id === 'joy').removal);
    const { after, back } = roundTrip(s, edits);
    expect(after.people.find((p) => p.id === 'tony')).toMatchObject({ fatherId: 'sam', extraFatherIds: [] });
    expect(back.people.find((p) => p.id === 'tony')).toMatchObject({ fatherId: 'joy', extraFatherIds: ['sam'] });
  });

  it('brother through an unnamed father: only this person\'s place; the unnamed father stays for the others', () => {
    const s = snap([person('ph', { calledName: '', isPlaceholder: true, gender: 'm' }), person('varghese', { gender: 'm', fatherId: 'ph' }), person('ouseph', { gender: 'm', fatherId: 'ph' })]);
    const edits = removeLinkEdits(s, row(s, 'varghese', (r) => r.kind === 'siblings').removal);
    expect(edits).toEqual([{ op: 'unsetParent', id: 'varghese', slot: 'fatherId', ifParentId: 'ph', ifUnnamed: true }]);
    const after = new TreeIndex(applyEdits(s, edits));
    expect(after.siblings(after.get('varghese')!)).toEqual([]);
    expect(after.get('ouseph')!.fatherId).toBe('ph');
    expect(after.get('ph')).toBeTruthy();
  });

  it('a phone that is behind: the unnamed father was named "Kurian" meanwhile; the removal changes nothing', () => {
    const s = snap([person('ph', { calledName: '', isPlaceholder: true, gender: 'm' }), person('varghese', { gender: 'm', fatherId: 'ph' }), person('ouseph', { gender: 'm', fatherId: 'ph' })]);
    const edits = removeLinkEdits(s, row(s, 'varghese', (r) => r.kind === 'siblings').removal);
    const server = applyEdits(s, [{ op: 'putPerson', person: { id: 'ph', calledName: 'Kurian', isPlaceholder: false } }]);
    const r = applyEditsResult(server, edits);
    expect(r.rejected).toHaveLength(1);
    expect(r.snapshot.people.find((p) => p.id === 'varghese')!.fatherId).toBe('ph');
    expect(rejectedMessage(edits, r.rejected, server, r.snapshot)).toBe("Couldn't remove. Varghese's father was changed.");
  });

  it('a phone that is behind: Joy was replaced by Ravi meanwhile; Ravi is kept', () => {
    const s = snap([person('joy', { gender: 'm' }), person('ravi', { gender: 'm' }), person('tony', { gender: 'm', fatherId: 'joy' })]);
    const edits = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'parent').removal);
    const server = applyEdits(s, [{ op: 'putPerson', person: { id: 'tony', fatherId: null } }, { op: 'putPerson', person: { id: 'tony', fatherId: 'ravi' } }]);
    const r = applyEditsResult(server, edits);
    expect(r.rejected).toHaveLength(1);
    expect(r.snapshot.people.find((p) => p.id === 'tony')!.fatherId).toBe('ravi');
    expect(rejectedMessage(edits, r.rejected, server, r.snapshot)).toBe("Couldn't remove. Tony's father was changed.");
  });

  it('the unnamed father was merged into a real one meanwhile: nothing left to remove', () => {
    const s = snap([person('ph', { calledName: '', isPlaceholder: true, gender: 'm' }), person('kurian', { gender: 'm' }), person('varghese', { gender: 'm', fatherId: 'ph' }), person('ouseph', { gender: 'm', fatherId: 'ph' })]);
    const { removal } = row(s, 'varghese', (r) => r.kind === 'siblings');
    const merged = applyEdits(s, [{ op: 'mergePlaceholder', from: 'ph', into: 'kurian', slot: 'fatherId' }]);
    expect(removeLinkEdits(merged, removal)).toEqual([]);
  });

  it('nothing to remove any more (another phone did it): no edits', () => {
    const s = joyTree();
    const { removal } = row(s, 'tony', (r) => r.kind === 'spouse');
    const gone = applyEdits(s, [{ op: 'unlinkSpouse', id: 'tony', spouseId: 'rosamma' }]);
    expect(removeLinkEdits(gone, removal)).toEqual([]);
  });
});

describe('One Undo takes back the whole removal', () => {
  it('father of five: all five come back in one undo edit', () => {
    const s = joyTree();
    const edits = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'parent' && r.parent.id === 'joy').removal);
    const { back } = roundTrip(s, edits);
    expect(links(back)).toEqual(links(s));
  });

  it('wife: the link goes back; her "Not linked yet" place is left, as clearing it is not conditional', () => {
    const s = snap([person('tony', { gender: 'm', spouseIds: ['ros'] }), person('ros', { gender: 'f', familyId: null, spouseIds: ['tony'] })]);
    const edits = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'spouse').removal);
    const after = applyEdits(s, edits);
    const inverse = undoEdits(s, after, after)!;
    expect(inverse).toEqual([{ op: 'linkSpouse', id: 'ros', spouseId: 'tony' }]);
    const back = applyEditsResult(after, undoOp(inverse, 'tony'));
    expect(back.rejected).toEqual([]);
    const ros = back.snapshot.people.find((p) => p.id === 'ros')!;
    expect(ros.spouseIds).toEqual(['tony']);
    expect(ros.joinedFamilyId).toBe('kok');
  });

  it('refused whole when someone changed one of the children meanwhile', () => {
    const s = joyTree();
    const edits = removeLinkEdits(s, row(s, 'tony', (r) => r.kind === 'parent' && r.parent.id === 'joy').removal);
    const after = applyEdits(s, edits);
    const now = applyEdits(after, [{ op: 'putPerson', person: { id: 'tina', fatherId: 'sam' } }]);
    expect(undoEdits(s, after, now)).toBeNull();
    // And on the server, when this phone had not seen the change: the whole Undo is refused.
    const inverse = undoEdits(s, after, after)!;
    const r = applyEditsResult(now, undoOp(inverse, 'tony'));
    expect(r.rejected).toHaveLength(1);
    expect(new TreeIndex(r.snapshot).children(new TreeIndex(r.snapshot).get('joy')!)).toEqual([]);
  });
});

describe('Sheet and status copy (README "Sheet copy")', () => {
  it('father of one', () => {
    const s = snap([person('joy', { gender: 'm' }), person('tony', { gender: 'm', fatherId: 'joy' })]);
    expect(removalCopy(row(s, 'tony', (r) => r.kind === 'parent').removal)).toEqual({
      title: "Remove Joy as Tony's father?",
      body: 'No one is deleted.',
      keep: 'Keep Joy',
      remove: 'Remove as father',
      done: "Joy is no longer Tony's father.",
      undoLabel: "Undo removing Joy as Tony's father",
      undone: "Undone. Joy is Tony's father again.",
    });
  });

  it('father of several: the count, this child first', () => {
    const s = joyTree();
    const c = removalCopy(row(s, 'tina', (r) => r.kind === 'parent' && r.parent.id === 'joy').removal);
    expect(c).toMatchObject({ title: 'Remove Joy as father?', body: "He'll be removed from Tina and 4 others. No one is deleted.", keep: 'Keep Joy', remove: 'Remove as father', done: 'Joy is no longer father to Tina and 4 others.' });
    const fromJoy = removalCopy(row(s, 'joy', (r) => r.kind === 'children').removal);
    expect(fromJoy.done).toBe('Joy is no longer father to Tony and 4 others.');
  });

  it('mother of two names both', () => {
    const s = snap([person('mini', { gender: 'f' }), person('tony', { motherId: 'mini' }), person('tina', { motherId: 'mini' })]);
    expect(removalCopy(row(s, 'tony', (r) => r.kind === 'parent').removal)).toMatchObject({ title: 'Remove Mini as mother?', body: "She'll be removed from Tony and Tina. No one is deleted.", done: 'Mini is no longer mother to Tony and Tina.' });
  });

  it('wife', () => {
    const s = joyTree();
    expect(removalCopy(row(s, 'tony', (r) => r.kind === 'spouse').removal)).toMatchObject({ title: "Remove Rosamma as Tony's wife?", body: 'No one is deleted.', keep: 'Keep Rosamma', remove: 'Remove as wife', done: "Rosamma is no longer Tony's wife." });
  });

  it('several brothers and sisters through an unnamed father', () => {
    const s = snap([
      person('ph', { calledName: '', isPlaceholder: true, gender: 'm' }),
      person('varghese', { gender: 'm', fatherId: 'ph' }),
      ...['ouseph', 'lissy', 'anna'].map((id) => person(id, { fatherId: 'ph' })),
    ]);
    expect(removalCopy(row(s, 'varghese', (r) => r.kind === 'siblings').removal)).toMatchObject({
      title: 'Remove Varghese as brother?',
      body: "He'll no longer be a brother to Ouseph and 2 others. No one is deleted.",
      keep: 'Keep as brother',
      remove: 'Remove as brother',
      done: 'Varghese is no longer a brother to Ouseph and 2 others.',
      undone: 'Undone. Varghese is a brother to Ouseph and 2 others again.',
    });
  });

  it('brother through an unnamed father', () => {
    const s = snap([person('ph', { calledName: '', isPlaceholder: true, gender: 'm' }), person('varghese', { gender: 'm', fatherId: 'ph' }), person('ouseph', { gender: 'm', fatherId: 'ph' })]);
    expect(removalCopy(row(s, 'varghese', (r) => r.kind === 'siblings').removal)).toMatchObject({
      title: "Remove Varghese as Ouseph's brother?",
      body: 'No one is deleted.',
      keep: 'Keep as brother',
      remove: 'Remove as brother',
      done: "Varghese is no longer Ouseph's brother.",
    });
  });
});

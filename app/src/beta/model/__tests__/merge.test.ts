import { describe, expect, it } from 'vitest';

import { rejectedMessage, takeBatches } from '@/remote/RemoteTreeStore';

import { applyEdits, applyEditsResult, genderChangeProblem, linkExisting } from '../edits';
import { TreeIndex } from '../graph';
import { likelyNamed, mergeCopy, mergeEdits, mergeGuesses, mergeProblem, nowParentText, placeholderChildren, refusedCopy, removeOffer, unnamedPartners } from '../merge';
import { undoEdits, undoOp } from '../undo';
import type { Person, Snapshot } from '../types';

/**
 * "Same person as…" (design/wireframes/merge-person, README round 2 and the audit's final copy).
 * Sample names: Rosa chechi (added later) and Rosa (imported with a husband and 3 children);
 * Joseph Parambil with a "Name not added" wife and a named wife, Mary Joseph.
 */

const FAMILIES = [
  { id: 'par', name: 'Parambil' },
  { id: 'gom', name: 'Gomez' },
];
function person(id: string, calledName: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'par', calledName, inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}
const snap = (people: Person[]): Snapshot => ({ tree: { key: 'k', name: 'Parambil', createdAt: '' }, version: 1, families: FAMILIES, people });

const rosas = () =>
  snap([
    person('paul', 'Paul Parambil', { gender: 'm', birthDate: '1930', spouseIds: ['lucy'] }),
    person('lucy', 'Lucy Paul', { gender: 'f', familyId: 'gom', birthDate: '1934', spouseIds: ['paul'] }),
    person('chechi', 'Rosa chechi', { gender: 'f', fatherId: 'paul', motherId: 'lucy' }),
    person('rosa', 'Rosa', { gender: 'f', familyId: 'gom', birthDate: '1960', spouseIds: ['thomas'] }),
    person('rosy', 'Rosy', { gender: 'f', familyId: 'gom', birthDate: '1996' }),
    person('thomas', 'Thomas Gomez', { gender: 'm', familyId: 'gom', birthDate: '1958', spouseIds: ['rosa'] }),
    person('appu', 'Appu', { gender: 'm', familyId: 'gom', birthDate: '1985', fatherId: 'thomas', motherId: 'rosa' }),
    person('sanu', 'Sanu', { gender: 'm', familyId: 'gom', birthDate: '1987', fatherId: 'thomas', motherId: 'rosa' }),
    person('sapna', 'Sapna', { gender: 'f', familyId: 'gom', birthDate: '1990', fatherId: 'thomas', motherId: 'rosa' }),
  ]);

const joseph = (kids = 8) =>
  snap([
    person('joseph', 'Joseph Parambil', { gender: 'm', birthDate: '1950', spouseIds: ['mary'] }),
    person('mary', 'Mary Joseph', { gender: 'f', familyId: 'gom', birthDate: '1954', spouseIds: ['joseph'] }),
    person('ph', '', { gender: 'f', isPlaceholder: true }),
    ...['Annie', 'Ben', 'Clara', 'David', 'Elsa', 'Fred', 'Gina', 'Hari'].slice(0, kids).map((n, i) => person(n.toLowerCase(), n, { gender: i % 2 ? 'm' : 'f', birthDate: String(1978 + i), fatherId: 'joseph', motherId: 'ph' })),
  ]);

describe('case (b): two named copies', () => {
  it('the pick screen guesses the same or a close name, never someone refused', () => {
    const s = rosas();
    const index = new TreeIndex(s);
    expect(mergeGuesses(s, index, 'chechi').map((p) => p.id)).toEqual(['rosa', 'rosy']);
    // Lucy Paul is her mother: never a guess, even if her name were close.
    s.people.find((p) => p.id === 'lucy')!.calledName = 'Rosa Lucy';
    expect(mergeGuesses(s, new TreeIndex(s), 'chechi').map((p) => p.id)).not.toContain('lucy');
  });

  it('the confirm sheet: the one kept named first, two rows with no tags, one body line', () => {
    const s = rosas();
    const index = new TreeIndex(s);
    const copy = mergeCopy(index, index.get('chechi')!, index.get('rosa')!);
    expect(copy.title).toBe('Make Rosa chechi and Rosa one person?');
    expect(copy.rows.map((r) => [r.person.id, r.line])).toEqual([
      ['chechi', "Paul Parambil's daughter"],
      ['rosa', "Thomas Gomez's wife"],
    ]);
    expect(copy.body).toBe("Rosa's husband and 3 children move to Rosa chechi.");
    expect([copy.keep, copy.keepLabel, copy.merge, copy.mergeLabel]).toEqual(['Keep both', 'Keep Rosa chechi and Rosa as two people', 'Make one person', 'Make one person: keep Rosa chechi, remove Rosa']);
    expect([copy.done, copy.undone]).toEqual(['Rosa chechi and Rosa are one person now.', 'Undone. Rosa chechi and Rosa are two people again.']);
  });

  it('the body when only children move, and when nothing moves', () => {
    const s = rosas();
    s.people.find((p) => p.id === 'rosa')!.spouseIds = [];
    s.people.find((p) => p.id === 'thomas')!.spouseIds = [];
    const index = new TreeIndex(s);
    expect(mergeCopy(index, index.get('chechi')!, index.get('rosa')!).body).toBe("Rosa's 3 children move to Rosa chechi.");
    expect(mergeCopy(index, index.get('chechi')!, index.get('rosy')!).body).toBe("Rosa chechi's details are kept.");
  });

  it('one save, and one Undo that puts both back', () => {
    const before = rosas();
    const after = applyEdits(before, mergeEdits('chechi', 'rosa'));
    const a = new TreeIndex(after);
    expect(a.get('rosa')).toBeUndefined();
    expect(a.children(a.get('chechi')!).map((c) => c.id)).toEqual(['appu', 'sanu', 'sapna']);
    expect(a.spouses(a.get('chechi')!).map((x) => x.id)).toEqual(['thomas']);
    const inverse = undoEdits(before, after, after)!;
    const back = new TreeIndex(applyEdits(after, undoOp(inverse, 'chechi')));
    const rosa = back.people.find((p) => p.calledName === 'Rosa')!;
    expect(back.children(rosa).map((c) => c.id)).toEqual(['appu', 'sanu', 'sapna']);
    expect(back.spouses(rosa).map((x) => x.id)).toEqual(['thomas']);
    expect(back.spouses(back.get('chechi')!)).toEqual([]);
    expect(back.get('chechi')!.birthDate ?? null).toBeNull();
  });

  it("the copy's photo fills the kept one's empty place, and stays there after Undo (never deleted; review 1)", () => {
    const before = rosas();
    before.people.find((p) => p.id === 'rosa')!.photo = { id: 'ph1', hash: 'h', w: 512 };
    const after = applyEdits(before, mergeEdits('chechi', 'rosa'));
    expect(after.people.find((p) => p.id === 'chechi')!.photo).toEqual({ id: 'ph1', hash: 'h', w: 512 });
    const inverse = undoEdits(before, after, after)!;
    expect(JSON.stringify(inverse)).not.toMatch(/"photo":null/);
    const back = applyEdits(after, undoOp(inverse, 'chechi'));
    expect(back.people.find((p) => p.id === 'chechi')!.photo).toEqual({ id: 'ph1', hash: 'h', w: 512 });
  });

  it('both have a photo: the confirm sheet says the copy\'s is not kept (review 5)', () => {
    const s = rosas();
    s.people.find((p) => p.id === 'rosa')!.photo = { id: 'ph1', hash: 'h', w: 512 };
    s.people.find((p) => p.id === 'chechi')!.photo = { id: 'ph2', hash: 'h', w: 512 };
    const index = new TreeIndex(s);
    expect(mergeCopy(index, index.get('chechi')!, index.get('rosa')!).body).toBe("Rosa's husband and 3 children move to Rosa chechi. Rosa's photo is not kept.");
  });

  it('Undo gives the copy back its "Name not added" mother, shared with her brother (review 2, S2)', () => {
    const before = rosas();
    before.people.push(person('ph', '', { gender: 'f', isPlaceholder: true }), person('bro', 'Bro', { gender: 'm', motherId: 'ph' }));
    before.people.find((p) => p.id === 'rosa')!.motherId = 'ph';
    const after = applyEdits(before, mergeEdits('chechi', 'rosa'));
    expect(after.people.find((p) => p.id === 'bro')!.motherId).toBe('lucy');
    const r = applyEditsResult(after, undoOp(undoEdits(before, after, after)!, 'chechi'));
    expect(r.rejected).toEqual([]);
    const back = new TreeIndex(r.snapshot);
    const rosa = back.people.find((p) => p.calledName === 'Rosa')!;
    const mother = back.mother(rosa)!;
    expect(mother.isPlaceholder).toBe(true);
    expect(back.get('bro')!.motherId).toBe(mother.id);
    expect(back.children(rosa).map((c) => c.id)).toEqual(['appu', 'sanu', 'sapna']);
  });

  it('Undo gives the copy back its second mother (review 2, S14)', () => {
    const before = rosas();
    before.people.push(person('step', 'Step', { gender: 'f' }));
    before.people.find((p) => p.id === 'rosa')!.extraMotherIds = ['step'];
    before.people.find((p) => p.id === 'rosa')!.motherId = 'lucy';
    const after = applyEdits(before, mergeEdits('chechi', 'rosa'));
    const r = applyEditsResult(after, undoOp(undoEdits(before, after, after)!, 'chechi'));
    expect(r.rejected).toEqual([]);
    const rosa = r.snapshot.people.find((p) => p.calledName === 'Rosa')!;
    expect(rosa.extraMotherIds).toEqual(['step']);
    expect(rosa.motherId).toBe('lucy');
    expect(r.snapshot.people.find((p) => p.id === 'chechi')!.extraMotherIds ?? []).toEqual([]);
  });

  it('a father and a mother are never one person, whatever Man or Woman says (review 3)', () => {
    const s = rosas();
    s.people.push(person('kid', 'Kid', { gender: 'm', fatherId: 'chechi' }));
    s.people.find((p) => p.id === 'chechi')!.gender = null;
    expect(mergeProblem(s, new TreeIndex(s), 'chechi', 'rosa')!.sentence).toBe('One is a father and one is a mother.');
  });

  it('refused: a loop, different fathers, a man and a woman (the server decides)', () => {
    const s = rosas();
    const index = new TreeIndex(s);
    const loop = mergeProblem(s, index, 'chechi', 'lucy')!;
    expect(loop).toEqual({ kind: 'loop', sentence: "Lucy Paul is Rosa chechi's mother." });
    expect(refusedCopy(index.get('lucy')!, index.get('chechi')!, loop)).toEqual({
      title: "Lucy Paul and Rosa chechi can't be one person",
      body: "Lucy Paul is Rosa chechi's mother.",
      second: "Open Lucy Paul's page",
      opens: 'page',
    });
    s.people.push(person('peter', 'Peter Gomez', { gender: 'm' }));
    s.people.find((p) => p.id === 'rosa')!.fatherId = 'peter';
    const differ = mergeProblem(s, new TreeIndex(s), 'chechi', 'rosa')!;
    expect(differ.sentence).toBe('They have different fathers.');
    expect(refusedCopy(index.get('rosa')!, index.get('chechi')!, differ).second).toBe("Edit Rosa's details");
    expect(mergeProblem(s, new TreeIndex(s), 'chechi', 'thomas')!.sentence).toBe('One is a man and one is a woman.');
  });

  it('a refused save says so in plain words, and counts as one removal per request', () => {
    const s = rosas();
    expect(rejectedMessage(mergeEdits('chechi', 'rosa'), [{ index: 0, reason: 'mergePerson: this would make a loop' }], s)).toBe("Couldn't make Rosa chechi and Rosa one person. Nothing was changed.");
    const many = Array.from({ length: 11 }, (_, i) => ({ edits: mergeEdits('a', `b${i}`) }));
    expect(takeBatches(many)).toHaveLength(10);
  });
});

describe('case (a): a "Name not added" wife', () => {
  it('shows on his page as a row in the wife group, with the children she is mother of', () => {
    const s = joseph();
    const index = new TreeIndex(s);
    expect(unnamedPartners(index, index.get('joseph')!).map((x) => [x.person.id, x.line])).toEqual([['ph', 'Mother of Annie and 7 others']]);
    const one = new TreeIndex(joseph(1));
    expect(unnamedPartners(one, one.get('joseph')!).map((x) => x.line)).toEqual(["Annie's mother"]);
  });

  it('"Add the name" offers the one likely named person, and only one', () => {
    const s = joseph();
    const index = new TreeIndex(s);
    const likely = likelyNamed(s, index, 'ph')!;
    expect([likely.person.id, likely.child?.id, likely.slot]).toEqual(['mary', 'annie', 'motherId']);
    // Two named wives: no guess.
    s.people.push(person('leela', 'Leela', { gender: 'f', spouseIds: ['joseph'] }));
    s.people.find((p) => p.id === 'joseph')!.spouseIds.push('leela');
    expect(likelyNamed(s, new TreeIndex(s), 'ph')).toBeNull();
  });

  it('"Yes, she is Mary Joseph" fills the place for all 8 children in one save (setParent / mergePlaceholder)', () => {
    const s = joseph();
    const r = linkExisting(s, 'mary', 'annie', 'mother');
    expect(r.refused).toBeNull();
    expect(r.edits.some((e) => e.op === 'mergePlaceholder')).toBe(true);
    const after = new TreeIndex(applyEdits(s, r.edits));
    expect(after.get('ph')).toBeUndefined();
    expect(after.children(after.get('mary')!).map((c) => c.calledName)).toHaveLength(8);
    const kids = placeholderChildren(new TreeIndex(s), 'ph', 'annie');
    expect(nowParentText('Mary Joseph', 'mother', kids).done).toBe('Mary Joseph is now mother to Annie and 7 others.');
    expect(nowParentText('Mary Joseph', 'mother', kids.slice(0, 1)).done).toBe("Mary Joseph is now Annie's mother.");
  });
});

describe('the Remove sheet offers the safe path first (M1)', () => {
  it('one guess: "Same person as Rosa chechi" (the one not being removed is kept)', () => {
    const s = rosas();
    s.people = s.people.filter((p) => p.id !== 'rosy');
    const offer = removeOffer(s, new TreeIndex(s), 'rosa');
    expect(offer && offer.kind === 'one' && [offer.label, offer.keep.id]).toEqual(['Same person as Rosa chechi', 'chechi']);
  });
  it('two or three guesses: "Same person as someone else"', () => {
    const s = rosas();
    expect(removeOffer(s, new TreeIndex(s), 'rosa')).toEqual({ kind: 'several', label: 'Same person as someone else' });
  });
  it('an unnamed mother with one likely person: "She is Mary Joseph"', () => {
    const s = joseph();
    const ph = s.people.find((p) => p.id === 'ph')!;
    ph.isPlaceholder = false;
    const offer = removeOffer(s, new TreeIndex(s), 'ph');
    expect(offer && offer.kind === 'unnamed' && [offer.label, offer.keep.id]).toEqual(['She is Mary Joseph', 'mary']);
  });
  it('nobody likely: nothing extra', () => {
    const s = rosas();
    expect(removeOffer(s, new TreeIndex(s), 'thomas')).toBeNull();
  });
});

describe('Man or Woman on the Edit form (review 4)', () => {
  it('unknown before: any choice saves, and a father place moves to the mother place', () => {
    const s = rosas();
    s.people.push(person('kim', 'Kim'), person('kid', 'Kid', { gender: 'm', fatherId: 'kim' }));
    const index = new TreeIndex(s);
    expect(genderChangeProblem(index, index.get('kim')!, 'f')).toBeNull();
  });
  it('a known flip under a father place: what to change first, without "link"', () => {
    const s = rosas();
    const index = new TreeIndex(s);
    expect(genderChangeProblem(index, index.get('thomas')!, 'f')).toBe("Thomas Gomez is Appu's father. Change that first in Appu's details.");
  });
  it('unknown before, but the mother place is taken: the same words', () => {
    const s = rosas();
    s.people.push(person('kim', 'Kim'), person('kid', 'Kid', { gender: 'm', fatherId: 'kim', motherId: 'lucy' }));
    const index = new TreeIndex(s);
    expect(genderChangeProblem(index, index.get('kim')!, 'f')).toBe("Kim is Kid's father. Change that first in Kid's details.");
  });
});

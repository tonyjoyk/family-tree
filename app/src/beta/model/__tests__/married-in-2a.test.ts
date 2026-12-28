import { describe, expect, it } from 'vitest';

import { familyAddRows, familyCount, isMember, lineFolded, partnerFold, threadView, type FoldRow, type ThreadRow } from '../familyPage';
import { TreeIndex } from '../graph';
import type { Person, Snapshot } from '../types';

/**
 * Married-in partners on the family page, option 2A (design/wireframes/married-in-partner/, Round 2;
 * Tony 28 Dec 2026; RULES.md 5.5): a married son or daughter's row says "Married to Elsa"; their
 * husband or wife and their children fold together under one full-width row right under them,
 * "Children: Jose and Mary" ("Wife: Elsa" with no children), "Hide wife and children" when open.
 * Every such line starts folded. The top couple stays as before. Sample names only (Parambil, Gomez).
 */

function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'par', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}

/** Paul and Lucy (Gomez); Thomas (Elsa, Gomez; Jose, Mary), Annie (George, no family; Rosy), Ben, David, Clara (Peter, Gomez; no children). 13 people. */
function parambil(extra: Person[] = []): Snapshot {
  return {
    tree: { key: 'k', name: 'Parambil', createdAt: '' },
    version: 1,
    families: [
      { id: 'par', name: 'Parambil' },
      { id: 'gom', name: 'Gomez' },
    ],
    people: [
      person('paul', { gender: 'm', birthDate: '1932', inMemory: true, spouseIds: ['lucy'] }),
      person('lucy', { gender: 'f', familyId: 'gom', birthDate: '1936', inMemory: true, spouseIds: ['paul'] }),
      person('thomas', { gender: 'm', birthDate: '1964', fatherId: 'paul', motherId: 'lucy', spouseIds: ['elsa'] }),
      person('elsa', { gender: 'f', familyId: 'gom', birthDate: '1966', spouseIds: ['thomas'] }),
      person('jose', { gender: 'm', birthDate: '1992', fatherId: 'thomas', motherId: 'elsa' }),
      person('mary', { gender: 'f', birthDate: '1995', fatherId: 'thomas', motherId: 'elsa' }),
      person('annie', { gender: 'f', birthDate: '1967', fatherId: 'paul', motherId: 'lucy', spouseIds: ['george'] }),
      person('george', { gender: 'm', familyId: null, birthDate: '1965', spouseIds: ['annie'] }),
      person('rosy', { gender: 'f', birthDate: '1996', fatherId: 'george', motherId: 'annie' }),
      person('ben', { gender: 'm', birthDate: '1971', fatherId: 'paul', motherId: 'lucy' }),
      person('david', { gender: 'm', birthDate: '1976', fatherId: 'paul', motherId: 'lucy' }),
      person('clara', { gender: 'f', birthDate: '1978', fatherId: 'paul', motherId: 'lucy', spouseIds: ['peter'] }),
      person('peter', { gender: 'm', familyId: 'gom', birthDate: '1975', spouseIds: ['clara'] }),
      ...extra,
    ],
  };
}

const label = (tr: ThreadRow) => (isMember(tr.row) ? tr.row.person.id : tr.row.kind === 'fold' ? `${tr.row.state}:${tr.row.key}` : tr.row.kind);
const view = (s: Snapshot, opts: { flat?: boolean; choices?: Record<string, boolean> } = {}) => {
  const index = new TreeIndex(s);
  const count = familyCount(index, 'par');
  return threadView(index, 'par', { maxDepth: opts.flat ? 0 : undefined, folded: (k, d, married) => lineFolded(opts.choices?.[k], d, count, married) });
};
const at = (rows: ThreadRow[], id: string) => rows.find((r) => isMember(r.row) && r.row.person.id === id)!;
const fold = (rows: ThreadRow[], key: string) => rows.find((r) => r.row.kind === 'fold' && r.row.key === key)!;

describe('2A: a married child\'s partner and children fold together', () => {
  it('on arrival: only the family\'s own children; each married child has one fold row right under them', () => {
    const rows = view(parambil())[0].rows;
    expect(rows.map(label)).toEqual(['paul', 'lucy', 'thomas', 'folded:thomas', 'annie', 'folded:annie', 'ben', 'david', 'clara', 'folded:clara']);
    // The top couple stays as before: Lucy under Paul, the round button on Paul's line.
    expect(at(rows, 'lucy').toggle).toMatchObject({ key: 'paul', open: true, level: 0 });
    // The fold row is at the child's own step, not one in.
    expect(fold(rows, 'thomas').depth).toBe(at(rows, 'thomas').depth);
    const row = fold(rows, 'thomas').row as FoldRow;
    expect(row.partners?.map((m) => m.person.id)).toEqual(['elsa']);
    expect(row.children.map((c) => c.id)).toEqual(['jose', 'mary']);
    // The count is everyone on the page, folded or not.
    expect(familyCount(new TreeIndex(parambil()), 'par')).toBe(13);
  });

  it('"Married to Elsa" on the married child\'s row; never on the top couple or an unmarried child', () => {
    const rows = view(parambil())[0].rows;
    expect(at(rows, 'thomas').married).toBe('Married to Elsa');
    expect(at(rows, 'annie').married).toBe('Married to George');
    expect(at(rows, 'clara').married).toBe('Married to Peter');
    expect(at(rows, 'paul').married).toBeUndefined();
    expect(at(rows, 'ben').married).toBeUndefined();
  });

  it('the words: "Children: Jose and Mary" / "Hide wife and children"; no children: "Husband: Peter" / "Hide husband"', () => {
    const rows = view(parambil())[0].rows;
    expect(partnerFold(fold(rows, 'thomas').row as FoldRow)).toEqual({
      lead: 'Children: ',
      names: 'Jose and Mary',
      hide: 'Hide wife and children',
      showLabel: "Thomas's wife and children: Elsa, Jose and Mary. Show all 3.",
      hideLabel: "Hide Thomas's wife and children",
    });
    expect(partnerFold(fold(rows, 'clara').row as FoldRow)).toEqual({
      lead: 'Husband: ',
      names: 'Peter',
      hide: 'Hide husband',
      showLabel: "Clara's husband: Peter. Show Peter.",
      hideLabel: "Hide Clara's husband",
    });
  });

  it('open: the Hide row, then the partner (at the child\'s step), then the children one step in, their line from the partner', () => {
    const rows = view(parambil(), { choices: { thomas: false } })[0].rows;
    expect(rows.map(label)).toEqual(['paul', 'lucy', 'thomas', 'open:thomas', 'elsa', 'jose', 'mary', 'annie', 'folded:annie', 'ben', 'david', 'clara', 'folded:clara']);
    expect(at(rows, 'elsa').depth).toBe(1);
    expect(at(rows, 'jose').depth).toBe(2);
    expect(at(rows, 'elsa').lines).toEqual([
      { level: 0, kind: 'pass' },
      { level: 1, kind: 'start' },
    ]);
    // Paul's line passes the fold row; the fold row carries no round button of the old kind.
    expect(fold(rows, 'thomas').lines).toEqual([{ level: 0, kind: 'pass' }]);
    expect(at(rows, 'elsa').toggle).toBeUndefined();
  });

  it('every married line starts folded, on a small page too; the phone\'s choice wins', () => {
    expect(lineFolded(undefined, 1, 5, true)).toBe(true);
    expect(lineFolded(undefined, 2, 5, true)).toBe(true);
    expect(lineFolded(false, 1, 5, true)).toBe(false);
    expect(lineFolded(undefined, 1, 5)).toBe(false);
    const small = parambil();
    small.people = small.people.filter((p) => !['ben', 'david'].includes(p.id));
    expect(view(small)[0].rows.map(label)).toEqual(['paul', 'lucy', 'thomas', 'folded:thomas', 'annie', 'folded:annie', 'clara', 'folded:clara']);
  });

  it('150% text and over: the same fold row in the flat list', () => {
    const rows = view(parambil(), { flat: true })[0].rows;
    expect(rows.map(label)).toEqual(['paul', 'lucy', 'open:paul', 'thomas', 'folded:thomas', 'annie', 'folded:annie', 'ben', 'david', 'clara', 'folded:clara']);
    expect(fold(rows, 'thomas').depth).toBe(0);
  });

  it('onPath: the partner and the children hang in the married child\'s line (opening one opens it)', () => {
    const index = new TreeIndex(parambil());
    const paths = new Map<string, string[]>();
    threadView(index, 'par', { folded: () => true, onPath: (id, keys) => paths.set(id, keys) });
    expect(paths.get('elsa')).toEqual(['paul', 'thomas']);
    expect(paths.get('jose')).toEqual(['paul', 'thomas']);
    expect(paths.get('thomas')).toEqual(['paul']);
  });

  it('"Add a child of Paul" still closes the top line', () => {
    const index = new TreeIndex(parambil());
    const sec = view(parambil())[0];
    const { after } = familyAddRows(index, sec);
    expect(after.get(sec.rows.length - 1)?.label).toBe('Add a child of Paul');
  });
});

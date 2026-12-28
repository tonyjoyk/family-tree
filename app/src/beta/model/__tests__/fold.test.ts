import { describe, expect, it } from 'vitest';

import { childNames, familyAddRows, familyCount, FOLD_DEFAULT_OVER, isMember, lineFolded, threadView, type ThreadRow } from '../familyPage';
import { TreeIndex } from '../graph';
import type { Person, Snapshot } from '../types';

/**
 * Folding a line on the family page (F1, Tony 28 Dec 2026; fold-lines-check.md): the third
 * generation folded by default on pages of more than 12 people; a line with one child who has no
 * children never folds; "Not linked yet" never folds.
 */

function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}

/** 13 people: Achachen and Peramachi; Memachan (Kunju; Tony, Tina, Anu), Baby (Thankachan), Joy (Mini; Rosy); and Mathew, not linked to them (Not linked yet). */
function kokkad(extra: Person[] = []): Snapshot {
  return {
    tree: { key: 'k', name: 'Kokkad', createdAt: '' },
    version: 1,
    families: [{ id: 'kok', name: 'Kokkad' }],
    people: [
      person('achachen', { gender: 'm', birthDate: '1942', spouseIds: ['peramachi'] }),
      person('peramachi', { gender: 'f', familyId: null, birthDate: '1946', spouseIds: ['achachen'] }),
      person('memachan', { gender: 'm', birthDate: '1968', fatherId: 'achachen', motherId: 'peramachi', spouseIds: ['kunju'] }),
      person('kunju', { gender: 'f', familyId: null, birthDate: '1971', spouseIds: ['memachan'] }),
      person('tony', { gender: 'm', birthDate: '1996', fatherId: 'memachan', motherId: 'kunju' }),
      person('tina', { gender: 'f', birthDate: '1999', fatherId: 'memachan', motherId: 'kunju' }),
      person('anu', { gender: 'f', birthDate: '2002', fatherId: 'memachan', motherId: 'kunju' }),
      person('baby', { gender: 'f', birthDate: '1970', fatherId: 'achachen', motherId: 'peramachi', spouseIds: ['thankachan'] }),
      person('thankachan', { gender: 'm', familyId: null, birthDate: '1968', spouseIds: ['baby'] }),
      person('joy', { gender: 'm', birthDate: '1974', fatherId: 'achachen', motherId: 'peramachi', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: null, birthDate: '1976', spouseIds: ['joy'] }),
      person('rosy', { gender: 'f', birthDate: '2000', fatherId: 'joy', motherId: 'mini' }),
      person('mathew', { gender: 'm', birthDate: '1950' }),
      ...extra,
    ],
  };
}

const label = (tr: ThreadRow) => (isMember(tr.row) ? tr.row.person.id : tr.row.kind === 'fold' ? `${tr.row.state}:${tr.row.key}` : tr.row.kind);
const view = (s: Snapshot, opts: { flat?: boolean; choices?: Record<string, boolean> } = {}) => {
  const index = new TreeIndex(s);
  const count = familyCount(index, 'kok');
  return threadView(index, 'kok', { maxDepth: opts.flat ? 0 : undefined, folded: (k, d, married) => lineFolded(opts.choices?.[k], d, count, married) });
};

describe('lineFolded and childNames', () => {
  it('the default folds the third generation only on pages of more than 12; a choice wins', () => {
    expect(FOLD_DEFAULT_OVER).toBe(12);
    expect(lineFolded(undefined, 0, 30)).toBe(false);
    expect(lineFolded(undefined, 1, 13)).toBe(true);
    expect(lineFolded(undefined, 2, 13)).toBe(true);
    expect(lineFolded(undefined, 1, 12)).toBe(false);
    expect(lineFolded(false, 1, 30)).toBe(false);
    expect(lineFolded(true, 0, 5)).toBe(true);
  });

  it('one Children pattern: "Tony", "Tony and Tina", "Tony, Tina and Anu", "Tony, Tina and 2 more"', () => {
    expect(childNames(['Tony'])).toBe('Tony');
    expect(childNames(['Tony', 'Tina'])).toBe('Tony and Tina');
    expect(childNames(['Tony', 'Tina', 'Anu'])).toBe('Tony, Tina and Anu');
    expect(childNames(['Tony', 'Tina', 'Anu', 'Biju'])).toBe('Tony, Tina and 2 more');
  });
});

describe('threadView with folding', () => {
  it('13 people: Achachen\'s line open; each married child\'s wife or husband and children folded into one row under them (2A)', () => {
    const rows = view(kokkad())[0].rows;
    // Married-in partner option 2A (Tony 28 Dec 2026): Kunju, Thankachan and Mini fold with the children.
    expect(rows.map(label)).toEqual(['achachen', 'peramachi', 'memachan', 'folded:memachan', 'baby', 'folded:baby', 'joy', 'folded:joy']);
    // The top couple keeps the round button on its line: Peramachi under Achachen.
    const at = (id: string) => rows.find((r) => isMember(r.row) && r.row.person.id === id)!;
    expect(at('peramachi').toggle).toMatchObject({ key: 'achachen', open: true, level: 0 });
    const joy = rows.find((r) => r.row.kind === 'fold' && r.row.key === 'joy')!;
    expect(joy.row.kind === 'fold' && joy.row.children.map((c) => c.id)).toEqual(['rosy']);
    // The fold row sits right under the married child, at their step; no line runs below a folded line.
    const sum = rows.find((r) => r.row.kind === 'fold' && r.row.key === 'memachan')!;
    expect(sum.depth).toBe(1);
    expect(sum.row.kind === 'fold' && sum.row.children.map((c) => c.id)).toEqual(['tony', 'tina', 'anu']);
    expect(sum.row.kind === 'fold' && sum.row.partners?.map((m) => m.person.id)).toEqual(['kunju']);
    expect(sum.lines.map((l) => l.level)).toEqual([0]);
  });

  it('12 people or fewer: the top line open, married children\'s lines still folded (2A)', () => {
    const s = kokkad();
    s.people = s.people.filter((p) => p.id !== 'mathew');
    const rows = view(s)[0].rows;
    expect(rows.map(label)).toEqual(['achachen', 'peramachi', 'memachan', 'folded:memachan', 'baby', 'folded:baby', 'joy', 'folded:joy']);
    expect(rows.find((r) => isMember(r.row) && r.row.person.id === 'peramachi')!.toggle).toMatchObject({ key: 'achachen', open: true });
  });

  it('a choice opens or folds a line; folding a head hides every generation under it', () => {
    expect(view(kokkad(), { choices: { memachan: false } })[0].rows.map(label)).toContain('tina');
    const rows = view(kokkad(), { choices: { achachen: true } })[0].rows;
    expect(rows.map(label)).toEqual(['achachen', 'peramachi', 'folded:achachen']);
  });

  it('a folded head keeps "Add a child of Achachen" under the summary row', () => {
    const index = new TreeIndex(kokkad());
    const sec = threadView(index, 'kok', { folded: (k) => k === 'achachen' })[0];
    const { after } = familyAddRows(index, sec);
    expect(after.get(2)?.label).toBe('Add a child of Achachen');
  });

  it('150% text and over (no steps): the summary row when folded, "Hide" as a row when open; no round buttons', () => {
    const rows = view(kokkad(), { flat: true })[0].rows;
    expect(rows.map(label)).toEqual(['achachen', 'peramachi', 'open:achachen', 'memachan', 'folded:memachan', 'baby', 'folded:baby', 'joy', 'folded:joy']);
    expect(rows.every((r) => !r.toggle)).toBe(true);
  });

  it('"Not linked yet" never folds', () => {
    const extra = [person('jojy', { gender: 'm', familyId: null, joinedFamilyId: 'kok', birthDate: '1980', spouseIds: ['jaya'] }), person('jaya', { gender: 'f', familyId: null, joinedFamilyId: 'kok', birthDate: '1982', spouseIds: ['jojy'] }), person('kiran', { gender: 'm', familyId: null, joinedFamilyId: 'kok', birthDate: '2008', fatherId: 'jojy', motherId: 'jaya' }), person('kavya', { gender: 'f', familyId: null, joinedFamilyId: 'kok', birthDate: '2010', fatherId: 'jojy', motherId: 'jaya' })];
    const secs = view(kokkad(extra));
    const loose = secs.find((s) => s.key === 'loose');
    if (loose) expect(loose.rows.some((r) => r.row.kind === 'fold' || r.toggle)).toBe(false);
  });

  it('onPath: each person with the lines they hang in, folded ones included (to unfold them)', () => {
    const index = new TreeIndex(kokkad());
    const paths = new Map<string, string[]>();
    threadView(index, 'kok', { folded: () => true, onPath: (id, keys) => paths.set(id, keys) });
    expect(paths.get('tina')).toEqual(['achachen', 'memachan']);
    // Kunju married in under Memachan: she is inside his line's 2A fold.
    expect(paths.get('kunju')).toEqual(['achachen', 'memachan']);
    expect(paths.get('achachen')).toEqual([]);
  });
});

import { describe, expect, it } from 'vitest';
import { type FindEntry, type FoundTree, matchEntries, normaliseName } from '../_lib/familyCode';
import { LIMITS } from '../_lib/limits';
import { allowedEdits, autoFuzziness, editDistance, foldHouseName, foldName, skeleton, withinOneLetter } from '../_lib/nameFold';
import * as personNames from '../../src/beta/model/names';

/** Fuzzy family-name search (GET /api/find?fuzzy=1). Sample names only: Parambil and Gomez. */

describe('nameFold', () => {
  it('names.ts re-exports the same foldName and withinOneLetter', () => {
    expect(personNames.foldName).toBe(foldName);
    expect(personNames.withinOneLetter).toBe(withinOneLetter);
  });

  it('foldHouseName: drops "the" and "family", folds like foldName, plus kh, gh, bh, dh', () => {
    expect(foldHouseName('The Gomez family')).toBe('gomes');
    expect(foldHouseName('Gómez')).toBe('gomes');
    expect(foldHouseName('Gomes')).toBe('gomes');
    expect(foldHouseName('Parambill')).toBe('parambil');
    expect(foldHouseName('Parambil House')).toBe('parambilhouse');
    expect(foldHouseName('Paramdhil')).toBe('paramdil');
    expect(foldHouseName('Khomez')).toBe('komes');
    expect(foldHouseName('Ghomez Bhavan')).toBe('gomesbavan');
    // kh, gh, bh, dh run before c -> k, so "ch" does not become "k".
    expect(foldHouseName('Chomez')).toBe('khomes');
    // Person matching is unchanged: foldName keeps the h.
    expect(foldName('Paramdhil')).toBe('paramdhil');
  });

  it('foldHouseName: old and new Malayalam chillu spellings fold the same', () => {
    expect(foldHouseName('പറമ്പില്\u200D')).toBe(foldHouseName('പറമ്പിൽ'));
    // The chillu reads as its letter and the virama goes, so names typed with marks dropped still meet.
    expect(foldHouseName('പറമ്പിൽ')).toBe('പറമപില');
    expect(foldHouseName(normaliseName('പറമ്പില്\u200D'))).toBe(foldHouseName(normaliseName('പറമ്പിൽ')));
  });

  it('skeleton: first letter, then the rest without vowels; other scripts unchanged', () => {
    expect(skeleton('parambil')).toBe('prmbl');
    expect(skeleton('paramabil')).toBe('prmbl');
    expect(skeleton('gomes')).toBe('gms');
    expect(skeleton('ambil')).toBe('ambl');
    expect(skeleton('')).toBe('');
    expect(skeleton('പറമ്പിൽ')).toBe('പറമ്പിൽ');
  });

  it('editDistance: optimal string alignment, with early exit above max', () => {
    expect(editDistance('parambil', 'parambil', 2)).toBe(0);
    expect(editDistance('parampil', 'parambil', 2)).toBe(1);
    expect(editDistance('paramabil', 'parambil', 2)).toBe(1);
    expect(editDistance('parmabil', 'parambil', 2)).toBe(1); // a swap is one edit
    expect(editDistance('gomes', 'gomez', 2)).toBe(1);
    expect(editDistance('', 'gomes', 9)).toBe(5);
    expect(editDistance('ca', 'abc', 9)).toBe(3); // OSA, not full Damerau
    expect(editDistance('paul', 'parambil', 1)).toBeGreaterThan(1);
    expect(editDistance('gomes', 'parambil', 2)).toBe(3); // max + 1 once over
  });

  it('autoFuzziness: 0 up to 2 letters, 1 for 3 to 5, 2 from 6 (Elasticsearch AUTO)', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 20].map(autoFuzziness)).toEqual([0, 0, 0, 1, 1, 1, 2, 2, 2]);
  });

  it('allowedEdits: AUTO tightened, no edits under 5 letters (R2)', () => {
    expect([0, 3, 4, 5, 6, 7, 20].map(allowedEdits)).toEqual([0, 0, 0, 1, 2, 2, 2]);
  });
});

let n = 0;
const entry = (name: string, month = '2026-12'): FindEntry => ({ findId: `id${String(++n).padStart(14, '0')}`, name, month });
const fuzzy = (entries: FindEntry[], typed: string) => matchEntries(entries, normaliseName(typed), { fuzzy: true, typed });
const names = (r: { results: FoundTree[] }) => r.results.map((x) => x.name);
const tagged = (r: { results: FoundTree[] }) => r.results.map((x) => [x.name, x.match]);

/** The examples table of _bmad-output/planning-artifacts/fuzzy-family-search.md section 5 (names other than Parambil and Gomez invented). */
const EXAMPLES: [typed: string, stored: string, result: 'exact' | 'start' | 'close' | null][] = [
  ['Parambil', 'Parambil', 'exact'],
  ['Param', 'Parambil', 'start'],
  ['Parambil', 'Parambil House', 'start'],
  ['Parambill', 'Parambil', 'close'],
  ['Parambeel', 'Parambil', 'close'],
  ['Gomes', 'Gomez', 'close'],
  ['Gomezz', 'Gomez', 'close'],
  ['Ghomes', 'Gomez', 'close'],
  ['Parampil', 'Parambil', 'close'],
  ['Parembil', 'Parambil', 'close'],
  ['Prambil', 'Parambil', 'close'],
  ['Paramibl', 'Parambil', 'close'],
  ['Gomaz', 'Gomez', 'close'],
  ['Paremb', 'Parambil', 'close'],
  ['Parambil', 'Thekke Parambil', 'close'],
  ['Parem', 'Parambil', null],
  ['Gomz', 'Gomez', null],
  ['Barambil', 'Parambil', null],
  ['Darambil', 'Parambil', null],
  ['Comes', 'Gomez', null],
  ['Gamus', 'Gomez', null],
  ['House', 'Parambil House', null],
  ['Parambil', 'Pulimbil', null],
  // Known false-positive risks that still match, ranked last.
  ['Gomez', 'Games', 'close'],
  ['Gomez', 'Gomer', 'close'],
  ['Parambil', 'Paramel', 'close'],
  ['Parambil', 'Purambol', 'close'],
  ['Parambil', 'Perumbal', 'close'],
  // More from the brief.
  ['Gómez', 'Gomez', 'exact'],
  ['The Gomez family', 'Gomez', 'exact'],
  ['Gomez', 'The Gomes family', 'close'],
  ['Paramabil', 'Parambil', 'close'],
  ['Parmabil', 'Parambil', 'close'],
  ['Parampil', 'Parambil House', 'close'],
  ['Paul', 'Parambil', null],
  ['Gopal', 'Gomez', null],
  ['Pamela', 'Parambil', null],
  ['Gomes', 'Gomezian Hall', null], // under 6 letters: no fuzzy start (R3)
  ['Bhavan', 'Gomez Bhavan', null], // generic word (R5)
  ['Villa', 'Parambil Villa', null],
  // Code review F1: a query longer than the stored name, compared word by word (generic words dropped).
  ['Parambil House', 'Parambil', 'close'],
  ['Thekke Parambil', 'Parambil', 'close'],
  ['Parambil Tharavad', 'Parambil', 'close'],
  ['Parampil Veettil', 'Parambil', 'close'],
  ['The Gomes family', 'Gomez', 'close'],
  ['Tharavad House', 'Parambil Tharavad', null],
  ['Gomz House', 'Gomez', null], // a query word under 5 letters gets no edits (R2)
  ['Barambil House', 'Parambil', null], // R1 per word
  // Code review F2: digits do not count towards the 4 letters of a fuzzy query.
  ['ab12', 'Abraham Ab', null],
  ['Gome1', 'Gome', 'close'], // 4 letters once folded: fold-equal still works
  // Code review F3: more generic words, in Latin and Malayalam letters.
  ['Veettil', 'Gomez Veettil', null],
  ['Veetil', 'Parambil Veettil', null],
  ['Family', 'Gomez Family House', null],
  ['The', 'Gomez The House', null],
  ['തറവാട്', 'പറമ്പിൽ തറവാട്', null],
  ['വീട്', 'പറമ്പിൽ വീട്', null],
  ['ഭവനം', 'പറമ്പിൽ ഭവൻ', null],
];

describe('matchEntries with fuzzy: the examples table', () => {
  for (const [typed, stored, result] of EXAMPLES) {
    it(`${typed} -> ${stored}: ${result ?? 'no match'}`, () => {
      const r = fuzzy([entry(stored)], typed);
      expect(tagged(r)).toEqual(result ? [[stored, result]] : []);
    });
  }
});

describe('matchEntries with fuzzy', () => {
  it('Malayalam script: old and new chillu spellings meet; a slip inside the script is close', () => {
    const ml = [entry('പറമ്പിൽ'), entry('Parambil')];
    expect(tagged(fuzzy(ml, 'പറമ്പില്\u200D'))).toEqual([['പറമ്പിൽ', 'close']]);
    expect(tagged(fuzzy([entry('പറമ്പില്\u200D')], 'പറമ്പിൽ'))).toEqual([['പറമ്പില്\u200D', 'close']]);
    expect(tagged(fuzzy(ml, 'പറമ്പ'))).toEqual([['പറമ്പിൽ', 'start']]);
    expect(names(fuzzy(ml, 'പറമ്പിൽ'))).toEqual(['പറമ്പിൽ']); // never the English name
  });

  it('too-short queries: whole names only, as without fuzzy', () => {
    const short = [entry('Gom'), entry('Gomez'), entry('Parambil')];
    expect(fuzzy(short, 'gom').results).toEqual([{ id: short[0].findId, name: 'Gom', match: 'exact' }]);
    expect(names(fuzzy(short, 'go'))).toEqual([]);
    expect(names(fuzzy(short, 'Par'))).toEqual([]);
    expect(names(fuzzy(short, 'P'))).toEqual([]);
  });

  it('ranks exact, start, then close: fold-equal, 1 edit, 2 edits, skeleton only', () => {
    const list = [entry('Perumbal'), entry('Paranbel'), entry('Parampil'), entry('Parambeel'), entry('Parambil House'), entry('Parambil')];
    expect(tagged(fuzzy(list, 'Parambil'))).toEqual([
      ['Parambil', 'exact'],
      ['Parambil House', 'start'],
      ['Parambeel', 'close'],
      ['Parampil', 'close'],
      ['Paranbel', 'close'],
    ]);
    expect(names(fuzzy([entry('Perumbal'), entry('Paramel'), entry('Parampil')], 'Parambil'))).toEqual(['Parampil', 'Paramel', 'Perumbal']);
  });

  it('at most 3 close results inside the 5; `more` counts exact and start only', () => {
    const closeOnes = ['Parambeel', 'Parampil', 'Parembil', 'Paramabil', 'Prambil'];
    const r = fuzzy([entry('Parambil'), ...closeOnes.map((x) => entry(x))], 'Parambil');
    expect(r.results.map((x) => x.match)).toEqual(['exact', 'close', 'close', 'close']);
    expect(r.more).toBe(false);
    const starts = ['Parambil', 'Parambil House', 'Parambil East', 'Parambil West', 'Parambil North', 'Parambil South'];
    const r2 = fuzzy([...starts, ...closeOnes].map((x) => entry(x)), 'Parambil');
    expect(r2.results).toHaveLength(LIMITS.findResults);
    expect(r2.results.every((x) => x.match !== 'close')).toBe(true);
    expect(r2.more).toBe(true);
    const r3 = fuzzy([...starts.slice(0, 4), ...closeOnes].map((x) => entry(x)), 'Parambil');
    expect(r3.results.map((x) => x.match)).toEqual(['exact', 'start', 'start', 'start', 'close']);
    expect(r3.more).toBe(false);
  });

  it('never returns a score or the folded form: only id, name, started and match', () => {
    const r = fuzzy([entry('Parambil'), entry('Parampil')], 'Parambill');
    for (const x of r.results) expect(Object.keys(x).every((k) => ['id', 'name', 'started', 'match'].includes(k))).toBe(true);
  });

  it('a multi-word query keeps the cap of 3 close results', () => {
    const r = fuzzy(['Parambeel', 'Parampil', 'Parembil', 'Paramabil', 'Gomes'].map((x) => entry(x)), 'Parambil Gomez House');
    expect(r.results.map((x) => x.match)).toEqual(['close', 'close', 'close']);
    expect(r.more).toBe(false);
  });

  it('without `typed`, a fuzzy query is compared as one word', () => {
    expect(matchEntries([entry('Parambil')], normaliseName('Parambil House'), { fuzzy: true }).results).toEqual([]);
  });

  it('twins show the month started', () => {
    const twins = fuzzy([entry('Gomez', '2026-11'), entry('The Gomez family', '2026-12'), entry('Gomes', '2026-10')], 'Gomez');
    expect(twins.results.map((x) => [x.name, x.match, x.started])).toEqual([
      ['Gomez', 'exact', '2026-11'],
      ['The Gomez family', 'exact', '2026-12'],
      ['Gomes', 'close', undefined],
    ]);
  });

  it('without fuzzy, no `match` field and no close spellings', () => {
    const all = [entry('Parambil'), entry('Gomez')];
    expect(matchEntries(all, normaliseName('Parampil')).results).toEqual([]);
    expect(Object.keys(matchEntries(all, normaliseName('Parambil')).results[0]).sort()).toEqual(['id', 'name']);
  });
});

/** The matchEntries of before fuzzy search, kept here to prove the default is unchanged. */
function oldMatchEntries(entries: FindEntry[], q: string): { results: FoundTree[]; more: boolean } {
  if (q.length < LIMITS.findMinLetters) return { results: [], more: false };
  const byId = new Map<string, FindEntry & { norm: string }>();
  for (const e of entries) byId.set(e.findId, { ...e, norm: normaliseName(e.name) });
  const hits = [...byId.values()].filter((e) => (q.length >= LIMITS.findPrefixLetters ? e.norm.startsWith(q) : e.norm === q));
  hits.sort((a, b) => Number(b.norm === q) - Number(a.norm === q) || a.norm.localeCompare(b.norm) || a.month.localeCompare(b.month) || a.findId.localeCompare(b.findId));
  const shown = hits.slice(0, LIMITS.findResults);
  const results = shown.map((e) => {
    const twin = shown.some((o) => o !== e && o.norm === e.norm);
    return { id: e.findId, name: e.name, ...(twin ? { started: e.month } : {}) };
  });
  return { results, more: hits.length > shown.length };
}

describe('matchEntries without fuzzy is unchanged', () => {
  it('gives byte-for-byte the old results over a sample set', () => {
    const sample = [
      ...['Parambil', 'Parambill', 'Parampil', 'Parambil House', 'The Parambil family', 'Parambil-East', 'Parambil East', 'Gomez', 'Gomes', 'Gómez', 'The Gomez family', 'Go', 'Gom', 'പറമ്പിൽ', 'പറമ്പില്\u200D'].map((x) => entry(x, '2026-12')),
      entry('Parambil', '2026-10'),
      entry('Gomez', '2027-01'),
    ];
    const dup = { ...sample[0], name: 'Parambil (copy)' }; // same findId twice: the last one wins, as before
    const sets = [sample, [...sample, dup], sample.slice(0, 3), []];
    const queries = ['', 'p', 'pa', 'par', 'para', 'parambil', 'parambill', 'parampil', 'parambilh', 'parambileast', 'go', 'gom', 'gome', 'gomez', 'gomes', 'paul', 'പറമ്പ', 'പറമ്പിൽ'];
    for (const set of sets) for (const q of queries) expect(JSON.stringify(matchEntries(set, q)), q).toBe(JSON.stringify(oldMatchEntries(set, q)));
    for (const set of sets) for (const q of queries) expect(JSON.stringify(matchEntries(set, q, { fuzzy: false })), q).toBe(JSON.stringify(oldMatchEntries(set, q)));
  });
});

describe('startedBy (sharing v3, story 5)', () => {
  it('passes through exact, start and close matches, and is left out when an entry has none', () => {
    const by = (name: string, startedBy?: string): FindEntry => ({ ...entry(name), ...(startedBy ? { startedBy } : {}) });
    const r = fuzzy([by('Parambil', 'Elsa Parambil'), by('Parambil House', 'Jacob Gomez'), by('Parampil', 'Elsa Thomas'), by('Parambil East')], 'Parambil');
    expect(r.results.map((x) => [x.name, x.match, x.startedBy])).toEqual([
      ['Parambil', 'exact', 'Elsa Parambil'],
      ['Parambil East', 'start', undefined],
      ['Parambil House', 'start', 'Jacob Gomez'],
      ['Parampil', 'close', 'Elsa Thomas'],
    ]);
    expect(r.results.find((x) => x.name === 'Parambil East')).not.toHaveProperty('startedBy');
  });
});

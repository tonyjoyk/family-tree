import { describe, expect, it } from 'vitest';

import { familyCardInfo, roleLine, searchInfo } from '@/beta/model/labels';
import { memberInfo, threadView, isMember, type PageMember } from '@/beta/model/familyPage';
import { TreeIndex } from '@/beta/model/graph';
import type { Person, Snapshot } from '@/beta/model/types';

import { avatarMark, figureBox, figureSvg, FIGURE_PATHS, nameWithGender, rowLabel } from '../avatar';

/** Backlog batch 1, item 1: avatar figures and the row label rule. */

describe('avatarMark: photo (next batch), then figure, then letter', () => {
  it('the man figure for m, the woman figure for f, the letter for no gender', () => {
    expect(avatarMark({ name: 'Joy', gender: 'm' })).toEqual({ kind: 'figure', figure: 'man', faint: false });
    expect(avatarMark({ name: 'Mini', gender: 'f' })).toEqual({ kind: 'figure', figure: 'woman', faint: false });
    expect(avatarMark({ name: 'kiran', gender: null })).toEqual({ kind: 'letter', letter: 'K' });
    expect(avatarMark({ name: 'Kiran' })).toEqual({ kind: 'letter', letter: 'K' });
  });
  it('"Name not added": the faint figure by gender, else "?"', () => {
    expect(avatarMark({ name: '', gender: 'm', placeholder: true })).toEqual({ kind: 'figure', figure: 'man', faint: true });
    expect(avatarMark({ name: '', gender: 'f', placeholder: true })).toEqual({ kind: 'figure', figure: 'woman', faint: true });
    expect(avatarMark({ name: '', placeholder: true })).toEqual({ kind: 'letter', letter: '?' });
  });
  it('a family square keeps its letter', () => {
    expect(avatarMark({ name: 'Kokkad family', gender: 'm', square: true })).toEqual({ kind: 'letter', letter: 'K' });
  });
});

describe('figure drawing', () => {
  it('28 box with a 2 px stroke at 48; 42 box with 2.5 px at 72 (never 3.5)', () => {
    const at48 = figureBox(48);
    const at72 = figureBox(72);
    expect(at48.box).toBe(28);
    expect(at72.box).toBe(42);
    expect(Math.round(((at48.strokeWidth * at48.box) / 24) * 100) / 100).toBe(2);
    expect(Math.round(((at72.strokeWidth * at72.box) / 24) * 100) / 100).toBe(2.5);
  });
  it('the man\'s cap is the one fill: currentColor on that path only, and the colour is set on the root', () => {
    expect(FIGURE_PATHS.man.match(/fill=/g)).toHaveLength(1);
    expect(FIGURE_PATHS.man).toContain('<path fill="currentColor" d="M7.76 7A4.5 4.5 0 0 1 16.24 7Z"/>');
    expect(FIGURE_PATHS.woman).not.toContain('fill=');
    const svg = figureSvg('man', '#111111');
    expect(svg).toContain('fill="none" color="#111111" stroke="currentColor"');
    // The placeholder's cap takes `border`, like its stroke.
    expect(figureSvg('man', '#868A93')).toContain('color="#868A93"');
  });
});

describe('row label: from the relation the line was built from, not its words', () => {
  const FAMILIES = [
    { id: 'kok', name: 'Kokkad' },
    { id: 'che', name: 'Chempakamattom' },
  ];
  const person = (id: string, over: Partial<Person> = {}): Person => ({ id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over });
  const s: Snapshot = {
    tree: { key: 'k', name: 'Kokkad', createdAt: '' },
    version: 1,
    families: FAMILIES,
    people: [
      person('ouseph', { gender: 'm', ageRecorded: 88, ageRecordedOn: '2026-12-26' }),
      person('joy', { gender: 'm', birthDate: '1964-08-14', fatherId: 'ouseph', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'che', birthDate: '1967-01-05', spouseIds: ['joy'] }),
      person('tony', { gender: 'm', birthDate: '1990-12-26', fatherId: 'joy', motherId: 'mini' }),
      person('kunjamma', { gender: 'f' }),
      person('kiran', { gender: null }),
    ],
  };
  const today = new Date('2026-12-26T12:00:00');
  const index = new TreeIndex(s);
  const rowFor = (id: string) => {
    const m = threadView(index, 'kok').flatMap((sec) => sec.rows.map((r) => r.row)).find((r) => isMember(r) && r.person.id === id) as PageMember;
    const info = memberInfo(index, m, 'kok', today);
    return rowLabel({ name: m.person.calledName, gender: m.person.gender, lineNamesRelation: info.relation, line: info.text });
  };

  it('"Joy\'s son" adds nothing; "Kokkad family · about 88" adds "man"; no gender adds nothing', () => {
    expect(rowFor('tony')).toBe("Tony. Joy's son · age\u00A036");
    expect(rowFor('mini')).toBe("Mini. Joy's wife");
    expect(rowFor('ouseph')).toBe('Ouseph, man. Kokkad family · about\u00A088');
    expect(rowFor('kunjamma')).toBe('Kunjamma, woman. Kokkad family');
    expect(rowFor('kiran')).toBe('Kiran. Kokkad family');
  });

  it('the line builders say whether they used a relation', () => {
    expect(familyCardInfo(index, index.get('ouseph')!, 'kok', today).relation).toBe(false);
    expect(familyCardInfo(index, index.get('joy')!, 'kok', today).relation).toBe(true);
    expect(searchInfo(index, index.get('mini')!).relation).toBe(true);
    expect(searchInfo(index, index.get('kunjamma')!).relation).toBe(false);
    // Person page lines ("Father", "Wife", "Son") always name the relation; the screen passes it.
    expect(roleLine(index, index.get('joy')!, index.get('ouseph')!, 'parent', today)).toMatch(/^Father/);
  });

  it('in memory and the extra line keep their places; never "unknown"', () => {
    expect(rowLabel({ name: 'Ouseph', gender: 'm', inMemory: true, line: 'Kokkad family' })).toBe('Ouseph, man. In memory. Kokkad family');
    expect(rowLabel({ name: 'Thomas', gender: 'm', lineNamesRelation: true, line: "Ouseph's son · age 59", extraLine: "Annie's husband" })).toBe("Thomas. Ouseph's son · age 59. Annie's husband");
    expect(nameWithGender('Kiran', undefined, false)).toBe('Kiran');
    expect(nameWithGender('Joy', 'm', false)).toBe('Joy, man');
  });
});

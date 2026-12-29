import { describe, expect, it } from 'vitest';

import { familyCardInfo, roleLine, searchInfo } from '@/beta/model/labels';
import { memberInfo, threadView, isMember, type PageMember } from '@/beta/model/familyPage';
import { TreeIndex } from '@/beta/model/graph';
import type { Person, Snapshot } from '@/beta/model/types';

import { avatarMark, avatarPaint, dateRowLabel, figureBox, figureSvg, FIGURE_PATHS, findRowLabel, nameWithGender, rowLabel, withYou } from '../avatar';
import { veedu } from '@/theme/veeduTokens';
import { findRows, linkChecker, suggestRelatives } from '@/beta/model/suggest';
import { groupDates, upcomingDates } from '@/beta/model/upcoming';

/** Avatar v2, option B2 (and batch 1's row label rule): figures, colours by gender, sizes. */

describe('avatarMark: photo (drawn by the view), then figure, then letter', () => {
  it('the man figure for m, the woman figure for f, the letter for no gender', () => {
    expect(avatarMark({ name: 'Joy', gender: 'm' })).toEqual({ kind: 'figure', figure: 'man' });
    expect(avatarMark({ name: 'Mini', gender: 'f' })).toEqual({ kind: 'figure', figure: 'woman' });
    expect(avatarMark({ name: 'kiran', gender: null })).toEqual({ kind: 'letter', letter: 'K' });
    expect(avatarMark({ name: 'Kiran' })).toEqual({ kind: 'letter', letter: 'K' });
  });
  it('"Name not added": the same figure by gender, else "?"', () => {
    expect(avatarMark({ name: '', gender: 'm', placeholder: true })).toEqual({ kind: 'figure', figure: 'man' });
    expect(avatarMark({ name: '', gender: 'f', placeholder: true })).toEqual({ kind: 'figure', figure: 'woman' });
    expect(avatarMark({ name: '', placeholder: true })).toEqual({ kind: 'letter', letter: '?' });
  });
  it('a family square keeps its letter', () => {
    expect(avatarMark({ name: 'Kokkad family', gender: 'm', square: true })).toEqual({ kind: 'letter', letter: 'K' });
  });
});

describe('avatarPaint: colour by man or woman, never by family (B2)', () => {
  const c = veedu.color;
  it('the B2 values', () => {
    expect([c.manInk, c.manTint, c.womanInk, c.womanTint]).toEqual(['#5985E8', '#EEF3FF', '#D6628F', '#FFF0F5']);
  });
  it('man: blue figure on the blue tint; woman: pink on pink; no gender: the letter in inkMuted on slate', () => {
    expect(avatarPaint({ gender: 'm' })).toEqual({ ground: c.manTint, mark: c.manInk });
    expect(avatarPaint({ gender: 'f' })).toEqual({ ground: c.womanTint, mark: c.womanInk });
    expect(avatarPaint({ gender: null })).toEqual({ ground: c.memoryTint, mark: c.inkMuted });
  });
  it('a person\'s family never changes the colour (one avatar on every screen)', () => {
    for (const tintIndex of [-1, 0, 1, 2, 3, 7]) {
      expect(avatarPaint({ gender: 'm', tintIndex })).toEqual(avatarPaint({ gender: 'm' }));
      expect(avatarPaint({ gender: 'f', tintIndex })).toEqual(avatarPaint({ gender: 'f' }));
      expect(avatarPaint({ gender: null, tintIndex })).toEqual(avatarPaint({ gender: null }));
    }
  });
  it('"Name not added": white, the figure in its own ink; "?" in inkMuted', () => {
    expect(avatarPaint({ gender: 'm', placeholder: true })).toEqual({ ground: c.bg, mark: c.manInk });
    expect(avatarPaint({ gender: 'f', placeholder: true })).toEqual({ ground: c.bg, mark: c.womanInk });
    expect(avatarPaint({ placeholder: true })).toEqual({ ground: c.bg, mark: c.inkMuted });
  });
  it('a family square keeps its family tint and ink; slate with no family', () => {
    expect(avatarPaint({ square: true, tintIndex: 0 })).toEqual({ ground: veedu.familyTints[0].bg, mark: veedu.familyTints[0].ink });
    expect(avatarPaint({ square: true, tintIndex: 1 })).toEqual({ ground: '#E8EFFF', mark: '#111111' });
    expect(avatarPaint({ square: true, tintIndex: -1 })).toEqual({ ground: '#ECEFF5', mark: '#111111' });
    expect(avatarPaint({ square: true, gender: 'f', tintIndex: 2 }).ground).toBe(veedu.familyTints[2].bg);
  });
  it('never greyed: no person colour is the grey of `border` (in memory looks like anyone else)', () => {
    for (const gender of ['m', 'f', null] as const) expect(Object.values(avatarPaint({ gender }))).not.toContain(c.border);
  });
});

describe('figure drawing', () => {
  it('32 box with a 2 px stroke at 48; 48 box with 2.5 px at 72 (wireframe audit fix 1)', () => {
    const at48 = figureBox(48);
    const at72 = figureBox(72);
    expect(at48.box).toBe(32);
    expect(at72.box).toBe(48);
    expect(Math.round(((at48.strokeWidth * at48.box) / 24) * 100) / 100).toBe(2);
    expect(Math.round(((at72.strokeWidth * at72.box) / 24) * 100) / 100).toBe(2.5);
  });
  it('each figure has exactly one filled path (the hair) and the same shoulders; the man has a head circle, the woman none', () => {
    const shoulders = '<path d="M3.5 21.8C4.6 19.7 7.9 18.6 12 18.6s7.4 1.1 8.5 3.2"/>';
    for (const f of ['man', 'woman'] as const) {
      expect(FIGURE_PATHS[f].match(/fill="currentColor"/g)).toHaveLength(1);
      expect(FIGURE_PATHS[f].startsWith(shoulders)).toBe(true);
    }
    expect(FIGURE_PATHS.man).toContain('<circle cx="12" cy="9" r="6"/>');
    expect(FIGURE_PATHS.woman).not.toContain('<circle');
  });
  it('the colour is set on the root, so the strokes and the hair follow it', () => {
    const svg = figureSvg('woman', '#D6628F', 72);
    expect(svg).toContain('width="48" height="48"');
    expect(svg).toContain('fill="none" color="#D6628F" stroke="currentColor" stroke-width="1.25"');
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
    expect(rowFor('tony')).toBe("Tony. Joy's son, age\u00A036.");
    expect(rowFor('mini')).toBe("Mini. Joy's wife.");
    expect(rowFor('ouseph')).toBe('Ouseph, man. Kokkad family, about\u00A088.');
    expect(rowFor('kunjamma')).toBe('Kunjamma, woman. Kokkad family.');
    expect(rowFor('kiran')).toBe('Kiran. Kokkad family.');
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
    expect(rowLabel({ name: 'Ouseph', gender: 'm', inMemory: true, line: 'Kokkad family' })).toBe('Ouseph, man, in memory. Kokkad family.');
    expect(rowLabel({ name: 'Thomas', gender: 'm', lineNamesRelation: true, line: "Ouseph's son · age 59", extraLine: "Annie's husband" })).toBe("Thomas. Ouseph's son, age 59. Annie's husband.");
  });

  it('real names (audit F6): the real name follows the name in the same stop, before "man" or "in memory"', () => {
    expect(rowLabel({ name: 'Peramachi', realName: 'Monamma', gender: 'f', lineNamesRelation: true, line: "Achachen's wife · age 80" })).toBe("Peramachi, Monamma. Achachen's wife, age 80.");
    expect(rowLabel({ name: 'Ammachi', realName: 'Annamma', gender: 'f', lineNamesRelation: true, inMemory: true, line: "Achachen's mother" })).toBe("Ammachi, Annamma, in memory. Achachen's mother.");
    // Her own row (your-families step 1, 5.7; RULES 8.6): "you" after her name.
    expect(rowLabel({ name: 'Elsa', gender: 'f', lineNamesRelation: true, you: true, line: "Joseph's wife · age 58" })).toBe("Elsa, you. Joseph's wife, age 58.");
    expect(rowLabel({ name: 'Rosa', gender: 'f', you: true, line: 'No family yet' })).toBe('Rosa, you, woman. No family yet.');
    expect(withYou("Elsa · Birthday · 2 May", 'Elsa')).toBe("Elsa, you · Birthday · 2 May");
    expect(withYou('Elsa, woman. Gomez family.', 'Elsa')).toBe('Elsa, you, woman. Gomez family.');
    expect(rowLabel({ name: 'Achachen', realName: 'Varkey', gender: 'm', line: 'Kokkad family · age 84' })).toBe('Achachen, Varkey, man. Kokkad family, age 84.');
    expect(rowLabel({ name: 'Tony', realName: null, gender: 'm', lineNamesRelation: true, line: "Joy's son" })).toBe("Tony. Joy's son.");
    expect(findRowLabel({ name: 'Peramachi', realName: 'Monamma', gender: 'f', line: "Achachen's wife", relation: true, does: "Links Peramachi as Joy's mother." })).toBe("Peramachi, Monamma, Achachen's wife. Links Peramachi as Joy's mother.");
    // Code review 7: the find screen says "in memory" too.
    expect(findRowLabel({ name: 'Ammachi', realName: 'Annamma', gender: 'f', inMemory: true, line: 'Kokkad family', relation: false, does: "Links Ammachi as Joy's mother." })).toBe("Ammachi, Annamma, woman, in memory, Kokkad family. Links Ammachi as Joy's mother.");
    expect(nameWithGender('Kiran', undefined, false)).toBe('Kiran');
    expect(nameWithGender('Joy', 'm', false)).toBe('Joy, man');
  });
});

describe('code review M2: the find screen and Dates labels follow the gender rule', () => {
  const P = (id: string, over: Partial<Person> = {}): Person => ({ id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over });
  const snapshot: Snapshot = {
    tree: { key: 'k', name: 'Kokkad', createdAt: '' },
    version: 1,
    families: [
      { id: 'kok', name: 'Kokkad' },
      { id: 'che', name: 'Chempakamattom' },
    ],
    people: [
      P('ouseph', { gender: 'm', birthDate: '1938', spouseIds: ['mariakutty'] }),
      P('mariakutty', { gender: 'f', familyId: 'che', birthDate: '1940', spouseIds: ['ouseph'] }),
      P('joy', { gender: 'm', birthDate: '1964-08-14', fatherId: 'ouseph' }),
      P('kunjamma', { gender: 'f', birthDate: '1966' }),
    ],
  };
  const today = new Date('2026-12-26T12:00:00');

  it('a find row whose line names no relation adds "man" or "woman"; one that names a relation adds nothing', () => {
    const index = new TreeIndex(snapshot);
    const joy = index.get('joy')!;
    const check = linkChecker(snapshot, index, joy, 'mother');
    const sugg = suggestRelatives(snapshot, index, 'joy', 'mother', today, check);
    const maria = sugg.find((x) => x.person.id === 'mariakutty')!;
    expect(maria.line).toBe("Ouseph's wife");
    expect(maria.relation).toBe(true);
    expect(findRowLabel({ name: 'Mariakutty', gender: 'f', line: maria.line, relation: maria.relation, does: "Links Mariakutty as Joy's mother." })).toBe("Mariakutty, Ouseph's wife. Links Mariakutty as Joy's mother.");
    const rows = findRows(snapshot, index, 'joy', 'sister', 'Kunj', today, [], linkChecker(snapshot, index, joy, 'sister'));
    expect(rows[0].relation).toBe(false);
    expect(findRowLabel({ name: 'Kunjamma', gender: 'f', line: rows[0].line, relation: rows[0].relation, does: "Links Kunjamma as Joy's sister." })).toMatch(/^Kunjamma, woman, Kokkad family/);
  });

  it('a Dates row: "Joy, man · Birthday · …"', () => {
    const index = new TreeIndex(snapshot);
    const row = groupDates(upcomingDates(index, today)).flatMap((g) => g.rows).find((r) => r.person.id === 'joy')!;
    expect(dateRowLabel({ name: 'Joy', gender: 'm', text: row.text })).toBe(row.text.replace(/^Joy/, 'Joy, man'));
    expect(dateRowLabel({ name: 'Kiran', gender: null, text: 'Kiran · Birthday · 2 May' })).toBe('Kiran · Birthday · 2 May');
  });
});

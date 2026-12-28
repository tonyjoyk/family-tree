import { describe, expect, it } from 'vitest';

import { ageOn, ageText, compareElder, dateProblem, formatDateWords, formatPartial, parsePartial } from '../dates';
import { findDuplicates, withinOneLetter } from '../duplicates';
import { addPersonEdits, addSlots, applyEdits, likelySlot, linkExisting, linkExistingEdits, relationsFor, siblingLinkProblem, removalImpact, removePersonEdits, updatePersonEdits, type PersonFields } from '../edits';
import { familyCards, familyCount, pagePeople, threadLayout, threadView, unnamedLine, type PageMember, type ThreadSection, type UnnamedRow } from '../familyPage';
import { generationsFor } from '../generations';
import { TreeIndex } from '../graph';
import { cleanFamilyName, familyCardLine, familyLabel, familyRows, nameInLabel, personDetails, plainText, roleLine, searchLine, softHyphens } from '../labels';
import { searchPeople } from '../search';
import type { Person, Snapshot } from '../types';
import { groupDates, upcomingDates } from '../upcoming';

const today = new Date('2026-12-26T12:00:00');

function person(id: string, over: Partial<Person> = {}): Person {
  return { id, familyId: 'kok', calledName: id[0].toUpperCase() + id.slice(1), inMemory: false, spouseIds: [], updatedAt: '2026-01-01', ...over };
}

function snap(people: Person[], families = [{ id: 'kok', name: 'Kokkad' }, { id: 'che', name: 'Chempakamattom' }]): Snapshot {
  return { tree: { key: 'k', name: 'Kokkad', createdAt: '' }, version: 1, families, people };
}

/** Mathew (b. 1935) and Annamma; Joy (1964) married Mini (Chempakamattom); Tony (1990) and Tina (1993). */
function kokkad(): Snapshot {
  return snap([
    person('mathew', { gender: 'm', birthDate: '1935', spouseIds: ['annamma'], inMemory: true, deathDate: '2015-03-02' }),
    person('annamma', { gender: 'f', familyId: null, spouseIds: ['mathew'], ageRecorded: 86, ageRecordedOn: '2026-01-01' }),
    person('joy', { gender: 'm', birthDate: '1964-08-14', fatherId: 'mathew', motherId: 'annamma', spouseIds: ['mini'] }),
    person('mini', { gender: 'f', familyId: 'che', birthDate: '1967-01-05', spouseIds: ['joy'] }),
    person('tony', { gender: 'm', birthDate: '1990-12-26', fatherId: 'joy', motherId: 'mini' }),
    person('tina', { gender: 'f', birthDate: '1993', fatherId: 'joy', motherId: 'mini' }),
  ]);
}

const fields = (over: Partial<PersonFields> = {}): PersonFields => ({ calledName: 'Appu', gender: 'm', inMemory: false, familyId: 'kok', ...over });

describe('dates', () => {
  it('parses and formats partial dates, including a day with no year', () => {
    expect(parsePartial('1964-08-14')).toEqual({ year: 1964, month: 8, day: 14 });
    expect(parsePartial('--08-14')).toEqual({ month: 8, day: 14 });
    expect(parsePartial('1964')).toEqual({ year: 1964 });
    expect(formatPartial({ month: 8, day: 14 })).toBe('--08-14');
    expect(formatPartial({ year: 1964, month: 8, day: 14 })).toBe('1964-08-14');
    expect(formatDateWords('1964-08-14')).toBe('14 August 1964');
    expect(formatDateWords('--08-14')).toBe('14 August');
  });
  it('refuses future dates and impossible days', () => {
    expect(dateProblem({ year: 2027 }, today)).toMatch(/future/);
    expect(dateProblem({ year: 2026, month: 12, day: 27 }, today)).toMatch(/future/);
    expect(dateProblem({ year: 2026, month: 12, day: 26 }, today)).toBeNull();
    expect(dateProblem({ day: 31, month: 2 }, today)).toMatch(/not in that month/);
    expect(dateProblem({ day: 3 }, today)).toMatch(/month/);
  });
  it('ages: exact, rough, in memory', () => {
    expect(ageOn({ birthDate: '1964-08-14' }, today)).toBe(62);
    expect(ageOn({ birthDate: '1964-12-27' }, today)).toBe(61);
    expect(ageText({ ageRecorded: 70, ageRecordedOn: '2026-12-26', inMemory: false }, today)).toBe('about\u00A070');
    expect(ageText({ birthDate: '1956', inMemory: true }, today)).toBeNull();
    // A rough age typed a year ago has grown by one.
    expect(ageText({ ageRecorded: 70, ageRecordedOn: '2025-12-01', inMemory: false }, today)).toBe('about\u00A071');
  });
  it('elder first: full date, then year, then rough age; unknown last', () => {
    const list = [
      person('u'),
      person('r', { ageRecorded: 66, ageRecordedOn: '2026-06-01' }),
      person('y', { birthDate: '1960' }),
      person('d', { birthDate: '1960-05-01' }),
      person('o', { birthDate: '1950-12-01' }),
    ];
    const sorted = [...list].sort(compareElder).map((p) => p.id);
    expect(sorted).toEqual(['o', 'd', 'y', 'r', 'u']);
  });
});

/** Each row of a thread section as "id@depth" ("children:a,b@1", "unnamed:a,b@0"). */
/** Each row's lines: level, then s (starts under the avatar), nothing (passes) or e (ends at the middle). */
const lineMarks = (sec: ThreadSection) => sec.rows.map((r) => r.lines.map((l) => `${l.level}${l.kind === 'start' ? 's' : l.kind === 'end' ? 'e' : ''}`).join(' '));
const shape = (secs: ThreadSection[]) =>
  secs.map((sec) =>
    sec.rows.map(({ row, depth }) => {
      const id = row.kind === 'children' ? `children:${row.children.map((c) => c.id).join(',')}` : row.kind === 'unnamed' ? `unnamed:${row.children.map((c) => c.id).join(',')}` : row.kind === 'fold' ? `fold:${row.key}` : row.person.id;
      return `${id}@${depth}`;
    }),
  );

describe('generation rule (acceptance 6 and 7)', () => {
  it('contradictory links break nothing: the first level given wins', () => {
    // a is b's father, b is c's father, and c is a's father: a cycle.
    const s = snap([person('a', { fatherId: 'c' }), person('b', { fatherId: 'a' }), person('c', { fatherId: 'b' }), person('d', { spouseIds: ['a'], fatherId: 'd' })]);
    const index = new TreeIndex(s);
    const r = generationsFor(index, ['a', 'b', 'c', 'd']);
    expect(r.notLinked).toEqual([]);
    expect(Math.min(...r.generation.values())).toBe(1);
  });
  it('picks the group with the most people on the page', () => {
    const s = snap([person('x1'), person('x2', { fatherId: 'x1' }), person('y1', { birthDate: '1900' })]);
    const r = generationsFor(new TreeIndex(s), ['x1', 'x2', 'y1']);
    expect(r.notLinked).toEqual(['y1']);
    expect(r.generation.get('x1')).toBe(1);
    expect(r.generation.get('x2')).toBe(2);
  });
  it('with the born-here people given (code review C1): a group with a born-here head of a line, then the most born-here people; a head\'s age alone never wins', () => {
    const s = snap([person('x1'), person('x2', { fatherId: 'x1' }), person('y1', { birthDate: '1900' })]);
    // Both groups hold a head (x1, y1); x1's has two born here, so the dated elder y1 does not take the top.
    const r = generationsFor(new TreeIndex(s), ['x1', 'x2', 'y1'], ['x1', 'x2', 'y1']);
    expect(r.notLinked).toEqual(['y1']);
    expect(r.generation.get('x1')).toBe(1);
    expect(r.generation.get('x2')).toBe(2);
    // y1 not born here: only x1's group holds a head.
    const r2 = generationsFor(new TreeIndex(s), ['x1', 'x2', 'y1'], ['x1', 'x2']);
    expect(r2.notLinked).toEqual(['y1']);
    // A group with a head beats a bigger one with none: x2 has a father, so x1 born elsewhere leaves it headless.
    const r3 = generationsFor(new TreeIndex(s), ['x1', 'x2', 'y1'], ['x2', 'y1']);
    expect(r3.notLinked).toEqual(['x1', 'x2']);
  });
});

describe('family page thread lines, one fixed order (Concept 4, 27 Dec 2026)', () => {
  it('grandfather at the top, his wife under him, children one step in, grandchildren two; the wife under her husband', () => {
    const index = new TreeIndex(kokkad());
    const secs = threadView(index, 'kok');
    expect(secs.map((sec) => sec.title)).toEqual(['Eldest first']);
    expect(shape(secs)).toEqual([['mathew@0', 'annamma@0', 'joy@1', 'mini@1', 'tony@2', 'tina@2']]);
    const mini = secs[0].rows[3].row as PageMember;
    expect(mini.partner?.id).toBe('joy');
    expect(mini.under).toBe(true);
    expect(familyCardLine(index, mini.person, 'kok', today, mini.partner)).toBe("Joy's wife");
  });
  it('lines: a parent\'s line starts just under the wife\'s avatar (or his own) and ends at the last child; nested lines run inside it', () => {
    const secs = threadView(new TreeIndex(kokkad()), 'kok');
    // Mathew's line starts under Annamma (s) and ends at Joy, his only child (e); Joy's starts under Mini and runs to Tina.
    expect(lineMarks(secs[0])).toEqual(['', '0s', '0e', '1s', '1', '1e']);
  });
  it('code review M2: a one-child parent with no wife on the page: the line starts in his own row, under his avatar', () => {
    const s = snap([person('mathew', { gender: 'm', birthDate: '1935' }), person('joy', { gender: 'm', fatherId: 'mathew' })]);
    expect(lineMarks(threadView(new TreeIndex(s), 'kok')[0])).toEqual(['0s', '0e']);
  });
  it('eldest first under each parent; no birthday or age last; a rough age after exact years', () => {
    const s = snap([
      person('mathew', { gender: 'm', birthDate: '1935' }),
      person('lissy', { gender: 'f', fatherId: 'mathew' }),
      person('baby', { gender: 'm', fatherId: 'mathew', ageRecorded: 58, ageRecordedOn: '2026-12-26' }),
      person('joy', { gender: 'm', fatherId: 'mathew', birthDate: '1964-08-14' }),
      person('appu', { gender: 'm', fatherId: 'joy', birthDate: '1990' }),
    ]);
    const secs = threadView(new TreeIndex(s), 'kok');
    expect(shape(secs)).toEqual([['mathew@0', 'joy@1', 'appu@2', 'baby@1', 'lissy@1']]);
    expect(lineMarks(secs[0])).toEqual(['0s', '0 1s', '0 1e', '0', '0e']);
  });
  it('a son-in-law born here with no parents sits under his wife, on her father\'s line', () => {
    const s = snap([
      person('mathew', { gender: 'm', birthDate: '1935' }),
      person('tina', { gender: 'f', birthDate: '1965', fatherId: 'mathew', spouseIds: ['sunny'] }),
      person('sunny', { gender: 'm', birthDate: '1960', spouseIds: ['tina'] }),
    ]);
    // Batch 1, item 4 (case A): Sunny, born here too with no parents on the page, now sits under Tina.
    expect(shape(threadView(new TreeIndex(s), 'kok'))).toEqual([['mathew@0', 'tina@1', 'sunny@1']]);
  });
  it('brothers added without their father\'s name share one line headed by "Name not added"; not counted', () => {
    const s = snap([
      person('ph', { isPlaceholder: true, calledName: '', gender: 'm' }),
      person('jojy', { gender: 'm', fatherId: 'ph' }),
      person('joy', { gender: 'm', fatherId: 'ph', birthDate: '1964', spouseIds: ['mini'] }),
      person('mini', { gender: 'f', familyId: 'che', spouseIds: ['joy'] }),
      person('tony', { gender: 'm', fatherId: 'joy', motherId: 'mini', birthDate: '1990' }),
    ]);
    const index = new TreeIndex(s);
    const secs = threadView(index, 'kok');
    expect(shape(secs)).toEqual([['unnamed:joy,jojy@0', 'joy@1', 'mini@1', 'tony@2', 'jojy@1']]);
    expect(unnamedLine(secs[0].rows[0].row as UnnamedRow)).toBe('Father of Joy and Jojy');
    expect(familyCount(index, 'kok')).toBe(4);
    // One child alone does not get a "Name not added" row.
    const one = snap([person('ph', { isPlaceholder: true, calledName: '' }), person('solo', { fatherId: 'ph' })]);
    expect(shape(threadView(new TreeIndex(one), 'kok'))).toEqual([['solo@0']]);
  });
  it('an unlinked person, and a household joined to no one, go under "Not linked yet", each as its own line', () => {
    const s = kokkad();
    s.people.push(person('stray', { birthDate: '1920' }), person('jaya', { gender: 'f', familyId: null, spouseIds: ['jojy'] }), person('jojy', { gender: 'm', birthDate: '1962', spouseIds: ['jaya'] }), person('kiran', { gender: 'm', fatherId: 'jojy', motherId: 'jaya' }));
    const secs = threadView(new TreeIndex(s), 'kok');
    const last = secs[secs.length - 1];
    expect(last.title).toBe('Not linked yet · 4 people');
    expect(last.hint).toBe('Tap a person to link them.');
    // RULES 5.5: no steps and no lines under "Not linked yet".
    expect(shape([last])).toEqual([['stray@0', 'jojy@0', 'jaya@0', 'kiran@0']]);
    expect(lineMarks(last).every((x) => x === '')).toBe(true);
    // Each household is its own line: a divider before each one but the first.
    expect(last.rows.map((r) => !!r.start)).toEqual([true, true, false, false]);
    // Batch 1, item 2: the household of three is labelled on its first row; the lone person is not.
    expect(last.rows.map((r) => r.household?.label ?? null)).toEqual([null, 'Jojy, Jaya and Kiran', null, null]);
    expect(last.rows[1].household?.sentence).toBe('Jojy, Jaya and Kiran. Not linked to the rest of the family yet.');
  });
  it('code review M1: past three steps rows stay at the third step; every person shows once, wives and children included', () => {
    const s = snap([
      person('g1', { gender: 'm', birthDate: '1900' }),
      person('g2', { gender: 'm', birthDate: '1930', fatherId: 'g1' }),
      person('g3', { gender: 'm', birthDate: '1955', fatherId: 'g2' }),
      person('g4', { gender: 'm', birthDate: '1980', fatherId: 'g3' }),
      person('g5', { gender: 'm', birthDate: '2000', fatherId: 'g4', spouseIds: ['w5'] }),
      person('w5', { gender: 'f', familyId: 'che', spouseIds: ['g5'] }),
      person('g6', { gender: 'f', birthDate: '2024', fatherId: 'g5', motherId: 'w5' }),
    ]);
    const index = new TreeIndex(s);
    expect(familyCount(index, 'kok')).toBe(7);
    const secs = threadView(index, 'kok');
    expect(shape(secs)).toEqual([['g1@0', 'g2@1', 'g3@2', 'g4@3', 'g5@3', 'w5@3', 'g6@3']]);
    // Lines stop where the steps stop: no line runs into a row at the same step (the text says "G5's daughter").
    expect(lineMarks(secs[0])).toEqual(['0s', '0e 1s', '1e 2s', '2e', '', '', '']);
    expect(shape(threadView(index, 'kok', { maxDepth: Infinity }))).toEqual([['g1@0', 'g2@1', 'g3@2', 'g4@3', 'g5@4', 'w5@4', 'g6@5']]);
  });
  it('a line goes three steps in; a fourth generation stays at the third step, and the flat list keeps everyone', () => {
    const s = snap([
      person('g1', { gender: 'm', birthDate: '1900' }),
      person('g2', { gender: 'm', birthDate: '1930', fatherId: 'g1' }),
      person('g3', { gender: 'm', birthDate: '1955', fatherId: 'g2' }),
      person('g4', { gender: 'm', birthDate: '1980', fatherId: 'g3' }),
      person('g5', { gender: 'f', birthDate: '2005', fatherId: 'g4' }),
      person('g5b', { gender: 'm', birthDate: '2008', fatherId: 'g4' }),
    ]);
    const index = new TreeIndex(s);
    expect(shape(threadView(index, 'kok'))).toEqual([['g1@0', 'g2@1', 'g3@2', 'g4@3', 'g5@3', 'g5b@3']]);
    expect(shape(threadView(index, 'kok', { maxDepth: Infinity }))).toEqual([['g1@0', 'g2@1', 'g3@2', 'g4@3', 'g5@4', 'g5b@4']]);
    expect(familyCount(index, 'kok')).toBe(6);
  });
  it('code review M1, property: on random trees every person on a family page shows exactly once, and the count matches the rows', () => {
    let seed = 20261227;
    const rnd = (n: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648), Math.floor((seed / 2147483648) * n));
    const fams = ['kok', 'che', null];
    for (let round = 0; round < 300; round++) {
      const n = 2 + rnd(25);
      const people: Person[] = [];
      for (let i = 0; i < n; i++) {
        const placeholder = rnd(8) === 0;
        const pick = () => (i > 0 && rnd(3) > 0 ? people[rnd(i)].id : null);
        people.push(
          person(`p${i}`, {
            calledName: placeholder ? '' : `P${i}`,
            isPlaceholder: placeholder || undefined,
            gender: rnd(2) ? 'm' : 'f',
            familyId: fams[rnd(3)],
            birthDate: rnd(3) ? String(1900 + i * 5 + rnd(4)) : undefined,
            fatherId: pick(),
            motherId: pick(),
            joinedFamilyId: rnd(6) === 0 ? 'kok' : undefined,
          }),
        );
      }
      // Some husbands and wives, kept two-way.
      for (let k = 0; k < rnd(n); k++) {
        const a = people[rnd(n)];
        const b = people[rnd(n)];
        if (a.id === b.id || a.spouseIds.includes(b.id)) continue;
        a.spouseIds = [...a.spouseIds, b.id];
        b.spouseIds = [...b.spouseIds, a.id];
      }
      const index = new TreeIndex(snap(people));
      for (const fam of ['kok', 'che', null]) {
        const want = familyCount(index, fam);
        for (const maxDepth of [undefined, 1, Infinity]) {
          const rows = threadView(index, fam, { maxDepth }).flatMap((sec) => sec.rows.map((r) => r.row));
          const ids = rows.filter((r) => r.kind !== 'children' && r.kind !== 'unnamed').map((r) => (r as PageMember).person.id);
          const ctx = `round ${round}, family ${fam}, maxDepth ${maxDepth}`;
          expect(new Set(ids).size, ctx).toBe(ids.length);
          expect(ids.length, ctx).toBe(want);
          expect([...ids].sort(), ctx).toEqual([...pagePeople(index, fam).ids].sort());
        }
      }
    }
  });
  it('contradictory links: everyone shows exactly once', () => {
    const s = snap([person('a', { fatherId: 'c' }), person('b', { fatherId: 'a' }), person('c', { fatherId: 'b' }), person('d', { spouseIds: ['a'], fatherId: 'd' })]);
    const all = shape(threadView(new TreeIndex(s), 'kok')).flat().map((x) => x.split('@')[0]);
    expect([...all].sort()).toEqual(['a', 'b', 'c', 'd']);
  });
  it('people linked only through someone off the page sit on one line', () => {
    // Mini's brother is on the Chempakamattom page, linked through their placeholder father.
    const s = snap([
      person('ph', { isPlaceholder: true, calledName: '', familyId: 'che' }),
      person('mini', { familyId: 'che', fatherId: 'ph' }),
      person('bro', { familyId: 'che', fatherId: 'ph' }),
    ]);
    const secs = threadView(new TreeIndex(s), 'che');
    expect(secs).toHaveLength(1);
    expect(shape(secs)).toEqual([['unnamed:mini,bro@0', 'mini@1', 'bro@1']]);
  });
});

describe('families and counts (acceptance 3)', () => {
  it('counts born-in people plus husbands and wives married in, most people first', () => {
    const index = new TreeIndex(kokkad());
    expect(familyCount(index, 'kok')).toBe(6); // 4 born in + Annamma + Mini
    expect(familyCount(index, 'che')).toBe(2); // Mini, and Joy under her
    const cards = familyCards(index);
    expect(cards.map((c) => c.family?.name ?? null)).toEqual(['Kokkad', 'Chempakamattom', null]);
    expect(cards[2].count).toBe(1); // Annamma has no birth family
  });
  it('family names are not doubled', () => {
    expect(familyLabel('Kokkad')).toBe('Kokkad family');
    expect(familyLabel('Kokkad family')).toBe('Kokkad family');
    expect(cleanFamilyName('  Kokkad Family ')).toBe('Kokkad');
  });
});

describe('labels relative to a person', () => {
  const index = new TreeIndex(kokkad());
  const g = (id: string) => index.get(id)!;
  it('card lines', () => {
    expect(familyCardLine(index, g('joy'), 'kok', today)).toBe("Mathew's son · age\u00A062");
    expect(familyCardLine(index, g('mathew'), 'kok', today)).toBe('Kokkad family');
    expect(familyCardLine(index, g('annamma'), 'kok', today, g('mathew'))).toBe("Mathew's wife · about\u00A086");
    expect(searchLine(index, g('tony'))).toBe("Joy's son · Kokkad family");
  });
  it('role lines on a person page', () => {
    expect(roleLine(index, g('joy'), g('mathew'), 'parent', today)).toBe('Father');
    expect(roleLine(index, g('joy'), g('mini'), 'spouse', today)).toBe('Wife · from the Chempakamattom family');
    expect(roleLine(index, g('joy'), g('tony'), 'child', today)).toBe('Son · age\u00A036');
    expect(roleLine(index, g('tony'), g('tina'), 'sibling', today)).toBe('Younger sister · age\u00A033');
    expect(roleLine(index, g('tina'), g('tony'), 'sibling', today)).toBe('Elder brother · age\u00A036');
  });
  it('siblings are derived from shared parents', () => {
    expect(index.siblings(g('tony')).map((p) => p.id)).toEqual(['tina']);
    expect(index.siblings(g('joy'))).toEqual([]);
  });
});

describe('duplicates (acceptance 10)', () => {
  const index = new TreeIndex(kokkad());
  it('same name ignoring case and spaces, or one letter different', () => {
    expect(withinOneLetter('tony', 'tonny')).toBe(true);
    expect(withinOneLetter('tony', 'tina')).toBe(false);
    expect(findDuplicates(index, { calledName: ' TONY ' }).map((p) => p.id)).toEqual(['tony']);
    expect(findDuplicates(index, { calledName: 'Tonny' }).map((p) => p.id)).toEqual(['tony']);
    expect(findDuplicates(index, { calledName: 'Appu' })).toEqual([]);
    expect(findDuplicates(index, { calledName: 'Tony' }, ['tony'])).toEqual([]);
  });
  it('an exact name comes before a one-letter match, whatever the tree order', () => {
    const s = kokkad();
    s.people.push(person('joy2', { calledName: 'Joy', gender: 'm' }), person('jojy', { calledName: 'Jojy', gender: 'm' }));
    const ix = new TreeIndex(s);
    expect(findDuplicates(ix, { calledName: 'jojy' })[0].id).toBe('jojy');
    expect(findDuplicates(ix, { calledName: 'Jojy' }).map((p) => p.id)).toContain('joy2');
  });
  it('"Yes, it\'s the same" links the existing person and adds no one', () => {
    const s = kokkad();
    s.people.push(person('appu', { gender: 'm' }));
    const edits = linkExistingEdits(s, 'appu', 'tony', 'son');
    const after = applyEdits(s, edits);
    expect(after.people).toHaveLength(s.people.length);
    expect(after.people.find((p) => p.id === 'appu')!.fatherId).toBe('tony');
  });
});

describe('adding relatives (acceptance 5)', () => {
  const add = (s: Snapshot, rel: Parameters<typeof addPersonEdits>[3], anchor = 'tony', f: Partial<PersonFields> = {}) => {
    const r = addPersonEdits(s, fields(f), anchor, rel);
    return { s: applyEdits(s, r.edits), id: r.personId, edits: r.edits };
  };
  it('a son gets the person and their wife as parents', () => {
    let s = kokkad();
    ({ s } = add(s, 'wife', 'tony', { calledName: 'Riya', familyId: null }));
    const riya = s.people.find((p) => p.calledName === 'Riya')!;
    expect(riya.gender).toBe('f');
    expect(s.people.find((p) => p.id === 'tony')!.spouseIds).toEqual([riya.id]);
    expect(riya.spouseIds).toEqual(['tony']);
    const r = add(s, 'son', 'tony', { calledName: 'Appu' });
    const appu = r.s.people.find((p) => p.id === r.id)!;
    expect(appu.fatherId).toBe('tony');
    expect(appu.motherId).toBe(riya.id);
    expect(new TreeIndex(r.s).children(r.s.people.find((p) => p.id === 'tony')!).map((p) => p.id)).toEqual([r.id]);
  });
  it('a daughter added from the mother gets the father as second parent', () => {
    const r = add(kokkad(), 'daughter', 'mini', { calledName: 'Tessa' });
    const t = r.s.people.find((p) => p.id === r.id)!;
    expect(t.motherId).toBe('mini');
    expect(t.fatherId).toBe('joy');
    expect(t.gender).toBe('f');
  });
  it('a brother shares the parents', () => {
    const r = add(kokkad(), 'brother', 'tony', { calledName: 'Tom' });
    const tom = r.s.people.find((p) => p.id === r.id)!;
    expect([tom.fatherId, tom.motherId]).toEqual(['joy', 'mini']);
    expect(new TreeIndex(r.s).siblings(tom).map((p) => p.id)).toEqual(['tony', 'tina']);
  });
  it('a sister of someone with no parents makes one "Name not added" father', () => {
    const s = snap([person('solo', { gender: 'm' })]);
    const r = add(s, 'sister', 'solo', { calledName: 'Sis' });
    expect(r.s.people).toHaveLength(3);
    const ph = r.s.people.find((p) => p.isPlaceholder)!;
    expect(ph.gender).toBe('m');
    expect(r.s.people.find((p) => p.id === 'solo')!.fatherId).toBe(ph.id);
    expect(r.s.people.find((p) => p.id === r.id)!.fatherId).toBe(ph.id);
    // Placeholders are left out of counts and search.
    const index = new TreeIndex(r.s);
    expect(familyCount(index, 'kok')).toBe(2);
    expect(searchPeople(index, 'name')).toEqual([]);
    // Adding the real father replaces the placeholder for both children.
    const f = add(r.s, 'father', 'solo', { calledName: 'Dad' });
    expect(f.s.people.some((p) => p.isPlaceholder)).toBe(false);
    expect(f.s.people.filter((p) => p.fatherId === f.id)).toHaveLength(2);
  });
  describe('linking an existing person as a brother or sister (never replaces a real parent)', () => {
    const get = (s: Snapshot, id: string) => s.people.find((p) => p.id === id)!;
    const link = (s: Snapshot, existing: string, anchor: string, rel: 'brother' | 'sister' = 'brother') => applyEdits(s, linkExistingEdits(s, existing, anchor, rel));
    it('the anchor has parents, the other none: the other takes them', () => {
      const s = link(snap([...kokkad().people, person('jojy', { gender: 'm' })]), 'jojy', 'joy');
      expect([get(s, 'jojy').fatherId, get(s, 'jojy').motherId]).toEqual(['mathew', 'annamma']);
    });
    it('the anchor has none, the other a real father: the anchor takes him, and no "Name not added" father is made', () => {
      const base = snap([person('ouseph', { gender: 'm' }), person('jojy', { gender: 'm', fatherId: 'ouseph' }), person('joy', { gender: 'm' })]);
      const s = link(base, 'jojy', 'joy');
      expect(get(s, 'joy').fatherId).toBe('ouseph');
      expect(get(s, 'jojy').fatherId).toBe('ouseph');
      expect(s.people.some((p) => p.isPlaceholder)).toBe(false);
    });
    it('different real fathers: not refused; they share the mother, and no father is replaced', () => {
      const base = snap([...kokkad().people, person('ouseph', { gender: 'm' }), person('jojy', { gender: 'm', fatherId: 'ouseph' })]);
      expect(siblingLinkProblem(base, 'joy', 'jojy')).toBeNull();
      const s = link(base, 'jojy', 'joy');
      expect([get(s, 'jojy').fatherId, get(s, 'jojy').motherId, get(s, 'jojy').extraFatherIds ?? []]).toEqual(['ouseph', 'annamma', []]);
      expect(get(s, 'joy').fatherId).toBe('mathew');
    });
    it('different real fathers and mothers, nothing to share: the target gets the anchor\'s father beside his own', () => {
      const mothers = snap([person('ma1', { gender: 'f' }), person('ma2', { gender: 'f' }), person('a', { motherId: 'ma1' }), person('b', { motherId: 'ma2' })]);
      expect(siblingLinkProblem(mothers, 'a', 'b')).toBeNull();
      const s = link(mothers, 'b', 'a', 'sister');
      expect([get(s, 'b').motherId, get(s, 'b').extraMotherIds]).toEqual(['ma2', ['ma1']]);
      expect(get(s, 'a').extraMotherIds ?? []).toEqual([]);
      // They are now brother and sister through Ma1.
      const idx = new TreeIndex(s);
      expect(idx.siblings(idx.get('a')!).map((x) => x.id)).toEqual(['b']);
    });
    it('a real father replaces a "Name not added" one, for every child of it', () => {
      const base = snap([
        person('ph', { isPlaceholder: true, calledName: '', gender: 'm' }),
        person('joy', { gender: 'm', fatherId: 'ph' }),
        person('baby', { gender: 'm', fatherId: 'ph' }),
        person('ouseph', { gender: 'm' }),
        person('jojy', { gender: 'm', fatherId: 'ouseph' }),
      ]);
      expect(siblingLinkProblem(base, 'joy', 'jojy')).toBeNull();
      const s = link(base, 'jojy', 'joy');
      expect(['joy', 'baby', 'jojy'].map((id) => get(s, id).fatherId)).toEqual(['ouseph', 'ouseph', 'ouseph']);
      expect(s.people.some((p) => p.id === 'ph')).toBe(false);
    });
    it('two "Name not added" fathers become one', () => {
      const base = snap([
        person('ph1', { isPlaceholder: true, calledName: '', gender: 'm' }),
        person('ph2', { isPlaceholder: true, calledName: '', gender: 'm' }),
        person('joy', { gender: 'm', fatherId: 'ph1' }),
        person('jojy', { gender: 'm', fatherId: 'ph2' }),
      ]);
      const s = link(base, 'jojy', 'joy');
      expect(s.people.filter((p) => p.isPlaceholder).map((p) => p.id)).toEqual(['ph1']);
      expect(get(s, 'jojy').fatherId).toBe('ph1');
    });
    it('neither has a father or mother: one shared "Name not added" father', () => {
      const s = link(snap([person('joy', { gender: 'm' }), person('jojy', { gender: 'm' })]), 'jojy', 'joy');
      const ph = s.people.filter((p) => p.isPlaceholder);
      expect(ph).toHaveLength(1);
      expect([get(s, 'joy').fatherId, get(s, 'jojy').fatherId]).toEqual([ph[0].id, ph[0].id]);
    });
    it('a father, grandfather or son cannot also be a brother', () => {
      const s = kokkad();
      expect(siblingLinkProblem(s, 'joy', 'mathew')).toBe('ancestor');
      expect(siblingLinkProblem(s, 'tony', 'mathew')).toBe('ancestor');
      expect(siblingLinkProblem(s, 'joy', 'tony')).toBe('descendant');
      expect(linkExistingEdits(s, 'mathew', 'tony', 'brother')).toEqual([]);
    });
    it('code review M4: only the two people linked change; a half-sister keeps her own parents and no one is married by it', () => {
      // F is the father of Joy and Ann (no mother added); Jojy has mother M (no father added).
      const base = snap([
        person('f', { gender: 'm' }),
        person('m', { gender: 'f', familyId: null }),
        person('joy', { gender: 'm', fatherId: 'f' }),
        person('ann', { gender: 'f', fatherId: 'f' }),
        person('jojy', { gender: 'm', motherId: 'm' }),
      ]);
      const s = link(base, 'jojy', 'joy');
      expect([get(s, 'joy').fatherId, get(s, 'joy').motherId, get(s, 'jojy').fatherId, get(s, 'jojy').motherId]).toEqual(['f', 'm', 'f', 'm']);
      expect(get(s, 'ann').motherId ?? null).toBeNull();
      expect(get(s, 'f').spouseIds).toEqual([]);
      expect(get(s, 'm').spouseIds).toEqual([]);
      const edits = linkExistingEdits(base, 'jojy', 'joy', 'brother');
      expect(edits.filter((e) => e.op === 'putPerson').map((e) => (e as { person: { id: string } }).person.id).sort()).toEqual(['jojy', 'joy']);
      expect(edits.some((e) => e.op === 'linkSpouse')).toBe(false);
    });
    it('a link that would make someone their own ancestor another way is refused, as the server would (rule 6)', () => {
      // Joy and Baby share a "Name not added" father; Jojy's real father is Baby's son Kuttan.
      const base = snap([
        person('ph', { isPlaceholder: true, calledName: '', gender: 'm' }),
        person('joy', { gender: 'm', fatherId: 'ph' }),
        person('baby', { gender: 'm', fatherId: 'ph' }),
        person('kuttan', { gender: 'm', fatherId: 'baby' }),
        person('jojy', { gender: 'm', fatherId: 'kuttan' }),
      ]);
      expect(siblingLinkProblem(base, 'joy', 'jojy')).toBe('loop');
      expect(linkExistingEdits(base, 'jojy', 'joy', 'brother')).toEqual([]);
      // A son as his own father's father: refused before anything is sent.
      expect(linkExisting(kokkad(), 'tony', 'joy', 'father').refused).toBe('loop');
      const noFather = snap(kokkad().people.map((p) => (p.id === 'joy' ? { ...p, fatherId: null } : p)));
      expect(linkExisting(noFather, 'tony', 'joy', 'father')).toEqual({ edits: [], refused: 'loop' });
      expect(linkExisting(kokkad(), 'mathew', 'joy', 'son')).toEqual({ edits: [], refused: 'loop' });
      expect(linkExisting(kokkad(), 'mathew', 'tony', 'son').refused).toBe('loop');
    });
    it('a father on one side and a mother on the other: both share both', () => {
      const base = snap([person('ouseph', { gender: 'm' }), person('maria', { gender: 'f', familyId: null }), person('joy', { fatherId: 'ouseph' }), person('jojy', { motherId: 'maria' })]);
      const s = link(base, 'jojy', 'joy');
      expect([get(s, 'joy').fatherId, get(s, 'joy').motherId, get(s, 'jojy').fatherId, get(s, 'jojy').motherId]).toEqual(['ouseph', 'maria', 'ouseph', 'maria']);
    });
  });
  it('a father and mother added one after the other become husband and wife', () => {
    let s = snap([person('kid', { gender: 'f' })]);
    const f = add(s, 'father', 'kid', { calledName: 'Pa' });
    s = f.s;
    const m = add(s, 'mother', 'kid', { calledName: 'Ma', familyId: null });
    const pa = m.s.people.find((p) => p.id === f.id)!;
    expect(pa.spouseIds).toEqual([m.id]);
  });
  it('every relation is always offered; only husband or wife follows Man or Woman (Tony, answer 8)', () => {
    const index = new TreeIndex(kokkad());
    // A second father, mother, husband or wife is added beside the first, with no warning.
    expect(relationsFor(index, index.get('joy')!)).toEqual(['father', 'mother', 'wife', 'son', 'daughter', 'brother', 'sister']);
    expect(relationsFor(index, index.get('mini')!)).toEqual(['father', 'mother', 'husband', 'son', 'daughter', 'brother', 'sister']);
    expect(relationsFor(index, index.get('mathew')!)).toEqual(['father', 'mother', 'wife', 'son', 'daughter', 'brother', 'sister']);
    expect(relationsFor(index, index.get('tony')!)).toEqual(['father', 'mother', 'wife', 'son', 'daughter', 'brother', 'sister']);
  });
});

describe('merge semantics', () => {
  it('edits send only changed fields; null clears; missing fields are kept', () => {
    const s = kokkad();
    s.people[2] = { ...s.people[2], legalName: 'Joseph' };
    const edits = updatePersonEdits(s, 'joy', fields({ calledName: 'Joy', familyId: 'kok', birthDate: '1964-08-14' }), '2026-01-01');
    expect(edits).toHaveLength(1);
    const e = edits[0] as Extract<typeof edits[number], { op: 'putPerson' }>;
    expect(e.baseUpdatedAt).toBe('2026-01-01');
    expect(e.person.legalName).toBeNull();
    expect(e.person.fatherId).toBeUndefined();
    expect(Object.keys(e.person).sort()).toEqual(['id', 'legalName']);
    const after = applyEdits(s, edits).people.find((p) => p.id === 'joy')!;
    // As the server merges: a cleared field is gone.
    expect(after.legalName).toBeUndefined();
    expect(after.fatherId).toBe('mathew');
  });
  it('a rough age is stored as ageRecorded with today\'s date', () => {
    const r = addPersonEdits(kokkad(), fields({ calledName: 'Elder', ageRecorded: 80 }));
    const p = applyEdits(kokkad(), r.edits).people.find((x) => x.id === r.personId)!;
    expect(p.ageRecorded).toBe(80);
    expect(p.ageRecordedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(p.birthDate).toBeUndefined();
  });
});

describe('edit and remove (acceptance 11 and 12)', () => {
  it('edit changes every field and fills in a placeholder', () => {
    const s = snap([person('ph', { isPlaceholder: true, calledName: '' })]);
    const after = applyEdits(s, updatePersonEdits(s, 'ph', fields({ calledName: 'Varkey', inMemory: true, deathDate: '2001-02-03', birthDate: '1930' })));
    const p = after.people[0];
    expect(p.isPlaceholder).toBe(false);
    expect(p.calledName).toBe('Varkey');
    expect(p.deathDate).toBe('2001-02-03');
  });
  it('remove takes only that person; wife and children stay, unlinked', () => {
    const s = kokkad();
    const impact = removalImpact(s, 'joy');
    expect(impact.spouses.map((p) => p.id)).toEqual(['mini']);
    expect(impact.children.map((p) => p.id)).toEqual(['tony', 'tina']);
    const after = applyEdits(s, removePersonEdits(s, 'joy'));
    expect(after.people.map((p) => p.id)).toEqual(['mathew', 'annamma', 'mini', 'tony', 'tina']);
    expect(after.people.find((p) => p.id === 'mini')!.spouseIds).toEqual([]);
    expect(after.people.find((p) => p.id === 'tony')!.fatherId).toBeNull();
    expect(after.people.find((p) => p.id === 'tony')!.motherId).toBe('mini');
  });
});

describe('dates list (acceptance 13)', () => {
  it('birthdays for living people and ormmas, soonest first, today first', () => {
    const index = new TreeIndex(kokkad());
    const rows = upcomingDates(index, today);
    expect(rows.map((r) => r.text)).toEqual(['Tony · Birthday · 26 December · turns 36', 'Mini · Birthday · 5 January · turns 60', 'Mathew · Ormma · 2 March · 12 years', 'Joy · Birthday · 14 August · turns 63']);
    const groups = groupDates(rows);
    expect(groups.map((g) => g.title)).toEqual(['Today', 'January 2027', 'March 2027', 'August 2027']);
  });
  it('no birthday rows for people in memory; no "turns" without a year', () => {
    const s = snap([person('a', { inMemory: true, birthDate: '1930-01-01' }), person('b', { birthDate: '--02-10' })]);
    const rows = upcomingDates(new TreeIndex(s), today);
    expect(rows.map((r) => r.text)).toEqual(['B · Birthday · 10 February']);
  });
});

describe('search', () => {
  it('finds called names, full names and family names', () => {
    const s = kokkad();
    s.people[2] = { ...s.people[2], legalName: 'Joseph Mathew' };
    const index = new TreeIndex(s);
    expect(searchPeople(index, 'joseph').map((p) => p.id)).toEqual(['joy']);
    // A family name also finds who married in: Joy is on the Chempakamattom page as Mini's husband.
    expect(searchPeople(index, 'chempak').map((p) => p.id)).toEqual(['joy', 'mini']);
    expect(searchPeople(index, 'ti').map((p) => p.id)).toEqual(['tina']);
    // Family names match from the start of a word only.
    expect(searchPeople(index, 'mattom')).toEqual([]);
    expect(searchPeople(index, 'kokkad family').length).toBeGreaterThan(0);
  });
});

describe('edits after the code review (M3, M8, minor 3)', () => {
  const f = (calledName: string, over: Partial<PersonFields> = {}): PersonFields => ({ calledName, gender: 'f', inMemory: false, familyId: null, ...over });

  it('adding a wife sends one linkSpouse op and never a whole spouse list or a client time', () => {
    const s = snap([person('joy', { gender: 'm' })]);
    const r = addPersonEdits(s, f('Mini'), 'joy', 'wife');
    expect(r.edits.some((e) => e.op === 'putPerson' && 'spouseIds' in e.person)).toBe(false);
    expect(r.edits.some((e) => e.op === 'putPerson' && 'updatedAt' in e.person)).toBe(false);
    expect(r.edits).toContainEqual({ op: 'linkSpouse', id: 'joy', spouseId: r.personId });
    const after = applyEdits(s, r.edits);
    expect(after.people.find((p) => p.id === 'joy')!.spouseIds).toEqual([r.personId]);
    expect(after.people.find((p) => p.id === 'joy')!.updatedAt).toBe('2026-01-01');
  });

  it('removing a person sends only the removal; the view still clears every link to them', () => {
    const s = kokkad();
    const edits = removePersonEdits(s, 'joy');
    expect(edits.every((e) => e.op === 'deletePerson')).toBe(true);
    const after = applyEdits(s, edits);
    expect(after.people.find((p) => p.id === 'mini')!.spouseIds).toEqual([]);
    expect(after.people.filter((p) => p.fatherId === 'joy')).toEqual([]);
  });

  it('a form save sends only the fields this user changed, so another phone\u2019s change to another field stays', () => {
    const s = snap([person('tina', { gender: 'f', birthDate: '2010-02-02', legalName: 'Tina Joy' })]);
    const initial = f('Tina', { birthDate: '2010-02-02', legalName: 'Tina Joy', familyId: 'kok' });
    // Meanwhile someone else changed the full name; this user changed only the birthday.
    const theirs = applyEdits(s, [{ op: 'putPerson', person: { id: 'tina', legalName: 'Tina Mol' } }]);
    const edits = updatePersonEdits(theirs, 'tina', { ...initial, birthDate: '2010-02-12' }, '2026-01-01', initial);
    expect(edits).toHaveLength(1);
    const e = edits[0] as { person: Record<string, unknown> };
    expect(Object.keys(e.person).sort()).toEqual(['birthDate', 'id']);
  });

  it('a child added from a mother takes her husband\u2019s family, or none when no husband is known', async () => {
    const { defaultFamilyFor } = await import('../edits');
    const withHusband = new TreeIndex(snap([person('lissy', { gender: 'f', spouseIds: ['bibin'] }), person('bibin', { gender: 'm', familyId: 'che', spouseIds: ['lissy'] })]));
    expect(defaultFamilyFor(withHusband, withHusband.get('lissy'), 'son')).toBe('che');
    const alone = new TreeIndex(snap([person('lissy', { gender: 'f' })]));
    expect(defaultFamilyFor(alone, alone.get('lissy'), 'daughter')).toBeNull();
  });
});

describe('person page (S3, approved 27 Dec 2026)', () => {
  it('details for the top of the page: full name, birthday with age, ormma; nothing not added yet', () => {
    const idx = new TreeIndex(kokkad());
    expect(personDetails(idx.get('joy')!, today)).toEqual([{ key: 'birth', icon: 'cake', label: 'Birthday', value: '14 August 1964 · age\u00A062' }]);
    // Year only: "Born"; in memory: no age, the ormma date.
    expect(personDetails(idx.get('mathew')!, today)).toEqual([
      { key: 'birth', icon: 'cake', label: 'Born', value: '1935' },
      { key: 'ormma', icon: 'lamp', label: 'Ormma', value: '2 March 2015' },
    ]);
    // A rough age.
    expect(personDetails(idx.get('annamma')!, today)).toEqual([{ key: 'birth', icon: 'cake', label: 'Age', value: 'About 86 years old' }]);
    // Full name first; nothing added: no lines at all (no "Not added yet").
    expect(personDetails(person('appu', { legalName: ' Appu Joy Kokkad ' }), today)).toEqual([{ key: 'full', icon: 'people', label: 'Full name', value: 'Appu Joy Kokkad' }]);
    expect(personDetails(person('appu'), today)).toEqual([]);
    expect(personDetails(person('appu', { inMemory: true }), today)).toEqual([]);
    expect(personDetails(person('appu', { inMemory: true, ageRecorded: 80, ageRecordedOn: '2020-01-01' }), today)).toEqual([]);
  });
  it('no rough age for someone in memory: an age would keep counting after they passed', () => {
    const grandma = person('ammachi', { gender: 'f', inMemory: true, ageRecorded: 88, ageRecordedOn: '2010-06-01', deathDate: '2012-02-14' });
    expect(personDetails(grandma, today)).toEqual([{ key: 'ormma', icon: 'lamp', label: 'Ormma', value: '14 February 2012' }]);
    expect(personDetails(grandma, today).some((d) => d.label === 'Age' || /years old/.test(d.value))).toBe(false);
    // The same rough age while with us does show.
    expect(personDetails({ ...grandma, inMemory: false, deathDate: null }, today)).toEqual([{ key: 'birth', icon: 'cake', label: 'Age', value: 'About 104 years old' }]);
  });
  it('labels name the person, or "this person" when no name was added', () => {
    expect(nameInLabel(person('joy'))).toBe('Joy');
    expect(nameInLabel(person('joy', { calledName: '  Joy ' }))).toBe('Joy');
    expect(nameInLabel(person('x', { calledName: '' }))).toBe('this person');
    expect(nameInLabel(person('x', { calledName: '   ' }))).toBe('this person');
    expect(nameInLabel(person('x', { isPlaceholder: true }))).toBe('this person');
    expect(nameInLabel(undefined)).toBe('this person');
  });
  it('soft hyphens are stripped from copied text, search queries and family names', () => {
    expect(plainText('Chem\u00ADpa\u00ADka\u00ADmattom family')).toBe('Chempakamattom family');
    expect(plainText(softHyphens('Wife · from the Puthenpurackal family'))).toBe('Wife · from the Puthenpurackal family');
    expect(plainText('Joy')).toBe('Joy');
    expect(cleanFamilyName('Chem\u00ADpa\u00ADka\u00ADmattom family')).toBe('Chempakamattom');
    const index = new TreeIndex(kokkad());
    expect(searchPeople(index, 'Chem\u00ADpak').map((p) => p.id)).toEqual(['joy', 'mini']);
    expect(searchPeople(index, '\u00AD')).toEqual([]);
  });
  it('families rows: born in first, then also in, then not linked yet', () => {
    const idx = new TreeIndex(kokkad());
    expect(familyRows(idx, idx.get('joy')!)).toEqual([
      { id: 'kok', line: 'Born in this family' },
      { id: 'che', line: 'Also in this family' },
    ]);
    const s = new TreeIndex(snap([person('rosamma', { gender: 'f', familyId: 'che', joinedFamilyId: 'kok' })]));
    expect(familyRows(s, s.get('rosamma')!)).toEqual([
      { id: 'che', line: 'Born in this family' },
      { id: 'kok', line: 'Not linked yet' },
    ]);
    const none = new TreeIndex(snap([person('solo', { familyId: null })]));
    expect(familyRows(none, none.get('solo')!)).toEqual([]);
  });
  it('soft hyphens break long family names between syllables, never short words', () => {
    expect(softHyphens('Chempakamattom family')).toBe('Chem\u00ADpa\u00ADka\u00ADmattom family');
    expect(softHyphens('Kokkad family')).toBe('Kokkad family');
    expect(softHyphens('Wife · from the Puthenpurackal family').replace(/\u00AD/g, '-')).toBe('Wife · from the Puthen-pu-rackal family');
    expect(softHyphens('Chempakamattom').replace(/\u00AD/g, '')).toBe('Chempakamattom');
  });
});

describe('person page add rows, one per open place (Concept 1, 27 Dec 2026)', () => {
  const titles = (s: Snapshot, id: string) => addSlots(new TreeIndex(s), new TreeIndex(s).get(id)!).map((x) => `${x.group}: ${x.title}`);
  it('an open place has its row; a full one has none', () => {
    expect(titles(kokkad(), 'joy')).toEqual(['child: Add a child', 'sibling: Add a brother or sister']);
    expect(titles(kokkad(), 'tony')).toEqual(["spouse: Add Tony's wife", 'child: Add a child', 'sibling: Add a brother or sister']);
    expect(titles(kokkad(), 'mathew')).toEqual(["parent: Add Mathew's father or mother", 'child: Add a child', 'sibling: Add a brother or sister']);
    expect(titles(snap([person('x', { gender: 'f' })]), 'x')).toContain("spouse: Add X's husband");
    const unknown = addSlots(new TreeIndex(snap([person('x')])), person('x')).find((a) => a.group === 'spouse')!;
    expect([unknown.title, unknown.target]).toEqual(["Add X's husband or wife", ['husband', 'wife']]);
  });
  it('a "Name not added" father is an open place that says whose father he is too', () => {
    const s = snap([person('ph', { isPlaceholder: true, calledName: '', gender: 'm' }), person('joy', { gender: 'm', fatherId: 'ph' }), person('jojy', { gender: 'm', fatherId: 'ph' })]);
    expect(titles(s, 'joy').filter((x) => x.startsWith('parent'))).toEqual(["parent: Add Joy's father", "parent: Add Joy's mother"]);
    const slot = addSlots(new TreeIndex(s), new TreeIndex(s).get('joy')!)[0];
    expect([slot.target, slot.label]).toEqual(['father', "Add Joy's father"]);
    // Filling the place from Joy's page makes Ouseph the father of both.
    const r = addPersonEdits(s, fields({ calledName: 'Ouseph' }), 'joy', 'father');
    const after = applyEdits(s, r.edits);
    expect(after.people.filter((p) => p.fatherId === r.personId).map((p) => p.id).sort()).toEqual(['jojy', 'joy']);
  });
  it('QA of batch 1: the family page\'s "Name not added · Father of Appu and Ammu" and Appu\'s "Add Appu\'s father" are one open place (RULES 5.5, 5.6)', () => {
    const s = snap([
      person('ph', { isPlaceholder: true, calledName: '', gender: 'm' }),
      person('appu', { gender: 'm', fatherId: 'ph' }),
      person('ammu', { gender: 'f', fatherId: 'ph' }),
      person('ouseph', { gender: 'm', birthDate: '1938' }),
    ]);
    const unnamed = (x: Snapshot) => threadView(new TreeIndex(x), 'kok').flatMap((sec) => sec.rows.filter((r) => r.row.kind === 'unnamed').map((r) => unnamedLine(r.row as UnnamedRow)));
    // The family page draws him as a row because he heads two children's line; Appu's page has his open place, no person row.
    expect(unnamed(s)).toEqual(['Father of Appu and Ammu']);
    expect(titles(s, 'appu').filter((x) => x.startsWith('parent'))).toEqual(["parent: Add Appu's father", "parent: Add Appu's mother"]);
    // Filling it from Appu's page, with someone already in the tree, fills it for Ammu too: the family page row goes.
    const after = applyEdits(s, linkExistingEdits(s, 'ouseph', 'appu', 'father'));
    expect(after.people.filter((p) => p.fatherId === 'ouseph').map((p) => p.id).sort()).toEqual(['ammu', 'appu']);
    expect(unnamed(after)).toEqual([]);
  });
  it('a real mother and no father: only "Add Joy\'s father"; screen reader labels name the person', () => {
    const s = snap([person('ma', { gender: 'f' }), person('joy', { gender: 'm', motherId: 'ma' })]);
    expect(titles(s, 'joy')[0]).toBe("parent: Add Joy's father");
    const labels = addSlots(new TreeIndex(s), new TreeIndex(s).get('joy')!).map((x) => x.label);
    expect(labels).toEqual(["Add Joy's father", "Add Joy's wife", 'Add a child of Joy', 'Add a brother or sister of Joy']);
  });
  it('no relatives: the likeliest place only; known to be 18 or older a wife or husband, else (no age too) their father or mother', () => {
    const idx = new TreeIndex(
      snap([
        person('joy', { gender: 'm', birthDate: '1964' }),
        person('kid', { gender: 'f', birthDate: '2015' }),
        person('ammu', { gender: 'f' }),
        person('baby', { gender: 'm', inMemory: true }),
        person('appachan', { gender: 'm', inMemory: true, birthDate: '1920', deathDate: '1990' }),
      ]),
    );
    expect(likelySlot(idx, idx.get('joy')!, today).title).toBe("Add Joy's wife");
    expect(likelySlot(idx, idx.get('kid')!, today).title).toBe("Add Kid's father or mother");
    expect(likelySlot(idx, idx.get('ammu')!, today).title).toBe("Add Ammu's father or mother");
    expect(likelySlot(idx, idx.get('baby')!, today).title).toBe("Add Baby's father or mother");
    expect(likelySlot(idx, idx.get('appachan')!, today).title).toBe("Add Appachan's wife");
  });
});

describe('family page layout (code review minors: native font size)', () => {
  it('flat (no steps, no lines) from 150% text: the in-app Text size or the phone\'s own font size', () => {
    const at = (textScale: number, fontScale?: number) => threadLayout({ textScale, fontScale, width: 390, gutter: 20 }).flat;
    expect(at(1)).toBe(false);
    expect(at(1, 1.3)).toBe(false);
    expect(at(1.5)).toBe(true);
    expect(at(1, 1.5)).toBe(true);
    expect(at(1, 2)).toBe(true);
    // The web reports a font scale of 1; a bad value never counts.
    expect(at(1, 0)).toBe(false);
  });
  it('steps 32, or 24 under 360 wide, with the line at the parent\'s avatar centre (16 in when narrow)', () => {
    const wide = threadLayout({ textScale: 1, width: 390, gutter: 20 });
    expect([wide.step, wide.lineX(0), wide.lineX(1)]).toEqual([32, 44, 76]);
    const narrow = threadLayout({ textScale: 1, width: 320, gutter: 20 });
    expect([narrow.step, narrow.lineX(0), narrow.lineX(2)]).toEqual([24, 36, 84]);
  });
});

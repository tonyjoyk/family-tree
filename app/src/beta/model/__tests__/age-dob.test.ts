import { describe, expect, it } from 'vitest';

import { ageBirthFields, ageBirthStart, ageProblem, applyBirth, birthBoxText, birthEcho, birthSheetProblem, emptyDate, ormmaEcho, settleAge, ageBoxLocked, shownAge, typeAge, type DateInput } from '../ageBirth';
import { compareElder } from '../dates';
import { addPersonEdits, applyEdits, updatePersonEdits, type PersonFields } from '../edits';
import { personDetails } from '../labels';
import type { Person, Snapshot } from '../types';

/**
 * Age or date of birth, option A (design/wireframes/age-dob/, Tony 28 Dec 2026): two boxes side by
 * side, "Age" | or | "Date of birth". Sample names only (the Parambil family).
 */
const today = new Date('2026-12-28T12:00:00');

function person(id: string, over: Partial<Person> = {}): Person {
  return {
    id,
    familyId: 'par',
    calledName: id[0].toUpperCase() + id.slice(1),
    inMemory: false,
    spouseIds: [],
    updatedAt: '2026-01-01',
    ...over,
  };
}
function snap(people: Person[]): Snapshot {
  return {
    tree: { key: 'k', name: 'Parambil', createdAt: '' },
    version: 1,
    families: [{ id: 'par', name: 'Parambil' }],
    people,
  };
}
const fields = (over: Partial<PersonFields> = {}): PersonFields => ({
  calledName: 'Annie',
  gender: 'f',
  inMemory: false,
  familyId: 'par',
  ...over,
});
const d = (day: string, month: number | null, year: string): DateInput => ({
  day,
  month,
  year,
});
/** Add Annie with what the form gives for these two boxes, and read her back. */
function added(age: string, birth: DateInput): Person {
  const s = snap([]);
  const r = addPersonEdits(s, fields(ageBirthFields(age, birth)));
  return applyEdits(s, r.edits).people.find((p) => p.id === r.personId)!;
}

describe('age or date of birth: what the form saves', () => {
  it('an age only saves a rough age, counted from today', () => {
    expect(ageBirthFields('70', emptyDate)).toEqual({
      birthDate: null,
      ageRecorded: 70,
    });
    const p = added('70', emptyDate);
    expect(p.ageRecorded).toBe(70);
    expect(p.ageRecordedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(p.birthDate).toBeUndefined();
  });

  it('a day and month only saves --MM-DD and no age', () => {
    expect(ageBirthFields('', d('14', 8, ''))).toEqual({
      birthDate: '--08-14',
      ageRecorded: null,
    });
    const p = added('', d('14', 8, ''));
    expect(p.birthDate).toBe('--08-14');
    expect(p.ageRecorded).toBeUndefined();
  });

  it('a full date fills the age in, and only the date is saved', () => {
    const birth = d('14', 8, '1956');
    expect(shownAge('', birth, false, today)).toBe('70');
    // Done in the sheet: the year wins over an age typed before.
    expect(applyBirth(birth, '65', false, today)).toEqual({ birth, age: '70' });
    expect(ageBirthFields('70', birth)).toEqual({
      birthDate: '1956-08-14',
      ageRecorded: null,
    });
    const p = added('70', birth);
    expect(p.birthDate).toBe('1956-08-14');
    expect(p.ageRecorded).toBeUndefined();
  });

  it('for someone in memory a full date fills in no age', () => {
    expect(shownAge('', d('14', 8, '1956'), true, today)).toBe('');
    expect(applyBirth(d('14', 8, '1956'), '', true, today).age).toBe('');
  });

  it('an age and a day and month are both kept', () => {
    expect(ageBirthFields('70', d('14', 8, ''))).toEqual({
      birthDate: '--08-14',
      ageRecorded: 70,
    });
    // Done with no year keeps the age that was typed.
    expect(applyBirth(d('14', 8, ''), '70', false, today)).toEqual({
      birth: d('14', 8, ''),
      age: '70',
    });
    const p = added('70', d('14', 8, ''));
    expect(p.birthDate).toBe('--08-14');
    expect(p.ageRecorded).toBe(70);
    // The person page reads both; Eldest first places her by the age.
    expect(personDetails(p, today)).toEqual([
      {
        key: 'birth',
        icon: 'cake',
        label: 'Birthday',
        value: '14 August · about\u00A070',
      },
    ]);
    const younger = person('ben', { birthDate: '1960' });
    expect([younger, p].sort(compareElder).map((x) => x.calledName)).toEqual(['Annie', 'Ben']);
  });

  it('typing an age never clears the year by itself: numbers only, 3 at most (code review M1)', () => {
    expect(typeAge('72', d('14', 8, '1956'))).toEqual({ age: '72', birth: d('14', 8, '1956') });
    expect(typeAge('7a2x', emptyDate)).toEqual({ age: '72', birth: emptyDate });
    expect(typeAge('1234', emptyDate).age).toBe('123');
    expect(typeAge('', d('14', 8, ''))).toEqual({ age: '', birth: d('14', 8, '') });
  });

  it('on leaving the Age box (or Save) a different age clears the year and keeps the day and month', () => {
    expect(settleAge('72', d('14', 8, '1956'), false, today)).toEqual({ age: '72', birth: d('14', 8, '') });
  });

  it('the same age typed back keeps the year (code review M1)', () => {
    expect(settleAge('70', d('14', 8, '1956'), false, today)).toEqual({ age: '70', birth: d('14', 8, '1956') });
    // An emptied Age box keeps the year too: the year still gives the age.
    expect(settleAge('', d('14', 8, '1956'), false, today)).toEqual({ age: '70', birth: d('14', 8, '1956') });
  });

  it('a year and month with no day: a different age drops the lone month too, so Save is not blocked', () => {
    const r = settleAge('72', d('', 8, '1956'), false, today);
    expect(r).toEqual({ age: '72', birth: emptyDate });
    expect(birthSheetProblem(r.birth, today)).toBeNull();
  });

  it('in memory: the Age box never clears a year', () => {
    expect(settleAge('84', d('14', 8, '1956'), true, today)).toEqual({ age: '', birth: d('14', 8, '1956') });
    expect(ageBoxLocked(d('', null, '1956'), true)).toBe(true);
    expect(ageBoxLocked(d('14', 8, ''), true)).toBe(false);
    expect(ageBoxLocked(d('', null, '1956'), false)).toBe(false);
  });

  it('no year: the typed age is kept as it is', () => {
    expect(settleAge('70', d('14', 8, ''), false, today)).toEqual({ age: '70', birth: d('14', 8, '') });
  });

  it('an age is a whole number of years, 0 to 130; empty is fine', () => {
    expect(ageProblem('')).toBeNull();
    expect(ageProblem('0')).toBeNull();
    expect(ageProblem('130')).toBeNull();
    expect(ageProblem('131')).toBe('Please type an age in years, like 70.');
  });

  it('the sheet checks the date before Done', () => {
    expect(birthSheetProblem(emptyDate, today)).toBeNull();
    expect(birthSheetProblem(d('14', 8, ''), today)).toBeNull();
    expect(birthSheetProblem(d('31', 2, ''), today)).toBe('This day is not in that month.');
    expect(birthSheetProblem(d('14', null, ''), today)).toBe('Please choose the month.');
    expect(birthSheetProblem(d('', 8, ''), today)).toBe('Please type the day.');
    expect(birthSheetProblem(d('', 8, '1956'), today)).toBeNull();
    expect(birthSheetProblem(d('', null, '19'), today)).toBe('Please check the year.');
    expect(birthSheetProblem(d('1', 1, '2027'), today)).toBe('This date is in the future.');
  });
});

describe('age or date of birth: the boxes and the sheet', () => {
  it('the date box is short; the sheet says it in full', () => {
    expect(birthBoxText(emptyDate)).toBeNull();
    expect(birthBoxText(d('14', 8, ''))).toBe('14 Aug');
    expect(birthBoxText(d('14', 8, '1956'))).toBe('14 Aug 1956');
    expect(birthBoxText(d('', null, '1956'))).toBe('1956');
    expect(birthBoxText(d('', 9, '1956'))).toBe('Sep 1956');
    expect(birthEcho(emptyDate, false, today)).toBeNull();
    expect(birthEcho(d('14', 8, ''), false, today)).toBe('Birthday 14 August');
    expect(birthEcho(d('14', 8, '1956'), false, today)).toBe('Birthday 14 August 1956 · age 70');
    expect(birthEcho(d('14', 8, '1956'), true, today)).toBe('Birthday 14 August 1956');
    expect(birthEcho(d('', null, '1956'), false, today)).toBe('Born 1956 · age 70');
    // Not yet a date: no line.
    expect(birthEcho(d('31', 2, ''), false, today)).toBeNull();
  });
});

describe('age or date of birth: editing loads what is stored', () => {
  it('a full date: the date box, and the age worked out from it', () => {
    expect(ageBirthStart(person('annie', { birthDate: '1956-08-14' }), today)).toEqual({ age: '70', birth: d('14', 8, '1956') });
    expect(ageBirthStart(person('annie', { birthDate: '1956-08-14', inMemory: true }), today)).toEqual({ age: '', birth: d('14', 8, '1956') });
    expect(ageBirthStart(person('annie', { birthDate: '1956' }), today)).toEqual({ age: '70', birth: d('', null, '1956') });
  });

  it('a rough age: the age box, counted up since it was typed', () => {
    expect(ageBirthStart(person('annie', { ageRecorded: 70, ageRecordedOn: '2025-06-01' }), today)).toEqual({ age: '71', birth: emptyDate });
  });

  it('a day and month only: the date box, no age', () => {
    expect(ageBirthStart(person('annie', { birthDate: '--08-14' }), today)).toEqual({ age: '', birth: d('14', 8, '') });
  });

  it('a rough age and a day and month: both boxes', () => {
    expect(
      ageBirthStart(
        person('annie', {
          birthDate: '--08-14',
          ageRecorded: 70,
          ageRecordedOn: '2026-12-28',
        }),
        today,
      ),
    ).toEqual({ age: '70', birth: d('14', 8, '') });
  });

  it('nothing stored, or a new person: both empty', () => {
    expect(ageBirthStart(person('annie'), today)).toEqual({
      age: '',
      birth: emptyDate,
    });
    expect(ageBirthStart(undefined, today)).toEqual({
      age: '',
      birth: emptyDate,
    });
  });

  it('saving an unchanged rough age and birthday sends neither again', () => {
    const annie = person('annie', {
      birthDate: '--08-14',
      ageRecorded: 70,
      ageRecordedOn: '2026-12-28',
    });
    const s = snap([annie]);
    const start = ageBirthStart(annie, today);
    const initial = fields(ageBirthFields(start.age, start.birth));
    const edits = updatePersonEdits(
      s,
      'annie',
      fields({
        ...ageBirthFields(start.age, start.birth),
        legalName: 'Annie Paul',
      }),
      undefined,
      initial,
    );
    const after = applyEdits(s, edits).people[0];
    expect(after.legalName).toBe('Annie Paul');
    expect(after.birthDate).toBe('--08-14');
    expect(after.ageRecorded).toBe(70);
    expect(after.ageRecordedOn).toBe('2026-12-28');
  });

  it('adding a day and month to a rough age keeps the age (the old form threw the birthday away)', () => {
    const annie = person('annie', {
      ageRecorded: 70,
      ageRecordedOn: '2026-12-28',
    });
    const s = snap([annie]);
    const start = ageBirthStart(annie, today);
    const next = applyBirth(d('14', 8, ''), start.age, false, today);
    const edits = updatePersonEdits(s, 'annie', fields(ageBirthFields(next.age, next.birth)), undefined, fields(ageBirthFields(start.age, start.birth)));
    const after = applyEdits(s, edits).people[0];
    expect(after.birthDate).toBe('--08-14');
    expect(after.ageRecorded).toBe(70);
  });
});

describe('person page: a birthday with a rough age', () => {
  it('reads "Birthday 14 August · about 70"; in memory, the birthday alone; no birthday, the age line as before', () => {
    const annie = person('annie', {
      birthDate: '--08-14',
      ageRecorded: 70,
      ageRecordedOn: '2026-12-28',
    });
    expect(personDetails(annie, today)).toEqual([
      {
        key: 'birth',
        icon: 'cake',
        label: 'Birthday',
        value: '14 August · about\u00A070',
      },
    ]);
    expect(personDetails({ ...annie, inMemory: true }, today)).toEqual([{ key: 'birth', icon: 'cake', label: 'Birthday', value: '14 August' }]);
    expect(personDetails({ ...annie, birthDate: null }, today)).toEqual([{ key: 'birth', icon: 'cake', label: 'Age', value: 'About 70 years old' }]);
  });
});

describe('the Ormma day box and sheet (edit-and-sticky "mem" option B)', () => {
  it('the sheet reads the line the person page will read', () => {
    expect(ormmaEcho(d('1', 10, '2019'), today)).toBe('Ormma day 1 October 2019');
    expect(ormmaEcho(d('1', 10, ''), today)).toBe('Ormma day 1 October');
    expect(ormmaEcho(emptyDate, today)).toBeNull();
    // A month alone asks for the day, as Date of birth does.
    expect(ormmaEcho(d('', 10, ''), today)).toBeNull();
  });
  it('the box reads the short date', () => {
    expect(birthBoxText(d('1', 10, '2019'))).toBe('1 Oct 2019');
  });
});

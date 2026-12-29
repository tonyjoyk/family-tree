import { ageOn, dateProblem, formatDateWords, formatPartial, isRoughAge, MONTHS, parsePartial, type DateParts } from './dates';
import type { Person } from './types';

/**
 * The Age or date of birth field of the Add and Edit form (option A, design/wireframes/age-dob/,
 * Tony 28 Dec 2026; RULES.md 8.7): "Age" | or | "Date of birth". It saves into the same fields as
 * before (dates.ts): `birthDate` ('1956-08-14', '1956', '--08-14') and a rough age (`ageRecorded`,
 * kept only when there is no birth year). A year fills the age in; a different age typed clears the year; an
 * age and a day and month are kept together.
 */

/** A date as typed: Day and Year as text, Month chosen. */
export interface DateInput {
  day: string;
  month: number | null;
  year: string;
}

export const emptyDate: DateInput = { day: '', month: null, year: '' };

export const toInput = (v: string | null | undefined): DateInput => {
  const p = parsePartial(v);
  return {
    day: p.day != null ? String(p.day) : '',
    month: p.month ?? null,
    year: p.year != null ? String(p.year) : '',
  };
};

export const toParts = (d: DateInput): DateParts => ({
  day: d.day ? Number(d.day) : undefined,
  month: d.month ?? undefined,
  year: d.year ? Number(d.year) : undefined,
});

type AgeFields = Pick<Person, 'birthDate' | 'ageRecorded' | 'ageRecordedOn' | 'inMemory'>;

/** The age a birth year gives today, or null with no year (or a date that is not right yet). */
function ageFromYear(birth: DateInput, today: Date): number | null {
  const parts = toParts(birth);
  if (parts.year == null || dateProblem(parts, today)) return null;
  return ageOn({ birthDate: formatPartial(parts), ageRecorded: null, ageRecordedOn: null }, today);
}

/** What the Age box shows: the age a year gives (none for someone in memory), else the age typed. */
export function shownAge(age: string, birth: DateInput, inMemory: boolean, today: Date): string {
  if (!birth.year) return age;
  if (inMemory) return '';
  const n = ageFromYear(birth, today);
  return n != null ? String(n) : age;
}

/** The two boxes a form opens with. An old rough age shows counted up to today. */
export function ageBirthStart(p: AgeFields | undefined, today: Date): { age: string; birth: DateInput } {
  if (!p) return { age: '', birth: emptyDate };
  const birth = toInput(p.birthDate);
  if (birth.year) return { age: shownAge('', birth, p.inMemory, today), birth };
  const age = isRoughAge(p) ? ageOn(p, today) : null;
  return { age: age != null ? String(age) : '', birth };
}

/** Done in the date sheet: a year fills the age in; without one the typed age stays. */
export function applyBirth(birth: DateInput, age: string, inMemory: boolean, today: Date): { birth: DateInput; age: string } {
  return {
    birth,
    age: birth.year ? shownAge(age, birth, inMemory, today) : age,
  };
}

/**
 * Typing in the Age box: numbers only, 3 at most. It never clears the year by itself (code review
 * M1: a per-keystroke clear lost a known year even when the same age was typed back); `settleAge`
 * decides when she leaves the box or saves.
 */
export function typeAge(raw: string, birth: DateInput): { age: string; birth: DateInput } {
  return { age: raw.replace(/\D/g, '').slice(0, 3), birth };
}

/** For someone in memory with a birth year, the Age box can't be typed in: the year is kept (code review M1). */
export function ageBoxLocked(birth: DateInput, inMemory: boolean): boolean {
  return inMemory && !!birth.year;
}

/**
 * Leaving the Age box, and Save: an age that differs from the age the year gives clears the year
 * and keeps the day and month (RULES 8.7); a month left with no day goes too, so Save never asks
 * for a day she didn't type. The same age, or an empty box, keeps the year. In memory, never.
 */
export function settleAge(age: string, birth: DateInput, inMemory: boolean, today: Date): { age: string; birth: DateInput } {
  if (!birth.year) return { age, birth };
  if (inMemory) return { age: '', birth };
  const fromYear = ageFromYear(birth, today);
  if (age.trim() === '' || fromYear == null || Number(age) === fromYear) return { age: fromYear != null ? String(fromYear) : age, birth };
  return { age, birth: birth.day ? { ...birth, year: '' } : emptyDate };
}

/** The fields to save. With a year the age is worked out, so only a rough age without one is kept. */
export function ageBirthFields(age: string, birth: DateInput): { birthDate: string | null; ageRecorded: number | null } {
  const parts = toParts(birth);
  return {
    birthDate: formatPartial(parts) ?? null,
    ageRecorded: parts.year == null && age.trim() !== '' ? Number(age) : null,
  };
}

/** Why the Age box can't be saved, or null. Empty is fine. */
export function ageProblem(age: string): string | null {
  if (age.trim() === '') return null;
  const n = Number(age);
  return Number.isInteger(n) && n >= 0 && n <= 130 ? null : 'Please type an age in years, like 70.';
}

/** Why the date sheet can't close with Done, or null. A month alone would be lost, so it asks for the day. */
export function birthSheetProblem(birth: DateInput, today: Date): string | null {
  const parts = toParts(birth);
  const why = dateProblem(parts, today);
  if (why) return why;
  if (parts.month != null && parts.day == null && parts.year == null) return 'Please type the day.';
  return null;
}

/** The date box, short so it fits beside the age at 375: "14 Aug 1956", "14 Aug", "Sep 1956", "1956". */
export function birthBoxText(birth: DateInput): string | null {
  const p = toParts(birth);
  const out: string[] = [];
  if (p.day != null && p.month != null) out.push(`${p.day} ${MONTHS[p.month - 1].slice(0, 3)}`);
  else if (p.month != null && p.year != null) out.push(MONTHS[p.month - 1].slice(0, 3));
  if (p.year != null) out.push(String(p.year));
  return out.length ? out.join(' ') : null;
}

/** The date in full words, for screen readers on the date box: "14 August 1956". */
export function birthWords(birth: DateInput): string {
  return formatDateWords(formatPartial(toParts(birth)));
}

/**
 * The sheet's line under the date, read as the person page will read it: "Birthday 14 August",
 * "Birthday 14 August 1956 · age 70", "Born 1956 · age 70". No age for someone in memory.
 */
export function birthEcho(birth: DateInput, inMemory: boolean, today: Date): string | null {
  const parts = toParts(birth);
  if (birthSheetProblem(birth, today)) return null;
  const words = formatDateWords(formatPartial(parts));
  if (!words) return null;
  const age = inMemory ? null : ageFromYear(birth, today);
  return `${parts.day != null ? 'Birthday' : 'Born'} ${words}${age != null ? ` · age ${age}` : ''}`;
}

/** The Ormma day sheet's line, as the person page will read it: "Ormma day 1 October 2019" (RULES 8.11). */
export function ormmaEcho(death: DateInput, today: Date): string | null {
  if (birthSheetProblem(death, today)) return null;
  const words = formatDateWords(formatPartial(toParts(death)));
  return words ? `Ormma day ${words}` : null;
}

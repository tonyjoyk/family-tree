import type { PartialDate, Person } from './types';

/** Pure date helpers for the beta. Anything that depends on today takes it as a parameter. */

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export interface DateParts {
  year?: number;
  month?: number; // 1 to 12
  day?: number;
}

/** 'YYYY', 'YYYY-MM', 'YYYY-MM-DD' or '--MM-DD'. Anything else is empty. */
export function parsePartial(value: PartialDate | undefined | null): DateParts {
  if (!value) return {};
  let m = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
  if (m) {
    const out: DateParts = { year: Number(m[1]) };
    if (m[2]) out.month = Number(m[2]);
    if (m[3]) out.day = Number(m[3]);
    return out;
  }
  m = /^--(\d{2})-(\d{2})$/.exec(value);
  if (m) return { month: Number(m[1]), day: Number(m[2]) };
  return {};
}

const pad = (n: number) => String(n).padStart(2, '0');

/** The reverse of parsePartial. A day with no month is dropped. Empty when nothing is known. */
export function formatPartial(p: DateParts): PartialDate | undefined {
  const { year, month, day } = p;
  if (year != null && month != null && day != null) return `${year}-${pad(month)}-${pad(day)}`;
  if (year != null && month != null) return `${year}-${pad(month)}`;
  if (year != null) return `${year}`;
  if (month != null && day != null) return `--${pad(month)}-${pad(day)}`;
  return undefined;
}

export function daysInMonth(month: number, year?: number): number {
  return new Date(Date.UTC(year ?? 2024, month, 0)).getUTCDate();
}

/** Why a typed date cannot be saved, or null. */
export function dateProblem(p: DateParts, today: Date): string | null {
  if (p.day != null && p.month == null) return 'Please choose the month.';
  if (p.month != null && (p.month < 1 || p.month > 12)) return 'Please choose the month.';
  if (p.day != null && (p.day < 1 || p.day > daysInMonth(p.month!, p.year))) return 'This day is not in that month.';
  if (p.year != null && (p.year < 1800 || !Number.isInteger(p.year))) return 'Please check the year.';
  if (p.year != null) {
    const t = { y: today.getFullYear(), m: today.getMonth() + 1, d: today.getDate() };
    const future = p.year > t.y || (p.year === t.y && p.month != null && (p.month > t.m || (p.month === t.m && p.day != null && p.day > t.d)));
    if (future) return 'This date is in the future.';
  }
  return null;
}

/** "14 August 1964", "14 August", "August 1964", "1964". */
export function formatDateWords(value: PartialDate | undefined): string {
  const p = parsePartial(value);
  const parts: string[] = [];
  if (p.day != null && p.month != null) parts.push(`${p.day} ${MONTHS[p.month - 1]}`);
  else if (p.month != null) parts.push(MONTHS[p.month - 1]);
  if (p.year != null) parts.push(String(p.year));
  return parts.join(' ');
}

type AgeFields = Pick<Person, 'birthDate' | 'ageRecorded' | 'ageRecordedOn'>;

/** True when the age comes from a rough age, not a birth year. */
export function isRoughAge(person: AgeFields): boolean {
  return parsePartial(person.birthDate).year == null && person.ageRecorded != null;
}

/** The birth year, or the year a rough age points to. */
export function birthYearOf(person: AgeFields): number | null {
  const p = parsePartial(person.birthDate);
  if (p.year != null) return p.year;
  if (person.ageRecorded != null) {
    const on = parsePartial(person.ageRecordedOn ?? undefined);
    return (on.year ?? new Date().getFullYear()) - person.ageRecorded;
  }
  return null;
}

/** Age in whole years today, or null when neither a birth year nor a rough age is known. */
export function ageOn(person: AgeFields, today: Date): number | null {
  const p = parsePartial(person.birthDate);
  if (p.year == null) {
    if (person.ageRecorded == null) return null;
    const on = parsePartial(person.ageRecordedOn ?? undefined);
    if (on.year == null) return person.ageRecorded;
    let years = today.getFullYear() - on.year;
    const m = today.getMonth() + 1;
    const d = today.getDate();
    if (on.month != null && (m < on.month || (m === on.month && on.day != null && d < on.day))) years -= 1;
    return Math.max(0, person.ageRecorded + Math.max(0, years));
  }
  let age = today.getFullYear() - p.year;
  if (p.month != null) {
    const m = today.getMonth() + 1;
    const d = today.getDate();
    if (m < p.month || (m === p.month && p.day != null && d < p.day)) age -= 1;
  }
  return Math.max(0, age);
}

/**
 * "age 62", "about 70", or null. In memory: never an age. A non-breaking space keeps the word with
 * its number, so a line breaks after the dot, never inside "age 31" (round-2 audit, m2).
 */
export function ageText(person: AgeFields & Pick<Person, 'inMemory'>, today: Date): string | null {
  if (person.inMemory) return null;
  const age = ageOn(person, today);
  if (age == null) return null;
  return isRoughAge(person) ? `about\u00A0${age}` : `age\u00A0${age}`;
}

/**
 * A sort key, eldest first: full birth date, then birth year, then rough age.
 * Lower is elder. Null when nothing is known.
 * Within one year an exact date sorts before a year only, and a year only
 * before a rough age.
 */
export function elderKey(person: AgeFields): number | null {
  const year = birthYearOf(person);
  if (year == null) return null;
  const p = parsePartial(person.birthDate);
  const rough = isRoughAge(person);
  const month = rough ? 13 : p.month ?? 13;
  const day = rough ? 32 : p.day ?? 32;
  const precision = rough ? 2 : p.month != null ? 0 : 1;
  return year * 100000 + precision * 10000 + month * 100 + day;
}

type ElderFields = AgeFields & Pick<Person, 'birthOrder'>;

/** Compare for "elder first". Unknown last; ties keep the given order (use a stable sort). */
export function compareElder(a: ElderFields, b: ElderFields): number {
  const ka = elderKey(a);
  const kb = elderKey(b);
  if (ka != null && kb == null) return -1;
  if (ka == null && kb != null) return 1;
  if (ka != null && kb != null) {
    const ya = Math.floor(ka / 100000);
    const yb = Math.floor(kb / 100000);
    if (ya !== yb) return ya - yb;
    if (ka !== kb) return ka - kb; // same year: by month and day, then exact date, year only, rough age
  }
  if (a.birthOrder != null && b.birthOrder != null && a.birthOrder !== b.birthOrder) return a.birthOrder - b.birthOrder;
  return 0;
}

/** The birth date a rough age gives: this year minus the age. */
export function birthYearFromAge(age: number, today: Date): number {
  return today.getFullYear() - age;
}

export function dayNumber(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

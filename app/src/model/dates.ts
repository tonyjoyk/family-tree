import type { BirthInfo, IsoDate, Person } from './types';

/**
 * Date helpers. All pure. Every function that depends on "today" takes it as a
 * parameter, so tests and screenshots are stable.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export interface YMD {
  year: number;
  month: number; // 1 to 12
  day: number;
}

export function parseIsoDate(value: IsoDate): YMD | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, month, day };
}

export function toIsoDate(d: Date): IsoDate {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function dayNumber(y: number, m: number, d: number): number {
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

function todayYMD(today: Date): YMD {
  return { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
}

/**
 * The window in which a person was born, as day numbers [earliest, latest].
 * - exact date: one day
 * - year only: 1 Jan to 31 Dec
 * - age recorded on a date: the 12 months that age covers
 * Returns null when nothing is known.
 */
export function birthWindow(birth: BirthInfo | undefined): [number, number] | null {
  if (!birth) return null;
  if (birth.date) {
    const p = parseIsoDate(birth.date);
    if (p) {
      const n = dayNumber(p.year, p.month, p.day);
      return [n, n];
    }
  }
  if (typeof birth.year === 'number') {
    return [dayNumber(birth.year, 1, 1), dayNumber(birth.year, 12, 31)];
  }
  if (typeof birth.ageRecorded === 'number' && birth.ageRecordedOn) {
    const r = parseIsoDate(birth.ageRecordedOn);
    if (r) {
      // Born after (recordedOn - (age + 1) years) and on or before (recordedOn - age years).
      const latest = dayNumber(r.year - birth.ageRecorded, r.month, r.day);
      const earliest = dayNumber(r.year - birth.ageRecorded - 1, r.month, r.day) + 1;
      return [earliest, latest];
    }
  }
  return null;
}

export type Seniority = 'older' | 'younger' | 'unknown';

/**
 * Is `a` older than `b`? Uses birth windows only; overlapping windows are
 * 'unknown'. Birth rank among siblings is handled by the graph, which knows
 * the ParentOf edges (see FamilyGraph.seniority).
 */
export function compareBirth(a: BirthInfo | undefined, b: BirthInfo | undefined): Seniority {
  const wa = birthWindow(a);
  const wb = birthWindow(b);
  if (!wa || !wb) return 'unknown';
  if (wa[1] < wb[0]) return 'older';
  if (wb[1] < wa[0]) return 'younger';
  return 'unknown';
}

/** A single number for sorting, eldest first. Null when unknown. Midpoint of the window. */
export function birthSortKey(birth: BirthInfo | undefined): number | null {
  const w = birthWindow(birth);
  return w ? (w[0] + w[1]) / 2 : null;
}

/** Age in whole years today, or null when unknown. */
export function ageOn(person: Pick<Person, 'birth'>, today: Date): number | null {
  const b = person.birth;
  if (!b) return null;
  const t = todayYMD(today);
  if (b.date) {
    const p = parseIsoDate(b.date);
    if (p) {
      let age = t.year - p.year;
      if (t.month < p.month || (t.month === p.month && t.day < p.day)) age -= 1;
      return Math.max(0, age);
    }
  }
  if (typeof b.ageRecorded === 'number' && b.ageRecordedOn) {
    const r = parseIsoDate(b.ageRecordedOn);
    if (r) {
      let years = t.year - r.year;
      if (t.month < r.month || (t.month === r.month && t.day < r.day)) years -= 1;
      return Math.max(0, b.ageRecorded + Math.max(0, years));
    }
  }
  if (typeof b.year === 'number') {
    return Math.max(0, t.year - b.year);
  }
  return null;
}

/** "14 August 2021" */
export function formatLongDate(value: IsoDate): string {
  const p = parseIsoDate(value);
  if (!p) return value;
  return `${p.day} ${MONTHS[p.month - 1]} ${p.year}`;
}

/** "12 January" (no year), used for birthdays and Ormma days. */
export function formatDayMonth(value: IsoDate): string {
  const p = parseIsoDate(value);
  if (!p) return value;
  return `${p.day} ${MONTHS[p.month - 1]}`;
}

/** "8 years old", "under 1 year". */
export function formatAge(age: number): string {
  if (age < 1) return 'under 1 year';
  return age === 1 ? '1 year old' : `${age} years old`;
}

/**
 * The next time a day and month comes round, on or after today.
 * Returns the date and the number of whole days until it.
 */
export function nextOccurrence(value: IsoDate, today: Date): { date: YMD; daysAway: number } | null {
  const p = parseIsoDate(value);
  if (!p) return null;
  const t = todayYMD(today);
  const todayN = dayNumber(t.year, t.month, t.day);
  let year = t.year;
  let n = dayNumber(year, p.month, p.day);
  if (n < todayN) {
    year += 1;
    n = dayNumber(year, p.month, p.day);
  }
  return { date: { year, month: p.month, day: p.day }, daysAway: n - todayN };
}

/** "in 5 weeks", "in 3 days", "today", "tomorrow". */
export function formatDaysAway(days: number): string {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  if (days < 14) return `in ${days} days`;
  const weeks = Math.round(days / 7);
  if (weeks < 9) return `in ${weeks} weeks`;
  const months = Math.round(days / 30.4);
  return months <= 1 ? 'in 1 month' : `in ${months} months`;
}

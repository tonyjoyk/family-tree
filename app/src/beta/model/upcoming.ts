import { dayNumber, MONTHS, parsePartial } from './dates';
import type { TreeIndex } from './graph';
import type { Person } from './types';

/**
 * Dates (S6): the whole tree, next 12 months, soonest first. Birthdays for
 * living people only; ormmas for people in memory. Needs a day and a month.
 */

export interface DateRow {
  person: Person;
  kind: 'birthday' | 'ormma';
  /** "Joy · Birthday · 14 August · turns 63" */
  text: string;
  daysAway: number;
  year: number;
  month: number;
  day: number;
}

export interface DateGroup {
  key: string;
  title: string;
  rows: DateRow[];
}

function next(month: number, day: number, today: Date): { year: number; daysAway: number } {
  const ty = today.getFullYear();
  const todayN = dayNumber(ty, today.getMonth() + 1, today.getDate());
  // 29 February in a year without one comes round on 1 March.
  let year = ty;
  let n = dayNumber(year, month, day);
  if (n < todayN) {
    year += 1;
    n = dayNumber(year, month, day);
  }
  return { year, daysAway: n - todayN };
}

export function upcomingDates(index: TreeIndex, today: Date): DateRow[] {
  const rows: DateRow[] = [];
  for (const p of index.people) {
    if (p.isPlaceholder) continue;
    const src = p.inMemory ? p.deathDate : p.birthDate;
    if (!src) continue;
    const d = parsePartial(src);
    if (d.month == null || d.day == null) continue;
    const { year, daysAway } = next(d.month, d.day, today);
    if (daysAway > 365) continue;
    const dm = `${d.day} ${MONTHS[d.month - 1]}`;
    let text: string;
    if (p.inMemory) {
      const years = d.year != null ? year - d.year : null;
      text = [p.calledName, 'Ormma', dm, years != null && years > 0 ? (years === 1 ? '1 year' : `${years} years`) : null].filter(Boolean).join(' · ');
    } else {
      const turns = d.year != null ? year - d.year : null;
      text = [p.calledName, 'Birthday', dm, turns != null && turns > 0 ? `turns ${turns}` : null].filter(Boolean).join(' · ');
    }
    rows.push({ person: p, kind: p.inMemory ? 'ormma' : 'birthday', text, daysAway, year, month: d.month, day: d.day });
  }
  return rows.sort((a, b) => a.daysAway - b.daysAway || a.person.calledName.localeCompare(b.person.calledName));
}

/** Today's rows first under "Today", then month headings ("January 2027"). */
export function groupDates(rows: DateRow[]): DateGroup[] {
  const groups: DateGroup[] = [];
  const today = rows.filter((r) => r.daysAway === 0);
  if (today.length) groups.push({ key: 'today', title: 'Today', rows: today });
  for (const r of rows) {
    if (r.daysAway === 0) continue;
    const key = `${r.year}-${r.month}`;
    let g = groups.find((x) => x.key === key);
    if (!g) {
      g = { key, title: `${MONTHS[r.month - 1]} ${r.year}`, rows: [] };
      groups.push(g);
    }
    g.rows.push(r);
  }
  return groups;
}

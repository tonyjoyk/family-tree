import { describe, expect, it } from 'vitest';

import { buildStats } from '../../../api/_lib/stats';
import type { StatsFile } from '../../../api/_lib/rollup';
import { chartOf, dashboard, EMPTY_TEXT, flowRow, gainTrend, INCONSISTENT_TEXT, isEmpty, percent, stopped, trendLine, versus, weekLabel, weekTitle } from '../model/adminView';

const m = (thisWeek: number | null, lastWeek: number | null) => ({ thisWeek, lastWeek, series: [lastWeek, thisWeek] });
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** One stats file a day, sample numbers only. */
function file(day: string, o: Partial<StatsFile> & { people?: number; trees?: number; families?: number } = {}): StatsFile {
  const trees = o.trees ?? 4;
  const families = o.families ?? 10;
  const people = o.people ?? 200;
  return {
    v: 1,
    day,
    backupComplete: o.backupComplete ?? true,
    growth: { trees, newTrees: 0, families, people, perFamilyAverage: people / families, perFamilyMiddle: 18, perFamilyLargest: 40, nearLimit: 0, withStarter: 0, withCode: trees },
    eventsDay: addDays(day, -1),
    changed: o.changed ?? [],
    peopleTouched: 0,
    events: o.events ?? {},
    phones: o.phones ?? { active: 0, back: 0 },
    opened: o.opened ?? {},
    capped: o.capped ?? false,
  };
}

describe('the "new this week" lines', () => {
  it('says the gain with an arrow, in words', () => {
    expect(trendLine(gainTrend(2))).toBe('↑ 2 new this week');
    expect(trendLine(gainTrend(1))).toBe('↑ 1 new this week');
    expect(trendLine(gainTrend(0))).toBe('– None new this week');
    expect(trendLine(gainTrend(-3))).toBe('↓ 3 fewer this week');
    expect(gainTrend(null)).toBeNull();
    expect(trendLine(null)).toBe('');
  });
  it('compares with last week', () => {
    expect(trendLine(versus(8, 7))).toBe('↑ Up from 7 last week');
    expect(trendLine(versus(5, 7))).toBe('↓ Down from 7 last week');
    expect(trendLine(versus(7, 7))).toBe('– Same as last week');
    expect(versus(7, null)).toBeNull();
  });
});

describe('the "x of y finished" rows', () => {
  const row = (started: [number, number], finished: [number, number], stops: [number, string][] = []) =>
    flowRow({ id: 'add', name: 'Add a family member', verb: 'finished', flagged: false, started: m(...started), finished: m(...finished), stops });

  it('counts first, and a percentage only from 20 starts', () => {
    const small = row([9, 4], [7, 1]);
    expect([small.count, small.rest]).toEqual(['7 of 9', 'finished']);
    expect(small.last).toBe('Last week: 1 of 4');
    const big = row([61, 60], [43, 50]);
    expect(`${big.count} ${big.rest}`).toBe('43 of 61 finished (70%)');
    expect(big.share).toBeCloseTo(43 / 61);
    expect(percent(19, 19)).toBeNull();
    expect(percent(20, 20)).toBe(100);
    expect(percent(7, 20)).toBe(35);
  });
  it('says where people stopped, largest first, and nothing at 0', () => {
    const r = row(
      [61, 0],
      [43, 0],
      [
        [4, 'left while searching'],
        [13, 'left at the form'],
        [0, 'could not save'],
      ],
    );
    expect(r.where.map((x) => x.text).join('')).toBe('18 stopped: 13 left at the form, 4 left while searching.');
    expect(r.where[0]).toEqual({ text: '18 stopped:', bold: true });
    expect(r.last).toBe('Last week: no one started.');
    expect(
      stopped(2, [[2, 'found no family']])
        .map((x) => x.text)
        .join(''),
    ).toBe('2 found no family.');
    expect(stopped(0, [[0, 'x']])).toEqual([{ text: 'No one stopped part-way.' }]);
  });
  it('says no one started when no one did', () => {
    const r = row([0, 3], [0, 2]);
    expect(`${r.count} ${r.rest}`).toBe('No one started this week');
    expect(r.share).toBe(0);
    expect(r.where).toEqual([]);
  });
});

describe('charts and dates', () => {
  const mondays = ['2026-11-02', '2026-11-09', '2026-11-16'];
  it('draws only from 2 weeks, and never a flat line', () => {
    expect(chartOf([null, null, 4], mondays, 'Trees')).toBeNull();
    expect(chartOf([3, 3, 3], mondays, 'Trees')).toBeNull();
    expect(chartOf([null, 2, 4], mondays, 'Trees')).toEqual({ values: [2, 4], labels: ['9 Nov', '16 Nov'], what: 'Trees' });
  });
  it('names the week', () => {
    expect(weekLabel('2026-11-02')).toBe('2 Nov');
    expect(weekTitle('2027-01-18')).toBe('Week of 18 to 24 January 2027');
    expect(weekTitle('2027-03-29')).toBe('Week of 29 March to 4 April 2027');
    expect(weekTitle('2026-12-28')).toBe('Week of 28 December 2026 to 3 January 2027');
  });
});

describe('the empty and early states', () => {
  it('has no numbers before the first roll-up', () => {
    const d = buildStats([], '2026-12-29', 12);
    expect(d.updated).toBeNull();
    expect(isEmpty(d)).toBe(true);
    expect(isEmpty(null)).toBe(true);
    expect(EMPTY_TEXT).toBe("No numbers yet. The first ones arrive after tonight's backup.");
  });
  it('shows numbers without charts after one night', () => {
    const d = buildStats([file('2026-12-29', { trees: 2, families: 3, people: 11 })], '2026-12-29', 12);
    expect(isEmpty(d)).toBe(false);
    const v = dashboard(d);
    expect(v.updated).toBe('Last updated 29 December 2026.');
    expect(v.growth.map((c) => [c.big, c.unit, c.chart])).toEqual([
      ['2', 'trees', null],
      ['3', 'families', null],
      ['11', 'people', null],
    ]);
    expect(v.use.every((c) => c.chart === null)).toBe(true);
    expect(v.flows.map((f) => `${f.count} ${f.rest}`)).toEqual(Array(5).fill('No one started this week'));
  });
});

describe('the whole page', () => {
  // Today is Tuesday 29 December 2026: Monday's backup is judged, today's has not run yet.
  const today = '2026-12-29';
  const files: StatsFile[] = [];
  for (let i = 30; i >= 1; i--) files.push(file(addDays(today, -i), { people: 300 - i * 3, trees: 6, families: 14, phones: { active: 3, back: 1 } }));
  files.push(
    file(today, {
      people: 320,
      trees: 7,
      families: 15,
      phones: { active: 12, back: 5 },
      events: { add_find_open: 30, add_linked: 4, add_form_open: 24, add_saved: 14, add_failed: 1, start_open: 4, start_code_step: 4, start_done: 1, start_refused: 1, save_failed: 2 },
      opened: { a: 3, b: 1, c: 2 },
      changed: ['a', 'b'],
    }),
  );
  const v = dashboard(buildStats(files, today, 12));

  it('leads with the answer and the facts', () => {
    expect(v.week).toBe('Week of 28 December 2026 to 3 January 2027');
    // The lead, the facts and "Fix this" are about the last 7 complete days (22 to 28 December), not the week just begun.
    expect(v.lead).toBe('Veedu is growing. Three things need fixing.');
    expect(v.facts.map((x) => x.text).join('')).toBe('21 people and 0 trees were added in the last 7 days. 30 phones opened Veedu, up from 21.');
    expect(v.fix.map((x) => x.t)).toEqual(['2 saves failed in the last 7 days.', 'Starting a family tree: 3 of 4 stopped at the family code.', 'Adding a family member: 9 of 24 left at the form.']);
  });
  it('fills the cards and rows, tagging only the flows the rules name', () => {
    expect(trendLine(v.growth[0].trend)).toBe('↑ 1 new this week');
    expect(v.growth[2].note).toMatch(/About 21 people a family\.$/);
    expect(v.use[0]).toMatchObject({ big: '3', unit: 'of 7 trees', note: 'People were added or changed in 2 of them.' });
    expect(v.use[1]).toMatchObject({ big: '2', unit: 'of 7 trees are on 2 or more phones' });
    expect(v.flows[0]).toMatchObject({ count: '18 of 30', rest: 'finished (60%)' });
    expect(v.flows.filter((f) => f.flagged).map((f) => f.id)).toEqual(['add', 'start']);
    expect(v.checks.map((c) => c.ok)).toEqual([false, true, true]);
    expect(v.checks.map((c) => c.text)).toEqual(['2 saves failed in the last 7 days.', 'The backup ran every day for the last 7 days.', 'No tree is close to the monthly limit.']);
    expect(v.table.head).toHaveLength(12);
    expect(v.table.rows.map((r) => r.name)).toEqual(['Trees', 'Families', 'People', 'Trees opened', 'Trees with changes', 'Trees on 2 or more phones', 'Phones', 'Phones that came back']);
  });
});

describe('what the fix round added', () => {
  const today = '2027-01-04';
  const days = (n: number, f: (day: string) => Partial<StatsFile> = () => ({})) => Array.from({ length: n }, (_, i) => addDays(today, -(n - 1 - i))).map((d, i) => file(d, { people: 100 + i, ...f(d) }));

  it('the first week of numbers: "First week", never the whole total as a gain', () => {
    const v = dashboard(buildStats([file('2027-01-04', { people: 96, trees: 2 })], today, 12));
    expect(trendLine(v.growth[2].trend)).toBe('– First week');
    expect(v.facts.map((x) => x.text).join('')).toMatch(/^First week of numbers: /);
    expect(gainTrend(null)).toBeNull();
  });

  it('a failed backup on any of the last 7 days is named; so is a day whose counts were capped', () => {
    const d = buildStats(days(20, (day) => ({ capped: day === '2027-01-03' })), today, 12, { '2026-12-31': false });
    const v = dashboard(d);
    expect(v.checks[1]).toEqual({ ok: false, text: 'The backup failed on 31 Dec.', small: 'Check the backup today.' });
    expect(v.checks[3]).toEqual({ ok: false, text: 'Counts were capped on 2 Jan; some may be missing.', small: '' });
    expect(v.fix[0].t).toBe('The backup failed on 31 Dec.');
    // No cap: three lines only.
    expect(dashboard(buildStats(days(20), today, 12)).checks).toHaveLength(3);
  });

  it('a flow whose counts don\u2019t add up says so', () => {
    // Wednesday: the counts of Tuesday are in this week.
    const wed = '2027-01-06';
    const files = [file('2027-01-05'), file(wed, { events: { start_open: 1, start_code_step: 3 } })];
    const v = dashboard(buildStats(files, wed, 12));
    expect(v.flows[1].where.map((x) => x.text).join('')).toContain(INCONSISTENT_TEXT);
    expect(v.flows[0].where.map((x) => x.text).join('')).not.toContain(INCONSISTENT_TEXT);
  });
});

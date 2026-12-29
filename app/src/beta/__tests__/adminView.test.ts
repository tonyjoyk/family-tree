import { describe, expect, it } from 'vitest';

import { buildStats } from '../../../api/_lib/stats';
import type { StatsFile } from '../../../api/_lib/rollup';
import { chartOf, dashboard, EMPTY_TEXT, flowRow, gainTrend, INCONSISTENT_TEXT, isEmpty, SETUP_TEXT, percent, stopped, trendLine, versus, weekLabel, weekTitle } from '../model/adminView';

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

describe('the "new" lines: no "this week", the header names the week', () => {
  it('says the gain with an arrow, in words', () => {
    expect(trendLine(gainTrend(2))).toBe('↑ 2 new');
    expect(trendLine(gainTrend(1))).toBe('↑ 1 new');
    expect(trendLine(gainTrend(0))).toBe('– None new');
    expect(trendLine(gainTrend(-3))).toBe('↓ 3 fewer');
    expect(gainTrend(null)).toBeNull();
    expect(trendLine(null)).toBe('');
  });
  it('compares with the week before', () => {
    expect(trendLine(versus(8, 7))).toBe('↑ Up from 7 the week before');
    expect(trendLine(versus(5, 7))).toBe('↓ Down from 7 the week before');
    expect(trendLine(versus(7, 7))).toBe('– Same as the week before');
    expect(versus(7, null)).toBeNull();
  });
});

describe('the "x of y finished" rows', () => {
  const row = (started: [number, number], finished: [number, number], stops: [number, string][] = []) =>
    flowRow({ id: 'add', name: 'Add a family member', verb: 'finished', flagged: false, started: m(...started), finished: m(...finished), stops });

  it('counts first, and a percentage only from 20 starts', () => {
    const small = row([9, 4], [7, 1]);
    expect([small.count, small.rest]).toEqual(['7 of 9', 'finished']);
    expect(small.last).toBe('The week before: 1 of 4');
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
    expect(r.last).toBe('The week before: no one started.');
    expect(
      stopped(2, [[2, 'found no family']])
        .map((x) => x.text)
        .join(''),
    ).toBe('2 found no family.');
    expect(stopped(0, [[0, 'x']])).toEqual([{ text: 'No one stopped part-way.' }]);
  });
  it('says no one started when no one did', () => {
    const r = row([0, 3], [0, 2]);
    expect(`${r.count} ${r.rest}`).toBe('No one started');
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
  it('after one night: the judged week is still empty, and one small line says the week so far', () => {
    const d = buildStats([file('2026-12-29', { trees: 2, families: 3, people: 11, phones: { active: 2, back: 0 } })], '2026-12-29', 12);
    expect(isEmpty(d)).toBe(false);
    const v = dashboard(d);
    expect(v.updated).toBe('Last updated 29 December 2026.');
    expect(v.week).toBe('Week of 21 to 27 December 2026');
    expect(v.soFar).toBe('This week so far: 11 people in 2 trees. 2 phones opened Veedu.');
    expect(v.growth.every((c) => c.big === '–' && c.chart === null)).toBe(true);
    expect(v.flows.map((f) => `${f.count} ${f.rest}`)).toEqual(Array(5).fill('No one started'));
  });
  it('says a setup error on the server plainly', () => {
    expect(SETUP_TEXT).toBe("The dashboard isn't set up on the server yet.");
  });
});

describe('the whole page: one week, the last complete one', () => {
  // Today is Tuesday 5 January 2027: the page judges 28 December to 3 January, and nothing of this week.
  const today = '2027-01-05';
  const files: StatsFile[] = [];
  for (let i = 37; i >= 3; i--) files.push(file(addDays(today, -i), { people: 300 - i * 3, trees: 6, families: 14, phones: { active: 3, back: 1 } }));
  files.push(
    file('2027-01-03', {
      people: 320,
      trees: 7,
      families: 15,
      phones: { active: 12, back: 5 },
      events: { add_find_open: 30, add_linked: 4, add_form_open: 24, add_saved: 14, add_failed: 1, start_open: 4, start_code_step: 4, start_done: 1, start_refused: 1, save_failed: 2 },
      opened: { a: 3, b: 1, c: 2 },
      changed: ['a', 'b'],
    }),
  );
  // This week so far: a failed save here is not judged yet.
  files.push(file(today, { people: 330, trees: 7, families: 15, phones: { active: 4, back: 2 }, events: { save_failed: 7 } }));
  const v = dashboard(buildStats(files, today, 12));

  it('names the judged week once, and leads with the answer and the facts about it', () => {
    expect(v.week).toBe('Week of 28 December 2026 to 3 January 2027');
    expect(v.lead).toBe('Veedu is growing. Three things need fixing.');
    expect(v.facts.map((x) => x.text).join('')).toBe('47 people and 1 tree were added. 27 phones opened Veedu, up from 21 the week before.');
    expect(v.fix.map((x) => x.t)).toEqual(['2 saves failed.', 'Starting a family tree: 3 of 4 stopped at the family code.', 'Adding a family member: 9 of 24 left at the form.']);
    expect(v.soFar).toBe('This week so far: 330 people in 7 trees. 4 phones opened Veedu.');
  });
  it('fills the cards and rows from the same week, tagging only the flows the rules name', () => {
    expect(trendLine(v.growth[0].trend)).toBe('↑ 1 new');
    expect(v.growth[2].note).toMatch(/About 21 people a family\.$/);
    expect(v.use[0]).toMatchObject({ big: '3', unit: 'of 7 trees', note: 'People were added or changed in 2 of them.' });
    expect(v.use[1]).toMatchObject({ big: '2', unit: 'of 7 trees are on 2 or more phones' });
    // Came back in the week, of the phones of the week before.
    expect(v.use[2]).toMatchObject({ big: '10', unit: 'of the 21 phones from the week before came back' });
    expect(v.flows[0]).toMatchObject({ count: '18 of 30', rest: 'finished (60%)' });
    expect(v.flows[1]).toMatchObject({ count: '1 of 4', last: 'The week before: no one started.' });
    expect(v.flows.filter((f) => f.flagged).map((f) => f.id)).toEqual(['add', 'start']);
    expect(v.checks.map((c) => c.ok)).toEqual([false, true, true]);
    expect(v.checks.map((c) => c.text)).toEqual(['2 saves failed.', 'The backup ran all 7 days.', 'No tree is close to the monthly limit.']);
    expect(v.table.head).toHaveLength(12);
    expect(v.table.head[11]).toBe('28 Dec');
    expect(v.table.rows.map((r) => r.name)).toEqual(['Trees', 'Families', 'People', 'Trees opened', 'Trees with changes', 'Trees on 2 or more phones', 'Phones', 'Phones that came back']);
  });
});

describe('what the fix round added', () => {
  const today = '2027-01-04';
  const days = (n: number, f: (day: string) => Partial<StatsFile> = () => ({})) => Array.from({ length: n }, (_, i) => addDays(today, -(n - 1 - i))).map((d, i) => file(d, { people: 100 + i, ...f(d) }));

  it('the first week of numbers: "First week", never the whole total as a gain', () => {
    const v = dashboard(buildStats([file('2027-01-02', { people: 96, trees: 2 })], today, 12));
    expect(trendLine(v.growth[2].trend)).toBe('– First week');
    expect(v.facts.map((x) => x.text).join('')).toMatch(/^First week of numbers: /);
    expect(gainTrend(null)).toBeNull();
  });

  it('a failed backup in the judged week is named; so is a day whose counts were capped', () => {
    const d = buildStats(days(20, (day) => ({ capped: day === '2027-01-03' })), today, 12, { '2026-12-31': false });
    const v = dashboard(d);
    expect(v.checks[1]).toEqual({ ok: false, text: 'The backup failed on 31 Dec.', small: 'Check the backup today.' });
    expect(v.checks[3]).toEqual({ ok: false, text: 'Counts were capped on 2 Jan; some may be missing.', small: '' });
    expect(v.fix.map((x) => x.t).slice(0, 2)).toEqual(['The backup failed on 31 Dec.', 'Counts were capped on 2 Jan, so some numbers may be wrong.']);
    expect(v.lead).toMatch(/Some counts may be incomplete\./);
    // No cap: three lines only.
    expect(dashboard(buildStats(days(20), today, 12)).checks).toHaveLength(3);
  });

  it('before the first backup: "Backups started on 29 Dec.", not a failure', () => {
    const v = dashboard(buildStats([file('2026-12-29', { people: 11, trees: 2 })], '2026-12-29', 12, { '2026-12-29': true }));
    expect(v.checks[1]).toEqual({ ok: true, text: 'Backups started on 29 Dec.', small: '' });
    expect(v.fix.map((x) => x.t).join(' ')).not.toMatch(/backup/i);
    // A stats file also shows the backup ran: no manifest needed.
    expect(dashboard(buildStats([file('2026-12-29')], '2026-12-29', 12)).checks[1]).toMatchObject({ ok: true, text: 'Backups started on 29 Dec.' });
    const none = dashboard({ ...buildStats([file('2026-12-23')], '2026-12-29', 12), health: { ...buildStats([], '2026-12-29', 12).health } });
    expect(none.checks[1]).toEqual({ ok: true, text: 'Backups have not run yet.', small: '' });
  });

  it('a flow whose counts don\u2019t add up says so', () => {
    const files = [file('2027-01-02'), file('2027-01-03', { events: { start_open: 1, start_code_step: 3 } })];
    const v = dashboard(buildStats(files, '2027-01-05', 12));
    expect(v.flows[1].where.map((x) => x.text).join('')).toContain(INCONSISTENT_TEXT);
    expect(v.flows[0].where.map((x) => x.text).join('')).not.toContain(INCONSISTENT_TEXT);
  });
});

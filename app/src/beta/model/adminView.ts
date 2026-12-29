import type { buildStats, Metric } from '../../../api/_lib/stats';

/**
 * The owner's page at /admin, as words and numbers (metrics-dashboard-mock-v2.html and
 * metrics-dashboard-audit.md sections 3 and 4). Everything on it judges one week, the last complete
 * Monday-to-Sunday week, which the header names (dashboard-review.md): so no line says "this week".
 * Pure: GET /api/stats in, what each part of the
 * page says out. No React here.
 */
export type Stats = ReturnType<typeof buildStats>;

export type Dir = 'up' | 'down' | 'same';
export interface Trend {
  dir: Dir;
  text: string;
}
/** A run of text, bold or not ("**43 people** and **2 trees** were added."). */
export interface Run {
  text: string;
  bold?: boolean;
}
export interface ChartView {
  values: number[];
  /** "2 Nov" for each value. */
  labels: string[];
  /** What the chart counts, for its spoken name ("Trees"). */
  what: string;
}
export interface CardView {
  id: string;
  question: string;
  big: string;
  unit: string;
  trend: Trend | null;
  note: string;
  /** Null when there is nothing to draw: fewer than 2 weeks, or the same number every week. */
  chart: ChartView | null;
}
export interface FlowView {
  id: 'add' | 'start' | 'join' | 'who' | 'share';
  name: string;
  flagged: boolean;
  /** "43 of 61" */
  count: string;
  /** "finished (70%)" */
  rest: string;
  /** 0 to 1, for the thin bar. */
  share: number;
  last: string;
  where: Run[];
}
export interface CheckView {
  ok: boolean;
  text: string;
  small: string;
}
export interface Dashboard {
  week: string;
  lead: string;
  facts: Run[];
  fix: { t: string; d: string }[];
  growth: CardView[];
  use: CardView[];
  flows: FlowView[];
  checks: CheckView[];
  table: { head: string[]; rows: { name: string; cells: string[] }[] };
  updated: string;
  /** "This week so far: 75 people in 4 trees. 2 phones opened Veedu." Empty when there is nothing yet. */
  soFar: string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const parts = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return { y, m: m - 1, d };
};
const addDays = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** "2026-11-02" -> "2 Nov" */
export function weekLabel(day: string): string {
  const p = parts(day);
  return `${p.d} ${MONTHS[p.m].slice(0, 3)}`;
}
/** "2026-12-29" -> "29 December 2026" */
export function longDate(day: string): string {
  const p = parts(day);
  return `${p.d} ${MONTHS[p.m]} ${p.y}`;
}
/** "Week of 18 to 24 January 2027"; across months or years, each end in full. */
export function weekTitle(monday: string): string {
  const a = parts(monday);
  const b = parts(addDays(monday, 6));
  if (a.y !== b.y) return `Week of ${longDate(monday)} to ${longDate(addDays(monday, 6))}`;
  if (a.m !== b.m) return `Week of ${a.d} ${MONTHS[a.m]} to ${b.d} ${MONTHS[b.m]} ${b.y}`;
  return `Week of ${a.d} to ${b.d} ${MONTHS[b.m]} ${b.y}`;
}

const s = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const num = (n: number | null | undefined) => (n === null || n === undefined ? '–' : String(n));
const tw = (x: Metric) => x.thisWeek ?? 0;

/** A percentage only from 20 starts: fewer make it jump about. */
export function percent(done: number, of: number): number | null {
  return of >= 20 ? Math.round((done / of) * 100) : null;
}

/** "↑ 2 new", as one line (the page draws the arrow as an icon beside the text). */
export function trendLine(t: Trend | null): string {
  if (!t) return '';
  return `${{ up: '↑', down: '↓', same: '–' }[t.dir]} ${t.text}`;
}

/**
 * The week's gain of a running total: "2 new", "None new", "1 fewer". In the first week of numbers
 * there is nothing to compare with: "First week", never the whole total.
 */
export function gainTrend(gain: number | null, total: number | null = null): Trend | null {
  if (gain === null) return total === null ? null : { dir: 'same', text: 'First week' };
  if (gain > 0) return { dir: 'up', text: `${gain} new` };
  if (gain < 0) return { dir: 'down', text: `${-gain} fewer` };
  return { dir: 'same', text: 'None new' };
}

/** Against the week before: "Up from 7 the week before", "Down from 7 …", "Same as the week before". */
export function versus(now: number | null, was: number | null): Trend | null {
  if (now === null || was === null) return null;
  if (now > was) return { dir: 'up', text: `Up from ${was} the week before` };
  if (now < was) return { dir: 'down', text: `Down from ${was} the week before` };
  return { dir: 'same', text: 'Same as the week before' };
}

/** The line to draw, from the first week with a number. Null when it would be flat or a single point. */
export function chartOf(series: (number | null)[], mondays: string[], what: string): ChartView | null {
  const first = series.findIndex((v) => v !== null);
  if (first < 0) return null;
  const values = series.slice(first).map((v) => v ?? 0);
  if (values.length < 2 || values.every((v) => v === values[0])) return null;
  return { values, labels: mondays.slice(first).map(weekLabel), what };
}

/** "13 stopped: 9 left at the form, 4 could not save." The parts largest first; none at 0. */
export function stopped(n: number, stops: [number, string][]): Run[] {
  if (n <= 0) return [{ text: 'No one stopped part-way.' }];
  const ps = stops.filter((x) => x[0] > 0).sort((a, b) => b[0] - a[0]);
  if (ps.length === 0) return [{ text: String(n), bold: true }, { text: ' stopped part-way.' }];
  if (ps.length === 1) return [{ text: String(ps[0][0]), bold: true }, { text: ` ${ps[0][1]}.` }];
  return [{ text: `${n} stopped:`, bold: true }, { text: ` ${ps.map((x) => `${x[0]} ${x[1]}`).join(', ')}.` }];
}

/** Said under a flow whose counts don't add up (going back and forward, a late save). */
export const INCONSISTENT_TEXT = 'Some of these counts don\u2019t add up.';

/** One "Can people finish what they start?" row: "43 of 61 finished (70%)", last week, where people stopped. */
export function flowRow(o: { id: FlowView['id']; name: string; verb: string; flagged: boolean; started: Metric; finished: Metric; stops: [number, string][]; after?: string; inconsistent?: boolean }): FlowView {
  const of = tw(o.started);
  const done = Math.min(of, tw(o.finished));
  const p = percent(done, of);
  const lastOf = o.started.lastWeek ?? 0;
  const where = of ? stopped(of - done, o.stops) : [];
  if (o.after) where.push({ text: ` ${o.after}` });
  if (o.inconsistent) where.push({ text: ` ${INCONSISTENT_TEXT}` });
  return {
    id: o.id,
    name: o.name,
    flagged: o.flagged,
    count: of ? `${done} of ${of}` : 'No one',
    rest: of ? `${o.verb}${p === null ? '' : ` (${p}%)`}` : 'started',
    share: of ? done / of : 0,
    last: lastOf ? `The week before: ${Math.min(lastOf, o.finished.lastWeek ?? 0)} of ${lastOf}` : 'The week before: no one started.',
    where,
  };
}

/** No numbers at all yet: the first roll-up has not run. */
export function isEmpty(d: Stats | null | undefined): boolean {
  return !d || !d.updated;
}

export const EMPTY_TEXT = "No numbers yet. The first ones arrive after tonight's backup.";

/** A setup error on the server (`/api/stats` answers 500 not-configured, e.g. the stats key is the cron secret). */
export const SETUP_TEXT = "The dashboard isn't set up on the server yet.";

export function dashboard(d: Stats): Dashboard {
  const g = d.growth;
  const u = d.use;
  const f = d.flows;
  const mondays = d.weeks;
  const trees = g.trees.total.thisWeek;
  const families = g.families.total.thisWeek;
  const people = g.people.total.thisWeek;
  const flagged = new Set(d.fix.map((x) => x.flow).filter(Boolean));
  const before = (x: Metric) => (x.lastWeek === null ? '' : `${x.lastWeek} the week before.`);
  const about = (n: number | null, of: number | null, what: string) => (n !== null && of ? ` About ${Math.round(n / of)} ${what}.` : '');
  const join = (...xs: string[]) => xs.filter(Boolean).join(' ').trim();

  // The facts line, about the judged week: "43 people and 2 trees were added. 31 phones opened Veedu, up from 26 the week before."
  const newPeople = g.people.gain.thisWeek;
  const newTrees = g.trees.gain.thisWeek;
  const phones = tw(u.phones);
  const lastPhones = u.phones.lastWeek;
  const added: Run[] =
    newPeople === null || newTrees === null
      ? [{ text: 'First week of numbers: ' }, { text: s(people ?? 0, 'person', 'people'), bold: true }, { text: ' in ' }, { text: s(trees ?? 0, 'tree', 'trees'), bold: true }, { text: '. ' }]
      : [
          { text: s(Math.max(0, newPeople), 'person', 'people'), bold: true },
          { text: ' and ' },
          { text: s(Math.max(0, newTrees), 'tree', 'trees'), bold: true },
          { text: ` ${Math.max(0, newPeople) + Math.max(0, newTrees) === 1 ? 'was' : 'were'} added. ` },
        ];
  const facts: Run[] = [
    ...added,
    { text: s(phones, 'phone', 'phones'), bold: true },
    {
      text:
        lastPhones === null
          ? ' opened Veedu.'
          : phones > lastPhones
            ? ` opened Veedu, up from ${lastPhones} the week before.`
            : phones < lastPhones
              ? ` opened Veedu, down from ${lastPhones} the week before.`
              : ' opened Veedu, the same as the week before.',
    },
  ];

  const avgPerFamily = g.perFamily.average.thisWeek;
  const growth: CardView[] = [
    {
      id: 'trees',
      question: 'How many family trees are there?',
      big: num(trees),
      unit: trees === 1 ? 'tree' : 'trees',
      trend: gainTrend(g.trees.gain.thisWeek, trees),
      note: before(g.trees.gain),
      chart: chartOf(g.trees.total.series, mondays, 'Trees'),
    },
    {
      id: 'families',
      question: 'How many families are in them?',
      big: num(families),
      unit: families === 1 ? 'family' : 'families',
      trend: gainTrend(g.families.gain.thisWeek, families),
      note: join(before(g.families.gain), about(families, trees, 'families a tree')),
      chart: chartOf(g.families.total.series, mondays, 'Families'),
    },
    {
      id: 'people',
      question: 'How many people are in them?',
      big: num(people),
      unit: people === 1 ? 'person' : 'people',
      trend: gainTrend(g.people.gain.thisWeek, people),
      note: join(before(g.people.gain), avgPerFamily !== null ? `About ${Math.round(avgPerFamily)} people a family.` : about(people, families, 'people a family')),
      chart: chartOf(g.people.total.series, mondays, 'People'),
    },
  ];

  const nTrees = trees ?? 0;
  const ofTrees = `of ${s(nTrees, 'tree', 'trees')}`;
  const shared = tw(u.shared.trees);
  const others = nTrees - shared;
  const growthBack = tw(u.cameBack);
  const use: CardView[] = [
    {
      id: 'opened',
      question: 'How many trees were opened?',
      big: String(tw(u.opened)),
      unit: ofTrees,
      trend: versus(u.opened.thisWeek, u.opened.lastWeek),
      note: `People were added or changed in ${tw(u.changed)} of them.`,
      chart: chartOf(u.opened.series, mondays, 'Trees opened'),
    },
    {
      id: 'shared',
      question: 'Are families sharing their tree?',
      big: String(shared),
      unit: `${ofTrees} ${nTrees === 1 ? 'is' : 'are'} on 2 or more phones`,
      trend: versus(u.shared.trees.thisWeek, u.shared.trees.lastWeek),
      note: others > 0 ? `The other ${others} ${others === 1 ? 'is' : 'are'} on one phone, or were not opened.` : '',
      chart: chartOf(u.shared.trees.series, mondays, 'Trees on 2 or more phones'),
    },
    {
      id: 'back',
      question: 'Do people come back?',
      big: String(growthBack),
      // Came back in the week, of the phones of the week before.
      unit: `of the ${s(lastPhones ?? 0, 'phone', 'phones')} from the week before came back`,
      trend: versus(u.cameBack.thisWeek, u.cameBack.lastWeek),
      note: `${s(tw(u.newPhones), 'phone was', 'phones were')} new.`,
      chart: chartOf(u.cameBack.series, mondays, 'Phones that came back'),
    },
  ];

  const wrong = tw(f.join.wrongCodes);
  const sent = tw(f.share.finished);
  const flows: FlowView[] = [
    flowRow({
      id: 'add',
      name: 'Add a family member',
      verb: 'finished',
      flagged: flagged.has('add'),
      inconsistent: f.add.inconsistent.thisWeek,
      started: f.add.started,
      finished: f.add.finished,
      stops: [
        [tw(f.add.stops.atForm), 'left at the form'],
        [tw(f.add.stops.atFind), 'left while searching'],
        [tw(f.add.failed), 'could not save'],
      ],
    }),
    flowRow({
      id: 'start',
      name: 'Start a family tree',
      verb: 'finished',
      flagged: flagged.has('start'),
      inconsistent: f.start.inconsistent.thisWeek,
      started: f.start.started,
      finished: f.start.finished,
      stops: [
        [tw(f.start.stops.atCode), 'left at the family code'],
        [tw(f.start.refused), 'had their code refused'],
        [tw(f.start.stops.atName), 'left at the name'],
      ],
    }),
    flowRow({
      id: 'join',
      name: 'Join a family tree',
      verb: 'joined',
      flagged: flagged.has('join'),
      inconsistent: f.join.inconsistent.thisWeek,
      started: f.join.started,
      finished: f.join.finished,
      stops: [
        [tw(f.join.stops.noResult), 'found no family'],
        [tw(f.join.stops.beforeCode), 'picked no family'],
        [tw(f.join.stops.atCode), 'left at the family code'],
      ],
      after: wrong ? `${s(wrong, 'wrong code was', 'wrong codes were')} typed.` : undefined,
    }),
    flowRow({
      id: 'who',
      name: 'Answer \u201CWhich one is you?\u201D',
      verb: 'answered',
      flagged: flagged.has('who'),
      inconsistent: f.who.inconsistent.thisWeek,
      started: f.who.started,
      finished: f.who.finished,
      stops: [
        [tw(f.who.stops.notNow), 'tapped \u201CNot now\u201D'],
        [tw(f.who.stops.closed), 'closed Veedu'],
      ],
    }),
    flowRow({
      id: 'share',
      name: 'Share a tree',
      verb: 'sent',
      flagged: flagged.has('share'),
      inconsistent: f.share.inconsistent.thisWeek,
      started: f.share.started,
      finished: f.share.finished,
      stops: [[tw(f.share.stops.left), 'closed without sending']],
      after: sent ? `${tw(f.share.whatsapp)} sent by WhatsApp, ${tw(f.share.copy)} by copying the link.` : undefined,
    }),
  ];

  // "Is anything broken?", about the judged week like everything else.
  const h = d.health;
  const failed = tw(h.savesFailed);
  const failedBefore = h.savesFailed.lastWeek ?? 0;
  const days = (xs: string[]) => {
    const x = xs.map(weekLabel);
    return x.length < 2 ? (x[0] ?? '') : `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}`;
  };
  const checks: CheckView[] = [
    { ok: failed === 0, text: failed === 0 ? 'Every save worked.' : `${s(failed, 'save', 'saves')} failed.`, small: `The week before: ${failedBefore ? `${failedBefore} failed` : 'none failed'}.` },
    // Days before the first backup were "not running yet", not failed.
    h.backups.failed.length
      ? { ok: false, text: `The backup failed on ${days(h.backups.failed)}.`, small: 'Check the backup today.' }
      : !h.backups.startedOn
        ? { ok: true, text: 'Backups have not run yet.', small: '' }
        : tw(h.backups.days) < 7
          ? { ok: true, text: `Backups started on ${weekLabel(h.backups.startedOn)}.`, small: '' }
          : { ok: true, text: 'The backup ran all 7 days.', small: '' },
    {
      ok: h.nearLimit === 0,
      text: h.nearLimit === 0 ? 'No tree is close to the monthly limit.' : `${s(h.nearLimit, 'tree is', 'trees are')} close to the monthly limit.`,
      small: h.nearLimit ? 'Raise the limit, or that family won\u2019t be able to add people.' : '',
    },
    // Only when it happened: a day's counts stopped at a cap, so some are missing or held back.
    ...(h.capped.length ? [{ ok: false, text: `Counts were capped on ${days(h.capped)}; some may be missing.`, small: '' }] : []),
  ];

  // One small line on the unfinished week, so the first days after launch are not blank.
  const sf = d.soFar;
  const soFar =
    sf && (sf.people !== null || sf.phones > 0)
      ? `This week so far: ${sf.people !== null ? `${s(sf.people, 'person', 'people')} in ${s(sf.trees ?? 0, 'tree', 'trees')}. ` : ''}${s(sf.phones, 'phone', 'phones')} opened Veedu.`
      : '';

  const row = (name: string, series: (number | null)[]) => ({ name, cells: series.map(num) });
  const table = {
    head: mondays.map(weekLabel),
    rows: [
      row('Trees', g.trees.total.series),
      row('Families', g.families.total.series),
      row('People', g.people.total.series),
      row('Trees opened', u.opened.series),
      row('Trees with changes', u.changed.series),
      row('Trees on 2 or more phones', u.shared.trees.series),
      row('Phones', u.phones.series),
      row('Phones that came back', u.cameBack.series),
    ],
  };

  return {
    week: weekTitle(mondays[mondays.length - 1]),
    lead: d.lead,
    facts,
    fix: d.fix.slice(0, 3).map((x) => ({ t: x.t, d: x.d })),
    growth,
    use,
    flows,
    checks,
    table,
    updated: d.updated ? `Last updated ${longDate(d.updated)}.` : '',
    soFar,
  };
}

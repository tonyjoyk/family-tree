import { BACKUP } from './backup';
import { error, json } from './http';
import { type PrivateStorage, statsAuthorized } from './metrics';
import { addDays, type StatsFile } from './rollup';

/**
 * `GET /api/stats?weeks=12` for the owner's page (success-metrics.md sections 2 and 3; the v2 layout
 * in metrics-dashboard-audit.md sections 3 to 5). Needs `Authorization: Bearer <STATS_SECRET>`; the
 * secret is never read from the address. Weeks run Monday to Sunday (UTC).
 *
 * Everything judges the last COMPLETE week (dashboard-review.md): the series end on it, and in every
 * metric `{ thisWeek, lastWeek, series }` `thisWeek` is that week and `lastWeek` the one before it.
 * The unfinished current week is only in `soFar`. Each phone and tree reports once per calendar
 * week, so whole weeks never count one phone twice. Backups are judged from the backup's own
 * manifests (`<day>/manifest.json`, kept 30 days); older days fall back to the stats files.
 */

export interface Metric {
  thisWeek: number | null;
  lastWeek: number | null;
  series: (number | null)[];
}

export interface Flag {
  thisWeek: boolean;
  lastWeek: boolean;
  series: boolean[];
}

export interface FixItem {
  /** What is wrong, in one plain line. */
  t: string;
  /** What to do. */
  d: string;
  flow?: 'add' | 'start' | 'join' | 'who' | 'share';
  /** Broken things (saves, backups, the limit) come first. */
  broken: boolean;
}

const m = (series: (number | null)[]): Metric => ({ thisWeek: series[series.length - 1] ?? null, lastWeek: series[series.length - 2] ?? null, series });
const flag = (series: boolean[]): Flag => ({ thisWeek: series[series.length - 1] ?? false, lastWeek: series[series.length - 2] ?? false, series });
const s = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "7 of 9", with a percentage only from 20 starts. */
export const pct = (n: number, of: number) => (of >= 20 ? Math.round((n / of) * 100) : null);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** "2026-01-02" -> "2 Jan" */
export const shortDay = (day: string) => `${Number(day.slice(8, 10))} ${MONTHS[Number(day.slice(5, 7)) - 1]}`;
/** "2 Jan", "2 Jan and 4 Jan", "2 Jan, 3 Jan and 4 Jan" */
const dayList = (days: string[]) => {
  const x = days.map(shortDay);
  return x.length < 2 ? (x[0] ?? '') : `${x.slice(0, -1).join(', ')} and ${x[x.length - 1]}`;
};

/** Monday (UTC) of the week holding `day`. */
export function weekOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  return addDays(day, -((d.getUTCDay() + 6) % 7));
}

// ---------------------------------------------------------------- adding up a stretch of days

interface Sums {
  events: Record<string, number>;
  /** Tree number -> phones that opened it in the stretch. */
  opened: Map<string, number>;
  changed: Set<string>;
  phones: number;
  back: number;
  touched: number;
  /** Days whose counts reached the day's file cap. */
  capped: string[];
}

/** The phone's counts and the trees changed on the days `from` to `to`, by the day they are about. */
function sumDays(files: StatsFile[], from: string, to: string): Sums {
  const out: Sums = { events: {}, opened: new Map(), changed: new Set(), phones: 0, back: 0, touched: 0, capped: [] };
  for (const f of files) {
    if (!(f.eventsDay >= from && f.eventsDay <= to)) continue;
    for (const [k, n] of Object.entries(f.events ?? {})) out.events[k] = (out.events[k] ?? 0) + n;
    for (const [t, n] of Object.entries(f.opened ?? {})) out.opened.set(t, (out.opened.get(t) ?? 0) + n);
    for (const t of f.changed ?? []) out.changed.add(t);
    out.phones += f.phones?.active ?? 0;
    out.back += f.phones?.back ?? 0;
    out.touched += f.peopleTouched ?? 0;
    if (f.capped) out.capped.push(f.eventsDay);
  }
  out.capped.sort();
  return out;
}

type Growth = NonNullable<StatsFile['growth']>;
/** The totals as the last backup on or before `day` saw them. */
function snapshotAt(sorted: StatsFile[], day: string): Growth | null {
  let g: Growth | null = null;
  for (const f of sorted) if (f.growth && f.day <= day) g = f.growth;
  return g;
}

/**
 * The five flows from a stretch's counts. A step that comes out below zero (going back and forward,
 * a save confirmed after its form was counted) is shown as 0 and the flow is marked `inconsistent`.
 */
export function flowsOf(e: Record<string, number>) {
  const ev = (k: string) => e[k] ?? 0;
  const bad = { add: false, start: false, join: false, who: false, share: false };
  const step = (n: number, which: keyof typeof bad) => {
    if (n < 0) bad[which] = true;
    return Math.max(0, n);
  };
  const linked = ev('add_linked');
  const form = ev('add_form_open');
  const saved = ev('add_saved');
  const failed = ev('add_failed');
  // A form opened straight from an add row (nobody to find) starts the flow too: started is at least linked + forms.
  const addStarted = Math.max(ev('add_find_open'), linked + form);
  const add = { started: addStarted, finished: linked + saved, failed, linked, added: saved, stops: { atFind: addStarted - linked - form, atForm: step(form - saved - failed, 'add') } };
  const st = { open: ev('start_open'), code: ev('start_code_step'), done: ev('start_done'), refused: ev('start_refused') };
  // Of those who reached the code and did not finish, how many had a code refused. The phone counts a
  // refusal only for a visit that did not finish; `min` also keeps an older count from going below zero.
  const notFinished = step(st.code - st.done, 'start');
  const refusedStops = Math.min(st.refused, notFinished);
  const start = { started: st.open, finished: st.done, refused: refusedStops, stops: { atName: step(st.open - st.code, 'start'), atCode: notFinished - refusedStops } };
  const j = { open: ev('join_open'), none: ev('join_noresult'), pick: ev('join_pick'), done: ev('join_done') };
  const join = { started: j.open, finished: j.done, wrongCodes: ev('join_wrongcode'), stops: { noResult: j.none, beforeCode: step(j.open - j.none - j.pick, 'join'), atCode: step(j.pick - j.done, 'join') } };
  const w = { shown: ev('who_shown'), answered: ev('who_answered'), notNow: ev('who_notnow') };
  const who = { started: w.shown, finished: w.answered, stops: { notNow: w.notNow, closed: step(w.shown - w.answered - w.notNow, 'who') } };
  const sh = { open: ev('share_open'), wa: ev('share_whatsapp'), copy: ev('share_copy') };
  const share = { started: sh.open, finished: sh.wa + sh.copy, whatsapp: sh.wa, copy: sh.copy, stops: { left: step(sh.open - sh.wa - sh.copy, 'share') } };
  if (j.done > j.open) bad.join = true;
  if (w.answered > w.shown) bad.who = true;
  return {
    add: { ...add, inconsistent: bad.add },
    start: { ...start, inconsistent: bad.start },
    join: { ...join, inconsistent: bad.join },
    who: { ...who, inconsistent: bad.who },
    share: { ...share, inconsistent: bad.share },
  };
}

/** Whether the backup of each run day was complete: its manifest first, else its stats file. */
export type BackupDays = Record<string, boolean>;
const backupOk = (day: string, manifests: BackupDays, byDay: Map<string, StatsFile>) => manifests[day] ?? byDay.get(day)?.backupComplete === true;

// ---------------------------------------------------------------- the weeks

/** Every week's numbers, and the last 7 complete days, before the "Fix this" rules. */
export function weekly(files: StatsFile[], today: string, weeks: number, manifests: BackupDays = {}) {
  const thisMonday = weekOf(today);
  // The last complete week: the series end on it.
  const lastMonday = addDays(thisMonday, -7);
  const mondays = Array.from({ length: weeks }, (_, i) => addDays(lastMonday, -7 * (weeks - 1 - i)));
  const sorted = [...files].filter((f) => f && typeof f.day === 'string').sort((a, b) => (a.day < b.day ? -1 : 1));
  const byDay = new Map(sorted.map((f) => [f.day, f]));

  // Growth: the last snapshot of each week, carried forward; null before the first one.
  const snap = mondays.map((d) => snapshotAt(sorted, addDays(d, 6)));
  const before = snapshotAt(sorted, addDays(mondays[0], -1));
  const total = (k: 'trees' | 'families' | 'people') => snap.map((g) => (g ? g[k] : null));
  // No earlier snapshot (the first week of numbers): no gain, rather than the whole total.
  const gain = (k: 'trees' | 'families' | 'people') =>
    snap.map((g, w) => {
      const p = w ? snap[w - 1] : before;
      return g && p ? g[k] - p[k] : null;
    });

  const sums = mondays.map((d) => sumDays(sorted, d, addDays(d, 6)));
  const flows = sums.map((x) => flowsOf(x.events));
  const ev = (name: string) => sums.map((x) => x.events[name] ?? 0);
  // Backups: the 7 run days of each week, all over by now.
  // Days before the first backup ever (its first manifest or stats file) were "not running yet": never judged.
  const startedOn = [...Object.keys(manifests), ...sorted.map((f) => f.day)].sort()[0] ?? null;
  const runDays = mondays.map((d) => Array.from({ length: 7 }, (_, i) => addDays(d, i)).filter((x) => startedOn !== null && x >= startedOn));
  const failedDays = runDays.map((ds) => ds.filter((d) => !backupOk(d, manifests, byDay)));
  const trees = total('trees');

  const add = flows.map((x) => x.add);
  const start = flows.map((x) => x.start);
  const join = flows.map((x) => x.join);
  const who = flows.map((x) => x.who);
  const share = flows.map((x) => x.share);
  const common = <T extends { started: number; finished: number; inconsistent: boolean }>(xs: T[]) => ({
    started: m(xs.map((x) => x.started)),
    finished: m(xs.map((x) => x.finished)),
    /** Only from 20 starts in the week; null below. */
    percent: m(xs.map((x) => pct(x.finished, x.started))),
    /** A step came out below zero this week (shown as 0): the counts don't add up. */
    inconsistent: flag(xs.map((x) => x.inconsistent)),
  });

  return {
    v: 1 as const,
    today,
    weeks: mondays,
    growth: {
      trees: { total: m(trees), gain: m(gain('trees')) },
      families: { total: m(total('families')), gain: m(gain('families')) },
      people: { total: m(total('people')), gain: m(gain('people')) },
      perFamily: {
        average: m(snap.map((g) => (g ? g.perFamilyAverage : null))),
        median: m(snap.map((g) => (g ? g.perFamilyMiddle : null))),
        largest: m(snap.map((g) => (g ? g.perFamilyLargest : null))),
      },
    },
    use: {
      /** Trees opened on 2 or more phones in the week, of all trees. */
      shared: { trees: m(sums.map((x) => [...x.opened.values()].filter((n) => n >= 2).length)), of: m(trees) },
      opened: m(sums.map((x) => x.opened.size)),
      changed: m(sums.map((x) => x.changed.size)),
      phones: m(sums.map((x) => x.phones)),
      /** Of last week's phones, how many came back this week (compare with `phones.lastWeek`). */
      cameBack: m(sums.map((x) => x.back)),
      newPhones: m(sums.map((x) => Math.max(0, x.phones - x.back))),
      peoplePerChangedTree: m(sums.map((x) => (x.changed.size ? Math.round((x.touched / x.changed.size) * 10) / 10 : null))),
    },
    flows: {
      add: { ...common(add), stops: { atFind: m(add.map((x) => x.stops.atFind)), atForm: m(add.map((x) => x.stops.atForm)) }, failed: m(add.map((x) => x.failed)), linked: m(add.map((x) => x.linked)), added: m(add.map((x) => x.added)) },
      start: { ...common(start), stops: { atName: m(start.map((x) => x.stops.atName)), atCode: m(start.map((x) => x.stops.atCode)) }, refused: m(start.map((x) => x.refused)) },
      join: {
        ...common(join),
        stops: { noResult: m(join.map((x) => x.stops.noResult)), beforeCode: m(join.map((x) => x.stops.beforeCode)), atCode: m(join.map((x) => x.stops.atCode)) },
        wrongCodes: m(join.map((x) => x.wrongCodes)),
      },
      who: { ...common(who), stops: { notNow: m(who.map((x) => x.stops.notNow)), closed: m(who.map((x) => x.stops.closed)) } },
      share: { ...common(share), stops: { left: m(share.map((x) => x.stops.left)) }, whatsapp: m(share.map((x) => x.whatsapp)), copy: m(share.map((x) => x.copy)) },
    },
    health: {
      savesFailed: m(ev('save_failed')),
      /**
       * Run days of each week (from the first backup on) whose backup was complete, of those days; the
       * days of the judged week that failed; and the first backup's day (null: it has not run yet).
       */
      backups: { complete: m(runDays.map((ds, w) => ds.length - failedDays[w].length)), days: m(runDays.map((ds) => ds.length)), failed: failedDays[weeks - 1], startedOn },
      nearLimit: snap[weeks - 1]?.nearLimit ?? 0,
      /** Days of the judged week whose counts stopped at a cap: some numbers may be wrong. */
      capped: sums[weeks - 1].capped,
    },
    soFar: soFar(sorted, thisMonday, today),
  };
}

/** The unfinished current week, for one small line only: the latest totals (if taken this week) and the phones so far. */
function soFar(sorted: StatsFile[], from: string, today: string) {
  const latest = [...sorted].reverse().find((f) => f.growth);
  const g = latest && latest.day >= from ? latest.growth : null;
  return { from, to: today, people: g ? g.people : null, trees: g ? g.trees : null, phones: sumDays(sorted, from, today).phones };
}

type Built = ReturnType<typeof weekly>;

/** The JSON for the page: every metric, the lead sentence and at most 3 "Fix this" items, broken things first. */
export function buildStats(files: StatsFile[], today: string, weeks: number, manifests: BackupDays = {}) {
  const out = weekly(files, today, weeks, manifests);
  const fix = fixList(out);
  /** The newest night the numbers were rolled up ("Last updated" on the page); null before the first. */
  const updated = files.reduce<string | null>((a, f) => (typeof f?.day === 'string' && (!a || f.day > a) ? f.day : a), null);
  return { ...out, updated, lead: lead(out, fix), fix: fix.slice(0, 3) };
}

const tw = (x: Metric) => x.thisWeek ?? 0;
const lw = (x: Metric) => x.lastWeek ?? 0;

/**
 * The "Fix this" rules (the v2 mock's), on the last complete week, worst first: broken things, then
 * flows, then use. In a week with a capped day the flow rules are held back: their counts may be wrong.
 */
export function fixList(d: Built): FixItem[] {
  const p: FixItem[] = [];
  const { add, start, join } = d.flows;
  const h = d.health;
  const capped = h.capped.length > 0;
  const failed = tw(h.savesFailed);
  if (failed > 0) p.push({ broken: true, t: `${s(failed, 'save', 'saves')} failed.`, d: 'Find the cause before anything else. A lost change loses trust.' });
  if (h.backups.failed.length) p.push({ broken: true, t: `The backup failed on ${dayList(h.backups.failed)}.`, d: 'Check the backup today.' });
  if (capped) p.push({ broken: true, t: `Counts were capped on ${dayList(h.capped)}, so some numbers may be wrong.`, d: 'Check those days before acting on the numbers.' });
  if (h.nearLimit > 0) p.push({ broken: true, t: `${s(h.nearLimit, 'tree is', 'trees are')} close to the monthly limit.`, d: 'Raise the limit, or that family won\u2019t be able to add people.' });
  if (!capped) {
    const started = tw(start.started);
    const stopCode = tw(start.stops.atCode) + tw(start.refused);
    if (started >= 3 && stopCode >= started / 2) p.push({ broken: false, flow: 'start', t: `Starting a family tree: ${stopCode} of ${started} stopped at the family code.`, d: 'Look at that screen, and at the message when a code is refused.' });
    const leftForm = tw(add.stops.atForm);
    const forms = tw(add.failed) + tw(add.added) + leftForm;
    if (forms >= 10 && leftForm >= forms / 4) p.push({ broken: false, flow: 'add', t: `Adding a family member: ${leftForm} of ${forms} left at the form.`, d: 'Watch one person fill it in. Cut what slows them.' });
    const none = tw(join.stops.noResult);
    const jOpen = tw(join.started);
    if (none >= 2 && none >= jOpen / 4) p.push({ broken: false, flow: 'join', t: `Joining: ${none} of ${jOpen} found no family.`, d: 'Check that close spellings find the family.' });
  }
  const trees = tw(d.use.shared.of);
  const shared = tw(d.use.shared.trees);
  if (trees >= 2 && shared < trees / 2) p.push({ broken: false, t: `Only ${shared} of ${trees} trees are open on 2 or more phones.`, d: 'Help families share before building anything new.' });
  // Came back in the week, of the phones of the week before.
  const before = lw(d.use.phones);
  const back = tw(d.use.cameBack);
  if (before >= 10 && back < before / 2) p.push({ broken: false, t: `Only ${back} of the ${before} phones from the week before came back.`, d: 'Ask two families why. Give them a reason to open Veedu again.' });
  return p;
}

/** The lead sentence, about the last complete week: "Veedu is growing. Two things need fixing." */
export function lead(d: Built, fix: FixItem[]): string {
  const newPeople = d.growth.people.gain.thisWeek;
  const ph = d.use.phones.series;
  const now = ph[ph.length - 1] ?? 0;
  const monthAgo = ph[ph.length - 5] ?? 0;
  const grow =
    newPeople === null
      ? 'These are Veedu\u2019s first numbers'
      : newPeople > 0 && now >= monthAgo
        ? 'Veedu is growing'
        : newPeople > 0
          ? 'Veedu is growing, but fewer people open it'
          : 'Veedu did not grow';
  const capped = d.health.capped.length ? ' Some counts may be incomplete.' : '';
  const n = Math.min(3, fix.length);
  if (n) return `${grow}.${capped} ${['No', 'One', 'Two', 'Three'][n]} ${n === 1 ? 'thing needs' : 'things need'} fixing.`;
  return grow === 'Veedu is growing' ? 'Veedu is growing and working well.' : `${grow}. Nothing needs fixing.`;
}

// ---------------------------------------------------------------- the request

export async function statsRequest(req: Request, env: Record<string, string | undefined>, storage: PrivateStorage | null, now = new Date()): Promise<Response> {
  const noStore = { 'Cache-Control': 'no-store' };
  // The stats key must be its own secret (spec 7.6): never the cron's.
  const statsSecret = env.STATS_SECRET?.trim();
  if (statsSecret && statsSecret === env.CRON_SECRET?.trim()) return error(500, 'not-configured', 'The stats key must not be the cron secret.', noStore);
  if (!statsAuthorized(req.headers.get('authorization'), env.STATS_SECRET)) return error(401, 'unauthorized', 'Not allowed.', noStore);
  if (!storage) return error(503, 'not-configured', 'Counting is not set up.', noStore);
  const raw = Number(new URL(req.url).searchParams.get('weeks') ?? '12');
  const weeks = Number.isInteger(raw) && raw >= 2 && raw <= 56 ? raw : 12;
  const today = now.toISOString().slice(0, 10);
  // One week more than shown, for the first week's gain; a day more, since a run's counts are about the day before.
  const from = addDays(weekOf(today), -7 * weeks - 1);
  const readAll = async (paths: string[]) => {
    const out: (string | null)[] = [];
    for (let i = 0; i < paths.length; i += 8) out.push(...(await Promise.all(paths.slice(i, i + 8).map((p) => storage.readBackup(p)))));
    return out;
  };
  try {
    const days = (await storage.listBackup('stats'))
      .filter((e) => !e.folder && /^\d{4}-\d{2}-\d{2}\.json$/.test(e.name))
      .map((e) => e.name.slice(0, 10))
      .filter((d) => d >= from);
    const files: StatsFile[] = [];
    for (const body of await readAll(days.map((d) => `stats/${d}.json`))) {
      if (!body) continue;
      try {
        files.push(JSON.parse(body) as StatsFile);
      } catch {
        // A broken file counts as nothing.
      }
    }
    // The backup's own word on each day it still keeps (30 days): its manifest.
    const dated = (await storage.listBackup(''))
      .filter((e) => e.folder && /^\d{4}-\d{2}-\d{2}$/.test(e.name) && e.name >= addDays(today, -(BACKUP.keepDays + 1)))
      .map((e) => e.name);
    const manifests: BackupDays = {};
    const bodies = await readAll(dated.map((d) => `${d}/manifest.json`));
    dated.forEach((d, i) => {
      try {
        manifests[d] = bodies[i] ? (JSON.parse(bodies[i]!) as { complete?: unknown }).complete === true : false;
      } catch {
        manifests[d] = false;
      }
    });
    return json(200, buildStats(files, today, weeks, manifests), noStore);
  } catch {
    return error(503, 'not-read', 'Could not read the counts.', noStore);
  }
}

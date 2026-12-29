import { error, json } from './http';
import { type PrivateStorage, statsAuthorized } from './metrics';
import { addDays, type StatsFile } from './rollup';

/**
 * `GET /api/stats?weeks=12` for the owner's page (success-metrics.md sections 2 and 3; the v2 layout
 * in metrics-dashboard-audit.md sections 3 to 5). Needs `Authorization: Bearer <STATS_SECRET>`; the
 * secret is never read from the address. Weeks run Monday to Sunday (UTC); the last week is this
 * one, so far. Every metric is `{ thisWeek, lastWeek, series }` with the series oldest first.
 */

export interface Metric {
  thisWeek: number | null;
  lastWeek: number | null;
  series: (number | null)[];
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
const pos = (n: number) => Math.max(0, n);
const s = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** "7 of 9", with a percentage only from 20 starts. */
export const pct = (n: number, of: number) => (of >= 20 ? Math.round((n / of) * 100) : null);

/** Monday (UTC) of the week holding `day`. */
export function weekOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  return addDays(day, -((d.getUTCDay() + 6) % 7));
}

/** Every week's numbers, before the "Fix this" rules. */
export function weekly(files: StatsFile[], today: string, weeks: number) {
  const thisMonday = weekOf(today);
  const mondays = Array.from({ length: weeks }, (_, i) => addDays(thisMonday, -7 * (weeks - 1 - i)));
  const idx = new Map(mondays.map((d, i) => [d, i]));
  const sorted = [...files].sort((a, b) => (a.day < b.day ? -1 : 1));
  const zeros = () => mondays.map(() => 0);

  // Growth: the last snapshot of each week, carried forward; null before the first one.
  const snap: (StatsFile['growth'] | null)[] = mondays.map(() => null);
  let carried: StatsFile['growth'] | null = null;
  const before = sorted.filter((f) => f.growth && f.day < mondays[0]);
  if (before.length) carried = before[before.length - 1].growth;
  const prevGrowth = carried;
  for (let w = 0; w < weeks; w++) {
    const end = addDays(mondays[w], 6);
    for (const f of sorted) if (f.growth && f.day >= mondays[w] && f.day <= end) carried = f.growth;
    snap[w] = carried;
  }
  const total = (k: 'trees' | 'families' | 'people') => snap.map((g) => (g ? g[k] : null));
  const gain = (k: 'trees' | 'families' | 'people') =>
    snap.map((g, w) => {
      if (!g) return null;
      const p = w ? snap[w - 1] : prevGrowth;
      return g[k] - (p ? p[k] : 0);
    });

  // Per week, by the day the counts are about.
  const events = mondays.map(() => ({}) as Record<string, number>);
  const opened = mondays.map(() => new Map<string, number>());
  const changed = mondays.map(() => new Set<string>());
  const phones = zeros();
  const back = zeros();
  const touched = zeros();
  const backups = zeros();
  for (const f of sorted) {
    const w = idx.get(weekOf(f.eventsDay));
    if (w !== undefined) {
      for (const [k, n] of Object.entries(f.events ?? {})) events[w][k] = (events[w][k] ?? 0) + n;
      for (const [t, n] of Object.entries(f.opened ?? {})) opened[w].set(t, (opened[w].get(t) ?? 0) + n);
      for (const t of f.changed ?? []) changed[w].add(t);
      phones[w] += f.phones?.active ?? 0;
      back[w] += f.phones?.back ?? 0;
      touched[w] += f.peopleTouched ?? 0;
    }
    const b = idx.get(weekOf(f.day));
    if (b !== undefined && f.backupComplete) backups[b]++;
  }
  const ev = (name: string) => events.map((e) => e[name] ?? 0);
  const backupDays = mondays.map((d) => Math.min(7, Math.max(0, Math.round((Date.parse(`${today}T00:00:00Z`) - Date.parse(`${d}T00:00:00Z`)) / 86_400_000) + 1)));

  const trees = total('trees');
  const metrics = <K extends string>(o: Record<K, number[]>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, m(v as number[])])) as Record<K, Metric>;
  const flow = <S extends string, E extends string = never>(started: number[], finished: number[], stops: Record<S, number[]>, extra = {} as Record<E, number[]>) => ({
    started: m(started),
    finished: m(finished),
    /** Only from 20 starts in the week; null below. */
    percent: m(started.map((n, i) => pct(finished[i], n))),
    stops: metrics(stops),
    ...metrics(extra),
  });
  const a = { find: ev('add_find_open'), linked: ev('add_linked'), form: ev('add_form_open'), saved: ev('add_saved'), failed: ev('add_failed') };
  // A form opened straight from an add row (nobody to find) starts the flow too: started is at least linked + forms.
  const addStarted = a.find.map((n, i) => Math.max(n, a.linked[i] + a.form[i]));
  const st = { open: ev('start_open'), code: ev('start_code_step'), done: ev('start_done'), refused: ev('start_refused') };
  const j = { open: ev('join_open'), none: ev('join_noresult'), pick: ev('join_pick'), wrong: ev('join_wrongcode'), done: ev('join_done') };
  const who = { shown: ev('who_shown'), answered: ev('who_answered'), notNow: ev('who_notnow') };
  const sh = { open: ev('share_open'), wa: ev('share_whatsapp'), copy: ev('share_copy') };

  const out = {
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
      shared: { trees: m(opened.map((o) => [...o.values()].filter((n) => n >= 2).length)), of: m(trees) },
      opened: m(opened.map((o) => o.size)),
      changed: m(changed.map((c) => c.size)),
      phones: m(phones),
      /** Of last week's phones, how many came back this week (compare with `phones.lastWeek`). */
      cameBack: m(back),
      newPhones: m(phones.map((n, i) => pos(n - back[i]))),
      peoplePerChangedTree: m(touched.map((n, i) => (changed[i].size ? Math.round((n / changed[i].size) * 10) / 10 : null))),
    },
    flows: {
      add: flow(
        addStarted,
        a.linked.map((n, i) => n + a.saved[i]),
        { atFind: addStarted.map((n, i) => pos(n - a.linked[i] - a.form[i])), atForm: a.form.map((n, i) => pos(n - a.saved[i] - a.failed[i])) },
        { failed: a.failed, linked: a.linked, added: a.saved },
      ),
      start: flow(st.open, st.done, { atName: st.open.map((n, i) => pos(n - st.code[i])), atCode: st.code.map((n, i) => pos(n - st.done[i] - st.refused[i])) }, { refused: st.refused }),
      join: flow(
        j.open,
        j.done,
        { noResult: j.none, beforeCode: j.open.map((n, i) => pos(n - j.none[i] - j.pick[i])), atCode: j.pick.map((n, i) => pos(n - j.done[i])) },
        { wrongCodes: j.wrong },
      ),
      who: flow(who.shown, who.answered, { notNow: who.notNow, closed: who.shown.map((n, i) => pos(n - who.answered[i] - who.notNow[i])) }),
      share: flow(sh.open, sh.wa.map((n, i) => n + sh.copy[i]), { left: sh.open.map((n, i) => pos(n - sh.wa[i] - sh.copy[i])) }, { whatsapp: sh.wa, copy: sh.copy }),
    },
    health: {
      savesFailed: m(ev('save_failed')),
      backups: { complete: m(backups), days: m(backupDays) },
      nearLimit: snap[weeks - 1]?.nearLimit ?? 0,
    },
  };
  return out;
}

type Built = ReturnType<typeof weekly>;

/** The JSON for the page: every metric, the lead sentence and at most 3 "Fix this" items, broken things first. */
export function buildStats(files: StatsFile[], today: string, weeks: number) {
  const out = weekly(files, today, weeks);
  const fix = fixList(out);
  /** The newest night the numbers were rolled up ("Last updated" on the page); null before the first. */
  const updated = files.reduce<string | null>((a, f) => (typeof f?.day === 'string' && (!a || f.day > a) ? f.day : a), null);
  return { ...out, updated, lead: lead(out, fix), fix: fix.slice(0, 3) };
}
const tw = (x: Metric) => x.thisWeek ?? 0;
const lw = (x: Metric) => x.lastWeek ?? 0;

/** The "Fix this" rules (the v2 mock's), worst first: broken things, then flows, then use. */
export function fixList(d: Built): FixItem[] {
  const p: FixItem[] = [];
  const { add, start, join } = d.flows;
  const failed = tw(d.health.savesFailed);
  if (failed > 0) p.push({ broken: true, t: `${s(failed, 'save', 'saves')} failed this week.`, d: 'Find the cause before anything else. A lost change loses trust.' });
  const bDone = tw(d.health.backups.complete);
  const bDays = tw(d.health.backups.days);
  // Today's backup runs late in the evening: only days before today are judged.
  const judged = Math.max(0, bDays - 1);
  if (bDone < judged) p.push({ broken: true, t: `The backup ran on ${bDone} of ${judged} days.`, d: 'Check the backup today.' });
  if (d.health.nearLimit > 0) p.push({ broken: true, t: `${s(d.health.nearLimit, 'tree is', 'trees are')} close to the monthly limit.`, d: 'Raise the limit, or that family won\u2019t be able to add people.' });
  const stOpen = tw(start.started);
  const stopCode = tw(start.stops.atCode) + tw(start.refused);
  if (stOpen >= 3 && stopCode >= stOpen / 2) p.push({ broken: false, flow: 'start', t: `Starting a family tree: ${stopCode} of ${stOpen} stopped at the family code.`, d: 'Look at that screen, and at the message when a code is refused.' });
  const forms = tw(add.failed) + tw(add.added) + tw(add.stops.atForm);
  const leftForm = tw(add.stops.atForm);
  if (forms >= 10 && leftForm >= forms / 4) p.push({ broken: false, flow: 'add', t: `Adding a family member: ${leftForm} of ${forms} left at the form.`, d: 'Watch one person fill it in. Cut what slows them.' });
  const none = tw(join.stops.noResult);
  const jOpen = tw(join.started);
  if (none >= 2 && none >= jOpen / 4) p.push({ broken: false, flow: 'join', t: `Joining: ${none} of ${jOpen} found no family.`, d: 'Check that close spellings find the family.' });
  const trees = tw(d.use.shared.of);
  const shared = tw(d.use.shared.trees);
  if (trees >= 2 && shared < trees / 2) p.push({ broken: false, t: `Only ${shared} of ${trees} trees are open on 2 or more phones.`, d: 'Help families share before building anything new.' });
  const lastPhones = lw(d.use.phones);
  const cameBack = tw(d.use.cameBack);
  if (lastPhones >= 10 && cameBack < lastPhones / 2) p.push({ broken: false, t: `Only ${cameBack} of last week\u2019s ${lastPhones} phones came back.`, d: 'Ask two families why. Give them a reason to open Veedu again.' });
  return p;
}

/** The lead sentence: "Veedu is growing. Two things need fixing." */
export function lead(d: Built, fix: FixItem[]): string {
  const newPeople = tw(d.growth.people.gain);
  const ph = d.use.phones.series;
  const now = ph[ph.length - 1] ?? 0;
  const monthAgo = ph[ph.length - 5] ?? 0;
  const grow = newPeople > 0 && now >= monthAgo ? 'Veedu is growing' : newPeople > 0 ? 'Veedu is growing, but fewer people open it' : 'Veedu did not grow this week';
  const n = Math.min(3, fix.length);
  return n ? `${grow}. ${['No', 'One', 'Two', 'Three'][n]} ${n === 1 ? 'thing needs' : 'things need'} fixing.` : `${grow} and working well.`;
}

// ---------------------------------------------------------------- the request

export async function statsRequest(req: Request, env: Record<string, string | undefined>, storage: PrivateStorage | null, now = new Date()): Promise<Response> {
  if (!statsAuthorized(req.headers.get('authorization'), env.STATS_SECRET)) return error(401, 'unauthorized', 'Not allowed.', { 'Cache-Control': 'no-store' });
  if (!storage) return error(503, 'not-configured', 'Counting is not set up.', { 'Cache-Control': 'no-store' });
  const raw = Number(new URL(req.url).searchParams.get('weeks') ?? '12');
  const weeks = Number.isInteger(raw) && raw >= 2 && raw <= 56 ? raw : 12;
  const today = now.toISOString().slice(0, 10);
  // One week more than shown, for the first week's gain; a day more, since a run's counts are about the day before.
  const from = addDays(weekOf(today), -7 * weeks - 1);
  try {
    const days = (await storage.listBackup('stats'))
      .filter((e) => !e.folder && /^\d{4}-\d{2}-\d{2}\.json$/.test(e.name))
      .map((e) => e.name.slice(0, 10))
      .filter((d) => d >= from);
    const files: StatsFile[] = [];
    for (let i = 0; i < days.length; i += 8) {
      const got = await Promise.all(days.slice(i, i + 8).map((d) => storage.readBackup(`stats/${d}.json`)));
      for (const body of got) {
        if (!body) continue;
        try {
          files.push(JSON.parse(body) as StatsFile);
        } catch {
          // A broken file counts as nothing.
        }
      }
    }
    return json(200, buildStats(files, today, weeks), { 'Cache-Control': 'no-store' });
  } catch {
    return error(503, 'not-read', 'Could not read the counts.', { 'Cache-Control': 'no-store' });
  }
}

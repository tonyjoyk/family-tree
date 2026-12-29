import type { EventFile, PrivateStorage } from './metrics';
import { EVENT_NAMES, METRICS, treeNumber } from './metrics';

/**
 * The nightly roll-up (success-metrics.md section 7, notes 4 and 5), run at the end of a complete
 * backup. Growth comes from the tree files the backup already reads: one row per tree, kept in
 * `<day>/tree-stats.json` (merged across runs, since a second run the same day skips trees already
 * copied). The day's numbers go to `stats/<run day>.json`:
 * - `growth`: the totals as the backup saw them at the run;
 * - `eventsDay` (the day before the run): `changed` trees and `peopleTouched` that day, and the
 *   phone's counts of that day (`events`, `phones`, `opened`), from `events/<eventsDay>/`.
 * A day's raw event files are deleted as soon as its summary is written; a day whose roll-up failed
 * keeps them and is summed on a later run, but no longer than 7 days: then they go unsummed. No event
 * name counts more than 500 a day; above that it is held to 500 and the day is marked `capped`. A day whose stored files reached the cap is marked
 * `capped`. Stats are kept 13 months. Only counts and 12-character tree numbers: no names, keys or ids.
 */

export interface TreeRow {
  /** The 12-character tree number (never the key). */
  tree: string;
  families: number;
  /** People who are not placeholders. */
  people: number;
  /** People in each family, by familyId (families with nobody count 0). */
  sizes: number[];
  /** UTC day the tree was started. */
  created: string;
  /** People whose updatedAt falls on `day`. */
  touched: number;
  /** A person or family changed, or someone was removed, on `day`. */
  changed: boolean;
  /** Saves this month (of 1,500). */
  writes: number;
  starter: boolean;
  code: boolean;
  /** The day `touched` and `changed` are about (the day before the run). */
  day: string;
}

export interface StatsFile {
  v: 1;
  /** The run day. */
  day: string;
  backupComplete: boolean;
  growth: {
    trees: number;
    newTrees: number;
    families: number;
    people: number;
    perFamilyAverage: number;
    perFamilyMiddle: number;
    perFamilyLargest: number;
    nearLimit: number;
    withStarter: number;
    withCode: number;
  } | null;
  /** The day the events, `changed` and `peopleTouched` are about. */
  eventsDay: string;
  changed: string[];
  peopleTouched: number;
  events: Record<string, number>;
  phones: { active: number; back: number };
  /** Tree number -> phones that opened it that day (each phone says so once a week per tree). */
  opened: Record<string, number>;
  /** The day's event files reached the files-a-day cap (counted from storage at roll-up): some counts may be missing. */
  capped: boolean;
}

export interface RollupResult {
  ok: boolean;
  rows: number;
  eventFiles: number;
  statsWritten: string[];
  deletedEventDays: number;
  deletedStats: number;
  error?: string;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const dayOf = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (day: string, n: number) => dayOf(new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000));
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
const isPlaceholder = (p: { isPlaceholder?: unknown; placeholder?: unknown }) => p.isPlaceholder === true || p.placeholder === true;
const on = (iso: unknown, day: string) => typeof iso === 'string' && iso.slice(0, 10) === day;

/** One tree's row, from its file. `day` is the day `touched` and `changed` are about; `month` the current UTC month. */
export function treeRow(body: string, key: string, secret: string, day: string, month: string): TreeRow {
  const doc = JSON.parse(body) as {
    tree?: { createdAt?: string };
    families?: { id: string; updatedAt?: string }[];
    people?: { familyId?: string | null; updatedAt?: string; isPlaceholder?: unknown; placeholder?: unknown }[];
    deleted?: Record<string, string>;
    stats?: { month?: string; writes?: number };
    code?: string;
    startedBy?: string;
  };
  const families = Array.isArray(doc.families) ? doc.families : [];
  const people = (Array.isArray(doc.people) ? doc.people : []).filter((p) => p && !isPlaceholder(p));
  const size = new Map(families.map((f) => [f.id, 0]));
  for (const p of people) if (p.familyId && size.has(p.familyId)) size.set(p.familyId, size.get(p.familyId)! + 1);
  const touched = people.filter((p) => on(p.updatedAt, day)).length;
  const anyChange =
    touched +
    families.filter((f) => on(f.updatedAt, day)).length +
    Object.values(doc.deleted ?? {}).filter((t) => on(t, day)).length;
  return {
    tree: treeNumber(secret, key),
    families: families.length,
    people: people.length,
    sizes: [...size.values()],
    created: typeof doc.tree?.createdAt === 'string' ? doc.tree.createdAt.slice(0, 10) : '',
    touched,
    changed: anyChange > 0,
    writes: doc.stats?.month === month && typeof doc.stats.writes === 'number' ? doc.stats.writes : 0,
    starter: typeof doc.startedBy === 'string' && doc.startedBy.length > 0,
    code: typeof doc.code === 'string' && doc.code.length > 0,
    day,
  };
}

export function median(xs: number[]): number {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round(((s[m - 1] + s[m]) / 2) * 10) / 10;
}

export function growthOf(rows: TreeRow[], newDay: string): NonNullable<StatsFile['growth']> {
  const sizes = rows.flatMap((r) => r.sizes);
  const families = rows.reduce((n, r) => n + r.families, 0);
  const people = rows.reduce((n, r) => n + r.people, 0);
  return {
    trees: rows.length,
    newTrees: rows.filter((r) => r.created === newDay).length,
    families,
    people,
    perFamilyAverage: families ? Math.round((people / families) * 10) / 10 : 0,
    perFamilyMiddle: median(sizes),
    perFamilyLargest: sizes.length ? Math.max(...sizes) : 0,
    nearLimit: rows.filter((r) => r.writes >= METRICS.nearLimitWrites).length,
    withStarter: rows.filter((r) => r.starter).length,
    withCode: rows.filter((r) => r.code).length,
  };
}

/** Adds up one day's event files. Unknown names or shapes are skipped (the endpoint already refused them); a count over 50 is held to 50. */
export function sumEvents(files: EventFile[]): Pick<StatsFile, 'events' | 'phones' | 'opened'> {
  const events: Record<string, number> = {};
  const phones = { active: 0, back: 0 };
  const opened: Record<string, number> = {};
  const names = new Set<string>(EVENT_NAMES);
  for (const f of files) {
    for (const [k, n] of Object.entries(f?.c ?? {})) if (names.has(k) && typeof n === 'number' && Number.isInteger(n) && n > 0) events[k] = (events[k] ?? 0) + Math.min(n, METRICS.maxCount);
    if (f?.phone && typeof f.phone.back === 'boolean') {
      phones.active++;
      if (f.phone.back) phones.back++;
    }
    if (typeof f?.tree === 'string' && /^[A-Za-z0-9_-]{12}$/.test(f.tree)) opened[f.tree] = (opened[f.tree] ?? 0) + 1;
  }
  return { events, phones, opened };
}

/** Runs `fn` over `items`, `n` at a time, stopping early when `late()` says so. False when stopped. */
async function pool<T>(items: T[], n: number, late: () => boolean, fn: (x: T) => Promise<void>): Promise<boolean> {
  let i = 0;
  let stopped = false;
  const worker = async () => {
    while (i < items.length) {
      if (late()) {
        stopped = true;
        return;
      }
      await fn(items[i++]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, worker));
  return !stopped;
}

async function readEvents(s: PrivateStorage, day: string, late: () => boolean): Promise<{ files: EventFile[]; paths: string[]; done: boolean }> {
  const paths = (await s.listBackup(`events/${day}`)).filter((e) => !e.folder).map((e) => `events/${day}/${e.name}`);
  const files: EventFile[] = [];
  const done = await pool(
    paths.filter((p) => p.endsWith('.json')),
    8,
    late,
    async (p) => {
      const body = await s.readBackup(p);
      if (!body) return;
      try {
        files.push(JSON.parse(body) as EventFile);
      } catch {
        // A broken file counts as nothing.
      }
    },
  );
  return { files, paths, done };
}

export interface RollupInput {
  storage: PrivateStorage;
  /** The run day (UTC). */
  day: string;
  /** Every tree's row as of this run (live trees only). */
  rows: TreeRow[];
  backupComplete: boolean;
  late: () => boolean;
  /** Whether a run day's backup was complete, for days filled in later. */
  completeOn: (day: string) => Promise<boolean>;
}

export async function rollUp(i: RollupInput): Promise<RollupResult> {
  const s = i.storage;
  const r: RollupResult = { ok: false, rows: i.rows.length, eventFiles: 0, statsWritten: [], deletedEventDays: 0, deletedStats: 0 };
  const yesterday = addDays(i.day, -1);
  const eventDays = (await s.listBackup('events')).filter((e) => e.folder && DAY.test(e.name)).map((e) => e.name).sort();
  const statsDays = new Set((await s.listBackup('stats')).filter((e) => !e.folder && /^\d{4}-\d{2}-\d{2}\.json$/.test(e.name)).map((e) => e.name.slice(0, 10)));
  const readStats = async (day: string): Promise<StatsFile | null> => {
    if (!statsDays.has(day)) return null;
    try {
      const body = await s.readBackup(`stats/${day}.json`);
      return body ? (JSON.parse(body) as StatsFile) : null;
    } catch {
      return null;
    }
  };
  /**
   * One finished day's counts, and the raw files to delete once its summary is written. A day
   * already summed (a second run, or a delete that failed) keeps its summed counts: a finished day
   * gets no new files, so what is left of it was already counted and only needs deleting.
   */
  const dayCounts = async (e: string, summed: StatsFile | null) => {
    const got = await readEvents(s, e, i.late);
    if (!got.done) return null;
    r.eventFiles += got.files.length;
    if (summed && summed.eventsDay === e) return { counts: { events: summed.events, phones: summed.phones, opened: summed.opened, capped: summed.capped === true }, paths: got.paths };
    // Capped: the stored files reached the day's cap (whichever instances wrote them), or a name went
    // over its day ceiling and was held to it.
    const sums = sumEvents(got.files);
    let over = false;
    for (const [k, n] of Object.entries(sums.events)) {
      if (n > METRICS.maxPerNamePerDay) {
        sums.events[k] = METRICS.maxPerNamePerDay;
        over = true;
      }
    }
    return { counts: { ...sums, capped: over || got.paths.filter((p) => p.endsWith('.json')).length >= METRICS.maxFilesPerDay }, paths: got.paths };
  };
  const remove = async (paths: string[]) => {
    if (!paths.length) return;
    await s.deleteBackup(paths);
    r.deletedEventDays++;
  };

  // Today's file: growth now, and yesterday's changes and counts.
  const y = await dayCounts(yesterday, await readStats(i.day));
  if (!y) return { ...r, error: 'out of time reading events' };
  const today: StatsFile = {
    v: 1,
    day: i.day,
    backupComplete: i.backupComplete,
    growth: growthOf(i.rows, yesterday),
    eventsDay: yesterday,
    changed: i.rows.filter((x) => x.day === yesterday && x.changed).map((x) => x.tree).sort(),
    peopleTouched: i.rows.filter((x) => x.day === yesterday).reduce((n, x) => n + x.touched, 0),
    ...y.counts,
  };
  await s.writeBackup(`stats/${i.day}.json`, JSON.stringify(today));
  statsDays.add(i.day);
  r.statsWritten.push(i.day);
  // The raw files go as soon as the summary is written (spec 7.5): no record of a visit outlives its day's roll-up.
  await remove(y.paths);

  // A day never summed (a missed run, or a roll-up that failed): summed now from its raw files (no growth for that day).
  /** Out of time: days older than 7 days go anyway, unsummed, so no raw file lives on for long. */
  const dropOld = async () => {
    for (const e of eventDays) {
      if (daysBetween(e, i.day) <= METRICS.keepRawDays) continue;
      const left = (await s.listBackup(`events/${e}`)).filter((x) => !x.folder).map((x) => `events/${e}/${x.name}`);
      await remove(left);
    }
  };
  for (const e of eventDays) {
    if (e >= yesterday) continue;
    if (i.late()) {
      await dropOld();
      return { ...r, error: 'out of time filling in' };
    }
    const runDay = addDays(e, 1);
    const summed = await readStats(runDay);
    const got = await dayCounts(e, summed);
    if (!got) {
      await dropOld();
      return { ...r, error: 'out of time filling in' };
    }
    if (!summed || summed.eventsDay !== e) {
      const file: StatsFile = { v: 1, day: runDay, backupComplete: await i.completeOn(runDay), growth: summed?.growth ?? null, eventsDay: e, changed: summed?.changed ?? [], peopleTouched: summed?.peopleTouched ?? 0, ...got.counts };
      await s.writeBackup(`stats/${runDay}.json`, JSON.stringify(file));
      statsDays.add(runDay);
      r.statsWritten.push(runDay);
    }
    await remove(got.paths);
  }

  // Stats after 13 months.
  const oldStats = [...statsDays].filter((d) => daysBetween(d, i.day) > METRICS.keepStatsDays).map((d) => `stats/${d}.json`);
  if (oldStats.length && !i.late()) {
    await s.deleteBackup(oldStats);
    r.deletedStats = oldStats.length;
  }
  return { ...r, ok: true };
}

import { API_BASE } from '@/remote/api';

import { safeStore } from './ui/safeStore';

/**
 * Usage counts (success-metrics.md sections 4 and 7; the privacy note's third line). `track(name)`
 * adds one to a count in memory and returns at once: it never waits, never throws and never slows a
 * tap. Counts go to `POST /api/m` with `sendBeacon` when a flow ends, after a short wait, or when the
 * page is hidden. Fixed event names only: no names, nothing typed, no person ids, no codes.
 *
 * Twice more, each phone says on its own, at most once a week (Monday to Sunday, UTC):
 * - `phone_active`, with whether it was also here last week (worked out on the phone; no phone id);
 * - `tree_opened`, once per tree: the tree's key in a body of its own (never the address, never with
 *   counts), turned at once into a tree number on the server.
 * A weekly note is kept before its report is sent, so a report lost offline is not sent again that
 * week (a small undercount, accepted).
 *
 * Off where there is no web page (native, unit tests) unless a test sets a sender, and off when
 * `veedu/track` is "off" on the phone (live test runs).
 */

export type EventName =
  | 'add_find_open'
  | 'add_linked'
  | 'add_form_open'
  | 'add_saved'
  | 'add_failed'
  | 'start_open'
  | 'start_code_step'
  | 'start_done'
  | 'start_refused'
  | 'join_open'
  | 'join_noresult'
  | 'join_pick'
  | 'join_wrongcode'
  | 'join_done'
  | 'who_shown'
  | 'who_answered'
  | 'who_notnow'
  | 'share_open'
  | 'share_whatsapp'
  | 'share_copy'
  | 'save_failed';

/** Events that end a flow: counts go soon after. */
const ENDS = new Set<EventName>(['add_linked', 'add_saved', 'add_failed', 'start_done', 'start_refused', 'join_done', 'who_answered', 'who_notnow', 'share_whatsapp', 'share_copy', 'save_failed']);
const MAX = 50;
const SOON_MS = 1000;
const LATER_MS = 30_000;
const WEEKS_NOTE = 'veedu/m/weeks';
const OPENED_NOTE = 'veedu/m/opened';

type Sender = (body: string) => void;

interface Env {
  send: Sender | null;
  now: () => Date;
  setTimeout: (fn: () => void, ms: number) => unknown;
  clearTimeout: (id: unknown) => void;
}

let counts: Partial<Record<EventName, number>> = {};
let phone: { back: boolean } | null = null;
let opened: string[] = [];
let timer: unknown = null;
let due = 0;
let listening = false;

/** The page's own sender: sendBeacon, else a keepalive fetch. Errors are dropped. */
function beacon(body: string) {
  const url = `${API_BASE}/api/m`;
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function' && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=UTF-8' }))) return;
  } catch {
    // Fall through to fetch.
  }
  try {
    void fetch(url, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain;charset=UTF-8' } }).catch(() => undefined);
  } catch {
    // Dropped.
  }
}

function webPage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof document !== 'undefined' && typeof navigator !== 'undefined' && safeStore.get('veedu/track') !== 'off';
  } catch {
    return false;
  }
}

const env: Env = {
  send: null,
  now: () => new Date(),
  setTimeout: (fn, ms) => setTimeout(fn, ms),
  clearTimeout: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};
let resolved = false;

function sender(): Sender | null {
  if (!resolved) {
    resolved = true;
    if (!env.send && webPage()) env.send = beacon;
  }
  return env.send;
}

/** Tests: a sender (or null for off) and a clock; clears what is waiting. */
export function setMetricsForTests(o: Partial<Env> & { send: Sender | null }) {
  Object.assign(env, o);
  resolved = true;
  held.clear();
  counts = {};
  phone = null;
  opened = [];
  timer = null;
}

/** Counts that go only if the visit ends without the thing that cancels them (see `hold`). */
const held = new Set<{ name: EventName }>();

/** The page is going away: held counts become real, then everything is sent. */
/** Exported for tests: what happens when the page is hidden or closed. */
export function leaving() {
  try {
    for (const h of held) counts[h.name] = Math.min(MAX, (counts[h.name] ?? 0) + 1);
    held.clear();
  } catch {
    // Dropped.
  }
  flushMetrics();
}

function listen() {
  if (listening || typeof document === 'undefined' || typeof window === 'undefined') return;
  listening = true;
  try {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') leaving();
    });
    window.addEventListener('pagehide', () => leaving());
  } catch {
    // No page events: the timer still sends.
  }
}

/** Sends within `ms`, or sooner when something else is already due sooner. */
function schedule(ms: number) {
  const at = env.now().getTime() + ms;
  if (timer !== null) {
    if (due <= at) return;
    env.clearTimeout(timer);
  }
  due = at;
  timer = env.setTimeout(() => {
    timer = null;
    flushMetrics();
  }, ms);
}

/** One more of `name`. Returns at once; never throws. */
export function track(name: EventName): void {
  try {
    if (!sender()) return;
    listen();
    const n = (counts[name] ?? 0) + 1;
    counts[name] = n;
    if (n >= MAX) return flushMetrics();
    schedule(ENDS.has(name) ? SOON_MS : LATER_MS);
  } catch {
    // Counting never gets in the way.
  }
}

export interface Held {
  /** The visit went on to finish: the count never goes. */
  drop(): void;
  /** The visit ended without finishing (the screen closed): the count goes now. */
  keep(): void;
}

/**
 * A count that goes only if the visit doesn't finish: "a code was refused" is a stop only when that
 * person never started the tree (dashboard-review.md, item 4). It goes on `keep()`, or when the page is
 * hidden or closed; `drop()` takes it back. Never throws.
 */
export function hold(name: EventName): Held {
  const h = { name };
  try {
    if (sender()) {
      listen();
      held.add(h);
    }
  } catch {
    // Dropped.
  }
  return {
    drop: () => {
      held.delete(h);
    },
    keep: () => {
      if (held.delete(h)) track(name);
    },
  };
}

/** Sends what is waiting: one body with the counts and the phone's note; each tree opened in a body of its own. */
export function flushMetrics(): void {
  try {
    if (timer !== null) {
      env.clearTimeout(timer);
      timer = null;
    }
    const send = sender();
    if (!send) return;
    const c = counts;
    const p = phone;
    const trees = opened;
    counts = {};
    phone = null;
    opened = [];
    const bodies: Record<string, unknown>[] = [];
    const first: Record<string, unknown> = {};
    if (Object.keys(c).length) first.c = c;
    if (p) first.phone = p;
    if (Object.keys(first).length) bodies.push(first);
    // Each tree in a call of its own, never with the counts or the phone's note: no record ties a tree to what a visit did.
    for (const key of trees) bodies.push({ opened: key });
    for (const b of bodies) {
      try {
        send(JSON.stringify(b));
      } catch {
        // Dropped.
      }
    }
  } catch {
    // Dropped.
  }
}

// ---------------------------------------------------------------- the weekly notes

/** Monday (UTC) of the week holding `d`, as YYYY-MM-DD. */
export function weekId(d: Date): string {
  const day = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
  return day.toISOString().slice(0, 10);
}
const weekBefore = (w: string) => weekId(new Date(Date.parse(`${w}T00:00:00Z`) - 7 * 86_400_000));

function readJson<T>(k: string): T | null {
  try {
    const v = safeStore.get(k);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}

/**
 * Veedu was opened on this phone: said once a week, with whether it was also here last week. The phone
 * keeps only the last two weeks it said so.
 */
export function phoneActive(): void {
  try {
    if (!sender()) return;
    listen();
    const w = weekId(env.now());
    const weeks = (readJson<string[]>(WEEKS_NOTE) ?? []).filter((x) => typeof x === 'string');
    if (weeks.includes(w)) return;
    phone = { back: weeks.includes(weekBefore(w)) };
    safeStore.set(WEEKS_NOTE, JSON.stringify([...weeks.filter((x) => x === weekBefore(w)), w]));
    schedule(SOON_MS * 5);
  } catch {
    // Dropped.
  }
}

/** A short local tag of a key, so the note on the phone does not hold the key again. */
function tag(key: string): string {
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

/** A tree was opened on this phone: said once a week per tree. */
export function treeOpened(key: string): void {
  try {
    if (!sender() || typeof key !== 'string' || !key) return;
    listen();
    const w = weekId(env.now());
    const note = readJson<{ w: string; t: string[] }>(OPENED_NOTE);
    const seen = note && note.w === w && Array.isArray(note.t) ? note.t : [];
    const t = tag(key);
    if (seen.includes(t)) return;
    safeStore.set(OPENED_NOTE, JSON.stringify({ w, t: [...seen, t].slice(-200) }));
    if (!opened.includes(key)) opened.push(key);
    schedule(SOON_MS * 5);
  } catch {
    // Dropped.
  }
}

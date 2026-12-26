import { applyEdits } from '@/beta/model/edits';
import type { Edit, Id, Snapshot } from '@/beta/model/types';

import { ApiError, isNetworkError, type Api } from './api';

/**
 * One shared tree, kept in step with the server (architecture "Client").
 *
 * - Changes show at once: the view is the server snapshot with the pending
 *   edits replayed on top.
 * - Pending edits are saved on the phone and sent 1 s after the last change,
 *   retried every 10 s on failure, and sent when the phone is back online.
 * - A server snapshot is accepted only when its version is higher than the
 *   one we have (polls can be up to a minute stale).
 * - Polls every 30 s while the page is visible and someone touched it in the
 *   last 5 minutes; refetches on focus.
 */

export interface KeyValue {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface PendingBatch {
  id: string;
  edits: Edit[];
  at: number;
}

export type Phase = 'loading' | 'ready' | 'notFound' | 'error';
export type SyncState = 'idle' | 'saving' | 'failed' | 'offline' | 'readonly';

export interface TreeState {
  key: string;
  phase: Phase;
  view: Snapshot | null;
  sync: SyncState;
  pendingCount: number;
  /** When the oldest unsent change was made, for "Saving…" after 1 second. */
  pendingSince: number | null;
  lastSavedAt: number | null;
  /** When someone else's change last arrived. */
  lastRemoteChangeAt: number | null;
  online: boolean;
  /** People someone else changed while you were editing them. */
  overwritten: Id[];
  overwrittenAt: number | null;
  /** People added in this visit (the NEW tag). */
  newIds: ReadonlySet<Id>;
  flash: { text: string; at: number } | null;
}

export interface StoreOptions {
  api: Api;
  storage: KeyValue;
  now?: () => number;
  /** Timers, injectable for tests. */
  setTimeout?: (fn: () => void, ms: number) => unknown;
  clearTimeout?: (t: unknown) => void;
  debounceMs?: number;
  retryMs?: number;
  pollMs?: number;
  activeWindowMs?: number;
}

export const cacheKey = (key: string) => `veedu/tree/${key}`;
export const LAST_TREE_KEY = 'veedu/lastTree';

interface Cached {
  server: Snapshot | null;
  etag: string | null;
  pending: PendingBatch[];
}

let batchSeq = 0;

export class RemoteTreeStore {
  private server: Snapshot | null = null;
  private etag: string | null = null;
  private pending: PendingBatch[] = [];
  private inflight = false;
  private flushTimer: unknown = null;
  /** After a refused request: send one save at a time until one goes through. */
  private isolate = false;
  private pollTimer: unknown = null;
  private lastActivity: number;
  private listeners = new Set<() => void>();
  private state: TreeState;
  private started = false;
  private cleanup: (() => void)[] = [];
  private readonly opts: Required<Omit<StoreOptions, 'api' | 'storage'>> & Pick<StoreOptions, 'api' | 'storage'>;

  constructor(
    readonly key: string,
    options: StoreOptions,
  ) {
    this.opts = {
      now: () => Date.now(),
      setTimeout: (fn, ms) => globalThis.setTimeout(fn, ms),
      clearTimeout: (t) => globalThis.clearTimeout(t as ReturnType<typeof setTimeout>),
      debounceMs: 1000,
      retryMs: 10000,
      pollMs: 30000,
      activeWindowMs: 5 * 60 * 1000,
      ...options,
    };
    this.lastActivity = this.opts.now();
    this.state = {
      key,
      phase: 'loading',
      view: null,
      sync: 'idle',
      pendingCount: 0,
      pendingSince: null,
      lastSavedAt: null,
      lastRemoteChangeAt: null,
      online: browserOnline(),
      overwritten: [],
      overwrittenAt: null,
      newIds: new Set(),
      flash: null,
    };
  }

  // ---- subscription ----

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getState = () => this.state;

  private set(patch: Partial<TreeState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }

  private recompute(extra: Partial<TreeState> = {}) {
    const view = this.server ? applyEdits(this.server, this.pending.flatMap((b) => b.edits)) : null;
    this.set({
      view,
      pendingCount: this.pending.length,
      pendingSince: this.pending.length ? this.pending[0].at : null,
      ...extra,
    });
  }

  // ---- life cycle ----

  /** Load the phone's copy, then the server's. Safe to call more than once. */
  async start(seed?: Snapshot) {
    if (this.started) return;
    this.started = true;
    if (seed) this.server = seed;
    try {
      const raw = await this.opts.storage.getItem(cacheKey(this.key));
      if (raw) {
        const c = JSON.parse(raw) as Cached;
        if (c.server && (!this.server || c.server.version > this.server.version)) {
          this.server = c.server;
          this.etag = c.etag;
        }
        this.pending = Array.isArray(c.pending) ? c.pending : [];
      }
    } catch {
      // A broken cache is ignored; the server has the tree.
    }
    if (this.server) this.recompute({ phase: 'ready' });
    this.listen();
    await this.refresh(true);
    if (this.pending.length) this.flush();
    this.schedulePoll();
  }

  stop() {
    this.started = false;
    for (const c of this.cleanup) c();
    this.cleanup = [];
    if (this.flushTimer) this.opts.clearTimeout(this.flushTimer);
    if (this.pollTimer) this.opts.clearTimeout(this.pollTimer);
    this.flushTimer = this.pollTimer = null;
  }

  private listen() {
    const w = typeof window !== 'undefined' && typeof window.addEventListener === 'function' ? window : null;
    if (!w) return;
    const touch = () => {
      this.lastActivity = this.opts.now();
    };
    const onFocus = () => {
      touch();
      this.refresh();
    };
    const onVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') onFocus();
    };
    const onOnline = () => {
      this.set({ online: true, sync: this.state.sync === 'offline' ? 'idle' : this.state.sync });
      this.flush();
      this.refresh();
    };
    const onOffline = () => this.set({ online: false });
    const events: [string, () => void][] = [
      ['pointerdown', touch],
      ['keydown', touch],
      ['touchstart', touch],
      ['scroll', touch],
      ['focus', onFocus],
      ['online', onOnline],
      ['offline', onOffline],
    ];
    for (const [e, fn] of events) w.addEventListener(e, fn, { passive: true } as AddEventListenerOptions);
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisible);
    this.cleanup.push(() => {
      for (const [e, fn] of events) w.removeEventListener(e, fn);
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisible);
    });
  }

  private schedulePoll() {
    if (!this.started) return;
    this.pollTimer = this.opts.setTimeout(() => {
      const visible = typeof document === 'undefined' || document.visibilityState !== 'hidden';
      const active = this.opts.now() - this.lastActivity < this.opts.activeWindowMs;
      if (visible && active) this.refresh();
      this.schedulePoll();
    }, this.opts.pollMs);
  }

  /** Mark the page as touched (tests and screens). */
  touch() {
    this.lastActivity = this.opts.now();
  }

  // ---- reading ----

  async refresh(first = false): Promise<void> {
    try {
      const res = await this.opts.api.getTree(this.key, this.server ? this.etag : null);
      if (res.notModified) {
        if (this.state.phase !== 'ready' && this.server) this.recompute({ phase: 'ready' });
        return;
      }
      this.acceptServer(res.snapshot, res.etag, !first);
      if (this.state.phase !== 'ready') this.recompute({ phase: 'ready' });
    } catch (e) {
      if (e instanceof ApiError && e.status === 404 && !this.server) {
        this.set({ phase: 'notFound' });
        return;
      }
      if (!this.server) this.set({ phase: 'error', online: browserOnline() });
      else if (isNetworkError(e)) this.set({ online: browserOnline() });
    }
  }

  /** Take a server snapshot only when it is newer; replay pending edits on top. */
  private acceptServer(snapshot: Snapshot, etag: string | null, fromPoll: boolean) {
    if (this.server && snapshot.version <= this.server.version) return;
    const hadServer = !!this.server;
    this.server = snapshot;
    if (etag !== undefined) this.etag = etag;
    this.persist();
    this.recompute(fromPoll && hadServer ? { lastRemoteChangeAt: this.opts.now() } : {});
  }

  // ---- writing ----

  /** Apply edits now and queue them for the server. */
  apply(edits: Edit[]) {
    if (edits.length === 0) return;
    this.touch();
    this.pending.push({ id: `${this.opts.now()}-${++batchSeq}`, edits, at: this.opts.now() });
    this.persist();
    this.recompute();
    this.scheduleFlush(this.opts.debounceMs);
  }

  private scheduleFlush(ms: number) {
    if (this.flushTimer) this.opts.clearTimeout(this.flushTimer);
    this.flushTimer = this.opts.setTimeout(() => {
      this.flushTimer = null;
      this.flush();
    }, ms);
  }

  /** "Try again" on the status line. */
  retryNow() {
    this.set({ sync: 'saving' });
    this.flush();
  }

  async flush(): Promise<void> {
    if (this.inflight || this.pending.length === 0 || !this.server) return;
    if (this.flushTimer) {
      this.opts.clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.inflight = true;
    const batches = this.isolate ? this.pending.slice(0, 1) : takeBatches(this.pending);
    const edits = batches.flatMap((b) => b.edits);
    this.set({ sync: 'saving' });
    try {
      const res = await this.opts.api.postEdits(this.key, this.server.version, edits);
      const sent = new Set(batches.map((b) => b.id));
      this.pending = this.pending.filter((b) => !sent.has(b.id));
      this.isolate = false;
      // The writer's response is fresh: take it unless a newer one already came in.
      if (!this.server || res.snapshot.version >= this.server.version) {
        this.server = res.snapshot;
        this.etag = null;
      }
      this.persist();
      const overwritten = res.overwritten.length ? { overwritten: res.overwritten, overwrittenAt: this.opts.now() } : {};
      this.recompute({ sync: 'idle', lastSavedAt: this.opts.now(), online: true, ...overwritten });
    } catch (e) {
      if (e instanceof ApiError && e.status === 423) {
        this.recompute({ sync: 'readonly' });
      } else if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429 && batches.length > 1) {
        // One of several saves was refused: send them one at a time to find it, keeping the rest.
        this.isolate = true;
        this.inflight = false;
        this.scheduleFlush(0);
        return;
      } else if (e instanceof ApiError && e.status >= 400 && e.status < 500 && e.status !== 408 && e.status !== 429) {
        // The server will never take this save: drop it rather than block every later change.
        const sent = new Set(batches.map((b) => b.id));
        this.pending = this.pending.filter((b) => !sent.has(b.id));
        this.persist();
        this.recompute({ sync: 'failed' });
        this.inflight = false;
        await this.refresh();
        if (this.pending.length) this.scheduleFlush(0);
        return;
      } else {
        const online = browserOnline();
        this.recompute({ sync: online ? 'failed' : 'offline', online });
        this.scheduleFlush(this.opts.retryMs);
      }
    } finally {
      this.inflight = false;
    }
    if (this.pending.length && this.state.sync === 'idle') this.scheduleFlush(0);
  }

  private persist() {
    const c: Cached = { server: this.server, etag: this.etag, pending: this.pending };
    this.opts.storage.setItem(cacheKey(this.key), JSON.stringify(c)).catch(() => undefined);
  }

  // ---- visit-only UI state ----

  markNew(id: Id) {
    const next = new Set(this.state.newIds);
    next.add(id);
    this.set({ newIds: next });
  }

  showFlash(text: string) {
    this.set({ flash: { text, at: this.opts.now() } });
  }

  clearOverwritten() {
    this.set({ overwritten: [], overwrittenAt: null });
  }
}

function browserOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

/** Server limits per request (architecture, rule 7): 200 edits and 10 removals. */
export const MAX_EDITS_PER_REQUEST = 200;
export const MAX_DELETES_PER_REQUEST = 10;

/** The oldest saves that fit in one request; always at least the first, so one big save still goes. */
export function takeBatches<B extends { edits: Edit[] }>(pending: B[]): B[] {
  const out: B[] = [];
  let edits = 0;
  let deletes = 0;
  for (const b of pending) {
    const d = b.edits.filter((e) => e.op === 'deletePerson' || e.op === 'deleteFamily').length;
    if (out.length && (edits + b.edits.length > MAX_EDITS_PER_REQUEST || deletes + d > MAX_DELETES_PER_REQUEST)) break;
    out.push(b);
    edits += b.edits.length;
    deletes += d;
  }
  return out;
}

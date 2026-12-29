import { track } from '@/beta/metrics';
import { applyEdits } from '@/beta/model/edits';
import { cap, familyLabel, nameInLabel } from '@/beta/model/labels';
import type { Edit, Id, Person, Snapshot } from '@/beta/model/types';

import { ApiError, isNetworkError, type Api } from './api';
import type { PhotoJob, PhotoJobStore } from './photoJobs';

/**
 * One shared tree, kept in step with the server (architecture "Client").
 *
 * - Changes show at once: the view is the server snapshot with the pending
 *   edits replayed on top.
 * - Pending edits are saved on the phone and sent 1 s after the last change,
 *   retried every 10 s on failure, and sent when the phone is back online.
 * - A server snapshot is accepted only when its version is higher than the
 *   one we have (polls can be a couple of minutes stale).
 * - Polls every 60 s while the page is visible and someone touched it in the
 *   last 5 minutes; refetches on focus. Every poll sends the ETag and version
 *   it has, so the server usually answers 304 for one Blob head() (code review C1).
 * - The queue is safe across tabs: every write merges with what the other tab
 *   saved (by batch id) instead of overwriting it (M4).
 * - Only a definite "this edit is bad" (400 from our server, after sending
 *   saves one at a time) drops a save; any other refusal keeps it and retries
 *   with backoff (M2). Edits the server rejected are named on screen (M1).
 * - Photos (photos-architecture.md section 5): one job per person, kept in
 *   IndexedDB until the server says yes. A job is sent only when no edit is
 *   waiting, so a person added offline exists on the server first; an edit
 *   waits for the photo on its way, so "Remove photo" lands after it. While a
 *   job waits, the view shows this phone's own copy of the picture.
 */

export interface KeyValue {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** The kind of change a save is, counted on the server with no names (audit B-req 27). */
export type ChangeKind = 'newPerson' | 'link' | 'undo';

export interface PendingBatch {
  id: string;
  edits: Edit[];
  at: number;
  kind?: ChangeKind;
}

/**
 * A result line with Undo (RULES.md 6.3): no timer. It belongs to one page (`page`, the screen's
 * navigation key) and clears on leaving it, on the next change, or on Undo.
 */
export interface UndoLine {
  text: string;
  /** What a screen reader hears for the button: "Undo linking Jojy as Joy's brother". */
  label: string;
  /** The button's words when not "Undo": the greeting's "I'm not Elsa" (your-families step 1, 5.3). */
  action?: string;
  at: number;
  page: string;
  /** The row to bring into view on landing. */
  reveal?: Id;
  /** The save the line takes back: the line goes if the server refuses that save (code review minor 7). */
  batch?: string;
}

/**
 * Where one save is (code review M1, minor 6):
 * - 'waiting': on this phone and never sent; can be withdrawn.
 * - 'sending': on its way now.
 * - 'unsure': sent at least once with no answer (the reply may have been lost): it may be on the
 *   server, so it is never withdrawn; it is sent again until an answer comes.
 * - 'saved': the server took all of it.
 * - 'refused': the server refused some or all of it.
 */
export type SaveState = 'waiting' | 'sending' | 'unsure' | 'saved' | 'refused';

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
  /** When this phone last made a change: "Saved" shows only on the screen it was made on (code review minor 1). */
  lastAppliedAt: number | null;
  /** When someone else's change last arrived. */
  lastRemoteChangeAt: number | null;
  online: boolean;
  /** People someone else changed while you were editing them. */
  overwritten: Id[];
  overwrittenAt: number | null;
  /** People added in this visit (the NEW tag). */
  flash: { text: string; at: number; kind?: 'ok' | 'warn'; reveal?: Id } | null;
  undo: UndoLine | null;
  /** Photos waiting to upload, and when the oldest was chosen. */
  photoPending: number;
  photoSince: number | null;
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
  /** Where photo jobs wait (IndexedDB in the browser). None: photos wait in memory only. */
  photoJobs?: PhotoJobStore | null;
  /** Object URLs for this phone's own copy of a photo (injectable for tests). */
  objectUrls?: { create(b: Blob): string; revoke(url: string): void };
}

export const cacheKey = (key: string) => `veedu/tree/${key}`;
export const LAST_TREE_KEY = 'veedu/lastTree';

interface Cached {
  server: Snapshot | null;
  etag: string | null;
  pending: PendingBatch[];
}

let batchSeq = 0;
const tabId = Math.random().toString(36).slice(2, 8);

/** The longest wait between retries of a failed save. */
const MAX_RETRY_MS = 5 * 60 * 1000;

export class RemoteTreeStore {
  private server: Snapshot | null = null;
  private etag: string | null = null;
  private pending: PendingBatch[] = [];
  /** The saves of the request on its way (never withdrawn). */
  private sending = new Set<string>();
  /** Saves sent at least once: they may be on the server, so Undo never withdraws them (minor 6). */
  private attempted = new Set<string>();
  /** Saves the server refused, wholly or in part (minor 7). */
  private refused = new Set<string>();
  /** Called when the request on its way has its answer (or fails). */
  private settledWaiters: (() => void)[] = [];
  private undoRun: (() => void) | null = null;
  private inflight = false;
  private refreshing: Promise<void> | null = null;
  private lastRefreshAt = 0;
  /** Failed sends in a row, for the retry backoff. */
  private failures = 0;
  /** Batches this tab sent or dropped: never put back from storage. */
  private done = new Set<string>();
  /** Persist calls run one after another, so a merge never races this tab's own write. */
  private persisting: Promise<void> = Promise.resolve();
  /**
   * Our own saves move a person's server `updatedAt`. Maps `<id>|<before>` to `<after>` so neither
   * the server check nor the form's check calls our own earlier save "someone else" (M8).
   */
  private ownStamps = new Map<string, string>();
  private flushTimer: unknown = null;
  /** After a refused request: send one save at a time until one goes through. */
  private isolate = false;
  private pollTimer: unknown = null;
  private lastActivity: number;
  private listeners = new Set<() => void>();
  private state: TreeState;
  private started = false;
  /** The tree was on this phone before this visit (a copy was kept, or it was started here); null until known. */
  private onPhone: boolean | null = null;
  private cleanup: (() => void)[] = [];
  /** Photo jobs waiting, by person, and this phone's own copy of each photo it chose (by photo id). */
  private jobs = new Map<Id, PhotoJob>();
  private localPhotos = new Map<Id, { id: string; url: string }>();
  private photoInflight = false;
  /** The photo job on its way now. */
  private photoSending: PhotoJob | null = null;
  private photoTimer: unknown = null;
  private photoFailures = 0;
  private readonly opts: Required<Omit<StoreOptions, 'api' | 'storage' | 'photoJobs'>> & Pick<StoreOptions, 'api' | 'storage' | 'photoJobs'>;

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
      pollMs: 60000,
      activeWindowMs: 5 * 60 * 1000,
      objectUrls: {
        create: (b) => (typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(b) : ''),
        revoke: (u) => (u && typeof URL !== 'undefined' && URL.revokeObjectURL ? URL.revokeObjectURL(u) : undefined),
      },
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
      lastAppliedAt: null,
      lastRemoteChangeAt: null,
      online: browserOnline(),
      overwritten: [],
      overwrittenAt: null,
      flash: null,
      undo: null,
      photoPending: 0,
      photoSince: null,
    };
  }

  // ---- subscription ----

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  getState = () => this.state;

  /** True when the tree was on this phone before this visit (your-families step 1, routing rules 4 and 5). */
  wasOnPhone(): boolean {
    return this.onPhone ?? false;
  }

  private set(patch: Partial<TreeState>) {
    this.state = { ...this.state, ...patch };
    for (const l of this.listeners) l();
  }

  private recompute(extra: Partial<TreeState> = {}) {
    const view = this.server ? this.withLocalPhotos(replay(this.server, this.pending)) : null;
    let photoSince: number | null = null;
    for (const j of this.jobs.values()) photoSince = photoSince === null ? j.at : Math.min(photoSince, j.at);
    this.set({
      view,
      pendingCount: this.pending.length,
      pendingSince: this.pending.length ? this.pending[0].at : null,
      photoPending: this.jobs.size,
      photoSince,
      ...extra,
    });
  }

  /**
   * A waiting photo shows from this phone's own copy; so does a photo this phone uploaded, for as long
   * as the person still has it (no download for the one who chose it).
   */
  private withLocalPhotos(view: Snapshot): Snapshot {
    if (!this.jobs.size && !this.localPhotos.size) return view;
    let changed = false;
    const people = view.people.map((p) => {
      const job = this.jobs.get(p.id);
      const local = this.localPhotos.get(p.id);
      if (job && local?.id === job.id) {
        changed = true;
        return { ...p, photo: { id: job.id, hash: job.hash, w: job.w, local: local.url } };
      }
      if (!job && local && p.photo?.id === local.id) {
        changed = true;
        return { ...p, photo: { ...p.photo, local: local.url } };
      }
      return p;
    });
    return changed ? { ...view, people } : view;
  }

  // ---- life cycle ----

  /** Load the phone's copy, then the server's. Safe to call more than once. */
  async start(seed?: Snapshot) {
    if (this.started) return;
    this.started = true;
    if (seed) this.server = seed;
    try {
      const raw = await this.opts.storage.getItem(cacheKey(this.key));
      this.onPhone = !!raw || !!seed;
      if (raw) {
        const c = JSON.parse(raw) as Cached;
        if (c.server && (!this.server || c.server.version > this.server.version)) {
          this.server = c.server;
          this.etag = c.etag;
        }
        // Saves another tab left unsent are taken over too (sending one twice is harmless: ids are fixed).
        this.pending = Array.isArray(c.pending) ? c.pending : [];
      }
    } catch {
      // A broken cache is ignored; the server has the tree.
      this.onPhone ??= !!seed;
    }
    await this.loadPhotoJobs();
    // Changes left unsent before a reload belong to the screen that opens now: its "Saved" is theirs.
    if (this.pending.length) this.set({ lastAppliedAt: this.opts.now() });
    if (this.server) this.recompute({ phase: 'ready', ...(this.server.readOnly ? { sync: 'readonly' as const } : {}) });
    this.listen();
    await this.refresh(true);
    if (this.pending.length) this.flush();
    else this.flushPhotos();
    this.schedulePoll();
  }

  stop() {
    this.started = false;
    for (const c of this.cleanup) c();
    this.cleanup = [];
    if (this.flushTimer) this.opts.clearTimeout(this.flushTimer);
    if (this.pollTimer) this.opts.clearTimeout(this.pollTimer);
    if (this.photoTimer) this.opts.clearTimeout(this.photoTimer);
    this.flushTimer = this.pollTimer = this.photoTimer = null;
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

  /** One request at a time; a focus and a visibility change together send one GET. */
  refresh(first = false): Promise<void> {
    if (this.refreshing) return this.refreshing;
    if (!first && this.opts.now() - this.lastRefreshAt < 2000) return Promise.resolve();
    this.refreshing = this.doRefresh(first).finally(() => {
      this.refreshing = null;
      this.lastRefreshAt = this.opts.now();
    });
    return this.refreshing;
  }

  private async doRefresh(first: boolean): Promise<void> {
    try {
      const res = await this.opts.api.getTree(this.key, this.server ? this.etag : null, this.server?.version ?? null);
      if (res.notModified) {
        if (this.state.phase !== 'ready' && this.server) this.recompute({ phase: 'ready' });
        return;
      }
      this.acceptServer(res.snapshot, res.etag, !first);
      if (this.state.phase !== 'ready') this.recompute({ phase: 'ready' });
    } catch (e) {
      if (e instanceof ApiError && e.status === 404 && e.code === 'not-found' && !this.server) {
        this.set({ phase: 'notFound' });
        return;
      }
      if (!this.server) this.set({ phase: 'error', online: browserOnline() });
      else if (isNetworkError(e)) this.set({ online: browserOnline() });
    }
  }

  /** Take a server snapshot only when it is newer; replay pending edits on top. Always keep its ETag. */
  private acceptServer(snapshot: Snapshot, etag: string | null, fromPoll: boolean) {
    if (this.server && snapshot.version <= this.server.version) {
      // Same version (the seed after create, or our own save): keep the ETag so polls are conditional.
      if (snapshot.version === this.server.version && etag && etag !== this.etag) {
        this.etag = etag;
        this.persist();
      }
      return;
    }
    const hadServer = !!this.server;
    this.server = snapshot;
    this.etag = etag ?? null;
    this.persist();
    const readonly = snapshot.readOnly ? { sync: 'readonly' as const } : this.state.sync === 'readonly' ? { sync: 'idle' as const } : {};
    this.recompute({ ...(fromPoll && hadServer ? { lastRemoteChangeAt: this.opts.now() } : {}), ...readonly });
  }

  /** A person as the server last sent them (no unsent changes on top). */
  serverPerson(id: Id): Person | undefined {
    return this.server?.people.find((p) => p.id === id);
  }

  /** Follows `updatedAt` through this phone's own saves: the stamp the server now has if only we changed it. */
  ownStamp(id: Id, stamp: string): string {
    let s = stamp;
    for (let i = 0; i < 50; i++) {
      const next = this.ownStamps.get(`${id}|${s}`);
      if (!next) break;
      s = next;
    }
    return s;
  }

  // ---- writing ----

  /**
   * Apply edits now and queue them for the server. Returns the save's id (for Undo), or null when
   * there was nothing to save. Any change ends the Undo line of the change before it.
   */
  apply(edits: Edit[], kind?: ChangeKind): string | null {
    this.dropUndo();
    if (edits.length === 0) return null;
    this.touch();
    const id = `${this.opts.now()}-${++batchSeq}`;
    this.pending.push(kind ? { id, edits, at: this.opts.now(), kind } : { id, edits, at: this.opts.now() });
    this.persist();
    this.recompute({ undo: null, lastAppliedAt: this.opts.now() });
    this.scheduleFlush(this.opts.debounceMs);
    return id;
  }

  /**
   * Take back a save that has not left this phone yet (offline Undo): true when it was still
   * waiting and not being sent; the view goes back at once and nothing reaches the server.
   */
  withdraw(id: string): boolean {
    if (this.saveState(id) !== 'waiting') return false;
    this.pending = this.pending.filter((b) => b.id !== id);
    this.done.add(id);
    this.persist();
    this.recompute();
    return true;
  }

  /** Where one save is (see SaveState). */
  saveState(id: string): SaveState {
    if (this.sending.has(id)) return 'sending';
    if (this.refused.has(id)) return 'refused';
    if (this.pending.some((b) => b.id === id)) return this.attempted.has(id) ? 'unsure' : 'waiting';
    return 'saved';
  }

  /** Resolves once this save is no longer on its way (answered, or failed and kept to send again). */
  async whenSent(id: string): Promise<SaveState> {
    while (this.sending.has(id)) await new Promise<void>((r) => this.settledWaiters.push(r));
    return this.saveState(id);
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
    // The photo on its way finishes first (it calls flush() after), so an edit made after choosing
    // the photo, such as "Remove photo", reaches the server after it.
    if (this.photoInflight || this.inflight || !this.server) return;
    if (this.pending.length === 0) return void this.flushPhotos();
    if (this.flushTimer) {
      this.opts.clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
    this.inflight = true;
    const batches = this.isolate ? this.pending.slice(0, 1) : takeBatches(this.pending);
    for (const b of batches) {
      this.sending.add(b.id);
      this.attempted.add(b.id);
    }
    // A save made after an earlier save of ours to the same person checks against that save's stamp.
    const edits = batches.flatMap((b) => b.edits).map((e) => (e.op === 'putPerson' && e.baseUpdatedAt ? { ...e, baseUpdatedAt: this.ownStamp(e.person.id, e.baseUpdatedAt) } : e));
    this.set({ sync: 'saving' });
    try {
      const before = this.server;
      const res = await this.opts.api.postEdits(this.key, this.server.version, edits, countsOf(batches));
      const sent = new Set(batches.map((b) => b.id));
      for (const id of sent) this.done.add(id);
      this.pending = this.pending.filter((b) => !sent.has(b.id));
      this.isolate = false;
      this.failures = 0;
      // Only our save happened in between: the stamps it moved are ours, not someone else's.
      if (before && res.snapshot.version === before.version + 1) {
        const old = new Map(before.people.map((p) => [p.id, p.updatedAt]));
        for (const p of res.snapshot.people) {
          const was = old.get(p.id);
          if (was && was !== p.updatedAt) this.ownStamps.set(`${p.id}|${was}`, p.updatedAt);
        }
      }
      // The writer's response is fresh: take it unless a newer one already came in.
      if (!this.server || res.snapshot.version >= this.server.version) {
        this.server = res.snapshot;
        this.etag = res.etag ?? this.etag;
      }
      this.persist();
      const overwritten = res.overwritten.length ? { overwritten: res.overwritten, overwrittenAt: this.opts.now() } : {};
      const note = res.rejected.length ? rejectedMessage(edits, res.rejected, before, res.snapshot) : null;
      const flash = note ? { flash: { text: note, at: this.opts.now(), kind: 'warn' as const } } : {};
      // Which saves had an edit refused: a refused link loses its Undo line (minor 7).
      const refusedNow = new Set(refusedBatches(batches, res.rejected));
      for (const id of refusedNow) this.refused.add(id);
      countSaves(batches, refusedNow);
      const undoGone = this.state.undo?.batch && this.refused.has(this.state.undo.batch) ? { undo: null } : {};
      if ('undo' in undoGone) this.undoRun = null;
      this.recompute({ sync: 'idle', lastSavedAt: note ? this.state.lastSavedAt : this.opts.now(), online: true, ...overwritten, ...flash, ...undoGone });
      if (note) {
        this.inflight = false;
        this.lastRefreshAt = 0;
        await this.refresh();
      }
    } catch (e) {
      const api = e instanceof ApiError ? e : null;
      if (api && api.status === 423) {
        if (this.state.sync !== 'readonly') track('save_failed');
        this.recompute({ sync: 'readonly' });
      } else if (api && isBadEdit(api) && batches.length > 1) {
        // One of several saves was refused: send them one at a time to find it, keeping the rest.
        this.isolate = true;
        this.inflight = false;
        this.scheduleFlush(0);
        return;
      } else if (api && isBadEdit(api)) {
        // Our server says this one save can never be taken: drop it alone, and say so.
        const sent = new Set(batches.map((b) => b.id));
        for (const id of sent) {
          this.done.add(id);
          this.refused.add(id);
        }
        countSaves(batches, sent);
        this.pending = this.pending.filter((b) => !sent.has(b.id));
        this.isolate = false;
        this.persist();
        const undoGone = this.state.undo?.batch && sent.has(this.state.undo.batch);
        if (undoGone) this.undoRun = null;
        this.recompute({ sync: 'idle', flash: { text: "Couldn't save one change. It was not accepted, so it was left out.", at: this.opts.now(), kind: 'warn' }, ...(undoGone ? { undo: null } : {}) });
        this.inflight = false;
        this.lastRefreshAt = 0;
        await this.refresh();
        if (this.pending.length) this.scheduleFlush(0);
        return;
      } else {
        // Offline, 5xx, or a refusal that is not about the edit (401/403/404 from the platform, 429):
        // keep every save and try again later, waiting longer each time.
        const online = browserOnline();
        this.failures++;
        // Still failing after 5 tries while online: counted once for the run of failures (it keeps trying).
        if (online && this.failures === 5) track('save_failed');
        this.recompute({ sync: online ? 'failed' : 'offline', online });
        this.scheduleFlush(Math.min(this.opts.retryMs * 2 ** Math.min(this.failures - 1, 5), MAX_RETRY_MS));
      }
    } finally {
      this.inflight = false;
      this.sending.clear();
      for (const w of this.settledWaiters.splice(0)) w();
    }
    if (this.pending.length && this.state.sync === 'idle') this.scheduleFlush(0);
    else if (!this.pending.length) this.flushPhotos();
  }

  // ---- photos ----

  private async loadPhotoJobs() {
    if (!this.opts.photoJobs) return;
    try {
      for (const job of await this.opts.photoJobs.list(this.key)) {
        if (this.jobs.has(job.person)) continue;
        this.jobs.set(job.person, job);
        this.localPhotos.set(job.person, { id: job.id, url: this.opts.objectUrls.create(job.photo) });
      }
    } catch {
      // No IndexedDB (private mode): jobs wait in memory only.
    }
  }

  /**
   * A new photo for `person`: shown at once from this phone's copy, kept until the server says yes.
   * A newer photo replaces a job still waiting.
   */
  async addPhoto(person: Id, photo: Omit<PhotoJob, 'treeKey' | 'person' | 'at'>): Promise<void> {
    this.dropUndo();
    this.touch();
    const now = this.opts.now();
    const job: PhotoJob = { treeKey: this.key, person, ...photo, at: now };
    this.forgetLocal(person);
    this.jobs.set(person, job);
    this.localPhotos.set(person, { id: job.id, url: this.opts.objectUrls.create(job.photo) });
    this.recompute({ lastAppliedAt: now });
    await this.opts.photoJobs?.put(job).catch(() => undefined);
    this.flushPhotos();
  }

  /**
   * "Remove photo": cancels a job still waiting, and clears the photo on the server when the person
   * has one there (an ordinary edit, `photo: null`). Returns the save's id, or null when nothing had
   * to reach the server.
   */
  removePhoto(person: Id): string | null {
    const job = this.jobs.get(person);
    if (job) {
      this.jobs.delete(person);
      this.opts.photoJobs?.remove(this.key, person, job.id).catch(() => undefined);
    }
    this.forgetLocal(person);
    const onServer = this.server ? replay(this.server, this.pending).people.find((p) => p.id === person)?.photo : null;
    // A photo on its way may land after this: the edit waits for it (flush), so it is cleared all the same.
    if (onServer || (job && this.photoSending === job)) return this.apply([{ op: 'putPerson', person: { id: person, photo: null } }]);
    this.recompute({ lastAppliedAt: this.opts.now() });
    return null;
  }

  /** True while the person's photo waits to upload (the heading's ring spins). */
  photoWaiting(person: Id): boolean {
    return this.jobs.has(person);
  }

  private forgetLocal(person: Id) {
    const local = this.localPhotos.get(person);
    if (local) {
      this.opts.objectUrls.revoke(local.url);
      this.localPhotos.delete(person);
    }
  }

  private schedulePhotos(ms: number) {
    if (this.photoTimer) this.opts.clearTimeout(this.photoTimer);
    this.photoTimer = this.opts.setTimeout(() => {
      this.photoTimer = null;
      this.flushPhotos();
    }, ms);
  }

  /** Send the oldest photo job, only when no edit is waiting or on its way. */
  async flushPhotos(): Promise<void> {
    const post = this.opts.api.postPhoto;
    if (this.photoInflight || this.inflight || this.pending.length || !this.server || !this.jobs.size || !post) return;
    if (this.photoTimer) {
      this.opts.clearTimeout(this.photoTimer);
      this.photoTimer = null;
    }
    const job = [...this.jobs.values()].sort((a, b) => a.at - b.at)[0];
    // The line names whose photo: it may show on another screen by then (photos UX audit 7).
    const who = nameInLabel((this.state.view ?? this.server).people.find((x) => x.id === job.person));
    this.photoInflight = true;
    this.photoSending = job;
    const drop = (patch: Partial<TreeState>) => {
      track('save_failed');
      if (this.jobs.get(job.person)?.id === job.id) this.jobs.delete(job.person);
      if (this.localPhotos.get(job.person)?.id === job.id) this.forgetLocal(job.person);
      this.opts.photoJobs?.remove(this.key, job.person, job.id).catch(() => undefined);
      this.recompute(patch);
    };
    try {
      const res = await post.call(this.opts.api, this.key, { person: job.person, id: job.id, hash: job.hash, w: job.w, photo: job.photo, thumb: job.thumb });
      if (this.jobs.get(job.person)?.id === job.id) this.jobs.delete(job.person);
      this.opts.photoJobs?.remove(this.key, job.person, job.id).catch(() => undefined);
      this.photoFailures = 0;
      if (!this.server || res.snapshot.version >= this.server.version) {
        this.server = res.snapshot;
        this.etag = res.etag ?? this.etag;
      }
      this.persist();
      const now = this.opts.now();
      this.recompute({ sync: 'idle', online: true, lastSavedAt: now, flash: { text: `Saved ${who}'s photo.`, at: now, kind: 'ok' } });
    } catch (e) {
      const api = e instanceof ApiError ? e : null;
      const now = this.opts.now();
      const warn = (text: string) => ({ flash: { text, at: now, kind: 'warn' as const } });
      const whose = `${cap(who)}'s photo`;
      // What happened to the photo comes first (photos UX audit 9). These drop the photo: sending it again would not help.
      if (api && (api.status === 413 || api.status === 415 || (api.status === 400 && api.code === 'bad-request'))) drop(warn(`${whose} couldn't be saved. Try another one.`));
      else if (api && api.status === 409 && api.code === 'person-removed') drop(warn(`${cap(who)} was removed, so the photo was not saved.`));
      else if (api && api.status === 423) drop({ sync: 'readonly' });
      else if (api && api.status === 429 && api.code === 'photo-limit') drop(warn(`${whose} was not saved. This month's photo limit is reached.`));
      else if (api && api.status === 429 && api.code === 'photo-total-limit') drop(warn(`${whose} was not saved. This family tree can't hold more photos.`));
      else if (api && api.status === 503 && api.code === 'photos-off') drop(warn(`${whose} was not saved. Photos can't be added right now.`));
      else {
        // Offline, busy, or a platform page: keep the photo and try again later, waiting longer each time.
        const online = browserOnline();
        this.photoFailures++;
        this.recompute({ sync: online ? 'failed' : 'offline', online });
        this.schedulePhotos(Math.min(this.opts.retryMs * 2 ** Math.min(this.photoFailures - 1, 5), MAX_RETRY_MS));
      }
    } finally {
      this.photoInflight = false;
      this.photoSending = null;
    }
    if (this.pending.length) this.flush();
    else if (this.jobs.size && this.photoFailures === 0) this.flushPhotos();
  }

  /**
   * Save the snapshot and this tab's queue, merged with what is stored now: saves another tab
   * queued are kept (by batch id), so two tabs never overwrite each other's offline changes (M4).
   */
  private persist() {
    const k = cacheKey(this.key);
    this.persisting = this.persisting
      .then(async () => {
        let stored: Cached | null = null;
        try {
          const raw = await this.opts.storage.getItem(k);
          stored = raw ? (JSON.parse(raw) as Cached) : null;
        } catch {
          stored = null;
        }
        const mine = new Set(this.pending.map((b) => b.id));
        const theirs = (Array.isArray(stored?.pending) ? stored!.pending : []).filter((b) => b && !mine.has(b.id) && !this.done.has(b.id));
        const pending = [...this.pending, ...theirs].sort((a, b) => a.at - b.at);
        const newer = stored?.server && (!this.server || stored.server.version > this.server.version);
        const c: Cached = newer ? { server: stored!.server, etag: stored!.etag, pending } : { server: this.server, etag: this.etag, pending };
        await this.opts.storage.setItem(k, JSON.stringify(c));
      })
      .catch(() => undefined);
  }

  /** Resolves when the last persist has been written (tests). */
  settled(): Promise<void> {
    return this.persisting;
  }

  // ---- visit-only UI state ----

  showFlash(text: string, kind: 'ok' | 'warn' = 'ok', opts: { reveal?: Id } = {}) {
    this.set({ flash: { text, at: this.opts.now(), kind, ...(opts.reveal ? { reveal: opts.reveal } : {}) } });
  }

  clearFlash() {
    if (this.state.flash) this.set({ flash: null });
  }

  /** Show a result line with Undo on the page `page`; `run` takes the change back. */
  showUndo(line: Omit<UndoLine, 'at'>, run: () => void) {
    this.undoRun = run;
    this.set({ undo: { ...line, at: this.opts.now() }, flash: null });
  }

  /** The Undo button. */
  runUndo() {
    const run = this.undoRun;
    this.dropUndo();
    run?.();
  }

  /** A page opened after the change takes its Undo line (merge-person: landing on the kept person). */
  claimUndo(claim: string, page: string) {
    if (this.state.undo?.page === claim) this.set({ undo: { ...this.state.undo, page } });
  }

  /** Leaving the page clears its Undo line (only that page's). */
  clearUndo(page?: string) {
    if (!this.state.undo || (page && this.state.undo.page !== page)) return;
    this.dropUndo();
  }

  private dropUndo() {
    this.undoRun = null;
    if (this.state.undo) this.set({ undo: null });
  }

  clearOverwritten() {
    this.set({ overwritten: [], overwrittenAt: null });
  }
}

/**
 * The pending saves on top of the server snapshot, grouped as flush() will send them (takeBatches),
 * so the view shows each request as the server's merge will apply it (rule 7 counts removals per
 * request; rule 9 looks across one request).
 */
function replay(server: Snapshot, pending: PendingBatch[]): Snapshot {
  let view = server;
  for (let rest = pending; rest.length; ) {
    const group = takeBatches(rest);
    view = applyEdits(view, group.flatMap((b) => b.edits));
    rest = rest.slice(group.length);
  }
  return view;
}

/** A 400 from our own server about the edits themselves (not a platform page, which has no code). */
function isBadEdit(e: ApiError): boolean {
  return (e.status === 400 && (e.code === 'bad-request' || e.code === 'bad-json')) || (e.status === 413 && e.code === 'too-large');
}

/**
 * A calm, specific line for edits the server rejected (M1), for example
 * "Couldn't save the change to Joy: someone removed them." Names come from the
 * snapshot before the save (the person may be gone after it).
 */
export function rejectedMessage(edits: Edit[], rejected: { index: number; reason: string }[], before: Snapshot | null, after?: Snapshot | null): string {
  const nameOf = (id: Id | null | undefined): string | null => {
    if (!id) return null;
    const p = before?.people.find((x) => x.id === id) ?? after?.people.find((x) => x.id === id);
    if (p?.calledName) return p.calledName;
    for (const e of edits) if (e.op === 'putPerson' && e.person.id === id && e.person.calledName) return e.person.calledName;
    return null;
  };
  const gone = (id: Id) => !!after && !after.people.some((p) => p.id === id);
  const more = rejected.length > 1 ? ` (and ${rejected.length - 1} more)` : '';
  const r = rejected[0];
  const e = edits[r.index];
  /**
   * Another phone named or linked the father or mother first (server rule 9, mergePlaceholder): the
   * real one stays. Plain words for what happened (code review C1): "Someone else added Joy's father
   * first. Nothing was changed." A new person made in the same save is kept, just not linked.
   */
  const someoneFirst = (child: Id | null | undefined, slot: 'fatherId' | 'motherId', into: Id | null | undefined) => {
    const who = nameOf(child);
    const word = slot === 'fatherId' ? 'father' : 'mother';
    const madeNow = !!into && !before?.people.some((p) => p.id === into) && edits.some((x) => x.op === 'putPerson' && x.person.id === into);
    const tail = madeNow ? `${nameOf(into) ?? 'The new person'} was added to the tree but not linked to ${who ?? 'them'}.` : 'Nothing was changed.';
    return `Someone else added ${who ? `${who}'s` : 'their'} ${word} first. ${tail}${more}`;
  };
  if (e?.op === 'mergePlaceholder') {
    // Whose page it was done from; else the first child the placeholder had.
    const child = e.child ?? before?.people.find((p) => p[e.slot] === e.from)?.id;
    if (/named meanwhile/.test(r.reason)) return someoneFirst(child, e.slot, e.into);
    const target = nameOf(e.into);
    if (/removed|no such person/.test(r.reason)) return `Couldn't link ${nameOf(child) ?? 'them'} to ${target ?? 'that person'}: someone removed ${target ?? 'them'}.${more}`;
    if (/loop/.test(r.reason)) return `Couldn't link ${nameOf(child) ?? 'them'} to ${target ?? 'that person'}: it would make someone their own ancestor.${more}`;
    return `Couldn't link ${nameOf(child) ?? 'them'} to ${target ?? 'that person'}.${more}`;
  }
  // Two copies made one (merge-person): refused on the server when the family changed meanwhile.
  if (e?.op === 'mergePerson') return `Couldn't make ${nameOf(e.keep) ?? 'them'} and ${nameOf(e.copy) ?? 'that person'} one person. Nothing was changed.${more}`;
  if (e?.op === 'putPerson') {
    const who = nameOf(e.person.id);
    if (/removed from the tree/.test(r.reason)) return `Couldn't save the change to ${who ?? 'this person'}: someone removed them.${more}`;
    const field = r.reason.match(/^(fatherId|motherId): no such person/)?.[1] as 'fatherId' | 'motherId' | undefined;
    if (field) {
      const target = nameOf(e.person[field] as Id | undefined);
      return `Couldn't link ${who ?? 'this person'} to ${target ?? 'their parent'}: someone removed ${target ?? 'that person'}.${more}`;
    }
    const kept = r.reason.match(/^(fatherId|motherId): would replace a real father or mother/)?.[1] as 'fatherId' | 'motherId' | undefined;
    if (kept) return someoneFirst(e.person.id, kept, e.person[kept] as Id | undefined);
    if (/^familyId: no such family/.test(r.reason)) return `Couldn't put ${who ?? 'this person'} in that family: someone removed the family.${more}`;
    if (/^joinedFamilyId: no such family/.test(r.reason)) {
      // The person was saved; only the family page they were added to is gone (code review 4).
      const fam = before?.families.find((f) => f.id === e.person.joinedFamilyId)?.name;
      return `Saved ${who ?? 'this person'}, but someone removed ${fam ? `the ${familyLabel(fam)}` : 'that family'}, so ${who ?? 'they'} ${who ? 'is' : 'are'} not shown there.${more}`;
    }
    if (/loop/.test(r.reason)) return `Couldn't save the change to ${who ?? 'this person'}: it would make someone their own ancestor.${more}`;
    return `Couldn't save the change to ${who ?? 'this person'}.${more}`;
  }
  if (e?.op === 'linkSpouse') {
    const [a, b] = gone(e.spouseId) && !gone(e.id) ? [e.id, e.spouseId] : [e.spouseId, e.id];
    if (/removed|no such person/.test(r.reason)) return `Couldn't link ${nameOf(a) ?? 'them'} to ${nameOf(b) ?? 'that person'}: someone removed ${nameOf(b) ?? 'them'}.${more}`;
    return `Couldn't link ${nameOf(e.id) ?? 'them'} and ${nameOf(e.spouseId) ?? 'that person'} as husband and wife.${more}`;
  }
  // A removed link that another phone changed first (remove-link): the place holds someone else now,
  // or the "Name not added" parent was named. Nothing was changed for that person.
  if (e?.op === 'unsetParent') return `Couldn't remove. ${nameOf(e.id) ? `${nameOf(e.id)}'s` : 'Their'} ${e.slot === 'fatherId' ? 'father' : 'mother'} was changed.${more}`;
  if (e?.op === 'deleteFamily') return `Couldn't remove the family: it still has people in it.${more}`;
  // An Undo the server refused because the family changed meanwhile (rule 13, code review M1).
  if (e?.op === 'undo') return `Couldn't undo. ${nameOf(e.who) ? `${nameOf(e.who)}'s` : 'The'} family was changed.${more}`;
  return `Couldn't save a change.${more}`;
}

function browserOnline(): boolean {
  return typeof navigator === 'undefined' || navigator.onLine !== false;
}

/**
 * Usage counts for saves the server answered (success-metrics.md, flows 8 and 13): a new person saved
 * or refused; any refused save. Only names of events, never what was saved.
 */
function countSaves(batches: PendingBatch[], refused: Set<string>) {
  for (const b of batches) {
    if (refused.has(b.id)) {
      track('save_failed');
      if (b.kind === 'newPerson') track('add_failed');
    } else if (b.kind === 'newPerson') track('add_saved');
  }
}

/** The kinds of change in a request, for the server's counts; null when none are marked. */
export function countsOf(batches: PendingBatch[]): Record<ChangeKind, number> | null {
  const c: Record<ChangeKind, number> = { newPerson: 0, link: 0, undo: 0 };
  for (const b of batches) if (b.kind) c[b.kind]++;
  return c.newPerson + c.link + c.undo ? c : null;
}

/** The saves a request held that had an edit refused (`rejected` indexes the request's edits, in order). */
export function refusedBatches(batches: PendingBatch[], rejected: { index: number }[]): string[] {
  const out: string[] = [];
  let start = 0;
  for (const b of batches) {
    const end = start + b.edits.length;
    if (rejected.some((r) => r.index >= start && r.index < end)) out.push(b.id);
    start = end;
  }
  return out;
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
    // What the server counts as a removal (rule 7): a merge removes the "Name not added" parent.
    // An Undo's inner edits count too (rule 13).
    const flat = b.edits.flatMap((e) => (e.op === 'undo' ? e.edits : [e]));
    const d = flat.filter((e) => e.op === 'deletePerson' || e.op === 'deleteFamily' || e.op === 'mergePlaceholder' || e.op === 'deletePlaceholder' || e.op === 'mergePerson').length;
    if (out.length && (edits + flat.length > MAX_EDITS_PER_REQUEST || deletes + d > MAX_DELETES_PER_REQUEST)) break;
    out.push(b);
    edits += flat.length;
    deletes += d;
  }
  return out;
}

import type { TreeState } from '@/remote/RemoteTreeStore';

/** Status lines expire (QA walkthrough issues 3 and 4). */
export const FLASH_MS = 10000;
export const WARN_MS = 20000;
export const SAVED_MS = 10000;
export const FRESH_MS = 10000;
/** A line made just before navigating (the save, then back) still shows on the screen we land on. */
export const CARRY_MS = 2500;

export interface StatusInput {
  now: number;
  /** When this screen last came into view. */
  since: number;
  /** This screen's navigation key: the Undo line shows only on its page. */
  page: string;
  /**
   * The find screen (UX audit M2, code review minor 1): warnings only (offline, read only,
   * "Couldn't save", a warning made on this screen). Never "Saved", "Saving…", "Updated just now."
   * or a result line carried from the page before: they read as if the choice were already made.
   */
  warningsOnly?: boolean;
  /**
   * A form (Add or Edit): only lines made since it opened. A result carried from the page before
   * ("Saved Joy's details." on a reopened Edit form) reads as if this form were already saved (QA,
   * 28 Dec 2026). Warnings still show.
   */
  fresh?: boolean;
}

export interface StatusView {
  text: string | null;
  kind: 'ok' | 'muted' | 'warn';
  retry: boolean;
  undo: TreeState['undo'];
  /** A result made while a warning shows, drawn above the warning. */
  resultAbove: string | null;
  /** Something on the line will change with time: re-render while true. */
  ticking: boolean;
}

/**
 * S7, one line under the top bar: what it says, worked out from the store's state (pure, so it is
 * tested without a screen). "Saved" is for a change made on this screen, or just before landing on
 * it (`lastAppliedAt`), once the server has it: never for a save that finished on another page.
 */
export function statusOf(state: TreeState, { now, since, page, warningsOnly = false, fresh = false }: StatusInput): StatusView {
  const undo = !warningsOnly && state.undo && state.undo.page === page ? state.undo : null;
  const photos = (state.photoPending ?? 0) > 0;
  const pending = state.pendingCount > 0 || photos;
  const since0 = [state.pendingSince, photos ? state.photoSince : null].filter((x): x is number => x != null);
  const pendingSince = since0.length ? Math.min(...since0) : null;
  const flash = state.flash;
  const warnFlash = flash?.kind === 'warn';
  const madeHere = (at: number) => at >= since - (warningsOnly || fresh ? 0 : CARRY_MS);
  // A line belongs to the screen it was made on (or landed on right after); leaving clears it.
  const flashOn = !!flash && now - flash.at < (warnFlash ? WARN_MS : FLASH_MS) && (warningsOnly ? warnFlash && madeHere(flash.at) : warnFlash || madeHere(flash.at));
  const freshOn = !warningsOnly && !!state.lastRemoteChangeAt && now - state.lastRemoteChangeAt < FRESH_MS;
  const appliedHere = state.lastAppliedAt != null && madeHere(state.lastAppliedAt);
  const savedOn = !warningsOnly && appliedHere && !!state.lastSavedAt && state.lastSavedAt >= state.lastAppliedAt! && now - state.lastSavedAt < SAVED_MS && !pending;
  const ticking = pending || flashOn || freshOn || savedOn;

  let kind: StatusView['kind'] = 'muted';
  let text: string | null = null;
  let retry = false;
  if (!state.online || state.sync === 'offline') {
    // A photo waiting says so (photos-architecture.md section 5).
    text = photos
      ? state.pendingCount > 0
        ? "You're offline. Your changes and the photo will be sent when you're back online."
        : "You're offline. The photo will upload when you're back online."
      : "You're offline. Your changes will be sent when you're back online.";
    kind = 'warn';
  } else if (state.sync === 'readonly') {
    text = "This family tree can't be changed right now. You can still look around.";
    kind = 'warn';
  } else if (state.sync === 'failed' && pending) {
    text = photos && state.pendingCount === 0 ? "Couldn't save the photo. We'll try again." : "Couldn't save. We'll try again.";
    kind = 'warn';
    retry = true;
  } else if (!warningsOnly && pending && pendingSince != null && now - pendingSince >= 1000) {
    text = 'Saving…';
  } else if (flashOn && warnFlash) {
    text = flash!.text;
    kind = 'warn';
  } else if (freshOn && (!state.lastSavedAt || state.lastRemoteChangeAt! > state.lastSavedAt) && (!flash || state.lastRemoteChangeAt! > flash.at)) {
    text = 'Updated just now.';
  } else if (flashOn) {
    text = flash!.text;
    kind = 'ok';
  } else if (savedOn) {
    text = 'Saved';
    kind = 'ok';
  } else if (freshOn) {
    text = 'Updated just now.';
  }

  // With Undo, only a warning still shows, under the result line; "Saving…" and the like wait.
  if (undo && kind !== 'warn') text = null;
  // A result ("Undone. …", "Added …") made while a warning shows sits above the warning, as the
  // Undo line does, instead of being hidden by it.
  const resultAbove = !warningsOnly && !undo && kind === 'warn' && flashOn && !warnFlash && flash!.text !== text ? flash!.text : null;
  return { text, kind, retry, undo, resultAbove, ticking };
}

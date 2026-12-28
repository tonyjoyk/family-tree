import { describe, expect, it } from 'vitest';

import type { TreeState } from '@/remote/RemoteTreeStore';

import { statusOf } from '../status';

/** The status line (S7). Code review minor 1 and UX audit M2: no stale "Saved", and the find screen shows warnings only. */

const base: TreeState = {
  key: 'k',
  phase: 'ready',
  view: null,
  sync: 'idle',
  pendingCount: 0,
  pendingSince: null,
  lastSavedAt: null,
  lastAppliedAt: null,
  lastRemoteChangeAt: null,
  online: true,
  overwritten: [],
  overwrittenAt: null,
  flash: null,
  undo: null,
  photoPending: 0,
  photoSince: null,
};
const at = (state: Partial<TreeState>, now: number, since: number, warningsOnly = false) => statusOf({ ...base, ...state }, { now, since, page: 'find', warningsOnly });

describe('"Saved" belongs to the screen the change was made on', () => {
  it('a save that finished after landing on another screen is not "Saved" there', () => {
    // The change was made at 1000 on the person page; the find screen opened at 5000; the save landed at 6000.
    expect(at({ lastAppliedAt: 1000, lastSavedAt: 6000 }, 6500, 5000).text).toBeNull();
  });
  it('a change made on this screen, once saved, is "Saved"', () => {
    expect(at({ lastAppliedAt: 5500, lastSavedAt: 6000 }, 6500, 5000).text).toBe('Saved');
  });
  it('a change made just before landing (a form, then back) still counts', () => {
    expect(at({ lastAppliedAt: 4000, lastSavedAt: 6000 }, 6500, 5000).text).toBe('Saved');
  });
});

describe('the find screen shows warnings only', () => {
  const now = 20000;
  const since = 15000;
  it('never "Saved", "Saving…", "Updated just now." or a carried result line', () => {
    expect(at({ lastAppliedAt: 16000, lastSavedAt: 17000 }, now, since, true).text).toBeNull();
    expect(at({ pendingCount: 1, pendingSince: 16000 }, now, since, true).text).toBeNull();
    expect(at({ lastRemoteChangeAt: 19000 }, now, since, true).text).toBeNull();
    expect(at({ flash: { text: 'Linked Kuttan as Tony\'s brother.', at: 14000, kind: 'ok' } }, now, since, true).text).toBeNull();
    expect(at({ flash: { text: 'Added Babu.', at: 16000, kind: 'ok' } }, now, since, true).text).toBeNull();
    const undo = { text: "Linked Kuttan as Tony's brother.", label: 'Undo', at: 14000, page: 'find' };
    expect(at({ undo }, now, since, true).undo).toBeNull();
  });
  it('offline, read only and "Couldn\'t save" do show', () => {
    expect(at({ online: false }, now, since, true)).toMatchObject({ kind: 'warn', text: "You're offline. Your changes will be sent when you're back online." });
    expect(at({ sync: 'readonly' }, now, since, true).kind).toBe('warn');
    expect(at({ sync: 'failed', pendingCount: 1, pendingSince: 16000 }, now, since, true)).toMatchObject({ text: "Couldn't save. We'll try again.", retry: true });
  });
  it('a warning made on this screen shows; one carried from the page before does not', () => {
    expect(at({ flash: { text: "Someone else added Tony's father first. Nothing was changed.", at: 16000, kind: 'warn' } }, now, since, true).text).toMatch(/Someone else/);
    expect(at({ flash: { text: "Couldn't undo. Tony's family was changed.", at: 14000, kind: 'warn' } }, now, since, true).text).toBeNull();
  });
});

describe('a photo waiting to upload (photos-architecture.md section 5)', () => {
  it('offline: the line says the photo will upload when back online', () => {
    expect(at({ online: false, photoPending: 1, photoSince: 0 }, 5000, 0).text).toBe("You're offline. The photo will upload when you're back online.");
    expect(at({ online: false, photoPending: 1, photoSince: 0, pendingCount: 1, pendingSince: 0 }, 5000, 0).text).toBe("You're offline. Your changes and the photo will be sent when you're back online.");
  });
  it('busy: "Couldn\'t save the photo" with Try again', () => {
    const v = at({ sync: 'failed', photoPending: 1, photoSince: 0 }, 5000, 0);
    expect(v.text).toBe("Couldn't save the photo. We'll try again.");
    expect(v.retry).toBe(true);
  });
  it('uploading for over a second: "Saving…"; then "Photo saved."', () => {
    expect(at({ photoPending: 1, photoSince: 1000 }, 2500, 0).text).toBe('Saving…');
    expect(at({ flash: { text: 'Photo saved.', at: 3000, kind: 'ok' } }, 3500, 0)).toMatchObject({ text: 'Photo saved.', kind: 'ok' });
  });
});

describe('a form that opens shows no line made before it (QA, 28 Dec 2026: an old "Saved …" on a reopened Edit form)', () => {
  const form = (state: Partial<TreeState>, now: number, since: number) => statusOf({ ...base, ...state }, { now, since, page: 'edit', fresh: true });
  it('"Saved Joy\'s details." from the last save is not carried onto the form, nor the plain "Saved"', () => {
    expect(form({ flash: { text: "Saved Joy's details.", at: 4000, kind: 'ok' } }, 5500, 5000).text).toBeNull();
    expect(form({ lastAppliedAt: 4000, lastSavedAt: 4500 }, 5500, 5000).text).toBeNull();
  });
  it('a line made on the form still shows, and warnings still show', () => {
    expect(form({ flash: { text: 'Undone.', at: 5200, kind: 'ok' } }, 5500, 5000).text).toBe('Undone.');
    expect(form({ online: false }, 5500, 5000).kind).toBe('warn');
  });
  it('other screens still take a line made just before landing', () => {
    expect(statusOf({ ...base, flash: { text: "Saved Joy's details.", at: 4000, kind: 'ok' } }, { now: 5500, since: 5000, page: 'person' }).text).toBe("Saved Joy's details.");
  });
});

import { afterEach, describe, expect, it } from 'vitest';

import { flushMetrics, hold, leaving, phoneActive, setMetricsForTests, track, treeOpened, weekId } from '../metrics';
import { safeStore } from '../ui/safeStore';

const KEY = 'AbCdEfGhIjKlMnOpQrStUvWxYz0';

function setup(now = new Date('2026-12-30T08:00:00Z')) {
  const sent: Record<string, unknown>[] = [];
  const timers: { fn: () => void; ms: number }[] = [];
  let clock = now;
  setMetricsForTests({
    send: (body) => sent.push(JSON.parse(body)),
    now: () => clock,
    setTimeout: (fn, ms) => {
      const t = { fn, ms };
      timers.push(t);
      return t;
    },
    clearTimeout: (t) => {
      const i = timers.indexOf(t as (typeof timers)[number]);
      if (i >= 0) timers.splice(i, 1);
    },
  });
  return {
    sent,
    timers,
    run: () => timers.splice(0).forEach((t) => t.fn()),
    setNow: (d: Date) => (clock = d),
  };
}

afterEach(() => {
  setMetricsForTests({ send: null });
  for (const k of ['veedu/m/weeks', 'veedu/m/opened']) safeStore.remove(k);
});

describe('track', () => {
  it('returns at once, sends nothing on the tap, and never awaits', () => {
    const t = setup();
    const out = track('add_find_open');
    expect(out).toBeUndefined();
    expect(t.sent).toEqual([]);
    expect(t.timers).toHaveLength(1);
  });

  it('never throws, even when sending throws or the clock breaks', () => {
    setMetricsForTests({
      send: () => {
        throw new Error('offline');
      },
      now: () => {
        throw new Error('no clock');
      },
      setTimeout: () => {
        throw new Error('no timers');
      },
      clearTimeout: () => undefined,
    });
    expect(() => track('add_saved')).not.toThrow();
    expect(() => phoneActive()).not.toThrow();
    expect(() => treeOpened(KEY)).not.toThrow();
    expect(() => flushMetrics()).not.toThrow();
  });

  it('adds up counts and sends them in one batch; the end of a flow sends soon', () => {
    const t = setup();
    track('add_find_open');
    track('add_find_open');
    track('add_form_open');
    expect(t.timers.map((x) => x.ms)).toEqual([30_000]);
    track('add_saved');
    expect(t.timers.map((x) => x.ms)).toEqual([1000]);
    t.run();
    expect(t.sent).toEqual([{ c: { add_find_open: 2, add_form_open: 1, add_saved: 1 } }]);
    flushMetrics();
    expect(t.sent).toHaveLength(1);
  });

  it('sends at 50 of one name, so a count never goes over what the server takes', () => {
    const t = setup();
    for (let i = 0; i < 51; i++) track('join_wrongcode');
    expect(t.sent[0]).toEqual({ c: { join_wrongcode: 50 } });
  });

  it('sends nothing when off (unit tests, native, live test runs)', () => {
    setMetricsForTests({ send: null });
    track('share_open');
    phoneActive();
    treeOpened(KEY);
    flushMetrics();
  });
});

describe('held counts: a refused code counts only if the visit never finishes', () => {
  it('dropped when the visit finishes: nothing is sent', () => {
    const t = setup();
    const h = hold('start_refused');
    track('start_done');
    h.drop();
    h.keep();
    leaving();
    expect(t.sent).toEqual([{ c: { start_done: 1 } }]);
  });

  it('kept when Start is left without finishing', () => {
    const t = setup();
    hold('start_refused').keep();
    flushMetrics();
    expect(t.sent).toEqual([{ c: { start_refused: 1 } }]);
  });

  it('sent when the page is hidden or closed mid-visit, and not on a timer flush before that', () => {
    const t = setup();
    hold('start_refused');
    track('start_code_step');
    t.run();
    expect(t.sent).toEqual([{ c: { start_code_step: 1 } }]);
    leaving();
    expect(t.sent[1]).toEqual({ c: { start_refused: 1 } });
  });

  it('never throws, and holds nothing when counting is off', () => {
    setMetricsForTests({ send: null });
    expect(() => hold('start_refused').keep()).not.toThrow();
  });
});

describe('the weekly notes', () => {
  it('weeks run Monday to Sunday (UTC)', () => {
    expect(weekId(new Date('2026-12-28T00:00:00Z'))).toBe('2026-12-28');
    expect(weekId(new Date('2027-01-03T23:59:00Z'))).toBe('2026-12-28');
    expect(weekId(new Date('2027-01-04T00:00:00Z'))).toBe('2027-01-04');
  });

  it('phone_active: once a week; "back" when it was here last week; no phone id', () => {
    const t = setup(new Date('2026-12-22T10:00:00Z'));
    phoneActive();
    phoneActive();
    flushMetrics();
    expect(t.sent).toEqual([{ phone: { back: false } }]);
    t.setNow(new Date('2026-12-30T10:00:00Z'));
    phoneActive();
    flushMetrics();
    expect(t.sent[1]).toEqual({ phone: { back: true } });
    // A week missed: not back.
    t.setNow(new Date('2027-01-13T10:00:00Z'));
    phoneActive();
    flushMetrics();
    expect(t.sent[2]).toEqual({ phone: { back: false } });
    expect(JSON.stringify(t.sent)).not.toMatch(/id|uuid/i);
  });

  it('tree_opened: once a week per tree, the key in the body; the phone keeps only a short tag', () => {
    const t = setup();
    treeOpened(KEY);
    treeOpened(KEY);
    treeOpened('ZyXwVuTsRqPoNmLkJiHgFeDcBa9');
    track('share_open');
    flushMetrics();
    // Each tree in a body of its own, never with the counts.
    expect(t.sent).toEqual([{ c: { share_open: 1 } }, { opened: KEY }, { opened: 'ZyXwVuTsRqPoNmLkJiHgFeDcBa9' }]);
    expect(safeStore.get('veedu/m/opened')).not.toContain(KEY);
    // Next week, again.
    t.setNow(new Date('2027-01-05T08:00:00Z'));
    treeOpened(KEY);
    flushMetrics();
    expect(t.sent[3]).toEqual({ opened: KEY });
  });

  it('only fixed names and fields are ever sent: no names, no typed text, no person ids', () => {
    const t = setup();
    track('who_answered');
    phoneActive();
    treeOpened(KEY);
    flushMetrics();
    for (const body of t.sent) {
      for (const k of Object.keys(body)) expect(['c', 'phone', 'opened']).toContain(k);
      if ('opened' in body) expect(Object.keys(body)).toEqual(['opened']);
      for (const v of Object.values((body.c ?? {}) as Record<string, unknown>)) expect(Number.isInteger(v)).toBe(true);
    }
  });
});

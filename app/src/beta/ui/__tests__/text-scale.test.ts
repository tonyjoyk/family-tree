import { describe, expect, it } from 'vitest';

import { pickTextScale, SHOW_TEXT_SIZE } from '../../../theme/veedu';

/** The Text size control is hidden (Tony, 28 Dec 2026): a size chosen with it earlier no longer sticks. */
describe('pickTextScale', () => {
  it('the control is hidden for now', () => {
    expect(SHOW_TEXT_SIZE).toBe(false);
  });

  it('hidden: an earlier "Larger" is ignored; the phone or browser size rules (1)', () => {
    expect(pickTextScale({ query: '', stored: '2', visit: null, showControl: false })).toBe(1);
  });

  it('hidden: ?textScale= still works, and lasts for the visit', () => {
    expect(pickTextScale({ query: '?textScale=2', stored: null, visit: null, showControl: false })).toBe(2);
    expect(pickTextScale({ query: '', stored: '1.5', visit: '2', showControl: false })).toBe(2);
  });

  it('shown: the remembered choice comes back', () => {
    expect(pickTextScale({ query: '', stored: '1.5', visit: null, showControl: true })).toBe(1.5);
    expect(pickTextScale({ query: '?textScale=1', stored: '2', visit: null, showControl: true })).toBe(1);
  });
});

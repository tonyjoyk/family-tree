import { describe, expect, it } from 'vitest';
import { adminToken, KEY_PATTERN, mintKey, verifyAdminToken, verifyKey } from '../_lib/keys';

const SECRET = 'test-secret-0123456789abcdef';

describe('tree keys', () => {
  it('mints 27-character url-safe keys that verify', () => {
    const keys = new Set(Array.from({ length: 200 }, () => mintKey(SECRET)));
    expect(keys.size).toBe(200);
    for (const k of keys) {
      expect(k).toMatch(KEY_PATTERN);
      expect(verifyKey(SECRET, k)).toBe(true);
    }
  });

  it('rejects keys made with another secret', () => {
    expect(verifyKey(SECRET, mintKey('another-secret-0123456789'))).toBe(false);
  });

  it('rejects a key with one character changed', () => {
    const k = mintKey(SECRET);
    const i = 5;
    const swapped = k.slice(0, i) + (k[i] === 'A' ? 'B' : 'A') + k.slice(i + 1);
    expect(verifyKey(SECRET, swapped)).toBe(false);
  });

  it.each([undefined, null, 42, '', 'short', 'x'.repeat(27), 'a'.repeat(26) + '!', 'a'.repeat(28), '../../etc/passwd'])('rejects %j', (k) => {
    expect(verifyKey(SECRET, k)).toBe(false);
  });

  it('never verifies with an empty secret and refuses to mint without one', () => {
    expect(verifyKey('', mintKey(SECRET))).toBe(false);
    expect(() => mintKey('')).toThrow(/TREE_KEY_SECRET/);
  });

  it('admin tokens are per tree', () => {
    const a = mintKey(SECRET);
    const b = mintKey(SECRET);
    expect(verifyAdminToken(SECRET, a, adminToken(SECRET, a))).toBe(true);
    expect(verifyAdminToken(SECRET, b, adminToken(SECRET, a))).toBe(false);
    expect(verifyAdminToken(SECRET, a, '')).toBe(false);
    expect(verifyAdminToken(SECRET, a, undefined)).toBe(false);
  });
});

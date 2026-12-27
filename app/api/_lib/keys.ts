import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Tree keys: base64url(12 random bytes ‖ first 8 bytes of HMAC-SHA256(secret, random bytes)).
 * 20 bytes -> 27 base64url characters. A forged key fails verifyKey without any storage call.
 */

const ID_BYTES = 12;
const MAC_BYTES = 8;
export const KEY_PATTERN = /^[A-Za-z0-9_-]{27}$/;

function mac(secret: string, id: Buffer): Buffer {
  return createHmac('sha256', secret).update(id).digest().subarray(0, MAC_BYTES);
}

export function mintKey(secret: string): string {
  requireSecret(secret);
  const id = randomBytes(ID_BYTES);
  return Buffer.concat([id, mac(secret, id)]).toString('base64url');
}

export function verifyKey(secret: string, key: unknown): key is string {
  if (typeof key !== 'string' || !KEY_PATTERN.test(key) || !secret) return false;
  const raw = Buffer.from(key, 'base64url');
  if (raw.length !== ID_BYTES + MAC_BYTES) return false;
  // Reject non-canonical encodings so one tree has exactly one key string.
  if (raw.toString('base64url') !== key) return false;
  const expected = mac(secret, raw.subarray(0, ID_BYTES));
  return timingSafeEqual(expected, raw.subarray(ID_BYTES));
}

/** A per-tree admin token, handed only to whoever created the tree. Used to delete the whole tree. */
export function adminToken(secret: string, key: string): string {
  requireSecret(secret);
  return createHmac('sha256', secret).update(`admin:${key}`).digest('base64url');
}

export function verifyAdminToken(secret: string, key: string, token: unknown): boolean {
  if (typeof token !== 'string' || !secret) return false;
  const expected = Buffer.from(adminToken(secret, key));
  const given = Buffer.from(token);
  return given.length === expected.length && timingSafeEqual(expected, given);
}

/**
 * The folder of a tree's photo files (photos-architecture.md section 1): the first 22 characters of
 * base64url HMAC-SHA256(secret, `photos:<key>`). A photo link never holds the tree key, and the
 * folder cannot be turned back into it.
 */
export function photoDir(secret: string, key: string): string {
  requireSecret(secret);
  return createHmac('sha256', secret).update(`photos:${key}`).digest('base64url').slice(0, 22);
}

function requireSecret(secret: string) {
  if (!secret || secret.length < 16) throw new Error('TREE_KEY_SECRET is missing or too short');
}

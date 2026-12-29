import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';

/**
 * The keeper file (sharing-v3-architecture.md 1.1): the starter's number, kept outside the tree file
 * and sealed with AES-256-GCM. The key is HMAC-SHA256(TREE_KEY_SECRET, "keeper-key-v1"); the tree key
 * is the extra checked data, so one tree's file cannot be put in place of another's. Body:
 * {v: 1, iv, data}, base64url, a fresh random iv each time; data is the ciphertext and its tag.
 * Read by nothing in the beta (the later OTP reads it). The path is keeperPath in directory.ts.
 */

export interface KeeperRecord {
  fullName: string;
  phone: string;
  /** The "number not yet confirmed" mark; the later OTP sets it. */
  phoneConfirmed: boolean;
  createdAt: string;
}

const IV_BYTES = 12;
const TAG_BYTES = 16;

const keeperKey = (secret: string) => createHmac('sha256', secret).update('keeper-key-v1').digest();

export function sealKeeper(secret: string, treeKey: string, record: KeeperRecord): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv('aes-256-gcm', keeperKey(secret), iv);
  cipher.setAAD(Buffer.from(treeKey, 'utf8'));
  const data = Buffer.concat([cipher.update(JSON.stringify(record), 'utf8'), cipher.final(), cipher.getAuthTag()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64url'), data: data.toString('base64url') });
}

/** The record, or null when the file is not a keeper file of this tree under this secret, or was changed. */
export function openKeeper(secret: string, treeKey: string, body: string): KeeperRecord | null {
  try {
    const f = JSON.parse(body) as { v?: unknown; iv?: unknown; data?: unknown };
    if (f?.v !== 1 || typeof f.iv !== 'string' || typeof f.data !== 'string') return null;
    const iv = Buffer.from(f.iv, 'base64url');
    const data = Buffer.from(f.data, 'base64url');
    if (iv.length !== IV_BYTES || data.length <= TAG_BYTES) return null;
    const decipher = createDecipheriv('aes-256-gcm', keeperKey(secret), iv);
    decipher.setAAD(Buffer.from(treeKey, 'utf8'));
    decipher.setAuthTag(data.subarray(data.length - TAG_BYTES));
    const text = Buffer.concat([decipher.update(data.subarray(0, data.length - TAG_BYTES)), decipher.final()]).toString('utf8');
    const r = JSON.parse(text) as KeeperRecord;
    return typeof r?.fullName === 'string' && typeof r.phone === 'string' && typeof r.phoneConfirmed === 'boolean' ? r : null;
  } catch {
    return null;
  }
}

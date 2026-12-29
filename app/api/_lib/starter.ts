/**
 * The starter of a tree (sharing-v3-architecture.md 1.1 and 1.2): checks for the name and the number.
 * Pure functions with no Node imports, so the browser mock server uses the same rules.
 */

export const STARTER_NAME_MAX = 60;

/**
 * The name, trimmed and with spaces collapsed; null when it is not 2 to 60 characters of letters and
 * marks of any script plus space, dot, hyphen and apostrophe. No digits, so it cannot carry a number
 * or a link. At least 2 letters.
 */
export function cleanStarterName(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const name = v.normalize('NFC').trim().replace(/\s+/g, ' ');
  const chars = [...name];
  if (chars.length < 2 || chars.length > STARTER_NAME_MAX) return null;
  if (!/^[\p{L}\p{M} .'\u2019-]+$/u.test(name)) return null;
  return (name.match(/\p{L}/gu)?.length ?? 0) >= 2 ? name : null;
}

/**
 * The number as stored: spaces, dashes and brackets dropped, one leading + kept, 8 to 15 digits. No
 * country is guessed (owner decision D4). Null when it is not a number.
 */
export function cleanPhone(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 40) return null;
  const s = v.trim().replace(/[\s\-()]/g, '');
  return /^\+?[0-9]{8,15}$/.test(s) ? s : null;
}

export type StarterCheck = { ok: true; value: { name: string; phone: string } } | { ok: false; error: 'bad-request' | 'bad-starter-name' | 'bad-phone'; message: string };

/** `{name, phone}` from a request. The messages never echo what was typed. */
export function checkStarter(v: unknown): StarterCheck {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return { ok: false, error: 'bad-request', message: 'starter must be {name, phone}' };
  const s = v as { name?: unknown; phone?: unknown };
  const name = cleanStarterName(s.name);
  if (!name) return { ok: false, error: 'bad-starter-name', message: 'Type your name in letters only.' };
  const phone = cleanPhone(s.phone);
  if (!phone) return { ok: false, error: 'bad-phone', message: 'Check your phone number.' };
  return { ok: true, value: { name, phone } };
}

export const STARTER_NEEDED_MESSAGE = 'Veedu has changed. Close this page and open it again.';

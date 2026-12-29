/**
 * The starter of a tree (sharing-v3-architecture.md 1.1 and 1.2): checks for the name and the number.
 * Pure functions with no Node imports, so the browser mock server uses the same rules.
 */

export const STARTER_NAME_MAX = 60;

/** ZWNJ and ZWJ: Malayalam keyboards type old-style chillus as virama + ZWJ, and break conjuncts with ZWNJ. */
const JOINER = /[\u200C\u200D]/u;
/** A joiner straight after a letter or mark, and not followed by another joiner. */
const JOINER_OK = /(?<=[\p{L}\p{M}])[\u200C\u200D](?![\u200C\u200D])/gu;
/** A run of letters and marks (and joiners) that is a word, and how many letters it has. */
const letterCount = (run: string) => run.match(/\p{L}/gu)?.length ?? 0;

/**
 * True when every dot between two letters ends an initial: the runs on both sides have one letter
 * ("C.T. Mary", "J.R.R. Gomez"), so a name cannot carry a domain ("scamsite.com", "bit.ly", "t.co").
 * A dot before a space ("Dr. Elsa") is fine.
 */
function dotsAreInitials(name: string): boolean {
  const runs = name.split(/([^\p{L}\p{M}\u200C\u200D])/u);
  for (let i = 1; i < runs.length - 1; i += 2) {
    if (runs[i] !== '.' || !runs[i - 1] || !runs[i + 1]) continue;
    if (letterCount(runs[i - 1]) !== 1 || letterCount(runs[i + 1]) !== 1) return false;
  }
  return true;
}

/**
 * The name, trimmed and with spaces collapsed; null when it is not 2 to 60 characters of letters and
 * marks of any script plus space, dot, hyphen and apostrophe. No digits, so it cannot carry a number;
 * a dot between letters only after an initial, so it cannot carry a link; at most 4 marks in a row;
 * ZWNJ and ZWJ only straight after a letter or mark. At least 2 letters.
 */
export function cleanStarterName(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  const name = v.normalize('NFC').trim().replace(/\s+/g, ' ');
  const chars = [...name];
  if (chars.length < 2 || chars.length > STARTER_NAME_MAX) return null;
  const plain = name.replace(JOINER_OK, '');
  if (JOINER.test(plain)) return null;
  if (!/^[\p{L}\p{M} .'\u2019-]+$/u.test(plain)) return null;
  if (/\p{M}{5,}/u.test(plain)) return null;
  if (!dotsAreInitials(name)) return null;
  return letterCount(name) >= 2 ? name : null;
}

/**
 * The number as stored: spaces, dashes and brackets dropped, a leading 00 written as +, one leading +
 * kept, 8 to 15 digits, and never +0. No country is guessed (owner decision D4). Null when it is not a number.
 */
export function cleanPhone(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 40) return null;
  const s = v.trim().replace(/[\s\-()]/g, '').replace(/^00/, '+');
  return /^\+?[0-9]{8,15}$/.test(s) && !s.startsWith('+0') ? s : null;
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

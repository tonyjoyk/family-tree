import { LIMITS } from './limits';

/**
 * Family codes and search by name (multi-tree-mvp-plan.md sections 3 and 4). Pure functions with no
 * Node imports, so the browser mock server uses the same rules as the real one.
 */

/** A 5-number code from what was typed or pasted: spaces, dashes and other non-digits are dropped. Null if not exactly 5 numbers. */
export function cleanCode(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 40) return null;
  const digits = v.replace(/\D/g, '');
  return /^\d{5}$/.test(digits) ? digits : null;
}

/** True for codes that are too easy to guess: one number five times ("11111") or a straight run ("12345", "76543"; no wrap-around). */
export function weakCode(code: string): boolean {
  const d = [...code].map(Number);
  const steps = d.slice(1).map((x, i) => x - d[i]);
  return steps.every((s) => s === 0) || steps.every((s) => s === 1) || steps.every((s) => s === -1);
}

/**
 * The name without a trailing "family", as the app's cleanFamilyName (src/beta/model/labels.ts) does,
 * and without a leading "the": "The Kokkad family" -> "Kokkad". Mirrored here because the API cannot
 * import app code; a test keeps the two in step.
 */
export function coreFamilyName(s: string): string {
  return s
    .replace(/\u00AD/g, '')
    .trim()
    .replace(/^the\s+/i, '')
    .replace(/\s+family$/i, '')
    .replace(/\s+/g, ' ');
}

/**
 * What search compares, for stored names and queries alike: the core name (no leading "the", no
 * trailing "family"), lower case, accents dropped, only letters and numbers.
 * "The Kokkad family" -> "kokkad"; "Kokkad-House" -> "kokkadhouse".
 */
export function normaliseName(s: string): string {
  return coreFamilyName(s)
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');
}

/** One findable tree, as read from its search entry. Never holds the key or the code. */
export interface FindEntry {
  /** The opaque search id (not the tree key). */
  findId: string;
  name: string;
  /** 'YYYY-MM' the tree was started. */
  month: string;
}

export interface FoundTree {
  id: string;
  name: string;
  /** 'YYYY-MM', only when another result has the same name. */
  started?: string;
}

/**
 * The results for a normalised query: names starting with it (4 letters or more), or, for a shorter
 * query, names that are exactly it (a name shorter than 4 letters is found only when typed in full).
 * At most LIMITS.findResults, exact names first; `more` says there were others.
 */
export function matchEntries(entries: FindEntry[], q: string): { results: FoundTree[]; more: boolean } {
  if (q.length < LIMITS.findMinLetters) return { results: [], more: false };
  const byId = new Map<string, FindEntry & { norm: string }>();
  for (const e of entries) byId.set(e.findId, { ...e, norm: normaliseName(e.name) });
  const hits = [...byId.values()].filter((e) => (q.length >= LIMITS.findPrefixLetters ? e.norm.startsWith(q) : e.norm === q));
  hits.sort((a, b) => Number(b.norm === q) - Number(a.norm === q) || a.norm.localeCompare(b.norm) || a.month.localeCompare(b.month) || a.findId.localeCompare(b.findId));
  const shown = hits.slice(0, LIMITS.findResults);
  const results = shown.map((e) => {
    const twin = shown.some((o) => o !== e && o.norm === e.norm);
    return { id: e.findId, name: e.name, ...(twin ? { started: e.month } : {}) };
  });
  return { results, more: hits.length > shown.length };
}

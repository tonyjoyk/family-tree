import { LIMITS } from './limits';
import { allowedEdits, editDistance, foldHouseName, skeleton } from './nameFold';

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
  /** Only with fuzzy search: the name is what was typed, starts with it, or is a close spelling. */
  match?: FindMatch;
}

/** How a fuzzy result matched, best first. 'exact' and 'start' follow the plain rules (normaliseName); anything found only through the fold is 'close'. */
export type FindMatch = 'exact' | 'start' | 'close';

export interface MatchOptions {
  /** Also find close spellings ("Parampil" for "Parambil"), each result tagged with `match`. */
  fuzzy?: boolean;
}

/**
 * The results for a normalised query: names starting with it (4 letters or more), or, for a shorter
 * query, names that are exactly it (a name shorter than 4 letters is found only when typed in full).
 * At most LIMITS.findResults, exact names first; `more` says there were others.
 * With `fuzzy` (4 letters or more), close spellings too (see closeHits), each result tagged with
 * `match`: at most 3 close results inside the 5, after every exact and start one, and `more` counts
 * exact and start results only. A shorter query is answered as without fuzzy, tagged 'exact'.
 */
export function matchEntries(entries: FindEntry[], q: string, opts: MatchOptions = {}): { results: FoundTree[]; more: boolean } {
  if (q.length < LIMITS.findMinLetters) return { results: [], more: false };
  const byId = new Map<string, Entry>();
  for (const e of entries) byId.set(e.findId, { ...e, norm: normaliseName(e.name) });
  const byName = (a: Entry, b: Entry) => Number(b.norm === q) - Number(a.norm === q) || a.norm.localeCompare(b.norm) || a.month.localeCompare(b.month) || a.findId.localeCompare(b.findId);
  const prefix = q.length >= LIMITS.findPrefixLetters;
  const isHit = (e: Entry) => (prefix ? e.norm.startsWith(q) : e.norm === q);
  const hits = [...byId.values()].filter(isHit);
  hits.sort(byName);
  let shown: (Entry & { match?: FindMatch })[] = hits.slice(0, LIMITS.findResults);
  if (opts.fuzzy) {
    shown = shown.map((e) => ({ ...e, match: e.norm === q ? 'exact' : 'start' }));
    const room = Math.min(LIMITS.findCloseResults, LIMITS.findResults - shown.length);
    if (prefix && room > 0) shown = [...shown, ...closeHits([...byId.values()].filter((e) => !isHit(e)), q, byName).slice(0, room)];
  }
  const results = shown.map((e) => {
    const twin = shown.some((o) => o !== e && o.norm === e.norm);
    return { id: e.findId, name: e.name, ...(twin ? { started: e.month } : {}), ...(e.match ? { match: e.match } : {}) };
  });
  return { results, more: hits.length > LIMITS.findResults };
}

type Entry = FindEntry & { norm: string };

/** Words that say "house" rather than which family: not matched on their own (plan R5). */
const GENERIC_WORDS = ['house', 'veedu', 'tharavad', 'tharavadu', 'bhavan', 'bhavanam', 'villa', 'nivas', 'mandiram'];

/** What fuzzy search compares: the normalised name folded as a house name (foldHouseName). */
const fuzzyKey = (s: string) => foldHouseName(normaliseName(s));
const genericKeys = new Set(GENERIC_WORDS.map(fuzzyKey));

/**
 * Close spellings of a normalised query (4 letters or more) among names that today's rules did not
 * find (plan section 4). Query and name are folded (foldHouseName); a name is close when, with the
 * same first folded letter (R1):
 * - the folded whole name or a word of it (generic words aside, R5) is within allowedEdits of the
 *   folded query (none under 5 letters, R2): "Gomes" for "Gomez" (0), "Parampil" for "Parambil" (1);
 * - for a query of 6 letters or more, the name's first q-1 to q+1 letters are 1 edit away (R3):
 *   "Paremb" for "Parambil" while typing;
 * - for a query of 5 letters or more, the whole name or a word has the same skeleton of 4 letters or
 *   more, with folded lengths within 2 (R4): "Perumbal" for "Parambil".
 * Ranked fold-equal, 1 edit, 2 edits, skeleton only, then as without fuzzy. No score leaves here.
 */
function closeHits(entries: Entry[], q: string, byName: (a: Entry, b: Entry) => number): (Entry & { match: FindMatch })[] {
  const fq = fuzzyKey(q);
  if (!fq) return [];
  const allowed = allowedEdits(fq.length);
  const sq = fq.length >= 5 ? skeleton(fq) : '';
  const first = fq[0];
  const hits: { e: Entry; rank: number }[] = [];
  for (const e of entries) {
    const whole = fuzzyKey(e.name);
    if (!whole) continue;
    const words = coreFamilyName(e.name)
      .split(/[\s\p{P}]+/u)
      .map(fuzzyKey)
      .filter((w) => w && !genericKeys.has(w));
    const terms = [whole, ...words].filter((w) => w[0] === first);
    let rank = Math.min(...terms.map((w) => editDistance(fq, w, allowed)));
    if (rank > allowed && fq.length >= 6 && whole[0] === first) {
      const starts = [fq.length - 1, fq.length, fq.length + 1].filter((n) => n < whole.length).map((n) => whole.slice(0, n));
      if (starts.some((w) => editDistance(fq, w, 1) <= 1)) rank = 1;
    }
    if (rank > allowed && sq.length >= 4 && terms.some((w) => skeleton(w) === sq && Math.abs(w.length - fq.length) <= 2)) rank = allowed + 1;
    else if (rank > allowed) continue;
    hits.push({ e, rank });
  }
  hits.sort((a, b) => a.rank - b.rank || byName(a.e, b.e));
  return hits.map(({ e }) => ({ ...e, match: 'close' as const }));
}

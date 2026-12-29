import { foldName, withinOneLetter } from '../../../api/_lib/nameFold';

/** foldName (the elders' close spellings, audit B-req 15) and withinOneLetter live in api/_lib/nameFold.ts, shared with family-name search. */
export { foldName, withinOneLetter };

export type NameMatch = 'start' | 'contains' | 'close';

/**
 * How a typed text matches a name, best first, or null. Each word of the name counts on its own,
 * so "Kutty" finds "Mariakutty" (contains) and "Jose" finds "Jose Kokkad" (start).
 * - 'start': the name, or a word of it, starts with what was typed (after folding).
 * - 'contains': the folded name contains it (two letters or more).
 * - 'close': one letter away from the name or a word of it (three letters or more each).
 */
export function matchName(typed: string, name: string | null | undefined): NameMatch | null {
  if (!name) return null;
  const q = foldName(typed);
  const whole = foldName(name);
  if (!q || !whole) return plainMatch(typed, name);
  const words = name.split(/\s+/).map(foldName).filter(Boolean);
  if (whole.startsWith(q) || words.some((w) => w.startsWith(q))) return 'start';
  if (q.length >= 2 && whole.includes(q)) return 'contains';
  if (q.length >= 3 && [whole, ...words].some((w) => w.length >= 3 && withinOneLetter(q, w))) return 'close';
  // A name typed in full with one letter wrong, longer than the word: "Jojykutty" for "Jojikuty".
  if (q.length >= 4 && [whole, ...words].some((w) => w.length > q.length && withinOneLetter(q, w.slice(0, q.length)))) return 'close';
  return plainMatch(typed, name);
}

/** The last resort (code review M2): what was typed, as it was typed, inside the name (case aside). */
function plainMatch(typed: string, name: string): NameMatch | null {
  const t = typed.trim().toLowerCase();
  const n = name.toLowerCase();
  if (!t) return null;
  if (n.startsWith(t) || n.split(/\s+/).some((w) => w.startsWith(t))) return 'start';
  return n.includes(t) ? 'contains' : null;
}

/** True when two full names are the same name spelt the elders' other way (for the duplicate check). */
export function sameNameSpelling(a: string | null | undefined, b: string | null | undefined): boolean {
  const fa = foldName(a);
  const fb = foldName(b);
  if (!fa || !fb) return false;
  if (Math.min(fa.length, fb.length) <= 2) return fa === fb;
  return withinOneLetter(fa, fb);
}

/**
 * Names, the hybrid (RULES 8.9; design/wireframes/names/README.md): the one guess, made only when
 * the form opens with a name carried from a search. One word is a called name; two or more words
 * are a full name, and initials count as words ("C T Mary", "C.T.Mary"). Never while she types.
 */
export function startsAsFull(carried: string | null | undefined): boolean {
  return (carried ?? '').split(/[\s.]+/).filter(Boolean).length >= 2;
}

/** The same name typed in both boxes (case, spaces and dots aside): "Same as above. Saved once." */
export function sameNameTwice(main: string | null | undefined, other: string | null | undefined): boolean {
  const key = (s: string | null | undefined) => (s ?? '').toLowerCase().replace(/[\s.]+/g, '');
  return !!key(other) && key(main) === key(other);
}

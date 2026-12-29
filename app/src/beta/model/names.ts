/**
 * Close spellings (audit B-req 15): the ways elders spell one name differently.
 * Both names are folded the same way, then compared:
 * - names in any script are kept (Malayalam, Tamil, Latin…; code review M2): only letters and
 *   their marks count, so case, spaces, dots, hyphens, soft hyphens and joiners are dropped;
 * - accents on Latin letters go ("José" reads as "Jose"), and compatibility forms are unified;
 * - for Latin letters only: "ph" reads as "f", "th" as "t", "ck", "c" and "q" as "k", "w" as "v",
 *   "z" as "s", "y" and "ee" as "i", "oo" as "u", and a doubled letter as one ("Lissy" and "Lisy").
 * Two folded names match when one starts with the other, or when they are one letter apart
 * (names of three letters or more). So "Joji" finds "Jojy", "Ousep" finds "Ouseph", "Tomas"
 * finds "Thomas", and "Lisy" finds "Lissy".
 */
export function foldName(s: string | null | undefined): string {
  const key = s ?? '';
  const hit = folded.get(key);
  if (hit !== undefined) return hit;
  let t = key.normalize('NFKD').toLowerCase();
  t = t.replace(/([a-z])\p{M}+/gu, '$1');
  t = t.replace(/[^\p{L}\p{M}]/gu, '').normalize('NFC');
  t = t.replace(/[a-z]+/g, latinFold);
  // Typing searches every name on each letter (code review M3): names repeat, so keep the answers.
  if (folded.size >= 5000) folded.clear();
  folded.set(key, t);
  return t;
}

const folded = new Map<string, string>();

/** The elders' spelling rules, for a run of Latin letters. */
function latinFold(t: string): string {
  return t
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/ck/g, 'k')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/[cq]/g, 'k')
    .replace(/y/g, 'i')
    .replace(/w/g, 'v')
    .replace(/z/g, 's')
    .replace(/(.)\1+/g, '$1');
}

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

/** True when a and b are equal or one edit (insert, delete, change) apart. */
export function withinOneLetter(a: string, b: string): boolean {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i++;
      j++;
      continue;
    }
    if (++edits > 1) return false;
    if (a.length > b.length) i++;
    else if (b.length > a.length) j++;
    else {
      i++;
      j++;
    }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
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

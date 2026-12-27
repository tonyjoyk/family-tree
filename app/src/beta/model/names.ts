/**
 * Close spellings (audit B-req 15): the ways elders spell one name differently.
 * Both names are folded the same way, then compared:
 * - case, spaces, dots, hyphens and soft hyphens are dropped;
 * - "ph" reads as "f", "th" as "t", "ck", "c" and "q" as "k", "w" as "v", "z" as "s";
 * - "y" reads as "i", "ee" as "i", "oo" as "u";
 * - a doubled letter reads as one ("Lissy" and "Lisy").
 * Two folded names match when one starts with the other, or when they are one letter apart
 * (names of three letters or more). So "Joji" finds "Jojy", "Ousep" finds "Ouseph", "Tomas"
 * finds "Thomas", and "Lisy" finds "Lissy".
 */
export function foldName(s: string | null | undefined): string {
  let t = (s ?? '').toLowerCase().replace(/[^a-z]/g, '');
  t = t
    .replace(/ph/g, 'f')
    .replace(/th/g, 't')
    .replace(/ck/g, 'k')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/[cq]/g, 'k')
    .replace(/y/g, 'i')
    .replace(/w/g, 'v')
    .replace(/z/g, 's');
  return t.replace(/(.)\1+/g, '$1');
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
  const q = foldName(typed);
  if (!q || !name) return null;
  const whole = foldName(name);
  const words = name.split(/\s+/).map(foldName).filter(Boolean);
  if (!whole) return null;
  if (whole.startsWith(q) || words.some((w) => w.startsWith(q))) return 'start';
  if (q.length >= 2 && whole.includes(q)) return 'contains';
  if (q.length >= 3 && [whole, ...words].some((w) => w.length >= 3 && withinOneLetter(q, w))) return 'close';
  // A name typed in full with one letter wrong, longer than the word: "Jojykutty" for "Jojikuty".
  if (q.length >= 4 && [whole, ...words].some((w) => w.length > q.length && withinOneLetter(q, w.slice(0, q.length)))) return 'close';
  return null;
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

/**
 * Folding names for search: pure functions with no Node imports, shared by the API, the browser mock
 * server and the app (src/beta/model/names.ts re-exports foldName and withinOneLetter).
 */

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
  const t = lettersOf(key).replace(/[a-z]+/g, latinFold);
  // Typing searches every name on each letter (code review M3): names repeat, so keep the answers.
  if (folded.size >= 5000) folded.clear();
  folded.set(key, t);
  return t;
}

const folded = new Map<string, string>();

/** Lower case, Latin accents dropped, only letters and their marks kept. */
function lettersOf(s: string): string {
  let t = s.normalize('NFKD').toLowerCase();
  t = t.replace(/([a-z])\p{M}+/gu, '$1');
  return t.replace(/[^\p{L}\p{M}]/gu, '').normalize('NFC');
}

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

/** Malayalam chillu letters and the letter each stands for (ൽ is ല with its vowel killed). */
const CHILLU: Record<string, string> = { '\u0D7A': '\u0D23', '\u0D7B': '\u0D28', '\u0D7C': '\u0D30', '\u0D7D': '\u0D32', '\u0D7E': '\u0D33', '\u0D7F': '\u0D15', '\u0D54': '\u0D2E', '\u0D55': '\u0D2F', '\u0D56': '\u0D34' };

/**
 * A family (house) name folded for fuzzy search: no leading "the" or trailing "family", then
 * foldName's rules, plus, for house names only, "kh", "gh", "bh" and "dh" read as "k", "g", "b" and
 * "d", and in Malayalam a chillu reads as its letter and the virama (്) goes, so "പറമ്പിൽ" and
 * "പറമ്പില്‍" fold the same. "The Gomez family" -> "gomes"; "Parambill" -> "parambil".
 */
export function foldHouseName(s: string | null | undefined): string {
  const core = (s ?? '')
    .replace(/\u00AD/g, '')
    .trim()
    .replace(/^the\s+/i, '')
    .replace(/\s+family$/i, '');
  return lettersOf(core)
    .replace(/[\u0D54-\u0D56\u0D7A-\u0D7F]/g, (c) => CHILLU[c])
    .replace(/\u0D4D/g, '')
    .replace(/[a-z]+/g, (run) => latinFold(run.replace(/([kgbd])h/g, '$1')));
}

/** The first letter, then the rest without the vowels a, e, i, o, u: "parambil" -> "prmbl". Only for folded Latin names; others come back unchanged. */
export function skeleton(foldedName: string): string {
  if (!/^[a-z]+$/.test(foldedName)) return foldedName;
  return foldedName.slice(0, 1) + foldedName.slice(1).replace(/[aeiou]/g, '');
}

/**
 * Edits (insert, delete, change, or swap two letters side by side) from a to b: Damerau–Levenshtein,
 * optimal string alignment. Stops early once over max and then gives max + 1.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    let best = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      row.push(d);
      if (d < best) best = d;
    }
    if (best > max) return max + 1;
    prev2 = prev;
    prev = row;
  }
  return Math.min(prev[b.length], max + 1);
}

/** Edits allowed for a folded query of this length, as Elasticsearch's AUTO: 0 up to 2 letters, 1 for 3 to 5, 2 from 6. */
export function autoFuzziness(length: number): number {
  return length <= 2 ? 0 : length <= 5 ? 1 : 2;
}

/**
 * Edits allowed in fuzzy family search for a folded query of this length: autoFuzziness, but none
 * under 5 letters (plan R2: one edit on a 4-letter name matches too many names).
 */
export function allowedEdits(length: number): number {
  return length < 5 ? 0 : autoFuzziness(length);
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

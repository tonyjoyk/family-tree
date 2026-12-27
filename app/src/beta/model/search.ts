import type { TreeIndex } from './graph';
import { birthFamilyId, otherFamilies, plainText } from './labels';
import type { Person } from './types';

/**
 * Search: called names, full names and family names. Placeholders are left out.
 * A family name also finds the people who married in or were added from that family.
 */
export function searchPeople(index: TreeIndex, query: string): Person[] {
  // Pasted from a page at large text, a name can carry invisible soft hyphens.
  const q = plainText(query).trim().toLowerCase();
  if (!q) return [];
  const words = q.split(/\s+/);
  const scored: { p: Person; score: number }[] = [];
  for (const p of index.people) {
    if (p.isPlaceholder) continue;
    const called = p.calledName.toLowerCase();
    const legal = (p.legalName ?? '').toLowerCase();
    const other = otherFamilies(index, p);
    const fams = [birthFamilyId(index, p), ...other.linked, other.notLinked]
      .map((id) => index.family(id)?.name.toLowerCase())
      .filter((n): n is string => !!n);
    // Names match anywhere ("kutty" finds Mariakutty); family names match from the
    // start of a word, so "to" does not find everyone in the Chempakamattom family.
    const famWords = fams.length ? [...fams.flatMap((f) => f.split(/\s+/)), 'family'] : [];
    const hit = (w: string) => called.includes(w) || legal.includes(w) || famWords.some((f) => f.startsWith(w));
    if (!words.every(hit)) continue;
    const score = called.startsWith(q) ? 0 : called.includes(q) ? 1 : legal.includes(q) ? 2 : 3;
    scored.push({ p, score });
  }
  return scored
    .sort((a, b) => a.score - b.score || a.p.calledName.localeCompare(b.p.calledName, undefined, { sensitivity: 'base' }))
    .map((s) => s.p);
}

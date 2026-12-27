import type { TreeIndex } from './graph';
import { sameNameSpelling, withinOneLetter } from './names';
import type { Id, Person } from './types';

/**
 * Duplicate warning (S4). A match is the same called name or full name in the
 * tree, ignoring case and spaces, one letter different, or a close spelling (names.ts).
 */

export function normalizeName(s: string | undefined | null): string {
  return (s ?? '').toLowerCase().replace(/\s+/g, '');
}

export { withinOneLetter };

function matches(typed: string, existing: string | null | undefined): boolean {
  const a = normalizeName(typed);
  const b = normalizeName(existing);
  if (!a || !b) return false;
  // Very short names: exact only, or every two-letter name would match.
  if (Math.min(a.length, b.length) <= 2) return a === b;
  // Also the elders' other spellings: "Joji" and "Jojy", "Lisy" and "Lissy" (names.ts).
  return withinOneLetter(a, b) || sameNameSpelling(a, b);
}

export function findDuplicates(
  index: TreeIndex,
  typed: { calledName: string; legalName?: string },
  excludeIds: Id[] = [],
): Person[] {
  const skip = new Set(excludeIds);
  const found = index.people.filter((p) => {
    if (p.isPlaceholder || skip.has(p.id)) return false;
    const names = [p.calledName, p.legalName];
    return names.some((n) => matches(typed.calledName, n) || (typed.legalName ? matches(typed.legalName, n) : false));
  });
  // Exact names first: typing "Jojy" must offer Jojy before Joy (one letter off).
  const typedNames = [typed.calledName, typed.legalName].map(normalizeName).filter(Boolean);
  const exact = (p: Person) => [p.calledName, p.legalName].some((n) => typedNames.includes(normalizeName(n)));
  return [...found.filter(exact), ...found.filter((p) => !exact(p))];
}

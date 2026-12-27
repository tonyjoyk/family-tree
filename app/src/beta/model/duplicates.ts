import type { TreeIndex } from './graph';
import type { Id, Person } from './types';

/**
 * Duplicate warning (S4). A match is the same called name or full name in the
 * tree, ignoring case and spaces, or one letter different.
 */

export function normalizeName(s: string | undefined | null): string {
  return (s ?? '').toLowerCase().replace(/\s+/g, '');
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

function matches(typed: string, existing: string | null | undefined): boolean {
  const a = normalizeName(typed);
  const b = normalizeName(existing);
  if (!a || !b) return false;
  // Very short names: exact only, or every two-letter name would match.
  if (Math.min(a.length, b.length) <= 2) return a === b;
  return withinOneLetter(a, b);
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

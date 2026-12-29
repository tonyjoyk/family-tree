import type { TreeIndex } from './graph';
import { parentLine, parentWord, spouseLine } from './labels';
import type { Person } from './types';

/**
 * The words of "Who you are" (your-families-step1.md, sections 5.1 and 5.2): the welcome page's
 * line for a link for one person, and the list of "Which one is you?".
 */

/**
 * The welcome page's line for a named link (5.1): who she is, in at most two phrases, so she can
 * check the link is hers. Husband or wife first, then one child ("Annie's mother"), else a parent
 * ("Paul Parambil's daughter"). Null when nothing links her to anyone.
 */
export function namedLine(index: TreeIndex, p: Person): string | null {
  const phrases: string[] = [];
  const spouse = spouseLine(index, p);
  if (spouse) phrases.push(spouse);
  const child = index.children(p).find((c) => !c.isPlaceholder);
  if (child) phrases.push(`${child.calledName}'s ${parentWord(p)}`);
  else {
    const parent = parentLine(index, p);
    if (parent) phrases.push(parent);
  }
  return phrases.length ? phrases.slice(0, 2).join(' · ') : null;
}

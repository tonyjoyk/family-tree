import { familyLabel } from './labels';
import { sayName } from './manyTrees';

/**
 * Share (sharing v3 spec 3.1, story 1): the sheet's title and the WhatsApp message.
 */

/** The site's address without https:// and the tree's path, as people type it: "veeduapp.vercel.app". */
export const siteOf = (link: string) => link.replace(/^https?:\/\//, '').replace(/\/t\/.*$/, '');

/** "Share the Parambil tree". */
export const shareTitle = (treeName: string) => `Share the ${sayName(treeName)} tree`;

/**
 * The WhatsApp message: three lines with a blank line between, so the fallback line stands apart from
 * the long link. Line 2 follows the live Start page ("Join a family tree") until story 7 ships "Find
 * your family". The site comes from the link, which comes from the page's address.
 */
export function shareMessage(treeName: string, link: string, code?: string): string {
  const lines = [`This is our ${familyLabel(treeName)} tree on Veedu. Open it and add the people you know: ${link}`];
  if (code) lines.push(`If the link doesn't open, go to ${siteOf(link)}, tap Join a family tree, find ${sayName(treeName)} and type the code ${code}.`);
  lines.push('Please share it only with family.');
  return lines.join('\n\n');
}

/** The quiet line under the code in the Share sheet: what families are told about privacy today. */
export const shareWarning = (code: string | undefined) => (code ? 'Anyone with the link or the code can see and change this tree.' : 'Anyone with the link can see and change this tree.');

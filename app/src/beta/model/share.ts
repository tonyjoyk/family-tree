import { familyLabel } from './labels';
import { sayName } from './manyTrees';

/**
 * Share (sharing v3 spec 3.1, story 1): the sheet's title and the WhatsApp message.
 */

/** The site's address without https:// and the tree's path, as people type it: "veeduapp.vercel.app". */
export const siteOf = (link: string) => link.replace(/^https?:\/\//, '').replace(/\/t\/.*$/, '');

/** "Share the Parambil tree". */
export const shareTitle = (treeName: string) => `Share the ${sayName(treeName)} tree`;

/** The WhatsApp message. The site comes from the link, which comes from the page's address. */
export function shareMessage(treeName: string, link: string, code?: string): string {
  const lines = [`This is our ${familyLabel(treeName)} tree on Veedu. Open it and add the people you know: ${link}`];
  if (code) lines.push(`If the link doesn't open: go to ${siteOf(link)}, find ${sayName(treeName)} and type the code ${code}.`);
  lines.push('Please share it only with family.');
  return lines.join('\n');
}

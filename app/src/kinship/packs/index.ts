import { enPack } from './en';
import { mlChristianPack } from './ml-christian';
import type { TermPack } from './types';

export type { TermPack } from './types';
export { fillName, lookupCode } from './types';
export { enPack } from './en';
export { mlChristianPack } from './ml-christian';

/** Every pack the app offers, in the order shown in settings. Add new packs here. */
export const TERM_PACKS: readonly TermPack[] = [enPack, mlChristianPack];

/** Used when neither the phone nor the family data names a pack. */
export const DEFAULT_TERM_PACK_ID = enPack.id;

/** The pack with this id, or English if the id is unknown. */
export function getTermPack(id: string | null | undefined): TermPack {
  return TERM_PACKS.find((p) => p.id === id) ?? enPack;
}

/** "Appa and Amma". The row title on "What do you call them?" (O5, O9). */
export function packChoiceTitle(pack: TermPack): string {
  return `${pack.preview.father} and ${pack.preview.mother}`;
}

/** "Malayalam words, Kerala Christian. Also Appachan, Ammachi, Chettan, Chechi." */
export function packChoiceSubline(pack: TermPack): string {
  return pack.preview.more.length ? `${pack.wordsLine}. Also ${pack.preview.more.join(', ')}.` : `${pack.wordsLine}.`;
}

/**
 * The packs in the order shown on "What do you call them?": packs whose
 * language matches the phone's language first, then the rest, each group in
 * registry order. The phone language never preselects a pack.
 */
export function packsForDevice(locale: string | null | undefined, packs: readonly TermPack[] = TERM_PACKS): TermPack[] {
  const lang = (locale ?? '').toLowerCase().split(/[-_]/)[0];
  if (!lang) return [...packs];
  const match = packs.filter((p) => p.languages.includes(lang));
  return [...match, ...packs.filter((p) => !match.includes(p))];
}

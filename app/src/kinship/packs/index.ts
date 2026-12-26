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

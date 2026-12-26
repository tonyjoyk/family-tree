/**
 * A term pack: the words one language or community uses for relatives.
 *
 * The engine is language-neutral. It finds the path, the kin code (see
 * path.ts), the side and elder/younger. A pack only maps kin codes to words
 * and says how people of your own generation are addressed. Nothing else in
 * the app depends on the language.
 *
 * Kin code letters: F M P (parents), S D C (children), B Z G (siblings),
 * H W E (spouses). A sibling letter can carry `e` (elder) or `y` (younger)
 * relative to the person before it: `FeB` is Dad's elder brother.
 */
export interface TermPack {
  /** Stable id stored in settings, e.g. "ml-christian". */
  id: string;
  /** Shown in settings, e.g. "Malayalam (Kerala Christian)". */
  name: string;
  /** One line on what the pack covers and who checked it. */
  description: string;
  /** Short name for the Home foot line: "Family words: Malayalam, Kerala Christian". */
  label: string;
  /** First half of the O5 sub-line: "Malayalam words, Kerala Christian". */
  wordsLine: string;
  /**
   * Language codes (BCP 47 primary tags, e.g. "ml", "en"). Used only to order
   * the choices on "What do you call them?": packs matching the phone's
   * language come first. Nothing is ever preselected from it.
   */
  languages: readonly string[];
  /**
   * The words shown when choosing a pack (O5): the pack's word for a father
   * and a mother ("Appa and Amma"), and four more ("Also Appachan, Ammachi,
   * Chettan, Chechi."). A new pack adds a row with no screen change.
   */
  preview: { father: string; mother: string; more: readonly string[] };
  /** The word for the day someone passed away (Ormma, Remembrance day). */
  remembranceDay: string;
  /**
   * Kin code to word. `{name}` is replaced by the person's called name
   * ("Uncle {name}" gives "Uncle Josekutty"). A code without e/y matches
   * both elder and younger, so `MB: 'Ammachan'` covers MeB and MyB.
   * Leave a relation out when there is no agreed word: the app then shows the
   * called name, never a guess.
   */
  table: Readonly<Record<string, string>>;
  /**
   * Elder brothers, sisters and cousins, and their husbands and wives: the
   * called name plus this word ("Annu Chechi"). When elder or younger is not
   * known the app asks for birth order. Null means everyone of your own
   * generation is called by name.
   */
  elderSuffix: { male: string; female: string } | null;
  /**
   * Add "Dad's side" or "Mom's side" to a word that is the same on both sides
   * and has no name in it ("Grandpa (Dad's side)").
   */
  qualifySide: boolean;
}

const AGE_PREFIX = /[ey](?=[BZG])/g;

/** The word template for a kin code: the exact code first, then the code without elder/younger. */
export function lookupCode(table: Readonly<Record<string, string>>, code: string): string | undefined {
  return table[code] ?? table[code.replace(AGE_PREFIX, '')];
}

/** Fill `{name}`. With no name, "Uncle {name}" becomes "Uncle". */
export function fillName(template: string, name: string | null): string {
  if (!template.includes('{name}')) return template;
  if (name) return template.replace('{name}', name);
  return template.replace(/\s*\{name\}\s*/, ' ').trim();
}

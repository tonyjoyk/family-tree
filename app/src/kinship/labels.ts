import { formatAge } from '../model/dates';
import type { Gender, Person } from '../model/types';
import type { HouseTag } from './category';
import type { Relation } from './relations';
import type { Term } from './terms';

/**
 * Copy helpers shared by every screen, so wording stays identical everywhere.
 * Rules: ux-design-specification.md sections 2.2, 2.6, 4 and 6.1.
 */

export const NAME_NOT_ADDED = 'Name not added';

export function displayName(p: Pick<Person, 'calledName'>): string {
  return p.calledName ?? NAME_NOT_ADDED;
}

export function initialOf(p: Pick<Person, 'calledName'>): string {
  return p.calledName ? p.calledName.trim().charAt(0).toUpperCase() : '';
}

export function objectPronoun(g: Gender): string {
  return g === 'male' ? 'him' : g === 'female' ? 'her' : 'them';
}

export function possessive(g: Gender): string {
  return g === 'male' ? 'his' : g === 'female' ? 'her' : 'their';
}

export function Possessive(g: Gender): string {
  const p = possessive(g);
  return p.charAt(0).toUpperCase() + p.slice(1);
}

/**
 * The "You call" line, split so the UI can bold `word`.
 * - "You call him **Achachan**"
 * - "You call him **Grandpa (Dad's side)**" (English pack)
 * - "Annu calls him **Appa**" (N1, married-in viewer)
 * - "**Achachan or Kochachan?** Add birth order" (D15): `unsure` is true and
 *   `action` holds the link words
 * Null for the viewer themself.
 */
export interface CallLine {
  lead: string;
  word: string;
  /** The word is the person's own name because they are younger ("by his name" in Details). */
  byName: boolean;
  unsure: boolean;
  action: string | null;
  /** Plain text for screen readers: "You call him Achachan." */
  text: string;
}

export function callLine(person: Pick<Person, 'gender'>, term: Term): CallLine | null {
  const him = objectPronoun(person.gender);
  const make = (lead: string, word: string, extra: Partial<CallLine> = {}): CallLine => ({
    lead,
    word,
    byName: false,
    unsure: false,
    action: null,
    text: `${lead} ${word}`.trim(),
    ...extra,
  });
  switch (term.kind) {
    case 'self':
      return null;
    case 'word':
      return make(`You call ${him}`, term.qualifier ? `${term.word} (${term.qualifier})` : term.word, {
        byName: term.source === 'byName',
      });
    case 'fallback':
      return make(`You call ${him}`, term.word);
    case 'spouseCalls':
      return make(`${term.spouseName} calls ${him}`, term.word);
    case 'unsure': {
      const word = `${term.candidates.join(' or ')}?`;
      return make('', word, { unsure: true, action: 'Add birth order', text: `${word} Add birth order` });
    }
    case 'none':
      return make(`You call ${him}`, NAME_NOT_ADDED);
  }
}

/**
 * The word for titles, trail crumbs and "See ... family" rows (P13):
 * the viewer's word if there is a confirmed one, else the called name.
 * "Annu Chechi", "Achachan", "Josekutty" (for Bibin).
 */
export function familyWord(person: Pick<Person, 'calledName'>, term: Term | undefined): string {
  if (term?.kind === 'word') return term.word;
  return displayName(person);
}

/** "Annu Chechi's family". */
export function familyTitle(person: Pick<Person, 'calledName'>, term: Term | undefined): string {
  return `${familyWord(person, term)}'s family`;
}

/** "Annu Chechi's elder son, age 8". Age only for under-18s (spec 2.2). */
export function lineWithAge(relation: Pick<Relation, 'relationshipLine' | 'age'>): string {
  const { relationshipLine, age } = relation;
  if (age == null || age >= 18) return relationshipLine;
  return age < 1 ? `${relationshipLine}, ${formatAge(0)}` : `${relationshipLine}, age ${age}`;
}

/** "Married in, from the Chiramel family" / "From the Chempakamattom family". */
export function houseTagText(tag: HouseTag): string | null {
  if (!tag) return null;
  return tag.kind === 'marriedIn' ? `Married in, from the ${tag.houseName} family` : `From the ${tag.houseName} family`;
}

/** "Your cousin. Achachan's daughter" for a search row. */
export function searchLine(relation: Pick<Relation, 'relationshipLine' | 'anchorLine' | 'age'>): string {
  const base = lineWithAge(relation);
  return relation.anchorLine ? `${base}. ${relation.anchorLine}` : base;
}

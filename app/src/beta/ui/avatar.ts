import { familyTint, veedu } from '@/theme/veeduTokens';

/**
 * Avatar figures (avatar v2, option B2; DESIGN.md "Avatar"). Pure: no React Native here, so the
 * choice of mark, its colours, the SVG and the row label are unit-tested.
 *
 * Our own drawing on a 24 grid after Tony's sample and the Health Icons "person" outline (CC0 1.0
 * Universal, github.com/resolvetosavelives/healthicons, licence read 27 Dec 2026), copied from
 * design/wireframes/avatar-v2/svg/figure-man.svg and figure-woman.svg. Head and shoulders, no face,
 * round caps and joins; the hair is the one fill in each (short swept hair, a bob). Two figures
 * only: a person with no gender added keeps the letter.
 */

export type Gender = 'm' | 'f' | null | undefined;

/** Shoulders: one short arc, the same for both. */
const SHOULDERS = '<path d="M3.5 21.8C4.6 19.7 7.9 18.6 12 18.6s7.4 1.1 8.5 3.2"/>';

/** The figures' paths. The hair is the one fill: `fill="currentColor"` on that path only. */
export const FIGURE_PATHS = {
  man: `${SHOULDERS}<circle cx="12" cy="9" r="6"/><path fill="currentColor" stroke="none" d="M6.1 10.1A6 6 0 1 1 17.97 8.6C16.9 7.9 15.2 6.9 13.6 5.3C12.3 7.6 9.6 9.4 6.1 10.1Z"/>`,
  woman: `${SHOULDERS}<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 .7C16.3.7 19.3 3.5 19.8 7.5C20 9.2 20.6 10.2 21.6 11C22.3 11.6 22 12.6 21.1 12.8C19.9 13.1 18.6 13.2 17.4 13.3C16.4 15 14.4 16 12 16S7.6 15 6.6 13.3C5.4 13.2 4.1 13.1 2.9 12.8C2 12.6 1.7 11.6 2.4 11C3.4 10.2 4 9.2 4.2 7.5C4.7 3.5 7.7.7 12 .7ZM12.1 3.6C11 5.6 9.4 7 7.3 7.6V10.8C7.3 12 9.4 12.9 12 12.9S16.9 12 16.9 10.8V7.6C14.9 7 13.2 5.6 12.1 3.6Z"/>`,
} as const;

export type Figure = keyof typeof FIGURE_PATHS;

export type AvatarMark = { kind: 'figure'; figure: Figure } | { kind: 'letter'; letter: string };

/**
 * What an avatar shows (a photo first, drawn by the view; then the figure; then the letter):
 * - a family (square): its first letter;
 * - a man or a woman: the figure, "Name not added" too;
 * - no gender added: the first letter; "Name not added" with none: "?".
 */
export function avatarMark(o: { name: string; gender?: Gender; placeholder?: boolean; square?: boolean }): AvatarMark {
  if (o.square) return { kind: 'letter', letter: (o.name.trim()[0] ?? '?').toUpperCase() };
  if (o.gender === 'm' || o.gender === 'f') return { kind: 'figure', figure: o.gender === 'm' ? 'man' : 'woman' };
  return { kind: 'letter', letter: o.placeholder ? '?' : (o.name.trim()[0] ?? '?').toUpperCase() };
}

/**
 * An avatar's colours (B2): the circle's ground and the figure's or letter's colour. A person's
 * colour says man or woman, never the family; family squares keep their family's tint.
 * - man: `manInk` on `manTint`; woman: `womanInk` on `womanTint`; no gender: the letter in `inkMuted` on slate;
 * - "Name not added": white, the figure in its man or woman ink, or "?" in `inkMuted`;
 * - a family square: its tint (slate with no family) and `ink`.
 * The inks are for the figure only, never for text (DESIGN.md "Avatar").
 */
export function avatarPaint(o: { gender?: Gender; placeholder?: boolean; square?: boolean; tintIndex?: number }): { ground: string; mark: string } {
  const c = veedu.color;
  if (o.square) {
    const i = o.tintIndex ?? -1;
    const tint = i < 0 ? veedu.familyTints[veedu.familyTints.length - 1] : familyTint(i);
    return { ground: tint.bg, mark: tint.ink };
  }
  const man = o.gender === 'm';
  const woman = o.gender === 'f';
  if (o.placeholder) return { ground: c.bg, mark: man ? c.manInk : woman ? c.womanInk : c.inkMuted };
  if (man) return { ground: c.manTint, mark: c.manInk };
  if (woman) return { ground: c.womanTint, mark: c.womanInk };
  // The letter in inkMuted (7.3:1 on slate), so it does not pull the eye before the name (built audit fix 2).
  return { ground: c.memoryTint, mark: c.inkMuted };
}

/**
 * The figure's box and stroke for an avatar: 32 in a 48 circle, 48 in a 72 one (wireframe audit
 * fix 1), with the stroke set per size so it lands on 2 and 2.5 px (it never scales to 3.75 at 72).
 */
export function figureBox(avatarSize: number): { box: number; strokeWidth: number } {
  if (avatarSize >= 72) return { box: Math.round((avatarSize * 48) / 72), strokeWidth: 1.25 };
  return { box: Math.round((avatarSize * 32) / 48), strokeWidth: 1.5 };
}

/** The SVG of a figure in `color` (set on the root, so the hair's currentColor and the strokes follow it). */
export function figureSvg(figure: Figure, color: string, avatarSize = 48): string {
  const { box, strokeWidth } = figureBox(avatarSize);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${box}" height="${box}" viewBox="0 0 24 24" fill="none" color="${color}" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${FIGURE_PATHS[figure]}</svg>`;
}

/**
 * The name part of a row's screen-reader label (DESIGN.md "Avatar"; spec section 1, audit 1-m1).
 * Decided from the relation the second line was built from, not from its words: when it names a
 * gendered relation (son, wife, "Father"…) nothing is added; otherwise "man" or "woman" follows the
 * name. No gender: nothing, never "unknown".
 */
export function nameWithGender(name: string, gender: Gender, lineNamesRelation: boolean): string {
  if (lineNamesRelation || (gender !== 'm' && gender !== 'f')) return name;
  return `${name}, ${gender === 'm' ? 'man' : 'woman'}`;
}

/**
 * A find-screen row's label (code review M2): the name and real name, the gender rule, then the line
 * as a pause ("Annie, woman, Kokkad family, not linked yet. Links Annie as Tina's mother.").
 */
export function findRowLabel(o: { name: string; realName?: string | null; gender?: Gender; inMemory?: boolean; line: string; relation: boolean; does: string }): string {
  return `${nameWithGender(withRealName(o.name, o.realName), o.gender, o.relation)}${o.inMemory ? ', in memory' : ''}, ${spoken(o.line.replace(/ · can't be linked$/, ''))}. ${o.does}`;
}

/**
 * A label for the row of "You" (your-families step 1, 5.7; RULES 8.6): "you" is heard right after
 * her name, "Elsa, you. Joseph's wife, age 58.", in a label a screen built itself too.
 */
export function withYou(label: string, name: string): string {
  return label.startsWith(name) ? `${name}, you${label.slice(name.length)}` : `${name}, you. ${label}`;
}

/** "Peramachi, Monamma": the real name is heard right after the name, in the same stop (real names audit F6). */
const withRealName = (name: string, real?: string | null) => (real ? `${name}, ${real}` : name);

/** A row's line as heard: its dots are pauses ("Achachen's wife, age 80"). */
const spoken = (line: string) => line.replace(/ · /g, ', ');

/** A Dates row's label (code review M2): "Joy, man · Birthday · 14 August · turns 62". The line names no relation. */
export function dateRowLabel(o: { name: string; gender?: Gender; text: string }): string {
  return o.text.startsWith(o.name) ? `${nameWithGender(o.name, o.gender, false)}${o.text.slice(o.name.length)}` : o.text;
}

/**
 * A person row's label, one stop (real names audit, F6): "Peramachi, Monamma. Achachen's wife, age 80.",
 * "Ouseph, man, in memory. Kokkad family, about 88.", "Thomas. Ouseph's son, age 59. Annie's husband."
 */
export function rowLabel(o: { name: string; realName?: string | null; gender?: Gender; lineNamesRelation?: boolean; inMemory?: boolean; line?: string | null; extraLine?: string | null; you?: boolean }): string {
  const who = nameWithGender(withRealName(o.you ? `${o.name}, you` : o.name, o.realName), o.gender, !!o.lineNamesRelation) + (o.inMemory ? ', in memory' : '');
  return `${[who, o.line ? spoken(o.line) : null, o.extraLine ? spoken(o.extraLine) : null].filter(Boolean).join('. ')}.`;
}

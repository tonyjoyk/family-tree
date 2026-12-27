/**
 * Avatar figures (backlog batch 1, item 1; DESIGN.md "Avatar"). Pure: no React Native here, so the
 * choice of mark, the SVG and the row label are unit-tested.
 *
 * Our own drawing on a 24 grid after the Health Icons "person" outline (CC0 1.0 Universal,
 * github.com/resolvetosavelives/healthicons, licence read 27 Dec 2026), copied from
 * design/wireframes/backlog-batch-1/svg/. Head and shoulders, no face, round caps and joins.
 * Two figures only: a person with no gender added keeps the letter.
 */

export type Gender = 'm' | 'f' | null | undefined;

/** Shoulders, open at the bottom (cut by the circle). */
const SHOULDERS = '<path d="M4.5 22.5c0-4.2 3.4-6.5 7.5-6.5s7.5 2.3 7.5 6.5"/>';

/** The figures' paths. The man's cap is the one fill in the set: `fill="currentColor"` on that path only (audit B3). */
export const FIGURE_PATHS = {
  man: `${SHOULDERS}<circle cx="12" cy="8.5" r="4.5"/><path fill="currentColor" d="M7.76 7A4.5 4.5 0 0 1 16.24 7Z"/>`,
  woman: `${SHOULDERS}<path d="M6.6 13.6C6.1 12.2 5.5 10.6 5.5 9a6.5 6.5 0 0 1 13 0c0 1.6-.6 3.2-1.1 4.6"/><circle cx="12" cy="9.6" r="3.9"/>`,
} as const;

export type Figure = keyof typeof FIGURE_PATHS;

export type AvatarMark = { kind: 'figure'; figure: Figure; faint: boolean } | { kind: 'letter'; letter: string };

/**
 * What an avatar shows (photo first, next batch; then the figure; then the letter):
 * - a family (square): its first letter;
 * - a man or a woman: the figure; "Name not added" with a gender: the same figure, faint;
 * - no gender added: the first letter; "Name not added" with none: "?".
 */
export function avatarMark(o: { name: string; gender?: Gender; placeholder?: boolean; square?: boolean }): AvatarMark {
  const letter = o.placeholder ? '?' : (o.name.trim()[0] ?? '?').toUpperCase();
  if (o.square) return { kind: 'letter', letter: (o.name.trim()[0] ?? '?').toUpperCase() };
  if (o.gender === 'm' || o.gender === 'f') return { kind: 'figure', figure: o.gender === 'm' ? 'man' : 'woman', faint: !!o.placeholder };
  return { kind: 'letter', letter };
}

/**
 * The figure's box and stroke for an avatar: 28 in a 48 circle, 42 in a 72 one, with the stroke set
 * per size so it lands on 2 and 2.5 px (it never scales to 3.5 at 72).
 */
export function figureBox(avatarSize: number): { box: number; strokeWidth: number } {
  if (avatarSize >= 72) return { box: Math.round((avatarSize * 42) / 72), strokeWidth: 1.4286 };
  return { box: Math.round((avatarSize * 28) / 48), strokeWidth: 1.7143 };
}

/** The SVG of a figure in `color` (set on the root, so the cap's currentColor and the strokes follow it). */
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
 * A find-screen row's label (code review M2): the name by the gender rule, then the line as a pause
 * ("Annie, woman, Kokkad family, not linked yet. Links Annie as Tina's mother.").
 */
export function findRowLabel(o: { name: string; gender?: Gender; line: string; relation: boolean; does: string }): string {
  return `${nameWithGender(o.name, o.gender, o.relation)}, ${o.line.replace(/ · can't be linked$/, '').replace(/ · /g, ', ')}. ${o.does}`;
}

/** A Dates row's label (code review M2): "Joy, man · Birthday · 14 August · turns 62". The line names no relation. */
export function dateRowLabel(o: { name: string; gender?: Gender; text: string }): string {
  return o.text.startsWith(o.name) ? `${nameWithGender(o.name, o.gender, false)}${o.text.slice(o.name.length)}` : o.text;
}

/** A person row's label: "Ouseph, man. In memory. Kokkad family · about 88", "Tony. Joy's son · age 36". */
export function rowLabel(o: { name: string; gender?: Gender; lineNamesRelation?: boolean; inMemory?: boolean; line?: string | null; extraLine?: string | null }): string {
  return [nameWithGender(o.name, o.gender, !!o.lineNamesRelation), o.inMemory ? 'In memory' : null, o.line, o.extraLine].filter(Boolean).join('. ');
}

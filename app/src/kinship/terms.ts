import type { FamilyGraph } from '../model/graph';
import type { Person, PersonId } from '../model/types';
import type { Category } from './category';
import { enPack, fillName, lookupCode, type TermPack } from './packs';
import { kinCode, type KinStep } from './path';

/**
 * The "You call" word, from the viewer's term pack (see packs/).
 *
 * This file holds the language-neutral rules; the words come from the pack.
 * Where a pack has no word for a relation, the engine does not invent one:
 * it falls back to the called name (spec 2.6 and open question 5). When elder
 * or younger decides the word and is not known, it says so (D15) rather than
 * guess: "Achachan or Kochachan? Add birth order".
 *
 * Precedence: per-person override, family-wide code override, the pack's
 * table and rules below, then the called name.
 */

export type Term =
  | { kind: 'self' }
  /** A real word: from the table, a rule ("Annu Chechi"), an override, or "by name" for younger people. */
  | {
      kind: 'word';
      word: string;
      source: 'table' | 'rule' | 'byName' | 'override';
      /** "Dad's side" when the pack uses the same word on both sides ("Grandpa"). */
      qualifier?: string;
    }
  /** No family word is known; the called name is shown. Not a confirmed word. */
  | { kind: 'fallback'; word: string }
  /** Elder or younger decides the word and is not known (D15). */
  | { kind: 'unsure'; candidates: string[] }
  /** N1 rule: a spouse's relative with no word for the viewer. "Annu calls him Appa". */
  | { kind: 'spouseCalls'; spouseId: PersonId; spouseName: string; word: string }
  /** A placeholder with no table word and no name. */
  | { kind: 'none' };

export interface TermOverrides {
  /** "Everyone calls Josekutty Valiyappachan". Wins over everything. */
  byPerson?: Record<PersonId, string>;
  /** "In our family F is Achan, not Appa". Merged over the pack's table. */
  byCode?: Record<string, string>;
}

export interface TermContext {
  graph: FamilyGraph;
  viewerId: PersonId;
  /** The words to use. Defaults to English. */
  pack?: TermPack;
  overrides?: TermOverrides;
  /**
   * For the N1 rule: the spouse's own term for a person. Supplied by
   * relations.ts, which builds the spouse's table on demand.
   */
  spouseTerm?: (spouseId: PersonId, targetId: PersonId) => Term | undefined;
}

export function isConfirmedWord(term: Term): term is Extract<Term, { kind: 'word' }> {
  return term.kind === 'word';
}

export function resolveTerm(ctx: TermContext, target: Person, steps: KinStep[], category: Category): Term {
  const { graph, viewerId } = ctx;
  const pack = ctx.pack ?? enPack;
  if (steps.length === 0 || target.id === viewerId) return { kind: 'self' };

  const personOverride = ctx.overrides?.byPerson?.[target.id];
  if (personOverride) return { kind: 'word', word: personOverride, source: 'override' };

  const name = target.calledName;
  const byName = (): Term => (name ? { kind: 'word', word: name, source: 'byName' } : { kind: 'none' });
  const fallback = (): Term => (name ? { kind: 'fallback', word: name } : { kind: 'none' });
  const kinds = steps.map((s) => s.kind);
  const allChildren = (from: number, to = steps.length) => kinds.slice(from, to).every((k) => k === 'child');

  // 1. Through the viewer's spouse.
  if (steps[0].kind === 'spouse') {
    if (steps.length === 1) return byName(); // own husband or wife: by name
    if (category !== 'blood') {
      const spouse = graph.require(steps[0].to);
      const theirs = ctx.spouseTerm?.(spouse.id, target.id);
      if (theirs && theirs.kind === 'word') {
        const word = theirs.qualifier ? `${theirs.word} (${theirs.qualifier})` : theirs.word;
        return { kind: 'spouseCalls', spouseId: spouse.id, spouseName: spouse.calledName ?? '', word };
      }
      return fallback();
    }
  }

  // 2. Descendants, and their spouses: by name.
  if (allChildren(0)) return byName();
  if (kinds[kinds.length - 1] === 'spouse' && steps.length >= 2 && allChildren(0, steps.length - 1)) return byName();

  // 3. Brothers, sisters and cousins, their children, and their spouses.
  const coreLength = kinds[0] === 'sibling' ? 1 : kinds[0] === 'parent' && kinds[1] === 'sibling' && kinds[2] === 'child' ? 3 : 0;
  if (coreLength) {
    const core = graph.require(steps[coreLength - 1].to);
    const rest = steps.slice(coreLength);
    const seniority = graph.seniority(core.id, viewerId);
    if (rest.length === 0) return elderOrName(target, seniority, pack);
    if (rest.every((s) => s.kind === 'child')) return byName();
    if (rest.length === 1 && rest[0].kind === 'spouse') return elderOrName(target, seniority, pack);
    if (rest[rest.length - 1].kind === 'spouse' && rest.slice(0, -1).every((s) => s.kind === 'child')) return byName();
  }

  // 4. Table lookup on the kin code.
  const table = packTable(pack, ctx.overrides);
  const fromTable = lookupTable(steps, table, name);
  if (fromTable) {
    const qualifier = pack.qualifySide && fromTable.kind === 'word' ? sideQualifier(steps, table) : undefined;
    return qualifier && fromTable.kind === 'word' ? { ...fromTable, qualifier } : fromTable;
  }

  // 5. No word known.
  return fallback();
}

/** The pack's table with the family's code overrides on top. */
export function packTable(pack: TermPack, overrides?: TermOverrides): Record<string, string> {
  return { ...pack.table, ...(overrides?.byCode ?? {}) };
}

/**
 * "Dad's side" or "Mom's side" when the word is the same on the other side and
 * has no name in it, so "Grandpa" alone would be ambiguous.
 */
function sideQualifier(steps: KinStep[], table: Record<string, string>): string | undefined {
  const code = kinCode(steps);
  const first = code[0];
  if (first !== 'F' && first !== 'M') return undefined;
  const mine = lookupCode(table, code);
  const mirror = lookupCode(table, (first === 'F' ? 'M' : 'F') + code.slice(1));
  if (!mine || mine !== mirror || mine.includes('{name}')) return undefined;
  return first === 'F' ? "Dad's side" : "Mom's side";
}

/**
 * Elder: name plus the pack's elder word (Chettan, Chechi). Younger: by name.
 * Unknown: say so. A pack with no elder word calls everyone by name.
 */
function elderOrName(target: Person, seniority: 'older' | 'younger' | 'unknown', pack: TermPack): Term {
  const name = target.calledName;
  if (!pack.elderSuffix) return name ? { kind: 'word', word: name, source: 'byName' } : { kind: 'none' };
  const suffix = target.gender === 'unknown' ? null : pack.elderSuffix[target.gender];
  const elderWord = suffix ? (name ? `${name} ${suffix}` : suffix) : null;
  if (seniority === 'younger') return name ? { kind: 'word', word: name, source: 'byName' } : { kind: 'none' };
  if (seniority === 'older' && elderWord) return { kind: 'word', word: elderWord, source: 'rule' };
  if (seniority === 'unknown' && elderWord && name) return { kind: 'unsure', candidates: [elderWord, name] };
  return name ? { kind: 'fallback', word: name } : { kind: 'none' };
}

/**
 * Look the kin code up. When a sibling's elder/younger is unknown, try both:
 * the same word either way is a confirmed word (Ammachan); two different
 * words are 'unsure' (Achachan or Kochachan?); one word and one gap is
 * 'unsure' between the word and the called name.
 */
function lookupTable(steps: KinStep[], table: Record<string, string>, name: string | null): Term | null {
  const word = (template: string): Term => {
    const w = fillName(template, name);
    return w ? { kind: 'word', word: w, source: 'table' } : { kind: 'none' };
  };
  const exact = lookupCode(table, kinCode(steps));
  if (exact) return word(exact);

  const unknownIdx = steps
    .map((s, i) => (s.kind === 'sibling' && s.relativeAge === 'unknown' ? i : -1))
    .filter((i) => i >= 0);
  if (unknownIdx.length === 0 || unknownIdx.length > 3) return null;

  const words: (string | undefined)[] = [];
  for (let mask = 0; mask < 1 << unknownIdx.length; mask++) {
    const variant = steps.map((s, i) => {
      const bit = unknownIdx.indexOf(i);
      if (bit < 0) return s;
      return { ...s, relativeAge: (mask >> bit) & 1 ? ('younger' as const) : ('older' as const) };
    });
    words.push(lookupCode(table, kinCode(variant)));
  }
  const found = [...new Set(words.filter((w): w is string => !!w))];
  if (found.length === 0) return null;
  const allSame = found.length === 1 && words.every((w) => w === found[0]);
  if (allSame) return word(found[0]);
  const filled = [...new Set(found.map((t) => fillName(t, name)).filter(Boolean))];
  const candidates = words.some((w) => !w) && name ? [...filled, name] : filled;
  return { kind: 'unsure', candidates };
}

/** True when elder/younger changes the word for this code (used for rank words in English lines). */
export function rankChangesTerm(code: string, table: Readonly<Record<string, string>>): boolean {
  // code is written without an age prefix on the last sibling letter, e.g. "FB".
  const elder = lookupCode(table, code.replace(/([BZG])$/, 'e$1'));
  const younger = lookupCode(table, code.replace(/([BZG])$/, 'y$1'));
  return elder !== younger;
}

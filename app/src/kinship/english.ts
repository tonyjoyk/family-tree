import type { FamilyGraph } from '../model/graph';
import type { Gender, Person, PersonId } from '../model/types';
import type { KinStep } from './path';
import { kinCode } from './path';
import { rankChangesTerm, type Term } from './terms';

/**
 * English relationship lines. One line per card, relative to the viewer
 * (ruling Winston vs Sally). Examples from the wireframes:
 *   "Your father", "Your younger sister", "Dad's eldest brother",
 *   "Mom's brother", "Your cousin", "Achachan's wife",
 *   "Annu Chechi's elder son", "Valiyamma's brother",
 *   "Annu's father's younger brother" (for Bibin).
 *
 * In-law lines use a possessive chain through the nearest person the viewer
 * has a word for, two links at most (D11, Winston R3). Beyond that:
 * "From Valiyamma's family (Chiramel)".
 */

export interface EnglishContext {
  graph: FamilyGraph;
  viewerId: PersonId;
  /** The viewer's term for each person, for choosing anchors. */
  termOf: (id: PersonId) => Term | undefined;
  /** The viewer's term table (pack plus overrides). Decides when elder/younger is worth saying. */
  table?: Record<string, string>;
}

const NOUNS: Record<KinStep['kind'], Record<Gender, string>> = {
  parent: { male: 'father', female: 'mother', unknown: 'parent' },
  child: { male: 'son', female: 'daughter', unknown: 'child' },
  sibling: { male: 'brother', female: 'sister', unknown: 'brother or sister' },
  spouse: { male: 'husband', female: 'wife', unknown: 'husband or wife' },
};

export function noun(step: KinStep): string {
  const base = NOUNS[step.kind][step.gender];
  return step.kind === 'spouse' && step.unionEnd === 'divorce' ? `former ${base}` : base;
}

const ORDINALS = ['eldest', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];

/**
 * Rank word for a sibling or child step, or null.
 *
 * Sibling of X: with 3 or more in the group, "eldest" or "youngest" when the
 * person is known to be so, else "elder" or "younger" relative to X. With 2,
 * a rank word only when `pairRank` is true (the viewer's own sibling, or a
 * parent's sibling whose word depends on it, like Achachan and Kochachan).
 *
 * Child of X: among X's children of the same gender. Two: "elder" or
 * "younger". Three or more: "eldest", "youngest", or "second", "third".
 *
 * Unknown order gives no rank word (D15: "Dad's brother").
 */
export function rankWord(graph: FamilyGraph, step: KinStep, pairRank: boolean): string | null {
  if (step.kind === 'sibling') {
    const group = graph.siblingGroup(step.from);
    const others = group.filter((p) => p.id !== step.to);
    if (group.length >= 3) {
      const vs = others.map((o) => graph.seniority(step.to, o.id));
      if (vs.every((v) => v === 'older')) return 'eldest';
      if (vs.every((v) => v === 'younger')) return 'youngest';
    } else if (!pairRank) {
      return null;
    }
    if (step.relativeAge === 'older') return 'elder';
    if (step.relativeAge === 'younger') return 'younger';
    return null;
  }
  if (step.kind === 'child') {
    if (step.gender === 'unknown') return null;
    const same = graph.childrenOf(step.from).filter((c) => c.gender === step.gender);
    if (same.length < 2) return null;
    const others = same.filter((c) => c.id !== step.to);
    const vs = others.map((o) => graph.seniority(step.to, o.id));
    if (vs.some((v) => v === 'unknown')) return null;
    const olderThanMe = vs.filter((v) => v === 'younger').length; // others who are older than this child
    if (same.length === 2) return olderThanMe === 0 ? 'elder' : 'younger';
    if (olderThanMe === 0) return 'eldest';
    if (olderThanMe === same.length - 1) return 'youngest';
    return ORDINALS[olderThanMe] ?? null;
  }
  return null;
}

function withRank(rank: string | null, word: string) {
  return rank ? `${rank} ${word}` : word;
}

/** Does elder/younger change the word for this parent's sibling? e.g. FB yes (Achachan/Kochachan), MB no. */
function parentSiblingPairRank(steps: KinStep[], i: number, table: Record<string, string>): boolean {
  // steps[i] is a sibling step following a parent step.
  const code = kinCode(steps.slice(i - 1, i + 1), { withAge: false });
  return rankChangesTerm(code, table);
}

function pairRankFor(steps: KinStep[], i: number, fromViewer: boolean, table: Record<string, string>): boolean {
  const s = steps[i];
  if (s.kind !== 'sibling') return false;
  if (fromViewer && i === 0) return true; // the viewer's own brother or sister
  if (i >= 1 && steps[i - 1].kind === 'parent') return parentSiblingPairRank(steps, i, table);
  return false;
}

function isCousinAt(steps: KinStep[], i: number) {
  return steps[i]?.kind === 'parent' && steps[i + 1]?.kind === 'sibling' && steps[i + 2]?.kind === 'child';
}

/**
 * Words for a chain of steps hanging off an anchor person, as tokens:
 * [F, yB] -> ["father", "younger brother"]. A parent's sibling's child at
 * the start collapses to "cousin".
 */
function possessiveTokens(graph: FamilyGraph, steps: KinStep[], table: Record<string, string>): string[] {
  const tokens: string[] = [];
  let i = 0;
  if (isCousinAt(steps, 0)) {
    tokens.push('cousin');
    i = 3;
  }
  for (; i < steps.length; i++) {
    tokens.push(withRank(rankWord(graph, steps[i], pairRankFor(steps, i, false, table)), noun(steps[i])));
  }
  return tokens;
}

function parentWord(step: KinStep): string {
  if (step.gender === 'male') return 'Dad';
  if (step.gender === 'female') return 'Mom';
  return 'Your parent';
}

/** Lines that read from the viewer directly ("Your father", "Dad's eldest brother", "Your cousin"). */
function directLine(graph: FamilyGraph, steps: KinStep[], table: Record<string, string>): string | null {
  const k = steps.map((s) => s.kind).join('.');
  const last = steps[steps.length - 1];
  switch (k) {
    case 'parent':
    case 'spouse':
      return `Your ${noun(last)}`;
    case 'sibling':
    case 'child':
      return `Your ${withRank(rankWord(graph, last, pairRankFor(steps, 0, true, table)), noun(last))}`;
    case 'parent.parent':
      return `${parentWord(steps[0])}'s ${noun(last)}`;
    case 'parent.sibling':
      return `${parentWord(steps[0])}'s ${withRank(rankWord(graph, last, pairRankFor(steps, 1, true, table)), noun(last))}`;
    case 'parent.sibling.child':
      return 'Your cousin';
    case 'child.child':
      return last.gender === 'male' ? 'Your grandson' : last.gender === 'female' ? 'Your granddaughter' : 'Your grandchild';
    case 'child.spouse':
      return steps[0].gender === 'female' && last.gender === 'male'
        ? 'Your son-in-law'
        : steps[0].gender === 'male' && last.gender === 'female'
          ? 'Your daughter-in-law'
          : `Your ${noun(steps[0])}'s ${noun(last)}`;
    default:
      return null;
  }
}

/** A person the viewer has a word for can anchor a line. The label is that word (or the called name if unsure). */
function anchorLabel(term: Term | undefined, person: Person): string | null {
  if (!term) return null;
  if (term.kind === 'word') return term.word;
  if (term.kind === 'unsure') return person.calledName;
  return null;
}

export interface AnchorResult {
  anchorId: PersonId;
  text: string;
}

/**
 * Walk back from the target to the nearest person on the path the viewer has
 * a word for. "Annu Chechi's elder son", "Achachan's wife", "Kuttan's son".
 */
export function anchorPhrase(ctx: EnglishContext, steps: KinStep[]): AnchorResult | null {
  const { graph } = ctx;
  const table = ctx.table ?? {};
  const target = graph.require(steps[steps.length - 1].to);
  for (let j = steps.length - 2; j >= 0; j--) {
    const anchorId = steps[j].to;
    const anchor = graph.require(anchorId);
    const label = anchorLabel(ctx.termOf(anchorId), anchor);
    if (!label) continue;
    const tokens = possessiveTokens(graph, steps.slice(j + 1), table);
    if (tokens.length <= 2) return { anchorId, text: `${label}'s ${tokens.join("'s ")}` };
    const house = graph.house(target.houseId)?.name;
    return { anchorId, text: house ? `From ${label}'s family (${house})` : `From ${label}'s family` };
  }
  return null;
}

/** Last resort: read the whole path from the viewer. "Dad's father's father". */
function viewerChain(graph: FamilyGraph, steps: KinStep[], table: Record<string, string>): string {
  const [first, ...rest] = steps;
  const head = first.kind === 'parent' ? parentWord(first) : `Your ${noun(first)}`;
  const tail = possessiveTokens(graph, rest, table);
  return [head, ...tail].join("'s ");
}

export interface EnglishLines {
  /** The one line on a card. */
  relationshipLine: string;
  /** For cousins: "Achachan's daughter", used on search rows after "Your cousin." */
  anchorLine: string | null;
  anchorId: PersonId | null;
}

export function relationshipLines(ctx: EnglishContext, steps: KinStep[]): EnglishLines {
  if (steps.length === 0) return { relationshipLine: 'You', anchorLine: null, anchorId: null };
  const table = ctx.table ?? {};
  const direct = directLine(ctx.graph, steps, table);
  const anchored = steps.length >= 2 ? anchorPhrase(ctx, steps) : null;
  if (direct) {
    const isCousin = direct === 'Your cousin';
    return {
      relationshipLine: direct,
      anchorLine: isCousin && anchored ? anchored.text : null,
      anchorId: isCousin && anchored ? anchored.anchorId : null,
    };
  }
  if (anchored) return { relationshipLine: anchored.text, anchorLine: null, anchorId: anchored.anchorId };
  return { relationshipLine: viewerChain(ctx.graph, steps, table), anchorLine: null, anchorId: null };
}

export interface ChainStep {
  personId: PersonId;
  /** "Your father", "his eldest brother", "her elder son". */
  text: string;
  /** What the viewer calls this person, or their called name. */
  word: string;
}

/** Details, "How you are related": one row per step, each person named. */
export function relationshipChain(ctx: EnglishContext, steps: KinStep[]): ChainStep[] {
  const { graph } = ctx;
  const table = ctx.table ?? {};
  return steps.map((s, i) => {
    const person = graph.require(s.to);
    const rank = rankWord(graph, s, pairRankFor(steps, i, true, table));
    const label = withRank(rank, noun(s));
    const text = i === 0 ? `Your ${label}` : `${possessivePronoun(graph.require(s.from).gender)} ${label}`;
    const term = ctx.termOf(s.to);
    const word = term?.kind === 'word' || term?.kind === 'fallback' ? term.word : person.calledName ?? 'Name not added';
    return { personId: s.to, text, word };
  });
}

export function possessivePronoun(g: Gender): string {
  return g === 'male' ? 'his' : g === 'female' ? 'her' : 'their';
}

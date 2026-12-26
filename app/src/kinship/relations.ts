import { ageOn } from '../model/dates';
import type { FamilyGraph } from '../model/graph';
import type { PersonId } from '../model/types';
import { computeCategory, computeHouseTag, computeSide, type Category, type HouseTag, type Side } from './category';
import { relationshipChain, relationshipLines, type ChainStep } from './english';
import { canonicalSteps, kinCode, shortestPaths, type KinStep } from './path';
import { enPack, type TermPack } from './packs';
import { packTable, resolveTerm, type Term, type TermOverrides } from './terms';

/**
 * The per-viewer relations table (kickoff, Winston R2): one row per person
 * with path, kin code, side, "You call" term, relationship line and the
 * married-in flag. Rebuild it after every edit or viewer change; every label
 * is then a lookup. A full rebuild is a few milliseconds for the sample and
 * tens of milliseconds for 3,000 people.
 */
export interface Relation {
  personId: PersonId;
  viewerId: PersonId;
  isSelf: boolean;
  /** People on the canonical path, viewer excluded, this person last. */
  path: PersonId[];
  steps: KinStep[];
  /** e.g. "FeBD" (see path.ts). Empty for the viewer. */
  kinCode: string;
  side: Side;
  category: Category;
  /** Married in, relative to this viewer (D10, Winston's amendment). */
  marriedIn: boolean;
  /** FocusCard and Details only. */
  houseTag: HouseTag;
  term: Term;
  /** One line for a card: "Annu Chechi's elder son". Age is added by the UI helpers. */
  relationshipLine: string;
  /** For cousins: "Achachan's daughter". */
  anchorLine: string | null;
  /** The person a possessive line hangs off, if any. */
  anchorId: PersonId | null;
  /** Details, "How you are related". */
  chain: ChainStep[];
  /** Age in whole years today, or null. */
  age: number | null;
  /** [marriage hops, edges] of the chosen path; [0, 0] for the viewer. */
  cost: [number, number];
}

export interface BuildOptions {
  today?: Date;
  /** The words to use (see packs/). Defaults to English. */
  pack?: TermPack;
  overrides?: TermOverrides;
}

export class RelationsTable {
  constructor(
    readonly viewerId: PersonId,
    private readonly rows: Map<PersonId, Relation>,
  ) {}

  get(id: PersonId): Relation | undefined {
    return this.rows.get(id);
  }

  require(id: PersonId): Relation {
    const r = this.rows.get(id);
    if (!r) throw new Error(`No relation for ${id}`);
    return r;
  }

  all(): Relation[] {
    return [...this.rows.values()];
  }
}

export function buildRelations(graph: FamilyGraph, viewerId: PersonId, opts: BuildOptions = {}): RelationsTable {
  return build(graph, viewerId, opts, true);
}

function build(graph: FamilyGraph, viewerId: PersonId, opts: BuildOptions, withSpouseTerms: boolean): RelationsTable {
  const today = opts.today ?? new Date();
  graph.require(viewerId);
  const tree = shortestPaths(graph, viewerId);

  // Spouse tables for the N1 rule, built on demand, one level deep.
  const spouseTables = new Map<PersonId, RelationsTable>();
  const spouseTerm = withSpouseTerms
    ? (spouseId: PersonId, targetId: PersonId) => {
        let t = spouseTables.get(spouseId);
        if (!t) {
          // The viewer's own words are theirs alone; the spouse's table uses only family-wide words.
          const spouseOpts = { ...opts, overrides: opts.overrides?.byCode ? { byCode: opts.overrides.byCode } : undefined };
          t = build(graph, spouseId, spouseOpts, false);
          spouseTables.set(spouseId, t);
        }
        return t.get(targetId)?.term;
      }
    : undefined;

  // Pass 1: steps, category and term for everyone.
  interface Partial1 {
    steps: KinStep[];
    category: Category;
    term: Term;
    cost: [number, number];
  }
  const first = new Map<PersonId, Partial1>();
  for (const person of graph.allPeople()) {
    const isSelf = person.id === viewerId;
    const raw = isSelf ? [] : tree.paths.get(person.id);
    const reachable = isSelf || !!raw;
    const steps = raw ? canonicalSteps(graph, raw) : [];
    const category = computeCategory(graph, viewerId, person.id, reachable);
    const term: Term = isSelf
      ? { kind: 'self' }
      : reachable
        ? resolveTerm({ graph, viewerId, pack: opts.pack, overrides: opts.overrides, spouseTerm }, person, steps, category)
        : person.calledName
          ? { kind: 'fallback', word: person.calledName }
          : { kind: 'none' };
    first.set(person.id, { steps, category, term, cost: isSelf ? [0, 0] : tree.cost.get(person.id) ?? [0, 0] });
  }

  // Pass 2: lines, which need the viewer's terms for anchors.
  const table = packTable(opts.pack ?? enPack, opts.overrides);
  const ectx = { graph, viewerId, termOf: (id: PersonId) => first.get(id)?.term, table };
  const rows = new Map<PersonId, Relation>();
  for (const person of graph.allPeople()) {
    const f = first.get(person.id)!;
    const isSelf = person.id === viewerId;
    const lines =
      f.category === 'unrelated'
        ? { relationshipLine: 'Not linked to you yet', anchorLine: null, anchorId: null }
        : relationshipLines(ectx, f.steps);
    rows.set(person.id, {
      personId: person.id,
      viewerId,
      isSelf,
      path: f.steps.map((s) => s.to),
      steps: f.steps,
      kinCode: kinCode(f.steps),
      side: f.category === 'unrelated' ? 'unknown' : computeSide(graph, f.steps),
      category: f.category,
      marriedIn: f.category === 'marriedIn',
      houseTag: computeHouseTag(graph, viewerId, person.id, f.category),
      term: f.term,
      relationshipLine: lines.relationshipLine,
      anchorLine: lines.anchorLine,
      anchorId: lines.anchorId,
      chain: relationshipChain(ectx, f.steps),
      age: ageOn(person, today),
      cost: f.cost,
    });
  }
  return new RelationsTable(viewerId, rows);
}

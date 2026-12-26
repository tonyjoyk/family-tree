import type { Seniority } from '../model/dates';
import type { FamilyGraph } from '../model/graph';
import type { Gender, PersonId } from '../model/types';

/**
 * Shortest relationship path from a viewer to everyone else, and the
 * canonical kin steps of each path.
 *
 * Cost is lexicographic: fewest "marriage hops" first, then fewest edges.
 * A marriage hop is a Union edge, or a step down to a child and straight back
 * up to that child's other parent (a co-parent link). Counting the second
 * kind matters: without it, Achachan's wife would be reached through her
 * daughter ("Annu Chechi's mother") instead of through her husband.
 * So blood paths win, and among in-law paths the one through the marriage wins.
 */

export type RawEdge = 'parent' | 'child' | 'spouse';

export interface RawStep {
  edge: RawEdge;
  from: PersonId;
  to: PersonId;
}

export type StepKind = 'parent' | 'child' | 'sibling' | 'spouse';

export interface KinStep {
  kind: StepKind;
  /** The person this step starts from. */
  from: PersonId;
  /** The person this step arrives at. */
  to: PersonId;
  /** Gender of `to`. */
  gender: Gender;
  /** Sibling steps only: is `to` older or younger than `from`. */
  relativeAge?: Seniority;
  /** Sibling steps only: the two share only one known parent. */
  half?: boolean;
  /** Spouse steps only: how the marriage ended, if it did. */
  unionEnd?: 'divorce' | 'death';
}

export interface PathTree {
  viewerId: PersonId;
  /** Best raw path to each reachable person (viewer excluded). */
  paths: Map<PersonId, RawStep[]>;
  /** [marriage hops, edges] for each reachable person. */
  cost: Map<PersonId, [number, number]>;
}

interface State {
  node: PersonId;
  viaChild: boolean; // arrived here by stepping down to a child
}

interface QueueItem {
  key: string;
  state: State;
  marriage: number;
  hops: number;
  seq: number;
}

const stateKey = (s: State) => `${s.node}|${s.viaChild ? 1 : 0}`;

/** Single-source shortest paths from the viewer. O((N + E) log N); a few ms for 3,000 people. */
export function shortestPaths(graph: FamilyGraph, viewerId: PersonId): PathTree {
  const best = new Map<string, { marriage: number; hops: number }>();
  const prev = new Map<string, { key: string; step: RawStep } | null>();
  const heap = new MinHeap<QueueItem>((a, b) => a.marriage - b.marriage || a.hops - b.hops || a.seq - b.seq);
  let seq = 0;

  const start: State = { node: viewerId, viaChild: false };
  const startKey = stateKey(start);
  best.set(startKey, { marriage: 0, hops: 0 });
  prev.set(startKey, null);
  heap.push({ key: startKey, state: start, marriage: 0, hops: 0, seq: seq++ });
  const done = new Set<string>();

  while (heap.size) {
    const cur = heap.pop()!;
    if (done.has(cur.key)) continue;
    done.add(cur.key);
    const { node, viaChild } = cur.state;

    const relax = (to: PersonId, edge: RawEdge, extraMarriage: number, nextViaChild: boolean) => {
      const nextState: State = { node: to, viaChild: nextViaChild };
      const k = stateKey(nextState);
      if (done.has(k)) return;
      const marriage = cur.marriage + extraMarriage;
      const hops = cur.hops + 1;
      const b = best.get(k);
      if (!b || marriage < b.marriage || (marriage === b.marriage && hops < b.hops)) {
        best.set(k, { marriage, hops });
        prev.set(k, { key: cur.key, step: { edge, from: node, to } });
        heap.push({ key: k, state: nextState, marriage, hops, seq: seq++ });
      }
    };

    // Neighbour order sets the tie-break: parents (father first), children (eldest first), spouses.
    for (const parent of graph.parentsOf(node)) relax(parent.id, 'parent', viaChild ? 1 : 0, false);
    for (const kid of graph.childrenOf(node)) relax(kid.id, 'child', 0, true);
    for (const union of graph.unionsOf(node)) relax(graph.partnerIn(union, node).id, 'spouse', 1, false);
  }

  // Pick the better of the two states for each person and rebuild its path.
  const paths = new Map<PersonId, RawStep[]>();
  const cost = new Map<PersonId, [number, number]>();
  for (const person of graph.allPeople()) {
    if (person.id === viewerId) continue;
    const candidates = [false, true]
      .map((viaChild) => ({ key: stateKey({ node: person.id, viaChild }), b: best.get(stateKey({ node: person.id, viaChild })) }))
      .filter((c) => c.b && done.has(c.key)) as { key: string; b: { marriage: number; hops: number } }[];
    if (!candidates.length) continue;
    candidates.sort((x, y) => x.b.marriage - y.b.marriage || x.b.hops - y.b.hops);
    const chosen = candidates[0];
    const steps: RawStep[] = [];
    let k: string | undefined = chosen.key;
    while (k) {
      const link = prev.get(k);
      if (!link) break;
      steps.push(link.step);
      k = link.key;
    }
    steps.reverse();
    paths.set(person.id, steps);
    cost.set(person.id, [chosen.b.marriage, chosen.b.hops]);
  }
  return { viewerId, paths, cost };
}

/**
 * Turn a raw path into kin steps. A step up to a parent followed by a step
 * down to another of that parent's children becomes one sibling step.
 */
export function canonicalSteps(graph: FamilyGraph, raw: RawStep[]): KinStep[] {
  const out: KinStep[] = [];
  for (let i = 0; i < raw.length; i++) {
    const s = raw[i];
    const next = raw[i + 1];
    if (s.edge === 'parent' && next && next.edge === 'child' && next.to !== s.from) {
      const from = s.from;
      const to = next.to;
      out.push({
        kind: 'sibling',
        from,
        to,
        gender: graph.require(to).gender,
        relativeAge: graph.seniority(to, from),
        half: !graph.isFullSibling(from, to),
      });
      i++;
      continue;
    }
    const step: KinStep = { kind: s.edge, from: s.from, to: s.to, gender: graph.require(s.to).gender };
    if (s.edge === 'spouse') {
      const union = graph
        .unionsOf(s.from)
        .find((u) => u.partnerA === s.to || u.partnerB === s.to);
      if (union && union.end !== 'none') step.unionEnd = union.end;
    }
    out.push(step);
  }
  return out;
}

const LETTERS: Record<StepKind, Record<Gender, string>> = {
  parent: { male: 'F', female: 'M', unknown: 'P' },
  child: { male: 'S', female: 'D', unknown: 'C' },
  sibling: { male: 'B', female: 'Z', unknown: 'G' },
  spouse: { male: 'H', female: 'W', unknown: 'E' },
};

/**
 * Compact kin code in standard kinship notation:
 * F M P (father, mother, parent), S D C (son, daughter, child),
 * B Z G (brother, sister, sibling), H W E (husband, wife, spouse).
 * A sibling letter carries `e` (elder) or `y` (younger) relative to the
 * person before it, when known. Tony to Annu Chechi is "FeBD".
 */
export function kinCode(steps: KinStep[], opts: { withAge?: boolean } = {}): string {
  const withAge = opts.withAge ?? true;
  return steps
    .map((s) => {
      const letter = LETTERS[s.kind][s.gender];
      if (s.kind !== 'sibling' || !withAge) return letter;
      if (s.relativeAge === 'older') return `e${letter}`;
      if (s.relativeAge === 'younger') return `y${letter}`;
      return letter;
    })
    .join('');
}

/** Small binary heap. */
class MinHeap<T> {
  private items: T[] = [];
  constructor(private readonly less: (a: T, b: T) => number) {}
  get size() {
    return this.items.length;
  }
  push(item: T) {
    const a = this.items;
    a.push(item);
    let i = a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.less(a[i], a[parent]) >= 0) break;
      [a[i], a[parent]] = [a[parent], a[i]];
      i = parent;
    }
  }
  pop(): T | undefined {
    const a = this.items;
    if (!a.length) return undefined;
    const top = a[0];
    const last = a.pop()!;
    if (a.length) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && this.less(a[l], a[m]) < 0) m = l;
        if (r < a.length && this.less(a[r], a[m]) < 0) m = r;
        if (m === i) break;
        [a[i], a[m]] = [a[m], a[i]];
        i = m;
      }
    }
    return top;
  }
}

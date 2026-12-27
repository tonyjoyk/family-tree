import { compareElder } from './dates';
import type { TreeIndex } from './graph';
import type { Id, Person } from './types';

/**
 * The generation (seniority) rule, exactly as the beta spec defines it (S2):
 * 1. The whole tree is one graph. Child = parent + 1. Husband and wife are
 *    equal. Two parents of one child are equal.
 * 2. Pick the connected group that stays on top (batch 1 audit, "The split"; RULES 5.5): the one
 *    holding the page's eldest born-here head of a line (born here, no real father or mother);
 *    ties: the most born-here people, then the most people on this page, then the oldest person.
 *    With no born-here people given, the most people, then the oldest person.
 * 3. Walk it breadth first from any person, giving each a level. If two
 *    routes disagree, the first level given wins. Never fail.
 * 4. Among the people on this page, the lowest level is Generation 1.
 * 5. People on this page outside that group are "Not linked yet".
 */

interface Edge {
  to: Id;
  delta: number;
}

function buildEdges(index: TreeIndex): Map<Id, Edge[]> {
  const edges = new Map<Id, Edge[]>();
  const add = (a: Id, b: Id, delta: number) => {
    if (a === b || !index.byId.has(a) || !index.byId.has(b)) return;
    if (!edges.has(a)) edges.set(a, []);
    if (!edges.has(b)) edges.set(b, []);
    edges.get(a)!.push({ to: b, delta });
    edges.get(b)!.push({ to: a, delta: -delta });
  };
  for (const p of index.people) {
    const parents = index.parents(p);
    for (const parent of parents) add(parent.id, p.id, 1);
    // Every father and mother of one child is one generation (a second mother included, rule 12).
    for (const other of parents.slice(1)) add(parents[0].id, other.id, 0);
    for (const s of index.spouses(p)) add(p.id, s.id, 0);
  }
  return edges;
}

/** Connected groups of the whole tree, each in the order its people were added. */
export function connectedGroups(index: TreeIndex): Id[][] {
  const edges = buildEdges(index);
  const seen = new Set<Id>();
  const groups: Id[][] = [];
  for (const p of index.people) {
    if (seen.has(p.id)) continue;
    const group: Id[] = [];
    const queue = [p.id];
    seen.add(p.id);
    while (queue.length) {
      const id = queue.shift()!;
      group.push(id);
      for (const e of edges.get(id) ?? []) {
        if (!seen.has(e.to)) {
          seen.add(e.to);
          queue.push(e.to);
        }
      }
    }
    groups.push(group);
  }
  return groups;
}

export interface GenerationResult {
  /** Generation number (1 = eldest) for each page person in the main group. */
  generation: Map<Id, number>;
  /** Page people outside the main group, in page order. */
  notLinked: Id[];
}

export function generationsFor(index: TreeIndex, pageIds: Id[], bornIds: Iterable<Id> = []): GenerationResult {
  const generation = new Map<Id, number>();
  if (pageIds.length === 0) return { generation, notLinked: [] };
  const onPage = new Set(pageIds);
  const edges = buildEdges(index);
  const groups = connectedGroups(index);

  // Step 2: the group holding the eldest born-here head of a line; ties: most born-here people,
  // then most page people, then the oldest page person.
  const born = new Set(bornIds);
  const isHead = (p: Person) => born.has(p.id) && !index.parents(p).some((q) => !q.isPlaceholder);
  let best: Id[] | null = null;
  let bestKey: { head?: Person; born: number; count: number; eldest?: Person } | null = null;
  /** < 0 when `a` should stay on top rather than `b`. */
  const cmp = (a: NonNullable<typeof bestKey>, b: NonNullable<typeof bestKey>): number => {
    if (a.head && !b.head) return -1;
    if (!a.head && b.head) return 1;
    if (a.head && b.head) {
      const c = compareElder(a.head, b.head);
      if (c !== 0) return c;
    }
    if (a.born !== b.born) return b.born - a.born;
    if (a.count !== b.count) return b.count - a.count;
    if (a.eldest && b.eldest) return compareElder(a.eldest, b.eldest);
    return 0;
  };
  for (const g of groups) {
    const members = g.filter((id) => onPage.has(id)).map((id) => index.byId.get(id)!);
    if (members.length === 0) continue;
    const key = {
      head: index.sortElder(members.filter(isHead))[0],
      born: members.filter((p) => born.has(p.id)).length,
      count: members.length,
      eldest: index.sortElder(members)[0],
    };
    if (!bestKey || cmp(key, bestKey) < 0) {
      best = g;
      bestKey = key;
    }
  }
  if (!best) return { generation, notLinked: [...pageIds] };

  // Step 3: breadth first from the first page person of the group. First level wins.
  const start = best.find((id) => onPage.has(id))!;
  const level = new Map<Id, number>([[start, 0]]);
  const queue = [start];
  while (queue.length) {
    const id = queue.shift()!;
    const l = level.get(id)!;
    for (const e of edges.get(id) ?? []) {
      if (!level.has(e.to)) {
        level.set(e.to, l + e.delta);
        queue.push(e.to);
      }
    }
  }

  // Step 4: the lowest level among page people is Generation 1.
  const pageInGroup = pageIds.filter((id) => level.has(id));
  const min = Math.min(...pageInGroup.map((id) => level.get(id)!));
  for (const id of pageInGroup) generation.set(id, level.get(id)! - min + 1);

  return { generation, notLinked: pageIds.filter((id) => !level.has(id)) };
}

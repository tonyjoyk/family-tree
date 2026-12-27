import { compareElder } from './dates';
import type { TreeIndex } from './graph';
import type { Id, Person } from './types';

/**
 * The generation (seniority) rule, exactly as the beta spec defines it (S2):
 * 1. The whole tree is one graph. Child = parent + 1. Husband and wife are
 *    equal. Two parents of one child are equal.
 * 2. Pick the connected group that holds the most people on this page
 *    (tie: the group with the oldest person).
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

export function generationsFor(index: TreeIndex, pageIds: Id[]): GenerationResult {
  const generation = new Map<Id, number>();
  if (pageIds.length === 0) return { generation, notLinked: [] };
  const onPage = new Set(pageIds);
  const edges = buildEdges(index);
  const groups = connectedGroups(index);

  // Step 2: the group with the most page people; tie: the group with the oldest page person.
  let best: Id[] | null = null;
  let bestCount = -1;
  let bestEldest: Person | undefined;
  for (const g of groups) {
    const members = g.filter((id) => onPage.has(id));
    if (members.length === 0) continue;
    const eldest = index.sortElder(members.map((id) => index.byId.get(id)!))[0];
    const better =
      members.length > bestCount ||
      (members.length === bestCount && bestEldest && eldest && compareElder(eldest, bestEldest) < 0);
    if (better) {
      best = g;
      bestCount = members.length;
      bestEldest = eldest;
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

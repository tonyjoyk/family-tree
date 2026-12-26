import { birthSortKey, compareBirth, type Seniority } from './dates';
import type { FamilyData, FamilyMeta, House, ParentOf, Person, PersonId, Union } from './types';

/**
 * Read-only, indexed view of FamilyData. Build one per data version
 * (it is cheap: a few milliseconds for 3,000 people) and pass it to the
 * kinship engine. Soft-deleted people and their edges are left out.
 */
export class FamilyGraph {
  readonly meta: FamilyMeta;
  private readonly byId = new Map<PersonId, Person>();
  private readonly houses = new Map<string, House>();
  private readonly parentEdges = new Map<PersonId, ParentOf[]>();
  private readonly childEdges = new Map<PersonId, ParentOf[]>();
  private readonly unionsByPerson = new Map<PersonId, Union[]>();
  private readonly ancestorCache = new Map<PersonId, Set<PersonId>>();

  constructor(readonly data: FamilyData) {
    this.meta = data.meta;
    for (const h of data.houses) this.houses.set(h.id, h);
    for (const p of data.people) {
      if (!p.deletedAt) this.byId.set(p.id, p);
    }
    for (const e of data.parentOf) {
      if (!this.byId.has(e.parentId) || !this.byId.has(e.childId)) continue;
      push(this.parentEdges, e.childId, e);
      push(this.childEdges, e.parentId, e);
    }
    for (const u of data.unions) {
      if (!this.byId.has(u.partnerA) || !this.byId.has(u.partnerB)) continue;
      push(this.unionsByPerson, u.partnerA, u);
      push(this.unionsByPerson, u.partnerB, u);
    }
    for (const list of this.unionsByPerson.values()) list.sort(compareUnions);
  }

  // ---------- people ----------

  get(id: PersonId): Person | undefined {
    return this.byId.get(id);
  }

  require(id: PersonId): Person {
    const p = this.byId.get(id);
    if (!p) throw new Error(`Unknown person ${id}`);
    return p;
  }

  has(id: PersonId): boolean {
    return this.byId.has(id);
  }

  allPeople(): Person[] {
    return [...this.byId.values()];
  }

  house(houseId: string | undefined): House | undefined {
    return houseId ? this.houses.get(houseId) : undefined;
  }

  houseName(personId: PersonId): string | undefined {
    return this.house(this.get(personId)?.houseId)?.name;
  }

  // ---------- edges ----------

  /** Parent edges of a person: birth before adopted before step, father before mother. */
  parentEdgesOf(id: PersonId): ParentOf[] {
    const edges = this.parentEdges.get(id) ?? [];
    const kindRank = { birth: 0, adopted: 1, step: 2 } as const;
    const genderRank = { male: 0, female: 1, unknown: 2 } as const;
    return [...edges].sort(
      (a, b) =>
        kindRank[a.kind] - kindRank[b.kind] ||
        genderRank[this.require(a.parentId).gender] - genderRank[this.require(b.parentId).gender],
    );
  }

  parentsOf(id: PersonId): Person[] {
    return this.parentEdgesOf(id).map((e) => this.require(e.parentId));
  }

  fatherOf(id: PersonId): Person | undefined {
    return this.parentsOf(id).find((p) => p.gender === 'male');
  }

  motherOf(id: PersonId): Person | undefined {
    return this.parentsOf(id).find((p) => p.gender === 'female');
  }

  /** Children, eldest first. Unknown birth order sorts last, then by called name. */
  childrenOf(id: PersonId): Person[] {
    const edges = this.childEdges.get(id) ?? [];
    const kids = edges.map((e) => this.require(e.childId));
    return this.sortEldestFirst(kids, id);
  }

  /** Unions of a person: current first, then by order or start date. */
  unionsOf(id: PersonId): Union[] {
    return this.unionsByPerson.get(id) ?? [];
  }

  partnerIn(union: Union, id: PersonId): Person {
    return this.require(union.partnerA === id ? union.partnerB : union.partnerA);
  }

  /** Spouses. Divorced partners are left out unless asked for. A spouse in memory stays a spouse. */
  spousesOf(id: PersonId, opts: { includeDivorced?: boolean } = {}): Person[] {
    return this.unionsOf(id)
      .filter((u) => opts.includeDivorced || u.end !== 'divorce')
      .map((u) => this.partnerIn(u, id));
  }

  currentSpouse(id: PersonId): Person | undefined {
    return this.spousesOf(id)[0];
  }

  /**
   * Brothers and sisters (anyone sharing at least one parent), eldest first,
   * excluding the person.
   */
  siblingsOf(id: PersonId): Person[] {
    return this.siblingGroup(id).filter((p) => p.id !== id);
  }

  /** The person and their siblings, eldest first. */
  siblingGroup(id: PersonId): Person[] {
    const seen = new Map<PersonId, Person>();
    seen.set(id, this.require(id));
    for (const parent of this.parentsOf(id)) {
      for (const c of this.childEdges.get(parent.id) ?? []) seen.set(c.childId, this.require(c.childId));
    }
    const parentId = this.parentsOf(id)[0]?.id;
    return this.sortEldestFirst([...seen.values()], parentId);
  }

  /** True when the two share every known birth parent (and at least one). */
  isFullSibling(a: PersonId, b: PersonId): boolean {
    const pa = this.parentsOf(a).map((p) => p.id).sort();
    const pb = this.parentsOf(b).map((p) => p.id).sort();
    return pa.length > 0 && pa.length === pb.length && pa.every((x, i) => x === pb[i]);
  }

  /** The person plus all ancestors (any parent kind). Cached. */
  ancestorsOf(id: PersonId): Set<PersonId> {
    const cached = this.ancestorCache.get(id);
    if (cached) return cached;
    const out = new Set<PersonId>([id]);
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      for (const e of this.parentEdges.get(cur) ?? []) {
        if (!out.has(e.parentId)) {
          out.add(e.parentId);
          stack.push(e.parentId);
        }
      }
    }
    this.ancestorCache.set(id, out);
    return out;
  }

  /** All descendants, not including the person. */
  descendantsOf(id: PersonId): Set<PersonId> {
    const out = new Set<PersonId>();
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop()!;
      for (const e of this.childEdges.get(cur) ?? []) {
        if (!out.has(e.childId)) {
          out.add(e.childId);
          stack.push(e.childId);
        }
      }
    }
    return out;
  }

  /** Blood relatives share at least one ancestor (a person counts as their own ancestor). */
  isBlood(a: PersonId, b: PersonId): boolean {
    const aa = this.ancestorsOf(a);
    for (const x of this.ancestorsOf(b)) if (aa.has(x)) return true;
    return false;
  }

  // ---------- birth order ----------

  /**
   * Is `a` older than `b`? Order of evidence (Winston): dates, then years,
   * then recorded age (all via birth windows), then birth rank from a shared
   * parent, else 'unknown'. Never guesses.
   */
  seniority(a: PersonId, b: PersonId): Seniority {
    if (a === b) return 'unknown';
    const byBirth = compareBirth(this.get(a)?.birth, this.get(b)?.birth);
    if (byBirth !== 'unknown') return byBirth;
    // Birth rank, only meaningful between children of the same parent.
    for (const ea of this.parentEdges.get(a) ?? []) {
      const eb = (this.parentEdges.get(b) ?? []).find((e) => e.parentId === ea.parentId);
      if (eb && ea.birthRank != null && eb.birthRank != null && ea.birthRank !== eb.birthRank) {
        return ea.birthRank < eb.birthRank ? 'older' : 'younger';
      }
    }
    return 'unknown';
  }

  /**
   * Sort eldest first. People with a known birth window sort by it; the rest
   * use birth rank under `parentId`; anyone with neither goes last by called name.
   */
  sortEldestFirst(people: Person[], parentId?: PersonId): Person[] {
    const rankOf = (p: Person): number | null => {
      if (!parentId) return null;
      const e = (this.parentEdges.get(p.id) ?? []).find((x) => x.parentId === parentId);
      return e?.birthRank ?? null;
    };
    const keyed = people.map((p) => ({ p, birth: birthSortKey(p.birth), rank: rankOf(p) }));
    keyed.sort((x, y) => {
      if (x.birth != null && y.birth != null && x.birth !== y.birth) return x.birth - y.birth;
      if (x.rank != null && y.rank != null && x.rank !== y.rank) return x.rank - y.rank;
      const xKnown = x.birth != null || x.rank != null ? 0 : 1;
      const yKnown = y.birth != null || y.rank != null ? 0 : 1;
      if (xKnown !== yKnown) return xKnown - yKnown;
      if (x.birth != null && y.birth == null) return -1;
      if (y.birth != null && x.birth == null) return 1;
      return (x.p.calledName ?? '~').localeCompare(y.p.calledName ?? '~');
    });
    return keyed.map((k) => k.p);
  }
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

function compareUnions(a: Union, b: Union): number {
  const endRank = (u: Union) => (u.end === 'divorce' ? 1 : 0);
  return (
    endRank(a) - endRank(b) ||
    (a.order ?? 0) - (b.order ?? 0) ||
    (a.startDate ?? '').localeCompare(b.startDate ?? '')
  );
}

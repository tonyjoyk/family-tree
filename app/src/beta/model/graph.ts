import { compareElder } from './dates';
import type { Family, Id, Person, Snapshot } from './types';

/**
 * Read-only lookups over one snapshot. Links to people who are not in the
 * tree (removed elsewhere) are ignored, so a half-synced tree never breaks a
 * screen.
 */
export class TreeIndex {
  readonly people: Person[];
  readonly families: Family[];
  readonly byId = new Map<Id, Person>();
  readonly familyById = new Map<Id, Family>();
  /** Insertion order, for "in the order added". */
  readonly order = new Map<Id, number>();
  private readonly kids = new Map<Id, Person[]>();

  constructor(snapshot: Pick<Snapshot, 'people' | 'families'>) {
    this.people = snapshot.people;
    this.families = snapshot.families;
    snapshot.people.forEach((p, i) => {
      this.byId.set(p.id, p);
      this.order.set(p.id, i);
    });
    for (const f of snapshot.families) this.familyById.set(f.id, f);
    for (const p of snapshot.people) {
      for (const parentId of [p.fatherId, p.motherId]) {
        if (!parentId || parentId === p.id) continue;
        const list = this.kids.get(parentId) ?? [];
        list.push(p);
        this.kids.set(parentId, list);
      }
    }
  }

  get(id: Id | null | undefined): Person | undefined {
    return id ? this.byId.get(id) : undefined;
  }

  family(id: Id | null | undefined): Family | undefined {
    return id ? this.familyById.get(id) : undefined;
  }

  father(p: Person): Person | undefined {
    return p.fatherId && p.fatherId !== p.id ? this.byId.get(p.fatherId) : undefined;
  }

  mother(p: Person): Person | undefined {
    return p.motherId && p.motherId !== p.id ? this.byId.get(p.motherId) : undefined;
  }

  parents(p: Person): Person[] {
    return [this.father(p), this.mother(p)].filter((x): x is Person => !!x);
  }

  /** Husbands and wives that exist, linked from either side. */
  spouses(p: Person): Person[] {
    const out: Person[] = [];
    const seen = new Set<Id>();
    for (const id of p.spouseIds ?? []) {
      const s = this.byId.get(id);
      if (s && s.id !== p.id && !seen.has(id)) {
        out.push(s);
        seen.add(id);
      }
    }
    return out;
  }

  /** Children, elder first. */
  children(p: Person): Person[] {
    return this.sortElder(this.kids.get(p.id) ?? []);
  }

  /** People who share at least one parent, elder first. Never stored. */
  siblings(p: Person): Person[] {
    const seen = new Set<Id>([p.id]);
    const out: Person[] = [];
    for (const parent of this.parents(p)) {
      for (const c of this.kids.get(parent.id) ?? []) {
        if (!seen.has(c.id)) {
          seen.add(c.id);
          out.push(c);
        }
      }
    }
    return this.sortElder(out);
  }

  /** Stable "elder first": unknown last, in the order added. */
  sortElder(list: Person[]): Person[] {
    return [...list].sort((a, b) => compareElder(a, b) || (this.order.get(a.id) ?? 0) - (this.order.get(b.id) ?? 0));
  }

  /** People who are real (not "Name not added"). */
  real(): Person[] {
    return this.people.filter((p) => !p.isPlaceholder);
  }
}

import { FamilyGraph } from '../../model/graph';
import { createSeedData } from '../../model/seed';
import type { FamilyData, ParentOf, Person, Union } from '../../model/types';
import { mlChristianPack } from '../packs';
import { buildRelations, type BuildOptions } from '../relations';
import { callLine } from '../labels';

/** The wireframes' "today". */
export const TODAY = new Date(2026, 11, 6);

export function seedGraph() {
  return new FamilyGraph(createSeedData());
}

/** Relations with the seed family's own pack (Malayalam) unless `opts.pack` says otherwise. */
export function relationsFor(viewerId: string, graph = seedGraph(), opts: BuildOptions = {}) {
  return buildRelations(graph, viewerId, { today: TODAY, pack: mlChristianPack, ...opts });
}

/** "You call him Achachan" / "Annu calls him Appa" / "Achachan or Kochachan? Add birth order". */
export function callText(graph: FamilyGraph, rel: ReturnType<typeof relationsFor>, id: string): string | null {
  return callLine(graph.require(id), rel.require(id).term)?.text ?? null;
}

/** A tiny family builder for edge cases. */
export function tinyFamily(build: (b: Builder) => void): FamilyGraph {
  const b = new Builder();
  build(b);
  return new FamilyGraph(b.data());
}

export class Builder {
  people: Person[] = [];
  parentOf: ParentOf[] = [];
  unions: Union[] = [];
  person(id: string, gender: Person['gender'], extra: Partial<Person> = {}) {
    this.people.push({ id, calledName: id[0].toUpperCase() + id.slice(1), gender, lifeStatus: 'living', ...extra });
    return this;
  }
  child(parentId: string, childId: string, birthRank?: number) {
    this.parentOf.push({ parentId, childId, kind: 'birth', birthRank });
    return this;
  }
  kids(a: string, b: string | null, kids: string[]) {
    for (const k of kids) {
      this.child(a, k);
      if (b) this.child(b, k);
    }
    return this;
  }
  marry(a: string, b: string, extra: Partial<Union> = {}) {
    this.unions.push({ id: `u-${a}-${b}`, partnerA: a, partnerB: b, end: 'none', ...extra });
    return this;
  }
  data(): FamilyData {
    return {
      schemaVersion: 1,
      meta: {},
      houses: [{ id: 'test', name: 'Test' }, { id: 'other', name: 'Other' }],
      people: this.people,
      parentOf: this.parentOf,
      unions: this.unions,
    };
  }
}

/**
 * Server-side wire and storage types for the Veedu beta tree API.
 * See _bmad-output/planning-artifacts/architecture-beta-shared-tree.md.
 * Kept separate from app/src so the functions bundle never pulls in client code.
 */

export type Id = string;

/** A stored person. Extra primitive fields sent by the client are kept as they are. */
export interface Person {
  id: Id;
  familyId: Id | null;
  /** The family the person was added from when it is not their birth family. Missing means none. */
  joinedFamilyId?: Id | null;
  calledName: string | null;
  legalName?: string;
  gender?: 'm' | 'f' | null;
  birthDate?: string;
  birthApprox?: boolean;
  ageRecorded?: number;
  ageRecordedOn?: string;
  deathDate?: string;
  inMemory: boolean;
  isPlaceholder?: boolean;
  placeholder?: boolean;
  birthOrder?: number;
  fatherId?: Id | null;
  motherId?: Id | null;
  spouseIds: Id[];
  updatedAt: string;
  [extra: string]: unknown;
}

export interface Family {
  id: Id;
  name: string;
  updatedAt: string;
}

export interface TreeInfo {
  key: string;
  name: string;
  createdAt: string;
}

export interface TreeStats {
  /** 'YYYY-MM' in UTC. */
  month: string;
  /** Advanced Blob operations (puts) made for this tree this month. */
  writes: number;
}

/** What is stored at trees/<key>/tree.json. */
export interface TreeDoc {
  schemaVersion: 1;
  tree: TreeInfo;
  version: number;
  families: Family[];
  people: Person[];
  /** Tombstones: person id -> time of delete. */
  deleted: Record<Id, string>;
  stats: TreeStats;
}

/** What the API sends to the browser. */
export interface Snapshot {
  tree: TreeInfo;
  version: number;
  families: Family[];
  people: Person[];
  /** True once the monthly write cap is reached; edits then return 423. */
  readOnly: boolean;
}

export type Edit =
  | { op: 'putPerson'; person: Partial<Person> & { id: Id }; baseUpdatedAt?: string }
  | { op: 'deletePerson'; id: Id }
  | { op: 'putFamily'; family: { id: Id; name?: string } }
  | { op: 'deleteFamily'; id: Id }
  | { op: 'renameTree'; name: string }
  /** Add one husband-or-wife link, on both people. Concurrent additions from two phones both survive. */
  | { op: 'linkSpouse'; id: Id; spouseId: Id }
  /** Remove one husband-or-wife link, on both people. */
  | { op: 'unlinkSpouse'; id: Id; spouseId: Id };

export interface Rejection {
  index: number;
  reason: string;
}

export interface ApplyResult {
  doc: TreeDoc;
  overwritten: Id[];
  rejected: Rejection[];
  /** False when nothing was applied, so the server can skip the write. */
  changed: boolean;
}

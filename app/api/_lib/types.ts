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
  /** The first name box held the full name: legalName is the called name (RULES 8.9). Missing means false. */
  mainIsFull?: boolean;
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
  /**
   * More fathers or mothers beside the one in `fatherId` / `motherId` (a stepmother, a second
   * marriage). Missing means none, so older trees read as before. Changed only by linkParent and
   * unlinkParent (and by the clean-up at the end of every save); putPerson ignores them (code review
   * minor 2).
   */
  extraFatherIds?: Id[];
  extraMotherIds?: Id[];
  spouseIds: Id[];
  /** Profile photo (photos-architecture.md section 1). Set only by POST /photos; putPerson may only clear it. */
  photo?: PersonPhoto;
  updatedAt: string;
  [extra: string]: unknown;
}

/**
 * A profile photo: the files are `<photoBase><id>.webp` (profile, `w` × `w`) and `<photoBase><id>.t.webp`
 * (list, 128 × 128). `hash` is the thumbhash blur preview, base64.
 */
export interface PersonPhoto {
  id: string;
  hash: string;
  w: number;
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
  /** Photos uploaded this month (each also counts 3 writes). Missing in older trees. */
  photos?: number;
}

/** Kinds of change the app reports with a save, counted per month. Never names (search-first plan, answer 7). */
export interface ChangeCounts {
  /** A new person added (through the form). */
  newPerson: number;
  /** A person already in the tree linked as someone's relative. */
  link: number;
  /** A link taken back with Undo. */
  undo: number;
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
  /** 'YYYY-MM' -> kinds of change that month (the last 24 months). Missing in older trees. */
  counts?: Record<string, ChangeCounts>;
  /** The 5-number family code chosen at create (multi-tree-mvp-plan.md section 3). Missing: not joinable by code. */
  code?: string;
  /** The opaque id search shows for this tree. Missing: not findable (every tree made before codes). */
  findId?: string;
  /** The starter's name (sharing v3, story 5); their number is only in the keeper file. Missing in trees made before. */
  startedBy?: string;
}

/** What the API sends to the browser. */
export interface Snapshot {
  tree: TreeInfo;
  version: number;
  families: Family[];
  people: Person[];
  /** True once the monthly write cap is reached; edits then return 423. */
  readOnly: boolean;
  /** Where this tree's photo files are served, ending in '/'. Missing when photos are not set up. */
  photoBase?: string;
  /** True when the tree can be found by name and joined with its family code. */
  findable: boolean;
  /** The family code, for people already in the tree (they hold the key). Never in search results. */
  code?: string;
  /** The starter's name. Never their number. */
  startedBy?: string;
  /** The opaque search id, so the phone can tell a search result is a tree it already has. */
  findId?: string;
}

export type Edit =
  | { op: 'putPerson'; person: Partial<Person> & { id: Id }; baseUpdatedAt?: string }
  | { op: 'deletePerson'; id: Id }
  | { op: 'putFamily'; family: { id: Id; name?: string } }
  | { op: 'deleteFamily'; id: Id }
  | { op: 'renameTree'; name: string }
  /** Add one husband-or-wife link, on both people. Concurrent additions from two phones both survive. */
  | { op: 'linkSpouse'; id: Id; spouseId: Id }
  /**
   * Remove one husband-or-wife link, on both people. `strict` (Undo, rule 13): refused instead of
   * quietly doing nothing when the two are not linked any more.
   */
  | { op: 'unlinkSpouse'; id: Id; spouseId: Id; strict?: true }
  /**
   * A real father or mother takes the place of a "Name not added" one (code review C1): every person
   * whose `slot` is still `from` gets `into`, then `from` is removed. Refused, with nothing changed,
   * when `from` has been named meanwhile. `child` names whose page it was done from (the message).
   */
  | { op: 'mergePlaceholder'; from: Id; into: Id; slot: 'fatherId' | 'motherId'; child?: Id }
  /**
   * Remove a "Name not added" parent nobody needs any more: only while it is still unnamed and no one
   * has it as father or mother. `strict` (Undo, rule 13): refused when it was named or is still used.
   */
  | { op: 'deletePlaceholder'; id: Id; strict?: true }
  /**
   * Add one more father (`slot` 'fatherId') or mother beside the one already there: never replaces
   * anyone (rule 12). Two phones adding at once both keep theirs.
   */
  | { op: 'linkParent'; id: Id; parentId: Id; slot: 'fatherId' | 'motherId' }
  /** Remove one of the extra fathers or mothers (never the one in fatherId / motherId). `strict`: as unlinkSpouse. */
  | { op: 'unlinkParent'; id: Id; parentId: Id; slot: 'fatherId' | 'motherId'; strict?: true }
  /**
   * Empty a father or mother place only while it still holds `ifParentId` (Undo, rule 13); refused,
   * changing nothing, when someone else is there now (code review M1).
   */
  | { op: 'unsetParent'; id: Id; slot: 'fatherId' | 'motherId'; ifParentId: Id; ifUnnamed?: true }
  /**
   * Take back one link (rule 13): `edits` apply whole, or none of them when any is refused (someone
   * changed the family meanwhile). `who` names whose family it was, for the message.
   */
  | { op: 'undo'; who?: Id; edits: Edit[] }
  /**
   * Two copies of one person become one (rule 14; design/wireframes/merge-person): every link of
   * `copy` moves to `keep`, the copy's details fill the kept one's empty ones, then `copy` is removed.
   * All or nothing.
   */
  | { op: 'mergePerson'; keep: Id; copy: Id };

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

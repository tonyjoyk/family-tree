/**
 * The Veedu beta wire model: what the server stores and sends.
 * One shared tree, no viewer. Brothers and sisters are never stored: they are
 * the people who share a parent.
 */

export type Id = string;

/**
 * A partial date. 'YYYY', 'YYYY-MM' or 'YYYY-MM-DD'.
 * A day and month with no year is '--MM-DD' (ISO 8601 for a date with no year).
 */
export type PartialDate = string;

/**
 * Wire Person (architecture-beta-shared-tree.md, refined contract).
 * Optional fields may arrive as null: the server's putPerson merge treats
 * null as "clear" and a missing field as "keep".
 */
export interface Person {
  id: Id;
  familyId: Id | null;
  /**
   * The family this person was added from when it is not their birth family and nothing else
   * ties them to it yet (beta-married-in-flow.md, rule 4). Read only when rules 1 to 3 do not
   * place them there. Missing or null means none.
   */
  joinedFamilyId?: Id | null;
  /** '' for a "Name not added" placeholder (null on the wire). */
  calledName: string;
  /** The other name: the full name, or the called name when `mainIsFull` (RULES 8.9). */
  legalName?: string | null;
  /**
   * The name in the first box (`calledName`, shown everywhere) is the full name, so `legalName`
   * holds the called name (names hybrid, 28 Dec 2026). Missing means false.
   */
  mainIsFull?: boolean | null;
  gender?: 'm' | 'f' | null;
  birthDate?: PartialDate | null;
  /** A rough age ("about 70") and the day it was typed ('YYYY-MM-DD'). Used when there is no birth year. */
  ageRecorded?: number | null;
  ageRecordedOn?: string | null;
  deathDate?: PartialDate | null;
  inMemory: boolean;
  birthOrder?: number | null;
  fatherId?: Id | null;
  motherId?: Id | null;
  /**
   * More fathers or mothers beside `fatherId` / `motherId` (a stepmother, a second marriage; Tony,
   * 27 Dec 2026). Missing in older trees, which read as before. Sent only as linkParent /
   * unlinkParent ops, so two phones adding at once both keep theirs (server rule 12).
   */
  extraFatherIds?: Id[] | null;
  extraMotherIds?: Id[] | null;
  spouseIds: Id[];
  /** "Name not added": made so a brother or sister can share a parent. */
  isPlaceholder?: boolean | null;
  /** Profile photo (photos-architecture.md). Set by the photo upload only; an edit may only clear it (null). */
  photo?: PersonPhoto | null;
  updatedAt: string;
}

/**
 * A profile photo: files `<photoBase><id>.webp` (`w` × `w`) and `<photoBase><id>.t.webp` (128 × 128).
 * `hash` is the thumbhash blur preview (base64). `local` is this phone's own copy while the upload
 * waits (an object URL); it never goes to the server.
 */
export interface PersonPhoto {
  id: string;
  hash: string;
  w: number;
  local?: string;
}

export interface Family {
  id: Id;
  name: string;
  updatedAt?: string;
}

export interface TreeInfo {
  key: string;
  name: string;
  createdAt: string;
}

export interface Snapshot {
  tree: TreeInfo;
  version: number;
  families: Family[];
  people: Person[];
  /** The server reached its monthly write limit: changes are refused until next month. */
  readOnly?: boolean;
  /** Where this tree's photo files are served, ending in '/'. Missing when photos are not set up. */
  photoBase?: string;
  /** True when the tree can be found by name and joined with its family code (trees made before codes: no). */
  findable?: boolean;
  /** The 5-number family code, shown on Share to people in the tree. Missing for trees made before codes. */
  code?: string;
  /** The starter's name (sharing v3, story 5). Not shown yet. */
  startedBy?: string;
  /** The opaque search id, so a search result can be matched to a tree already on this phone. */
  findId?: string;
}

export type Edit =
  /** Merge: fields present replace, null clears, missing fields are kept. */
  | { op: 'putPerson'; person: Partial<Person> & { id: Id }; baseUpdatedAt?: string }
  | { op: 'deletePerson'; id: Id }
  | { op: 'putFamily'; family: Family }
  | { op: 'deleteFamily'; id: Id }
  | { op: 'renameTree'; name: string }
  /** Add or remove one husband-or-wife link, on both people (never a whole list, code review M3). */
  | { op: 'linkSpouse'; id: Id; spouseId: Id }
  /** `strict` (Undo): refused, not skipped, when the two are not linked any more. */
  | { op: 'unlinkSpouse'; id: Id; spouseId: Id; strict?: true }
  /**
   * A real father or mother takes the place of a "Name not added" one, on the server, for everyone
   * whose `slot` is still `from`; then `from` goes. Nothing changes when `from` was named meanwhile
   * (code review C1). `child`: whose page it was done from, for the status line.
   */
  | { op: 'mergePlaceholder'; from: Id; into: Id; slot: 'fatherId' | 'motherId'; child?: Id }
  /** Remove a "Name not added" parent only while it is unnamed and nobody has it as father or mother. */
  | { op: 'deletePlaceholder'; id: Id; strict?: true }
  /** One more father or mother beside the one already there (server rule 12): never replaces anyone. */
  | { op: 'linkParent'; id: Id; parentId: Id; slot: 'fatherId' | 'motherId' }
  /** Remove one extra father or mother. */
  | { op: 'unlinkParent'; id: Id; parentId: Id; slot: 'fatherId' | 'motherId'; strict?: true }
  /**
   * Empty a father or mother place only while it still holds `ifParentId` (Undo, code review M1;
   * removing a link). `ifUnnamed`: and only while that parent is still "Name not added".
   */
  | { op: 'unsetParent'; id: Id; slot: 'fatherId' | 'motherId'; ifParentId: Id; ifUnnamed?: true }
  /** Take back one link: the edits apply whole, or not at all when the family changed meanwhile (server rule 13). */
  | { op: 'undo'; who?: Id; edits: Edit[] }
  /**
   * Make two copies of one person one (server rule 14): every link of `copy` moves to `keep`, the
   * copy's details fill the kept one's empty ones, then `copy` is removed. All or nothing.
   */
  | { op: 'mergePerson'; keep: Id; copy: Id };

/** The relations a person can be added as, from S3 "Add a relative". */
export type Relation = 'father' | 'mother' | 'husband' | 'wife' | 'son' | 'daughter' | 'brother' | 'sister';

export const RELATIONS: Relation[] = ['father', 'mother', 'wife', 'husband', 'son', 'daughter', 'brother', 'sister'];

export const RELATION_WORD: Record<Relation, string> = {
  father: 'father',
  mother: 'mother',
  husband: 'husband',
  wife: 'wife',
  son: 'son',
  daughter: 'daughter',
  brother: 'brother',
  sister: 'sister',
};

/** The gender a relation implies. */
export const RELATION_GENDER: Record<Relation, 'm' | 'f'> = {
  father: 'm',
  mother: 'f',
  husband: 'm',
  wife: 'f',
  son: 'm',
  daughter: 'f',
  brother: 'm',
  sister: 'f',
};

/** A new random id. crypto.randomUUID where there is one (https and localhost). */
export function newId(): Id {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

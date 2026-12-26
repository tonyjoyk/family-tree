/**
 * Stored data model (kickoff decision D16).
 *
 * Only four things are stored: Person, ParentOf, Union and House.
 * Everything a screen shows about a relationship ("You call her Annu Chechi",
 * "Dad's eldest brother", married in, Dad's side) is computed per viewer by
 * `src/kinship/` and is never stored.
 */

export type PersonId = string;
export type HouseId = string;
export type UnionId = string;

/** ISO calendar date, 'YYYY-MM-DD'. */
export type IsoDate = string;

export type Gender = 'male' | 'female' | 'unknown';

/** "In memory" is the product word for a person who has died. Never "deceased". */
export type LifeStatus = 'living' | 'inMemory' | 'unknown';

/**
 * Birth, Simple style: "Age or Date of birth".
 * Store the age together with the date it was recorded, so it keeps ageing.
 * Any combination may be missing. The engine never guesses an order it cannot prove.
 */
export interface BirthInfo {
  date?: IsoDate;
  year?: number;
  ageRecorded?: number;
  ageRecordedOn?: IsoDate;
}

/** The Ormma (remembrance) day is derived from `date`. It is not stored twice. */
export interface DeathInfo {
  date?: IsoDate;
  year?: number;
}

/** A family name (tharavad / house), e.g. Kokkad, Chempakamattom. User data, never hard-coded. */
export interface House {
  id: HouseId;
  name: string;
  aliases?: string[];
}

export interface Person {
  id: PersonId;
  /** "Name the family uses". Null only for a placeholder ("Name not added"). */
  calledName: string | null;
  /** "Full name" (legal name), e.g. "Ann Mary Jose". */
  legalName?: string;
  /** Spelling variants and pet names, for search. */
  aliases?: string[];
  gender: Gender;
  birth?: BirthInfo;
  lifeStatus: LifeStatus;
  death?: DeathInfo;
  /** Local or remote image URI. v1 has no upload; the UI shows an initial when missing. */
  photoUri?: string;
  /** Family of origin (house). Prefilled from the father when a child is added, always editable. */
  houseId?: HouseId;
  /** True for a person we know existed but whose name is not added (e.g. Ammachi). */
  isPlaceholder?: boolean;
  createdAt?: string;
  updatedAt?: string;
  /** Soft delete. A removed person is hidden everywhere; an admin can bring them back. */
  deletedAt?: string;
}

export type ParentKind = 'birth' | 'adopted' | 'step';

/**
 * Parent to child edge. Siblings exist only through a shared parent: there is
 * no SiblingOf edge. If two brothers are known but their father is not, the
 * add flow creates a placeholder parent.
 */
export interface ParentOf {
  parentId: PersonId;
  childId: PersonId;
  kind: ParentKind;
  /**
   * Sparse birth order among the parent's children (10, 20, 30), used only
   * when dates cannot settle elder and younger.
   */
  birthRank?: number;
}

export type UnionEnd = 'none' | 'divorce' | 'death';

/** A marriage. Remarriage is a second Union. */
export interface Union {
  id: UnionId;
  partnerA: PersonId;
  partnerB: PersonId;
  startDate?: IsoDate;
  /** Sort order when someone has more than one Union. Lower first. */
  order?: number;
  end: UnionEnd;
  endDate?: IsoDate;
}

/**
 * Facts about the data set as a whole. There is no "main family": one data
 * set can hold several houses (Dad's side and Mom's side), and which ones a
 * viewer belongs to is worked out per viewer (kinship/families.ts).
 */
export interface FamilyMeta {
  /**
   * The term pack this family's words come from, e.g. "ml-christian"
   * (kinship/packs). A phone setting can override it. Unset means English.
   */
  defaultTermPackId?: string;
}

/** The whole stored data set. This is what the repository loads and saves. */
export interface FamilyData {
  schemaVersion: 1;
  meta: FamilyMeta;
  people: Person[];
  parentOf: ParentOf[];
  unions: Union[];
  houses: House[];
}

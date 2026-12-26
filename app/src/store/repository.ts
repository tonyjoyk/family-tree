import type { NewPersonInput, PersonPatch, RelativeSlot } from '../model/operations';
import type { FamilyData, PersonId } from '../model/types';

/**
 * The storage boundary. Screens and hooks talk to this interface only.
 *
 * v1: `MemoryFamilyRepository` keeps FamilyData in memory and saves it as one
 * JSON document through a `KeyValueStore` (AsyncStorage on device and web).
 *
 * Later: a PowerSync/SQLite repository implements the same interface. Reads
 * stay synchronous (`getData()` is a snapshot in memory, which is how the
 * engine wants it anyway: 3,000 people fit in memory), writes become queued
 * operations that sync when online. Nothing above this file needs to change.
 */
export interface FamilyRepository {
  /** Load saved data, or the initial data (empty on a fresh install). Call once at start. */
  load(): Promise<void>;
  /** Current snapshot. Treat as immutable; every write produces a new object. */
  getData(): FamilyData;
  /** Called after every change with the new snapshot. Returns an unsubscribe function. */
  subscribe(listener: (data: FamilyData) => void): () => void;

  /** Add a person through a relationship slot (D12). Returns the new id. */
  addRelative(centreId: PersonId, slot: RelativeSlot, input: NewPersonInput): Promise<PersonId>;
  /** Change facts about one person (Details EDIT sheets, "Add her name", photo). */
  updatePerson(id: PersonId, patch: PersonPatch): Promise<void>;
  /** Soft delete. */
  removePerson(id: PersonId): Promise<void>;
  /** Any other pure change from model/operations.ts. */
  apply(change: (data: FamilyData) => FamilyData): Promise<void>;
  /** Replace everything, e.g. with the example family (dev route /demo). */
  replaceData(data: FamilyData): Promise<void>;
  /** Back to the initial data the repository was made with (empty in the app, the sample family in tests). */
  resetToSeed(): Promise<void>;
}

/** The subset of AsyncStorage we use. Easy to fake in tests. */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** A KeyValueStore that keeps everything in memory (tests, or no storage available). */
export class MemoryKeyValueStore implements KeyValueStore {
  private map = new Map<string, string>();
  async getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  async setItem(key: string, value: string) {
    this.map.set(key, value);
  }
  async removeItem(key: string) {
    this.map.delete(key);
  }
}

import { addRelative, emptyFamilyData, removePerson, updatePerson, type NewPersonInput, type PersonPatch, type RelativeSlot } from '../model/operations';
import type { FamilyData, PersonId } from '../model/types';
import type { FamilyRepository, KeyValueStore } from './repository';

export const FAMILY_STORAGE_KEY = 'family-tree/data/v1';

/**
 * v1 repository: the whole family in memory, saved as one JSON document.
 * Writes are serialised so two quick saves cannot overwrite each other.
 *
 * A fresh install starts empty (the first run, O1). `initial` is what an
 * empty or unreadable store starts from: empty in the app, the sample family
 * (`createSeedData`) in tests and in the demo.
 */
export class MemoryFamilyRepository implements FamilyRepository {
  private data: FamilyData;
  private listeners = new Set<(data: FamilyData) => void>();
  private writeChain: Promise<void> = Promise.resolve();

  constructor(
    private readonly store: KeyValueStore | null,
    private readonly seed: () => FamilyData = emptyFamilyData,
    private readonly key: string = FAMILY_STORAGE_KEY,
  ) {
    this.data = seed();
  }

  async load(): Promise<void> {
    if (!this.store) return;
    try {
      const raw = await this.store.getItem(this.key);
      if (raw) {
        const parsed = JSON.parse(raw) as FamilyData;
        if (parsed && parsed.schemaVersion === 1 && Array.isArray(parsed.people)) {
          this.data = parsed;
          this.emit();
          return;
        }
      }
    } catch {
      // Unreadable data: fall back to the initial data rather than block reading (spec: no blocking states).
      // Nothing is written until the next change, so the unreadable copy is not lost by opening the app.
    }
    this.data = this.seed();
    this.emit();
  }

  getData(): FamilyData {
    return this.data;
  }

  subscribe(listener: (data: FamilyData) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  async addRelative(centreId: PersonId, slot: RelativeSlot, input: NewPersonInput): Promise<PersonId> {
    let newId = '';
    await this.apply((d) => {
      const result = addRelative(d, centreId, slot, input);
      newId = result.personId;
      return result.data;
    });
    return newId;
  }

  updatePerson(id: PersonId, patch: PersonPatch): Promise<void> {
    return this.apply((d) => updatePerson(d, id, patch));
  }

  removePerson(id: PersonId): Promise<void> {
    return this.apply((d) => removePerson(d, id));
  }

  async apply(change: (data: FamilyData) => FamilyData): Promise<void> {
    // Apply in memory at once (the UI updates immediately), then save in order.
    this.data = change(this.data);
    this.emit();
    await this.save();
  }

  async replaceData(data: FamilyData): Promise<void> {
    this.data = data;
    this.emit();
    await this.save();
  }

  async resetToSeed(): Promise<void> {
    this.data = this.seed();
    this.emit();
    await this.save();
  }

  private save(): Promise<void> {
    const snapshot = this.data;
    this.writeChain = this.writeChain
      .catch(() => undefined)
      .then(() => this.store?.setItem(this.key, JSON.stringify(snapshot)));
    return this.writeChain;
  }

  private emit() {
    for (const l of this.listeners) l(this.data);
  }
}

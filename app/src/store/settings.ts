import type { PersonId } from '../model/types';
import type { KeyValueStore } from './repository';

export const SETTINGS_STORAGE_KEY = 'family-tree/settings/v1';

/** Per-phone settings: who is using the app now, and who has used this phone (F1). */
export interface PhoneSettings {
  viewerId: PersonId;
  /** Most recent first, at most 7 (Hick's law, spec 6.2). */
  recentViewerIds: PersonId[];
  /**
   * The words for relatives on this phone (kinship/packs), e.g. "en".
   * Unset: the family data's default pack, else English.
   */
  termPackId?: string;
}

export const MAX_RECENT_VIEWERS = 7;

export async function loadSettings(store: KeyValueStore | null, defaults: PhoneSettings): Promise<PhoneSettings> {
  if (!store) return defaults;
  try {
    const raw = await store.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PhoneSettings>;
    if (typeof parsed.viewerId !== 'string') return defaults;
    return {
      viewerId: parsed.viewerId,
      recentViewerIds: Array.isArray(parsed.recentViewerIds) ? parsed.recentViewerIds : defaults.recentViewerIds,
      termPackId: typeof parsed.termPackId === 'string' ? parsed.termPackId : defaults.termPackId,
    };
  } catch {
    return defaults;
  }
}

export async function saveSettings(store: KeyValueStore | null, settings: PhoneSettings): Promise<void> {
  await store?.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

/** Put the new viewer first in the recent list. */
export function withViewer(settings: PhoneSettings, viewerId: PersonId): PhoneSettings {
  const recent = [viewerId, ...settings.recentViewerIds.filter((id) => id !== viewerId)].slice(0, MAX_RECENT_VIEWERS);
  return { ...settings, viewerId, recentViewerIds: recent };
}

import type { PersonId } from '../model/types';
import type { KeyValueStore } from './repository';

export const SETTINGS_STORAGE_KEY = 'family-tree/settings/v1';

/**
 * First-run progress (onboarding-first-family.md 6.1). The step is the first
 * unfinished step: closing the app mid-way reopens it there.
 * 'me' is also where a phone with no family starts (O1 welcome, then O2).
 */
export type OnboardingStep = 'me' | 'father' | 'mother' | 'words' | 'reveal' | 'done';

export const ONBOARDING_STEPS: readonly OnboardingStep[] = ['me', 'father', 'mother', 'words', 'reveal', 'done'];

export interface OnboardingState {
  step: OnboardingStep;
  /**
   * Home shows "Your family has started. Add people when you are ready." until
   * the first person is added after the first run.
   */
  startedNote?: boolean;
}

/** Per-phone settings: who is using the app now, who has used this phone (F1), words, first run. */
export interface PhoneSettings {
  /** Empty string when the phone has no family yet (first run). */
  viewerId: PersonId;
  /** Most recent first, at most 7 (Hick's law, spec 6.2). */
  recentViewerIds: PersonId[];
  /**
   * Older phone-wide word pack, from before packs were per person. Read as
   * `defaultTermPack` when that is unset. New code writes `termPackByViewer`.
   */
  termPackId?: string;
  /** First-run progress. Missing on a phone that had a family before the first run existed: treated as done. */
  onboarding?: OnboardingState;
  /** The words each person using this phone chose (O5, O9): Bibin can use English while Tony uses Malayalam. */
  termPackByViewer?: Record<PersonId, string>;
  /** The phone's default pack: the first pack anyone chose. */
  defaultTermPack?: string;
  /**
   * A viewer's own words for one person, typed on O5 "Something else"
   * (viewerId -> personId -> word). The first step of the precedence in
   * kinship/terms.ts. Kept when the pack changes.
   */
  ownWordsByViewer?: Record<PersonId, Record<PersonId, string>>;
  /** Home prompts the user removed with "Not for me", keyed `viewerId:promptKey`. Never come back. */
  dismissedPrompts?: string[];
}

export const MAX_RECENT_VIEWERS = 7;

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const stringRecord = (v: unknown): Record<string, string> | undefined =>
  isRecord(v) ? Object.fromEntries(Object.entries(v).filter(([, x]) => typeof x === 'string')) as Record<string, string> : undefined;

export async function loadSettings(store: KeyValueStore | null, defaults: PhoneSettings): Promise<PhoneSettings> {
  if (!store) return defaults;
  try {
    const raw = await store.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PhoneSettings>;
    if (!isRecord(parsed)) return defaults;
    const out: PhoneSettings = {
      viewerId: typeof parsed.viewerId === 'string' ? parsed.viewerId : defaults.viewerId,
      recentViewerIds: Array.isArray(parsed.recentViewerIds) ? parsed.recentViewerIds : defaults.recentViewerIds,
      termPackId: typeof parsed.termPackId === 'string' ? parsed.termPackId : defaults.termPackId,
    };
    if (isRecord(parsed.onboarding) && ONBOARDING_STEPS.includes(parsed.onboarding.step as OnboardingStep)) {
      out.onboarding = { step: parsed.onboarding.step as OnboardingStep };
      if (parsed.onboarding.startedNote === true) out.onboarding.startedNote = true;
    }
    // Saved settings with no first-run record come from before the first run existed: treated as done.
    const byViewer = stringRecord(parsed.termPackByViewer);
    if (byViewer) out.termPackByViewer = byViewer;
    if (typeof parsed.defaultTermPack === 'string') out.defaultTermPack = parsed.defaultTermPack;
    if (isRecord(parsed.ownWordsByViewer)) {
      out.ownWordsByViewer = Object.fromEntries(
        Object.entries(parsed.ownWordsByViewer).flatMap(([k, v]) => {
          const r = stringRecord(v);
          return r ? [[k, r]] : [];
        }),
      );
    }
    if (Array.isArray(parsed.dismissedPrompts)) out.dismissedPrompts = parsed.dismissedPrompts.filter((x) => typeof x === 'string');
    return out;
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

/** The pack id for this viewer: their own choice, else the phone's default, else the family's, else undefined (English). */
export function termPackIdFor(settings: PhoneSettings, viewerId: PersonId, familyDefault?: string): string | undefined {
  return settings.termPackByViewer?.[viewerId] ?? settings.defaultTermPack ?? settings.termPackId ?? familyDefault;
}

/** Store a viewer's pack choice. The first choice on the phone also becomes the phone's default. */
export function withTermPack(settings: PhoneSettings, viewerId: PersonId, packId: string): PhoneSettings {
  return {
    ...settings,
    termPackByViewer: { ...(settings.termPackByViewer ?? {}), [viewerId]: packId },
    defaultTermPack: settings.defaultTermPack ?? packId,
  };
}

export function promptKey(viewerId: PersonId, key: string): string {
  return `${viewerId}:${key}`;
}

/** Remove a Home prompt for good ("Not for me"). */
export function withDismissedPrompt(settings: PhoneSettings, viewerId: PersonId, key: string): PhoneSettings {
  const k = promptKey(viewerId, key);
  const list = settings.dismissedPrompts ?? [];
  return list.includes(k) ? settings : { ...settings, dismissedPrompts: [...list, k] };
}

/** The prompts this viewer removed, without the viewer prefix. */
export function dismissedFor(settings: PhoneSettings, viewerId: PersonId): Set<string> {
  const prefix = `${viewerId}:`;
  return new Set((settings.dismissedPrompts ?? []).filter((k) => k.startsWith(prefix)).map((k) => k.slice(prefix.length)));
}

/**
 * Settings in memory, saved through a KeyValueStore. Writes are saved in the
 * order they are made, like the family repository.
 */
export class PhoneSettingsStore {
  private settings: PhoneSettings;
  private listeners = new Set<(s: PhoneSettings) => void>();
  private writeChain: Promise<void> = Promise.resolve();

  constructor(
    private readonly store: KeyValueStore | null,
    /** Nothing saved yet: a new phone, at the start of the first run. */
    private readonly defaults: PhoneSettings = { viewerId: '', recentViewerIds: [], onboarding: { step: 'me' } },
  ) {
    this.settings = defaults;
  }

  async load(): Promise<void> {
    this.settings = await loadSettings(this.store, this.defaults);
    this.emit();
  }

  get(): PhoneSettings {
    return this.settings;
  }

  subscribe(listener: (s: PhoneSettings) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Change the settings in memory at once, then save. One call is one save. */
  update(change: (s: PhoneSettings) => PhoneSettings): Promise<void> {
    this.settings = change(this.settings);
    this.emit();
    const snapshot = this.settings;
    this.writeChain = this.writeChain.catch(() => undefined).then(() => saveSettings(this.store, snapshot));
    return this.writeChain;
  }

  private emit() {
    for (const l of this.listeners) l(this.settings);
  }
}

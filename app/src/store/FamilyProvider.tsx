import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { buildRelations, getTermPack, RelationsTable, type TermPack } from '@/kinship';
import { createSeedData, FamilyGraph, SEED_RECENT_VIEWERS, SEED_VIEWER_ID, type FamilyData, type PersonId } from '@/model';
import { OnboardingController } from '@/onboarding/controller';
import { currentStep } from '@/onboarding/flow';

import { asyncStorageStore } from './asyncStorage';
import { MemoryFamilyRepository } from './memoryRepository';
import type { FamilyRepository, KeyValueStore } from './repository';
import {
  dismissedFor,
  PhoneSettingsStore,
  termPackIdFor,
  withDismissedPrompt,
  withTermPack,
  withViewer,
  type OnboardingStep,
  type PhoneSettings,
} from './settings';

/**
 * React access to the family: the data, an indexed graph, the current viewer
 * and the viewer's relations table. Everything derived is memoised on the
 * data snapshot and the viewer, so a screen render is lookups only.
 *
 * A fresh install has no family and no viewer: `hasViewer` is false and the
 * app shows the first run (src/app/onboarding).
 */
export interface FamilyContextValue {
  ready: boolean;
  repo: FamilyRepository;
  data: FamilyData;
  graph: FamilyGraph;
  /** Empty string when the phone has no family yet. */
  viewerId: PersonId;
  hasViewer: boolean;
  relations: RelationsTable;
  /** People who have used this phone, newest first (F1). */
  recentViewerIds: PersonId[];
  /** Switch who is using the app (F1). Sets the saved line "Now showing Mariakutty's family." */
  setViewer: (id: PersonId) => Promise<void>;
  /** The words for relatives in use for this viewer (their choice, else the phone's, else the family's, else English). */
  termPack: TermPack;
  /** Change the words for relatives for the person using the app (O9, F1). Their own words are kept. */
  setTermPack: (packId: string) => Promise<void>;
  /** First run. */
  onboardingStep: OnboardingStep;
  onboarding: OnboardingController;
  /** "Your family has started. Add people when you are ready." until the first add. */
  startedNote: boolean;
  /** Home prompts this viewer removed ("Not for me"). */
  dismissedPrompts: ReadonlySet<string>;
  dismissPrompt: (key: string) => Promise<void>;
  /** Call after a person is added: clears the started note. */
  notePersonAdded: (personId: PersonId) => Promise<void>;
  /** The person just added, for the NEW tag (D5). Cleared with the saved line. */
  newPersonId: PersonId | null;
  /** Replace everything with the example family (dev route /demo). */
  loadExampleFamily: () => Promise<void>;
  /** "Today" for ages and dates. */
  today: Date;
  /** The saved line (P9) for the next screen the user sees. Screens show it and clear it when they lose focus. */
  savedLine: string | null;
  setSavedLine: (text: string | null) => void;
}

const FamilyContext = createContext<FamilyContextValue | null>(null);

const EMPTY_RELATIONS = new RelationsTable('', new Map());

export function FamilyProvider({
  children,
  store = asyncStorageStore,
  today: todayProp,
}: {
  children: ReactNode;
  store?: KeyValueStore | null;
  today?: Date;
}) {
  const refs = useRef<{ repo: MemoryFamilyRepository; settings: PhoneSettingsStore; onboarding: OnboardingController } | null>(null);
  if (!refs.current) {
    const repo = new MemoryFamilyRepository(store);
    const settings = new PhoneSettingsStore(store);
    refs.current = { repo, settings, onboarding: new OnboardingController(repo, settings) };
  }
  const { repo, settings: settingsStore, onboarding } = refs.current;

  const [data, setData] = useState<FamilyData>(() => repo.getData());
  const [settings, setSettings] = useState<PhoneSettings>(() => settingsStore.get());
  const [ready, setReady] = useState(false);
  const [savedLine, setSavedLineState] = useState<string | null>(null);
  const [newPersonId, setNewPersonId] = useState<PersonId | null>(null);
  const today = useMemo(() => todayProp ?? new Date(), [todayProp]);

  useEffect(() => {
    const offData = repo.subscribe(setData);
    const offSettings = settingsStore.subscribe(setSettings);
    let cancelled = false;
    (async () => {
      await repo.load();
      await settingsStore.load();
      await onboarding.reconcile();
      if (cancelled) return;
      setData(repo.getData());
      setSettings(settingsStore.get());
      setReady(true);
    })();
    return () => {
      cancelled = true;
      offData();
      offSettings();
    };
  }, [repo, settingsStore, onboarding]);

  const graph = useMemo(() => new FamilyGraph(data), [data]);
  // If the saved viewer was removed, fall back to the first person rather than crash.
  const hasViewer = graph.has(settings.viewerId);
  const viewerId = hasViewer ? settings.viewerId : (graph.allPeople()[0]?.id ?? '');
  const termPack = getTermPack(termPackIdFor(settings, viewerId, data.meta.defaultTermPackId));
  const ownWords = settings.ownWordsByViewer?.[viewerId];
  const relations = useMemo(
    () =>
      viewerId
        ? buildRelations(graph, viewerId, { today, pack: termPack, overrides: ownWords ? { byPerson: ownWords } : undefined })
        : EMPTY_RELATIONS,
    [graph, viewerId, today, termPack, ownWords],
  );
  const onboardingStep = currentStep({ data, settings });
  const dismissedPrompts = useMemo(() => dismissedFor(settings, viewerId), [settings, viewerId]);

  const setSavedLine = useCallback((text: string | null) => {
    setSavedLineState(text);
    if (!text) setNewPersonId(null);
  }, []);

  const setViewer = useCallback(
    async (id: PersonId) => {
      const name = graph.get(id)?.calledName;
      if (name) setSavedLine(`Now showing ${name}'s family.`);
      await settingsStore.update((s) => withViewer(s, id));
    },
    [graph, settingsStore, setSavedLine],
  );

  const setTermPack = useCallback(
    (packId: string) => settingsStore.update((s) => withTermPack(s, viewerId, packId)),
    [settingsStore, viewerId],
  );

  const dismissPrompt = useCallback(
    (key: string) => settingsStore.update((s) => withDismissedPrompt(s, viewerId, key)),
    [settingsStore, viewerId],
  );

  const notePersonAdded = useCallback(
    async (personId: PersonId) => {
      setNewPersonId(personId);
      if (settingsStore.get().onboarding?.startedNote) {
        await settingsStore.update((s) => ({ ...s, onboarding: { step: s.onboarding?.step ?? 'done' } }));
      }
    },
    [settingsStore],
  );

  const loadExampleFamily = useCallback(async () => {
    await repo.replaceData(createSeedData());
    await settingsStore.update(() => ({
      viewerId: SEED_VIEWER_ID,
      recentViewerIds: SEED_RECENT_VIEWERS,
      onboarding: { step: 'done' },
    }));
  }, [repo, settingsStore]);

  const value = useMemo<FamilyContextValue>(
    () => ({
      ready,
      repo,
      data,
      graph,
      viewerId,
      hasViewer,
      relations,
      recentViewerIds: settings.recentViewerIds.filter((id) => graph.has(id)),
      setViewer,
      termPack,
      setTermPack,
      onboardingStep,
      onboarding,
      startedNote: !!settings.onboarding?.startedNote,
      dismissedPrompts,
      dismissPrompt,
      notePersonAdded,
      newPersonId,
      loadExampleFamily,
      today,
      savedLine,
      setSavedLine,
    }),
    [
      ready, repo, data, graph, viewerId, hasViewer, relations, settings, setViewer, termPack, setTermPack, onboardingStep,
      onboarding, dismissedPrompts, dismissPrompt, notePersonAdded, newPersonId, loadExampleFamily, today, savedLine, setSavedLine,
    ],
  );

  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

export function useFamily(): FamilyContextValue {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error('useFamily must be used inside <FamilyProvider>');
  return ctx;
}

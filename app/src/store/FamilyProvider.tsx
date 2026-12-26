import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { buildRelations, getTermPack, type RelationsTable, type TermPack } from '@/kinship';
import { FamilyGraph, SEED_RECENT_VIEWERS, SEED_VIEWER_ID, type FamilyData, type PersonId } from '@/model';

import { asyncStorageStore } from './asyncStorage';
import { MemoryFamilyRepository } from './memoryRepository';
import type { FamilyRepository, KeyValueStore } from './repository';
import { loadSettings, saveSettings, withViewer, type PhoneSettings } from './settings';

/**
 * React access to the family: the data, an indexed graph, the current viewer
 * and the viewer's relations table. Everything derived is memoised on the
 * data snapshot and the viewer, so a screen render is lookups only.
 */
export interface FamilyContextValue {
  ready: boolean;
  repo: FamilyRepository;
  data: FamilyData;
  graph: FamilyGraph;
  viewerId: PersonId;
  relations: RelationsTable;
  /** People who have used this phone, newest first (F1). */
  recentViewerIds: PersonId[];
  /** Switch who is using the app (F1). Sets the saved line "Now showing Mariakutty's family." */
  setViewer: (id: PersonId) => Promise<void>;
  /** The words for relatives in use (phone setting, else the family's default, else English). */
  termPack: TermPack;
  /** Change the words for relatives on this phone. */
  setTermPack: (packId: string) => Promise<void>;
  /** "Today" for ages and dates. */
  today: Date;
  /** The saved line (P9) for the next screen the user sees. Screens show it and clear it when they lose focus. */
  savedLine: string | null;
  setSavedLine: (text: string | null) => void;
}

const FamilyContext = createContext<FamilyContextValue | null>(null);

export function FamilyProvider({
  children,
  store = asyncStorageStore,
  today: todayProp,
}: {
  children: ReactNode;
  store?: KeyValueStore | null;
  today?: Date;
}) {
  const repoRef = useRef<MemoryFamilyRepository | null>(null);
  if (!repoRef.current) repoRef.current = new MemoryFamilyRepository(store);
  const repo = repoRef.current;

  const [data, setData] = useState<FamilyData>(() => repo.getData());
  const [settings, setSettings] = useState<PhoneSettings>({ viewerId: SEED_VIEWER_ID, recentViewerIds: SEED_RECENT_VIEWERS });
  const [ready, setReady] = useState(false);
  const [savedLine, setSavedLine] = useState<string | null>(null);
  const today = useMemo(() => todayProp ?? new Date(), [todayProp]);

  useEffect(() => {
    const unsubscribe = repo.subscribe(setData);
    let cancelled = false;
    (async () => {
      await repo.load();
      const s = await loadSettings(store, { viewerId: SEED_VIEWER_ID, recentViewerIds: SEED_RECENT_VIEWERS });
      if (cancelled) return;
      setData(repo.getData());
      setSettings(s);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [repo, store]);

  const graph = useMemo(() => new FamilyGraph(data), [data]);
  // If the saved viewer was removed, fall back to the seed viewer rather than crash.
  const viewerId = graph.has(settings.viewerId) ? settings.viewerId : SEED_VIEWER_ID;
  const termPack = getTermPack(settings.termPackId ?? data.meta.defaultTermPackId);
  const relations = useMemo(
    () => buildRelations(graph, viewerId, { today, pack: termPack }),
    [graph, viewerId, today, termPack],
  );

  const setViewer = useCallback(
    async (id: PersonId) => {
      const next = withViewer(settings, id);
      setSettings(next);
      const name = graph.get(id)?.calledName;
      if (name) setSavedLine(`Now showing ${name}'s family.`);
      await saveSettings(store, next);
    },
    [settings, graph, store],
  );

  const setTermPack = useCallback(
    async (packId: string) => {
      const next = { ...settings, termPackId: packId };
      setSettings(next);
      await saveSettings(store, next);
    },
    [settings, store],
  );

  const value = useMemo<FamilyContextValue>(
    () => ({
      ready,
      repo,
      data,
      graph,
      viewerId,
      relations,
      recentViewerIds: settings.recentViewerIds.filter((id) => graph.has(id)),
      setViewer,
      termPack,
      setTermPack,
      today,
      savedLine,
      setSavedLine,
    }),
    [ready, repo, data, graph, viewerId, relations, settings.recentViewerIds, setViewer, termPack, setTermPack, today, savedLine],
  );

  return <FamilyContext.Provider value={value}>{children}</FamilyContext.Provider>;
}

export function useFamily(): FamilyContextValue {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error('useFamily must be used inside <FamilyProvider>');
  return ctx;
}

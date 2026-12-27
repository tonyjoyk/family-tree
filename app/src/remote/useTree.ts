import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { TreeIndex } from '@/beta/model/graph';
import type { Snapshot } from '@/beta/model/types';

import { createApi } from './api';
import { browserPhotoJobs } from './photoJobs';
import { LAST_TREE_KEY, RemoteTreeStore, type TreeState } from './RemoteTreeStore';

/** One store per tree key for the life of the page, shared by every screen. */
const stores = new Map<string, RemoteTreeStore>();
export const api = createApi();

export function getStore(key: string, seed?: Snapshot): RemoteTreeStore {
  let s = stores.get(key);
  if (!s) {
    s = new RemoteTreeStore(key, { api, storage: AsyncStorage, photoJobs: browserPhotoJobs() });
    stores.set(key, s);
    s.start(seed);
  }
  return s;
}

export function useTree(key: string): { store: RemoteTreeStore; state: TreeState; index: TreeIndex | null } {
  const store = getStore(key);
  const state = useSyncExternalStore(store.subscribe, store.getState, store.getState);
  const index = useMemo(() => (state.view ? new TreeIndex(state.view) : null), [state.view]);
  useEffect(() => {
    if (state.phase === 'ready') AsyncStorage.setItem(LAST_TREE_KEY, key).catch(() => undefined);
    if (state.phase === 'notFound') {
      AsyncStorage.getItem(LAST_TREE_KEY)
        .then((k) => (k === key ? AsyncStorage.removeItem(LAST_TREE_KEY) : undefined))
        .catch(() => undefined);
    }
  }, [state.phase, key]);
  return { store, state, index };
}

export async function rememberedTree(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(LAST_TREE_KEY);
  } catch {
    return null;
  }
}

export async function rememberTree(key: string) {
  await AsyncStorage.setItem(LAST_TREE_KEY, key).catch(() => undefined);
}

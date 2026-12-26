import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import type { TreeIndex } from '@/beta/model/graph';
import type { RemoteTreeStore, TreeState } from '@/remote/RemoteTreeStore';
import { useTree } from '@/remote/useTree';
import { useVeedu } from '@/theme/veedu';

import { firstParam } from '../nav';
import { Screen, StatusLine, TopBar } from '../ui/chrome';
import { Button, Muted, SvgPicture, Txt } from '../ui/kit';
import { ILLO_EMPTY } from '../ui/svgs';

export function useParam(name: string): string | undefined {
  const params = useLocalSearchParams();
  return firstParam(params[name] as string | string[] | undefined);
}

export interface TreeCtx {
  /** Named treeKey: `key` cannot be passed as a React prop. */
  treeKey: string;
  store: RemoteTreeStore;
  state: TreeState;
  index: TreeIndex;
  status: ReactNode;
}

/** Every tree screen: first load, bad link, then the screen with its status line. */
export function TreeGate({ children }: { children: (ctx: TreeCtx) => ReactNode }) {
  const key = useParam('key') ?? '';
  const { store, state, index } = useTree(key);
  if (state.phase === 'notFound') return <BadLink />;
  if (!index) {
    if (state.phase === 'error') return <CouldNotOpen onRetry={() => store.refresh(true)} />;
    return <Opening />;
  }
  const status = <StatusLine state={state} onRetry={() => store.retryNow()} />;
  return <>{children({ treeKey: key, store, state, index, status })}</>;
}

function Opening() {
  const t = useVeedu();
  return (
    <Screen top={<TopBar />} scroll={false}>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 }} accessibilityLiveRegion="polite" aria-live="polite">
        <ActivityIndicator color={t.color.ink} />
        <Muted center>Opening the family tree…</Muted>
      </View>
    </Screen>
  );
}

/** S7 "Bad link". */
export function BadLink({ text = "We couldn't find this family tree. Check the link, or ask the person who sent it." }: { text?: string }) {
  return (
    <Screen top={<TopBar />} dock={<Button label="Start a family tree" onPress={() => router.replace({ pathname: '/', params: { new: '1' } })} />}>
      <View style={{ alignItems: 'center', paddingTop: 72, gap: 20 }}>
        <SvgPicture svg={ILLO_EMPTY} width={200} height={132} />
        <Txt variant="heading" style={{ textAlign: 'center' }} accessibilityRole="header">
          {text}
        </Txt>
      </View>
    </Screen>
  );
}

function CouldNotOpen({ onRetry }: { onRetry: () => void }) {
  return (
    <Screen top={<TopBar />} dock={<Button label="Try again" onPress={onRetry} />}>
      <View style={{ alignItems: 'center', paddingTop: 72, gap: 12 }}>
        <SvgPicture svg={ILLO_EMPTY} width={200} height={132} />
        <Txt variant="heading" style={{ textAlign: 'center' }} accessibilityRole="header">
          {"We couldn't open the family tree."}
        </Txt>
        <Muted center>Check your connection and try again.</Muted>
      </View>
    </Screen>
  );
}

/** The family a person card's tint comes from: their own, else their partner's page family. */
export function tintIndexOf(index: TreeIndex, familyId: string | null | undefined): number {
  if (!familyId) return -1;
  return index.families.findIndex((f) => f.id === familyId);
}

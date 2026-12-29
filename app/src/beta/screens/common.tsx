import { router, useLocalSearchParams } from 'expo-router';
import { type ReactNode, useEffect } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';

import type { TreeIndex } from '@/beta/model/graph';
import type { RemoteTreeStore, TreeState } from '@/remote/RemoteTreeStore';
import { PhotoBaseContext } from '@/beta/photo/url';
import { useTree } from '@/remote/useTree';
import { useVeedu } from '@/theme/veedu';

import { firstParam } from '../nav';
import { clearPersonHash, noteTreeShown } from '../ui/entry';
import { Screen, StatusLine, TopBar } from '../ui/chrome';
import { Button, Muted, SvgPicture, Txt, YouContext } from '../ui/kit';
import { useMe } from '../ui/me';
import { choosable } from '@/beta/model/me';
import { ILLO_EMPTY } from '../ui/svgs';

/**
 * When an error appears, brings the block with the field, its message and any link under it into
 * view: with the keypad open on a small phone it could sit under the keypad (built-screens audit 7).
 * Web only; `id` is the block's nativeID.
 */
export function useRevealOnError(error: string | null, id: string) {
  useEffect(() => {
    if (!error || Platform.OS !== 'web' || typeof document === 'undefined') return;
    const el = document.getElementById(id);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const visible = window.visualViewport?.height ?? window.innerHeight;
    // The dock (one or two buttons) sits under the scroll area: keep the block's foot well above it.
    if (r.top >= 0 && r.bottom <= visible - 160) return;
    // The field goes to the top of the scroll area, so the numbers typed and the message under them show first.
    const field = el.querySelector('input') ?? el;
    field.scrollIntoView({ block: 'start', behavior: 'auto' });
  }, [error, id]);
}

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
  // Who is "You" on this phone (story E): only a living person of this tree.
  const me = useMe(key);
  const you = index ? (choosable(index, me?.id)?.id ?? null) : null;
  // A link for one person: its `#p=` never stays in the address bar (your-families step 1).
  useEffect(() => clearPersonHash(), [state.phase, index]);
  // Shown once in this visit: the tree is on this phone now (an opening later in the visit is not a first one).
  useEffect(() => {
    if (index) noteTreeShown(key);
  }, [index, key]);
  if (state.phase === 'notFound') return <BadLink />;
  if (!index) {
    if (state.phase === 'error') return <CouldNotOpen onRetry={() => store.refresh(true)} />;
    return <Opening />;
  }
  const status = <StatusLine state={state} onRetry={() => store.retryNow()} onUndo={() => store.runUndo()} onLeavePage={(page) => store.clearUndo(page)} />;
  return (
    <PhotoBaseContext.Provider value={state.view?.photoBase}>
      <YouContext.Provider value={you}>{children({ treeKey: key, store, state, index, status })}</YouContext.Provider>
    </PhotoBaseContext.Provider>
  );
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

/** S7 "Bad link". A link cut short in a message is the usual cause, so asking again comes first. */
export function BadLink({ text = "We couldn't find this family tree." }: { text?: string }) {
  const tree = text === "We couldn't find this family tree.";
  return (
    <Screen
      top={<TopBar />}
      dock={
        tree ? (
          <Button kind="secondary" label="Start a new family tree" onPress={() => router.replace({ pathname: '/', params: { new: '1' } })} />
        ) : (
          <Button kind="secondary" label="Back to Families" onPress={() => router.replace(treeHomePath() as never)} />
        )
      }>
      <View style={{ alignItems: 'center', paddingTop: 72, gap: 12 }}>
        <SvgPicture svg={ILLO_EMPTY} width={200} height={132} />
        <Txt variant="heading" style={{ textAlign: 'center' }} accessibilityRole="header">
          {text}
        </Txt>
        {tree ? <Muted center>Ask the person who sent you the link to send it again. A link copied only in part does not work.</Muted> : null}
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
          {"Can't reach Veedu right now."}
        </Txt>
        <Muted center>Check your connection, then try again.</Muted>
      </View>
    </Screen>
  );
}

/** The tree home for the page we are on, if it is a tree page (works even when the router failed). */
function treeHomePath(): string {
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  const m = path.match(/^\/t\/([^/]+)/);
  return m ? `/t/${m[1]}` : '/';
}

/**
 * Expo Router error boundary for every route (QA walkthrough issue 2): nothing ever renders as a
 * blank white page. Plain views only, so it works even outside the theme and safe-area providers.
 */
export function AppErrorBoundary({ retry }: { error: Error; retry: () => Promise<void> }) {
  const t = useVeedu();
  const home = treeHomePath();
  return (
    <View style={{ flex: 1, backgroundColor: t.color.bg, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <View style={{ width: '100%', maxWidth: 480, alignItems: 'center', gap: 12 }}>
        <SvgPicture svg={ILLO_EMPTY} width={200} height={132} />
        <Txt variant="heading" style={{ textAlign: 'center' }} accessibilityRole="header">
          {"Can't reach Veedu right now."}
        </Txt>
        <Muted center>Check your connection. Your changes are kept on this phone.</Muted>
        <View style={{ alignSelf: 'stretch', gap: 8, marginTop: 12 }}>
          <Button
            label="Try again"
            onPress={() => {
              retry().catch(() => {
                if (typeof window !== 'undefined') window.location.reload();
              });
            }}
          />
          {home !== '/' ? (
            <Button
              kind="secondary"
              label="Back to Families"
              onPress={() => {
                if (typeof window !== 'undefined') window.location.assign(home);
                else router.replace(home as never);
              }}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** A family's tint index, for its square avatar (people take their colour from man or woman). -1: no family. */
export function tintIndexOf(index: TreeIndex, familyId: string | null | undefined): number {
  if (!familyId) return -1;
  return index.families.findIndex((f) => f.id === familyId);
}

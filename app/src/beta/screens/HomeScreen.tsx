import { router, useFocusEffect, useRoute } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { addFamilyEdit } from '@/beta/model/edits';
import { countText, familyCards } from '@/beta/model/familyPage';
import { cleanFamilyName, familyLabel } from '@/beta/model/labels';
import { SHOW_TEXT_SIZE, TEXT_SIZES, useTextScale, useVeedu } from '@/theme/veedu';

import { entryStep, homeFamily, type EntryStep } from '@/beta/model/me';

import { familyHref, searchHref } from '../nav';
import { takeEntry } from '../ui/entry';
import { readMe, writeMe } from '../ui/me';
import { Screen, TabBar, Title, TopBar } from '../ui/chrome';
import { FieldBlock, Input } from '../ui/form';
import { Banner, Button, FamilyCard, GroupHeader, SearchButton, TextLink } from '../ui/kit';
import { Sheet, SheetRow } from '../ui/overlay';
import { TreeGate, type TreeCtx } from './common';
import { ShareSheet } from './ShareScreen';

/** S1 Tree home: every family, the same for everyone. Opening the tree goes on to a family page (your-families step 1). */
export function HomeScreen() {
  return <TreeGate>{(ctx) => <HomeEntry {...ctx} />}</TreeGate>;
}

/** What each Home took from its opening, by navigation key, so a second render never decides again. */
const decided = new Map<string, EntryStep | null>();

/**
 * Opening the tree (section 4): decided once, when the tree is first ready, before Home is painted.
 * Coming back to Home (Back, the Families tab, a reload) is not an opening, so it never moves on.
 */
function decideEntry({ treeKey: key, store, index, state }: TreeCtx, page: string): EntryStep | null {
  if (decided.has(page)) return decided.get(page)!;
  let step: EntryStep | null = null;
  const opening = takeEntry(key);
  if (opening) {
    const kept = readMe(key);
    const r = entryStep(index, state.view!.tree.name, { path: 'home', named: opening.named, me: kept, newToPhone: !store.wasOnPhone() });
    if (r.me && JSON.stringify(r.me) !== JSON.stringify(kept)) writeMe(key, r.me);
    step = r.step;
  }
  decided.set(page, step);
  return step;
}

function HomeEntry(ctx: TreeCtx) {
  const page = useRoute().key;
  const first = decideEntry(ctx, page);
  // Until the welcome and "Which one is you?" are built, both open the tree's home family page.
  const target = first?.kind === 'family' ? first.familyId : first?.kind === 'welcome' || first?.kind === 'who' ? homeFamilyOf(ctx) : null;
  const [moving, setMoving] = useState(!!target);
  useEffect(() => {
    if (!target) return;
    // Pushed over Home, so Back (and the browser's Back) reaches Home.
    router.push(familyHref(ctx.treeKey, target));
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Home is drawn only once the family page covers it, so it never shows first.
  useFocusEffect(useCallback(() => () => setMoving(false), []));
  if (moving) return <Screen top={<TopBar />} scroll={false}>{null}</Screen>;
  return <Home {...ctx} />;
}

function homeFamilyOf({ index, state }: TreeCtx): string | null {
  return homeFamily(index, state.view!.tree.name)?.id ?? null;
}

/** The beta notice, closed until the page reloads (Tony, 28 Dec 2026): kept in memory only, never stored. */
let bannerClosed = false;

function Home({ treeKey: key, store, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const [adding, setAdding] = useState(false);
  const [sizing, setSizing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const cards = familyCards(index);
  const real = cards.filter((c) => c.family);
  const [bannerOpen, setBannerOpen] = useState(!bannerClosed);
  const closeBanner = () => {
    bannerClosed = true;
    setBannerOpen(false);
  };
  return (
    <Screen top={<TopBar right="share" onRight={() => setSharing(true)} rightLabel="Share" rightText="Share" />} status={status} tabs={<TabBar treeKey={key} active="families" />}>
      <Title>{`${familyLabel(state.view!.tree.name)}\u00A0tree`}</Title>
      {bannerOpen ? (
        <View style={{ marginTop: 16 }}>
          <Banner onClose={closeBanner}>
            {state.view!.code
              ? 'Anyone with the link, or the name and code, can see and change this tree. Please share it only with family.'
              : 'Anyone with the link can see and change this tree. Please share it only with family.'}
          </Banner>
        </View>
      ) : null}
      <View style={{ marginTop: 16 }}>
        <SearchButton onPress={() => router.push(searchHref(key))} />
      </View>
      <GroupHeader title="Families" sub={String(real.length)} />
      <View style={{ gap: 8, marginTop: 8 }}>
        {cards.map((c) => (
          <FamilyCard
            key={c.family?.id ?? 'none'}
            name={c.family ? familyLabel(c.family.name) : 'No family yet'}
            count={countText(c.count)}
            tintIndex={c.family ? index.families.indexOf(c.family) : -1}
            onPress={() => router.push(familyHref(key, c.family?.id ?? null))}
          />
        ))}
      </View>
      <View style={{ marginTop: 16 }}>
        <Button kind="secondary" icon="plus" label="Add a family" onPress={() => setAdding(true)} />
      </View>
      <ShareSheet visible={sharing} onClose={() => setSharing(false)} treeKey={key} treeName={state.view!.tree.name} code={state.view!.code} />
      <AddFamilySheet
        visible={adding}
        onClose={() => setAdding(false)}
        onAdd={(name) => {
          const { family, edit } = addFamilyEdit(name);
          store.apply([edit]);
          store.showFlash(`Added the ${familyLabel(family.name)}.`);
          setAdding(false);
        }}
      />
      {SHOW_TEXT_SIZE ? (
        <>
          <View style={{ marginTop: 24, alignItems: 'flex-start' }}>
            <TextLink label="Aa  Text size" accessibilityLabel="Text size" onPress={() => setSizing(true)} />
          </View>
          <TextSizeSheet visible={sizing} onClose={() => setSizing(false)} />
        </>
      ) : null}
      <View style={{ marginTop: SHOW_TEXT_SIZE ? 0 : 24, alignItems: 'flex-start' }}>
        <TextLink label="Other family trees" onPress={() => router.push({ pathname: '/', params: { from: key } })} />
      </View>
      <View style={{ height: t.space[4] }} />
    </Screen>
  );
}

/** Normal, Large or Larger text, remembered on this phone (QA walkthrough issue 1). */
export function TextSizeSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { scale, setScale } = useTextScale();
  return (
    <Sheet visible={visible} title="Text size" onClose={onClose}>
      {TEXT_SIZES.map((o) => (
        <SheetRow
          key={o.label}
          title={o.label}
          current={Math.abs(scale - o.scale) < 0.01}
          onPress={() => {
            setScale(o.scale);
            onClose();
          }}
        />
      ))}
    </Sheet>
  );
}

export function AddFamilySheet({ visible, onClose, onAdd }: { visible: boolean; onClose: () => void; onAdd: (name: string) => void }) {
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const clean = cleanFamilyName(name);
    if (!clean) return setError('Please type the family name.');
    setName('');
    setError(null);
    onAdd(clean);
  };
  return (
    <Sheet
      visible={visible}
      title="Add a family"
      onClose={() => {
        setError(null);
        onClose();
      }}>
      <FieldBlock label="What is this family called?" error={error} first>
        <Input label="What is this family called?" value={name} onChangeText={setName} autoFocus autoCapitalize="words" onSubmitEditing={submit} invalid={!!error} placeholder="Family name" />
      </FieldBlock>
      <View style={{ marginTop: 20 }}>
        <Button label="Add family" onPress={submit} />
      </View>
    </Sheet>
  );
}

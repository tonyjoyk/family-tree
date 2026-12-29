import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { addFamilyEdit } from '@/beta/model/edits';
import { countText, familyCards } from '@/beta/model/familyPage';
import { cleanFamilyName, familyLabel } from '@/beta/model/labels';
import { SHOW_TEXT_SIZE, TEXT_SIZES, useTextScale, useVeedu } from '@/theme/veedu';

import { familyHref, searchHref } from '../nav';
import { Screen, TabBar, Title, TopBar } from '../ui/chrome';
import { FieldBlock, Input } from '../ui/form';
import { Banner, Button, FamilyCard, GroupHeader, SearchButton, TextLink } from '../ui/kit';
import { Sheet, SheetRow } from '../ui/overlay';
import { TreeGate, type TreeCtx } from './common';
import { ShareSheet } from './ShareScreen';

/** S1 Tree home: every family, the same for everyone. */
export function HomeScreen() {
  return <TreeGate>{(ctx) => <Home {...ctx} />}</TreeGate>;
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

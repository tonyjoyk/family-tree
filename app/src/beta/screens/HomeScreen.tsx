import { router, useFocusEffect, useRoute, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';

import { addFamilyEdit } from '@/beta/model/edits';
import { countText, familyCards } from '@/beta/model/familyPage';
import { cleanFamilyName, familyLabel } from '@/beta/model/labels';
import { SHOW_TEXT_SIZE, TEXT_SIZES, useTextScale, useVeedu } from '@/theme/veedu';

import { afterWelcome, entryStep, homeSections, landingFamily, relatedNames, relatedPage, type EntryStep, type Me } from '@/beta/model/me';
import type { FamilyCardData } from '@/beta/model/familyPage';

import { familyHref, goBack, goFamilies, relatedHref, searchHref, treeHref, whoHref } from '../nav';
import { takeEntry, treeShown } from '../ui/entry';
import { chooseMe, readMe, useMe, writeMe } from '../ui/me';
import { Screen, TabBar, Title, TopBar, useDocumentTitle } from '../ui/chrome';
import { FieldBlock, Input } from '../ui/form';
import { Banner, Button, FamilyCard, GroupHeader, Icon, Muted, SearchButton, TextLink, Txt, useYou } from '../ui/kit';
import { Sheet, SheetRow } from '../ui/overlay';
import { TreeGate, type TreeCtx } from './common';
import { ShareSheet } from './ShareScreen';
import { Welcome } from './WelcomeScreen';

/** S1 Tree home: every family, the same for everyone. Opening the tree goes on to a family page (your-families step 1). */
export function HomeScreen() {
  return <TreeGate>{(ctx) => <HomeEntry {...ctx} />}</TreeGate>;
}

/** Homes whose welcome was passed with "Open the Parambil tree", by navigation key. */
const opened = new Set<string>();

/** What each Home took from its opening, by navigation key, so a second render never decides again. */
const decided = new Map<string, EntryStep | null>();
/** Who she is as the opening left it (rule 7 clears a removed person), written in an effect, not while rendering. */
const toWrite = new Map<string, Me>();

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
    const r = entryStep(index, state.view!.tree.name, { path: 'home', named: opening.named, me: kept, newToPhone: !store.wasOnPhone() && !treeShown(key) });
    if (r.me && JSON.stringify(r.me) !== JSON.stringify(kept)) toWrite.set(page, r.me);
    step = r.step;
    // Joined with the name and code (rule 9): "Which one is you?" with no welcome, unless she is known.
    if (opening.ask && !r.me?.id) step = afterWelcome(index, state.view!.tree.name);
  }
  decided.set(page, step);
  return step;
}

function HomeEntry(ctx: TreeCtx) {
  const { treeKey: key, index, state } = ctx;
  const page = useRoute().key;
  const first = decideEntry(ctx, page);
  const treeName = state.view!.tree.name;
  /** 'blank' until the page we move on to covers Home, so Home never shows first. */
  const [view, setView] = useState<'home' | 'blank' | 'welcome'>(() => (first?.kind === 'welcome' ? 'welcome' : first && stepHref(key, index, treeName, first) ? 'blank' : 'home'));
  useEffect(() => {
    // Writing notifies the screens that show "You": never during a render (code review of E, 4).
    const me = toWrite.get(page);
    if (me) {
      toWrite.delete(page);
      writeMe(key, me);
    }
    const href = first && first.kind !== 'welcome' ? stepHref(key, index, treeName, first) : null;
    // Pushed over Home, so Back (and the browser's Back) reaches Home.
    if (href) router.push(href);
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useFocusEffect(
    useCallback(() => {
      // Back on the welcome page once she has said who she is (or passed): Home.
      const me = readMe(key);
      if (me?.id || me?.asked || opened.has(page)) setView((v) => (v === 'welcome' ? 'home' : v));
      return () => setView((v) => (v === 'blank' ? 'home' : v));
    }, [key, page]),
  );
  if (view === 'blank') return <Screen top={<TopBar />} scroll={false}>{null}</Screen>;
  if (view === 'welcome' && first?.kind === 'welcome') {
    const named = first.named;
    return (
      <Welcome
        ctx={ctx}
        named={named}
        onOpen={() => {
          // A link for one person: she is Rosa, and lands on her family page with no greeting line (5.3).
          // The value written, not read back: with storage full the read could miss it (code review 1).
          const next = named ? ({ kind: 'family', familyId: landingFamily(index, treeName, chooseMe(key, named)) } as const) : afterWelcome(index, treeName);
          const href = stepHref(key, index, treeName, next);
          // Nobody to ask yet (an empty tree): Back from the family page is Home, not the welcome again.
          opened.add(page);
          if (href) router.push(href);
          else setView('home');
        }}
        onNotMe={() => router.push(whoHref(key))}
      />
    );
  }
  return <Home {...ctx} />;
}

/** Where a step of the opening goes (null: Home itself). */
function stepHref(key: string, index: TreeCtx['index'], treeName: string, step: EntryStep): Href | null {
  if (step.kind === 'family') return step.familyId ? familyHref(key, step.familyId) : null;
  if (step.kind === 'who') return whoHref(key, true);
  return null;
}

/** The beta notice, closed until the page reloads (Tony, 28 Dec 2026): kept in memory only, never stored. */
let bannerClosed = false;

/**
 * The beta notice's "Read more" link to the privacy note: hidden for now (owner, 29 Dec 2026; backlog).
 * The note stays one tap from Start ("Who can see your family tree") and the Share sheet ("Privacy").
 */
export const SHOW_BETA_READ_MORE = false;

function Home({ treeKey: key, store, state, index, status }: TreeCtx) {
  const t = useVeedu();
  const [adding, setAdding] = useState(false);
  const [sizing, setSizing] = useState(false);
  const [sharing, setSharing] = useState(false);
  const cards = familyCards(index);
  const real = cards.filter((c) => c.family);
  // "Your families" first when the phone knows who she is (owner, 29 Dec 2026); else every family, as before.
  // Asked, and nobody chosen ("Not now", Back, or "Not now" after "I'm not Rosa"): the way to answer after all (5.10).
  const me = useMe(key);
  const you = useYou();
  const askAgain = !!me?.asked && !you;
  const split = homeSections(index, state.view!.tree.name, you);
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
          <Banner onClose={closeBanner} onMore={SHOW_BETA_READ_MORE ? () => router.push('/privacy') : undefined} moreLabel="Read more about privacy">
            {state.view!.code
              ? 'Anyone with the link, or the name and code, can see and change this tree. Please share it only with family.'
              : 'Anyone with the link can see and change this tree. Please share it only with family.'}
          </Banner>
        </View>
      ) : null}
      <View style={{ marginTop: 16 }}>
        <SearchButton onPress={() => router.push(searchHref(key))} />
      </View>
      {split ? (
        <>
          <GroupHeader title="Your families" />
          <FamilyCards treeKey={key} index={index} cards={split.yours} />
          {split.related.length ? <RelatedRow names={relatedNames(split.related)} onPress={() => router.push(relatedHref(key))} /> : null}
        </>
      ) : (
        <>
          <GroupHeader title="Families" sub={String(real.length)} />
          <FamilyCards treeKey={key} index={index} cards={cards} />
        </>
      )}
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
          // With her families first, a new family would sit behind "Related families" (code review 1):
          // open its page, where "Add the first person" waits.
          if (split) router.push(familyHref(key, family.id));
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
        {askAgain ? <TextLink label="Which one is you?" onPress={() => router.push(whoHref(key))} /> : null}
        <TextLink label="Other family trees" onPress={() => router.push({ pathname: '/', params: { from: key } })} />
      </View>
      <View style={{ height: t.space[4] }} />
    </Screen>
  );
}

/** The big family cards (S1), 8 apart. */
function FamilyCards({ treeKey: key, index, cards }: { treeKey: string; index: TreeCtx['index']; cards: FamilyCardData[] }) {
  return (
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
  );
}

/**
 * "Related families" (owner, 29 Dec 2026; frame `j2-home`): one quiet row under her own families,
 * between hairlines: the words in `bodyStrong` ink, the first two names and "and N more" in `meta`
 * `inkMuted` under them, the row chevron. The whole row is one 64-high target.
 */
function RelatedRow({ names, onPress }: { names: string; onPress: () => void }) {
  const t = useVeedu();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Related families: ${names}`}
      onPress={onPress}
      style={({ pressed }) => ({
        marginTop: 24,
        minHeight: 64,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: t.color.hairline,
        backgroundColor: pressed ? t.color.surface : 'transparent',
      })}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="bodyStrong">Related families</Txt>
        <Txt variant="meta" color={t.color.inkMuted} style={{ overflowWrap: 'anywhere' } as object}>
          {names}
        </Txt>
      </View>
      <Icon name="chev" color={t.color.border} size={20} />
    </Pressable>
  );
}

/**
 * "Related families" (frame `j2-related`): every family that is not one of hers, as Home's cards,
 * then "No family yet" on its own, last (it is not a family). Back is Home. With nobody chosen or
 * nothing related (a link, or a change on another phone), Home itself.
 */
export function RelatedScreen() {
  return <TreeGate>{(ctx) => <Related {...ctx} />}</TreeGate>;
}

function Related({ treeKey: key, index, state, status }: TreeCtx) {
  const you = useYou();
  useDocumentTitle('Related families');
  const page = relatedPage(homeSections(index, state.view!.tree.name, you));
  useEffect(() => {
    // Back to Home if it is below, else Home in this page's place.
    if (!page) goFamilies(key);
  }, [page, key]);
  if (!page) return <Screen top={<TopBar />} scroll={false}>{null}</Screen>;
  return (
    <Screen top={<TopBar left="back" onLeft={() => goBack(treeHref(key))} />} status={status} tabs={<TabBar treeKey={key} active="families" />}>
      <Title>Related families</Title>
      {page.families.length ? (
        <>
          <Muted style={{ marginTop: 4 }}>Families added to this tree by your relatives.</Muted>
          <View style={{ marginTop: 8 }}>
            <FamilyCards treeKey={key} index={index} cards={page.families} />
          </View>
        </>
      ) : null}
      {page.none ? (
        <View style={{ marginTop: page.families.length ? 24 : 4 }}>
          <Muted>People not in a family yet.</Muted>
          <View style={{ marginTop: 8 }}>
            <FamilyCards treeKey={key} index={index} cards={[page.none]} />
          </View>
        </View>
      ) : null}
      <View style={{ height: 24 }} />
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


import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';

import {
  Body,
  CollapsibleSection,
  EmptyBox,
  Button,
  HouseholdCard,
  PersonCard,
  SavedLine,
  Screen,
  SearchButton,
  SectionHeader,
  TopBar,
  Txt,
  ViewerControl,
} from '@/components';
import { buildHome, type HomeSection, initialOf } from '@/kinship';
import { openPersonFresh } from '@/navigation/trail';
import { useFamily } from '@/store';

/**
 * A1 Home, "My family". Sections follow P4 for any viewer (see kinship/home.ts).
 * A tap on any person, or on a "See ... family" row, opens their family page
 * with a fresh trail.
 */
export default function HomeScreen() {
  const { graph, relations, viewerId, savedLine, setSavedLine } = useFamily();
  const home = useMemo(() => buildHome(graph, relations), [graph, relations]);
  const viewer = graph.require(viewerId);
  const [open, setOpen] = useState<Record<string, boolean>>({});

  // The saved line stays until the user leaves this screen (P9).
  useFocusEffect(useCallback(() => () => setSavedLine(null), [setSavedLine]));

  const openPerson = (id: string) => openPersonFresh(id, viewerId);
  const toggle = (key: string) => setOpen((o) => ({ ...o, [key]: !o[key] }));

  const renderSection = (s: HomeSection) => {
    if (s.kind === 'group') {
      return (
        <View key={s.key}>
          <SectionHeader title={s.title} />
          {s.empty ? (
            <EmptyBox text={s.empty.text}>
              {/* TODO(add-relative): open the add flow for the viewer's own parents. */}
              <Button label={s.empty.action} small onPress={() => router.push({ pathname: '/add/[centreId]', params: { centreId: viewerId } })} />
            </EmptyBox>
          ) : null}
          {s.sections.map(renderSection)}
        </View>
      );
    }
    const content =
      s.kind === 'people'
        ? s.cards.map((c) => <PersonCard key={c.personId} card={c} onPress={openPerson} />)
        : s.households.map((h) => <HouseholdCard key={h.headId} household={h} onOpen={openPerson} />);
    if (s.collapsed) {
      return (
        <CollapsibleSection key={s.key} title={s.title} countLabel={s.countLabel} open={!!open[s.key]} onToggle={() => toggle(s.key)}>
          {content}
        </CollapsibleSection>
      );
    }
    return (
      <View key={s.key}>
        <SectionHeader title={s.title} />
        {content}
      </View>
    );
  };

  return (
    <Screen>
      <TopBar
        title="My family"
        viewer={
          <ViewerControl name={viewer.calledName ?? ''} initial={initialOf(viewer)} onPress={() => router.push('/who-is-using')} />
        }
      />
      <Body>
        {savedLine ? <SavedLine text={savedLine} /> : null}
        <SearchButton onPress={() => router.navigate('/search')} />
        {/* The viewer's families, from the data, e.g. "<house> (Dad's side) · <house> (Mom's side)". */}
        {home.families.length ? (
          <Txt variant="secondary" style={{ marginHorizontal: 8, marginTop: 8 }}>
            {`Your families: ${home.families.map((f) => f.label).join(' · ')}`}
          </Txt>
        ) : null}
        {home.sections.map(renderSection)}
        {/* Sync line (spec 4). v1 has no server, so everything is saved on this phone. */}
        <Txt variant="secondary" style={{ textAlign: 'center', marginTop: 16 }}>
          Saved on this phone.
        </Txt>
      </Body>
    </Screen>
  );
}

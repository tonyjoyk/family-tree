import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import {
  Body,
  Button,
  CollapsibleSection,
  EmptyBox,
  FocusCard,
  PersonCard,
  Screen,
  SectionHeader,
  TopBar,
  Trail,
  Txt,
} from '@/components';
import { buildFamilyView, familyWord, type FamilySection } from '@/kinship';
import { addHref, detailsHref, parseTrail, useTrailNavigation } from '@/navigation/trail';
import { useFamily } from '@/store';
import { useTheme } from '@/theme';

/**
 * A person's family page (A3 to A6, C1 to C5, E1): centre block, then grouped
 * cards. A tap on any card re-centres on that person (D1). The trail is the
 * `trail` route param (see navigation/trail.ts).
 */
export default function FamilyPage() {
  const params = useLocalSearchParams<{ id: string; trail?: string }>();
  const id = String(params.id);
  const trail = parseTrail(params.trail);
  const { graph, relations, viewerId } = useFamily();
  const nav = useTrailNavigation(id, trail);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [showHistory, setShowHistory] = useState(false);

  const view = useMemo(() => (graph.has(id) ? buildFamilyView(graph, relations, id) : null), [graph, relations, id]);
  if (!view) {
    return (
      <Screen>
        <TopBar title="Not found" showBack />
        <Body>
          <Txt style={{ marginTop: 16 }}>This person is no longer in the family.</Txt>
        </Body>
      </Screen>
    );
  }

  const crumbWord = (pid: string) => familyWord(graph.require(pid), relations.get(pid)?.term);
  const crumbs = nav.crumbs.map((pid, i) => ({ key: `${pid}-${i}`, label: crumbWord(pid), onPress: () => nav.openCrumb(i) }));

  const renderSection = (s: FamilySection) => {
    const cards = s.cards.map((c) => <PersonCard key={c.personId} card={c} onPress={nav.openPerson} />);
    if (s.empty) {
      return (
        <View key={s.key}>
          <SectionHeader title={s.title} />
          <EmptyBox text={s.empty.text}>
            {/* TODO(add-relative): open the add flow on this person's parents slot. */}
            <Button label={s.empty.action} small onPress={() => router.push(addHref(id))} />
          </EmptyBox>
        </View>
      );
    }
    if (s.collapsed) {
      const isOpen = !!open[s.key];
      return (
        <CollapsibleSection
          key={s.key}
          title={s.title}
          countLabel={s.countLabel}
          open={isOpen}
          onToggle={() => setOpen((o) => ({ ...o, [s.key]: !isOpen }))}>
          {cards}
        </CollapsibleSection>
      );
    }
    return (
      <View key={s.key}>
        <SectionHeader title={s.title} />
        {cards}
      </View>
    );
  };

  return (
    <Screen>
      <TopBar title={view.title} showBack />
      <Trail onHome={nav.goHome} crumbs={crumbs} onMore={() => setShowHistory(true)} />
      <Body>
        <FocusCard
          focus={view.focus}
          onOpenDetails={() => router.push(detailsHref(id))}
          // TODO(details): photo sheet (D8) and the "What is her name?" one-fact sheet (P11).
          onAddPhoto={() => router.push(detailsHref(id))}
          onAddName={() => router.push(detailsHref(id))}
        />
        {view.sections.map(renderSection)}
        {view.edgeNote ? (
          <EmptyBox text={view.edgeNote} />
        ) : null}
        <View style={{ marginTop: 16 }}>
          <Button label={view.addLabel} onPress={() => router.push(addHref(id))} />
        </View>
      </Body>
      <HowYouGotHere
        visible={showHistory}
        onClose={() => setShowHistory(false)}
        rows={[
          { key: 'me', title: 'Me', sub: graph.require(viewerId).calledName ?? '', onPress: () => { setShowHistory(false); nav.goHome(); } },
          ...nav.crumbs.map((pid, i) => {
            const last = i === nav.crumbs.length - 1;
            const rel = relations.get(pid);
            return {
              key: `${pid}-${i}`,
              title: crumbWord(pid),
              sub: last ? 'You are here' : `${graph.require(pid).calledName ?? ''}. ${rel?.relationshipLine ?? ''}`,
              current: last,
              onPress: () => {
                setShowHistory(false);
                nav.openCrumb(i);
              },
            };
          }),
        ]}
      />
    </Screen>
  );
}

/** A8 "How you got here": the collapsed trail in full. Tap a row to go back to that family. */
function HowYouGotHere({
  visible,
  onClose,
  rows,
}: {
  visible: boolean;
  onClose: () => void;
  rows: { key: string; title: string; sub: string; current?: boolean; onPress: () => void }[];
}) {
  const t = useTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { backgroundColor: t.color.background, borderTopColor: t.color.border }]}>
        <View style={styles.sheetHead}>
          <Txt variant="name" accessibilityRole="header" style={{ flex: 1 }}>
            How you got here
          </Txt>
          <Pressable accessibilityRole="button" onPress={onClose} style={{ minHeight: t.targetSmall, justifyContent: 'center' }}>
            <Txt variant="secondary" bold underline>
              Close
            </Txt>
          </Pressable>
        </View>
        <Txt variant="secondary">Tap anyone to go back to their family.</Txt>
        {rows.map((r) => (
          <Pressable
            key={r.key}
            accessibilityRole="button"
            disabled={r.current}
            onPress={r.onPress}
            style={[styles.row, { borderTopColor: t.color.divider, minHeight: t.target }]}>
            <Txt variant="large" bold={r.current}>
              {r.title}
            </Txt>
            <Txt variant="secondary" bold={r.current}>
              {r.sub}
            </Txt>
          </Pressable>
        ))}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(255,255,255,0.82)' },
  sheet: { borderTopWidth: 3, borderTopLeftRadius: 12, borderTopRightRadius: 12, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', minHeight: 56 },
  row: { borderTopWidth: 1, paddingVertical: 6, justifyContent: 'center' },
});

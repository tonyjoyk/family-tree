import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  Body,
  Button,
  CollapsibleSection,
  EmptyBox,
  HouseholdCard,
  PersonCard,
  PromptBox,
  SavedLine,
  Screen,
  SearchButton,
  SectionHeader,
  Sheet,
  TopBar,
  Txt,
  ViewerControl,
  WordsChooser,
  type WordsSelection,
} from '@/components';
import { buildHome, type HomePrompt, type HomeSection, initialOf } from '@/kinship';
import type { Person } from '@/model';
import { openPersonFresh } from '@/navigation/trail';
import { useFamily } from '@/store';
import { useTheme } from '@/theme';

export const STARTED_NOTE = 'Your family has started. Add people when you are ready.';

/**
 * A1 Home, "My family". Sections follow P4 for any viewer (see kinship/home.ts).
 * A tap on any person, or on a "See ... family" row, opens their family page
 * with a fresh trail.
 *
 * Day one (O7): the started note, up to three "add next" prompts placed where
 * the new people will appear, each with "Not for me". At the foot,
 * "Family words: ... Change" opens the words sheet (O9).
 */
export default function HomeScreen() {
  const {
    graph,
    relations,
    viewerId,
    savedLine,
    setSavedLine,
    startedNote,
    dismissedPrompts,
    dismissPrompt,
    newPersonId,
    termPack,
    onboarding,
  } = useFamily();
  const t = useTheme();
  const home = useMemo(() => buildHome(graph, relations, { prompts: { dismissed: dismissedPrompts } }), [graph, relations, dismissedPrompts]);
  const viewer = graph.require(viewerId);
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [wordsOpen, setWordsOpen] = useState(false);

  // The saved line stays until the user leaves this screen (P9).
  useFocusEffect(useCallback(() => () => setSavedLine(null), [setSavedLine]));

  const openPerson = (id: string) => openPersonFresh(id, viewerId);
  const toggle = (key: string) => setOpen((o) => ({ ...o, [key]: !o[key] }));
  const runPrompt = (p: HomePrompt) => {
    if (p.target.kind === 'add') {
      router.push({ pathname: '/add/[centreId]', params: { centreId: p.target.centreId, slots: p.target.slots.join(',') } });
    } else {
      router.push({ pathname: '/details/[id]', params: { id: p.target.personId } });
    }
  };
  const prompts = (list: HomePrompt[] | undefined) =>
    (list ?? []).map((p) => <PromptBox key={p.key} prompt={p} onAction={() => runPrompt(p)} onDismiss={() => dismissPrompt(p.key)} />);

  const renderSection = (s: HomeSection) => {
    if (s.kind === 'group') {
      return (
        <View key={s.key}>
          <SectionHeader title={s.title} />
          {s.empty ? (
            <EmptyBox text={s.empty.text}>
              <Button label={s.empty.action} small onPress={() => router.push({ pathname: '/add/[centreId]', params: { centreId: viewerId, slots: 'father,mother' } })} />
            </EmptyBox>
          ) : null}
          {s.sections.map(renderSection)}
        </View>
      );
    }
    const content =
      s.kind === 'people'
        ? s.cards.map((c) => <PersonCard key={c.personId} card={c} onPress={openPerson} isNew={c.personId === newPersonId} />)
        : s.households.map((h) => <HouseholdCard key={h.headId} household={h} onOpen={openPerson} />);
    if (s.collapsed) {
      return (
        <CollapsibleSection key={s.key} title={s.title} countLabel={s.countLabel} open={!!open[s.key]} onToggle={() => toggle(s.key)}>
          {content}
          {prompts(s.prompts)}
        </CollapsibleSection>
      );
    }
    return (
      <View key={s.key}>
        <SectionHeader title={s.title} />
        {content}
        {prompts(s.prompts)}
      </View>
    );
  };

  const line = savedLine ?? (startedNote ? STARTED_NOTE : null);

  return (
    <Screen>
      <TopBar
        title="My family"
        viewer={
          <ViewerControl name={viewer.calledName ?? ''} initial={initialOf(viewer)} onPress={() => router.push('/who-is-using')} />
        }
      />
      <Body>
        {line ? <SavedLine text={line} /> : null}
        <SearchButton onPress={() => router.navigate('/search')} />
        {home.sections.map(renderSection)}
        {/* Foot: the one visible door to the family words (O9), then the sync line (spec 4). */}
        <View style={{ marginTop: 20, borderTopWidth: 1, borderTopColor: t.color.divider, paddingTop: 8, paddingHorizontal: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Family words: ${termPack.label}. Change`}
            onPress={() => setWordsOpen(true)}
            style={{ minHeight: t.targetSmall, justifyContent: 'center' }}>
            <Txt variant="secondary">
              {`Family words: ${termPack.label}. `}
              <Txt variant="secondary" bold underline>
                Change
              </Txt>
            </Txt>
          </Pressable>
          <Txt variant="secondary" style={{ marginTop: 4 }}>
            Saved on this phone only.
          </Txt>
        </View>
      </Body>
      <FamilyWordsSheet
        // A fresh sheet each time it opens, showing the words in use now.
        key={wordsOpen ? 'open' : 'closed'}
        visible={wordsOpen}
        onClose={() => setWordsOpen(false)}
        currentPackId={termPack.id}
        parents={[graph.fatherOf(viewerId), graph.motherOf(viewerId)].filter((p): p is Person => !!p)}
        ownWords={onboarding.state().settings.ownWordsByViewer?.[viewerId] ?? {}}
        onChoose={async (choice) => {
          await onboarding.saveWords(choice);
          setWordsOpen(false);
        }}
      />
    </Screen>
  );
}

/**
 * O9 "Family words": the O5 rows as a sheet over Home. A pack row applies at
 * once for the person using the app. "Something else" opens the two fields and
 * a Save button. Words typed for one person are kept when the pack changes.
 */
function FamilyWordsSheet({
  visible,
  onClose,
  currentPackId,
  parents,
  ownWords,
  onChoose,
}: {
  visible: boolean;
  onClose: () => void;
  currentPackId: string;
  parents: Person[];
  ownWords: Record<string, string>;
  onChoose: (choice: { kind: 'pack'; packId: string } | { kind: 'own'; words: Record<string, string> }) => Promise<void>;
}) {
  const [selection, setSelection] = useState<WordsSelection>({ kind: 'pack', packId: currentPackId });
  const [words, setWords] = useState<Record<string, string>>(ownWords);
  return (
    <Sheet
      visible={visible}
      title="Family words"
      helper="Pick the words your family uses."
      onClose={onClose}>
      <WordsChooser
        selection={selection}
        onSelect={(s) => {
          setSelection(s);
          if (s?.kind === 'pack') onChoose({ kind: 'pack', packId: s.packId });
        }}
        parents={parents}
        ownWords={words}
        onOwnWordsChange={setWords}
        showPreview={false}
      />
      {selection?.kind === 'own' ? (
        <View style={{ marginTop: 16 }}>
          <Button kind="primary" label="Save" onPress={() => onChoose({ kind: 'own', words: Object.fromEntries(parents.map((p) => [p.id, words[p.id] ?? ''])) })} />
        </View>
      ) : null}
    </Sheet>
  );
}

import { View } from 'react-native';

import { callLine, packChoiceSubline, packChoiceTitle, packsForDevice, type HomePrompt, type TermPack } from '@/kinship';
import type { Person } from '@/model';
import { useTheme } from '@/theme';

import { Avatar } from './Avatar';
import { Button } from './Button';
import { Field, TextLink } from './Form';
import { SheetRow } from './Sheet';
import { Txt } from './Txt';

/** The phone's language, for ordering the word choices only. Never preselects. */
export function deviceLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}

export type WordsSelection = { kind: 'pack'; packId: string } | { kind: 'own' } | null;

/**
 * "What do you call them?" (O5) and "Family words" (O9): one row per pack,
 * titled with the pack's own words for a father and a mother, then
 * "Something else". Under the rows, after a choice, the user's own parents as
 * the preview: "Joy. You call him Appa". With "Something else", two fields:
 * "You call Joy", "You call Mini".
 */
export function WordsChooser({
  selection,
  onSelect,
  parents,
  ownWords,
  onOwnWordsChange,
  showPreview = true,
}: {
  selection: WordsSelection;
  onSelect: (s: WordsSelection) => void;
  /** The user's father and mother, when added. */
  parents: Person[];
  ownWords: Record<string, string>;
  onOwnWordsChange: (w: Record<string, string>) => void;
  /** O5 shows the parents as a preview; O9 leaves it out (Home behind updates at once). */
  showPreview?: boolean;
}) {
  const packs = packsForDevice(deviceLocale());
  const selectedPack = selection?.kind === 'pack' ? packs.find((p) => p.id === selection.packId) : undefined;
  return (
    <View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Family words">
        {packs.map((pack) => (
          <SheetRow
            key={pack.id}
            role="radio"
            title={packChoiceTitle(pack)}
            sub={packChoiceSubline(pack)}
            current={selection?.kind === 'pack' && selection.packId === pack.id}
            onPress={() => onSelect({ kind: 'pack', packId: pack.id })}
          />
        ))}
        <SheetRow
          role="radio"
          title="Something else"
          sub="Type your own words for them."
          current={selection?.kind === 'own'}
          onPress={() => onSelect({ kind: 'own' })}
        />
      </View>
      {selection?.kind === 'own'
        ? parents.map((p) => (
            <Field
              key={p.id}
              label={`You call ${p.calledName ?? ''}`}
              value={ownWords[p.id] ?? ''}
              onChangeText={(v) => onOwnWordsChange({ ...ownWords, [p.id]: v })}
            />
          ))
        : null}
      {showPreview && selectedPack && parents.length ? (
        <View style={{ marginTop: 16, gap: 8 }}>
          {parents.map((p) => (
            <PreviewRow key={p.id} person={p} word={previewWord(selectedPack, p)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function previewWord(pack: TermPack, p: Person): string {
  return p.gender === 'female' ? pack.preview.mother : pack.preview.father;
}

/** Compact person row: avatar, name, "You call him Appa". */
function PreviewRow({ person, word }: { person: Person; word: string }) {
  const t = useTheme();
  const line = callLine(person, { kind: 'word', word, source: 'table' });
  return (
    <View
      accessible
      accessibilityLabel={`${person.calledName}. ${line?.text ?? ''}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: t.border.hair, borderColor: t.color.border, borderRadius: t.radius }}>
      <Avatar initial={(person.calledName ?? '').charAt(0).toUpperCase()} size={t.avatar.card} />
      <View style={{ flex: 1 }}>
        <Txt variant="name">{person.calledName}</Txt>
        <Txt variant="body">
          {`${line?.lead ?? ''} `}
          <Txt variant="body" bold>
            {word}
          </Txt>
        </Txt>
      </View>
    </View>
  );
}

/**
 * An "add next" prompt on Home (kit `.empty` with `.btn.secondary.small`):
 * one sentence, one button, and "Not for me", which removes it for good.
 */
export function PromptBox({ prompt, onAction, onDismiss }: { prompt: HomePrompt; onAction: () => void; onDismiss: () => void }) {
  const t = useTheme();
  return (
    <View style={{ borderWidth: 2, borderStyle: 'dashed', borderColor: t.color.border, borderRadius: t.radius, padding: 14, marginVertical: 8 }}>
      <Txt variant="body">{prompt.text}</Txt>
      <View style={{ marginTop: 10 }}>
        <Button label={prompt.action} small onPress={onAction} />
      </View>
      <View style={{ alignItems: 'center', marginTop: 2 }}>
        <TextLink small center label="Not for me" accessibilityLabel={`Not for me. Remove: ${prompt.text}`} onPress={onDismiss} />
      </View>
    </View>
  );
}

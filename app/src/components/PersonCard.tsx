import { Pressable, StyleSheet, View } from 'react-native';

import type { PersonCardModel } from '@/kinship';
import { useTheme } from '@/theme';

import { Avatar } from './Avatar';
import { Tag } from './Tag';
import { Txt } from './Txt';

/**
 * PersonCard (spec 2.2). Fixed order: photo, called name, "You call",
 * relationship line (with the In memory tag), hint line. The whole card is
 * one target; a tap re-centres. No chevrons, no second action.
 * `bare` drops the border, for rows inside a household card.
 */
export function PersonCard({
  card,
  onPress,
  bare,
  isNew,
}: {
  card: PersonCardModel;
  /** Without it the card is not a button (the first-run reveal, O6). */
  onPress?: (personId: string) => void;
  bare?: boolean;
  isNew?: boolean;
}) {
  const t = useTheme();
  const a11y = [
    card.name,
    card.call?.text,
    card.isViewer ? (onPress ? 'This is you. Takes you back to My family' : 'This is you') : card.relationshipLine,
    card.inMemory ? 'In memory' : null,
    card.hint,
  ]
    .filter(Boolean)
    .join('. ');
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessible
      accessibilityLabel={a11y}
      disabled={!onPress}
      onPress={() => onPress?.(card.personId)}
      style={({ pressed }) => [
        styles.card,
        {
          padding: isNew ? 10 : 12,
          gap: 12,
          backgroundColor: t.color.background,
          borderColor: t.color.border,
          borderWidth: bare ? 0 : isNew ? t.border.heavy : t.border.hair,
          borderRadius: bare ? 0 : t.radius,
          marginBottom: bare ? 0 : t.space.gap,
          opacity: pressed ? 0.75 : 1,
        },
      ]}>
      <Avatar initial={card.initial} photoUri={card.photoUri} placeholder={card.isPlaceholder} size={t.avatar.card} />
      <View style={styles.text}>
        <Txt variant="name" bold={!card.isPlaceholder}>
          {card.name}
        </Txt>
        {card.isViewer ? (
          <>
            <Txt variant="body">This is you</Txt>
            {onPress ? <Txt variant="secondary">Takes you back to My family</Txt> : null}
          </>
        ) : (
          <>
            {card.call ? (
              <Txt variant="body">
                {card.call.lead ? `${card.call.lead} ` : ''}
                <Txt variant="body" bold>
                  {card.call.word}
                </Txt>
                {card.call.action ? (
                  <Txt variant="body" bold underline>
                    {` ${card.call.action}`}
                  </Txt>
                ) : null}
              </Txt>
            ) : null}
            <View style={styles.relRow}>
              <Txt variant="secondary">{card.relationshipLine}</Txt>
              {card.inMemory ? <Tag label="In memory" /> : null}
              {isNew ? <Tag label="NEW" filled /> : null}
            </View>
            {card.hint ? (
              <Txt variant="secondary" style={{ marginTop: 4 }}>
                {card.hint}
              </Txt>
            ) : null}
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'flex-start', minHeight: 88 },
  text: { flex: 1, minWidth: 0 },
  relRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 },
});

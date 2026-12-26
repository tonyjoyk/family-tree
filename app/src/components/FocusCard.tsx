import { Pressable, StyleSheet, View } from 'react-native';

import type { FocusModel } from '@/kinship';
import { useTheme } from '@/theme';

import { Avatar } from './Avatar';
import { Button } from './Button';
import { Tag } from './Tag';
import { Txt } from './Txt';

/**
 * The centre block (spec 2.2, P7): inverse, full bleed. A tap on the avatar
 * or the name opens Details, as does "View or edit details". A placeholder
 * shows "Add her name" instead (P11). "Add photo" sits under an empty avatar.
 */
export function FocusCard({
  focus,
  onOpenDetails,
  onAddPhoto,
  onAddName,
}: {
  focus: FocusModel;
  onOpenDetails: () => void;
  onAddPhoto?: () => void;
  onAddName?: () => void;
}) {
  const t = useTheme();
  const fg = t.color.focusText;
  return (
    <View style={[styles.block, { backgroundColor: t.color.focusBackground, paddingHorizontal: t.space.pad }]}>
      <View style={styles.top}>
        <View style={styles.photoCol}>
          <Pressable accessibilityRole="button" accessibilityLabel={`Open details for ${focus.name}`} onPress={onOpenDetails}>
            <Avatar initial={focus.initial} photoUri={focus.photoUri} placeholder={focus.isPlaceholder} size={t.avatar.focus} inverse />
          </Pressable>
          {focus.showAddPhoto ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Add photo of ${focus.name}`} onPress={onAddPhoto} style={{ minHeight: t.targetSmall, justifyContent: 'center' }}>
              <Txt variant="secondary" bold underline color={fg}>
                Add photo
              </Txt>
            </Pressable>
          ) : null}
        </View>
        <Pressable style={styles.text} accessibilityRole="button" onPress={onOpenDetails}>
          <Txt variant="display" color={fg} bold={!focus.isPlaceholder} accessibilityRole="header">
            {focus.name}
          </Txt>
          {focus.call ? (
            <Txt variant="large" color={fg}>
              {focus.call.lead ? `${focus.call.lead} ` : ''}
              <Txt variant="large" bold color={fg}>
                {focus.call.word}
              </Txt>
              {focus.call.action ? (
                <Txt variant="large" bold underline color={fg}>
                  {` ${focus.call.action}`}
                </Txt>
              ) : null}
            </Txt>
          ) : null}
          <View style={styles.relRow}>
            <Txt variant="body" color={fg}>
              {focus.relationshipLine}
            </Txt>
            {focus.inMemory ? <Tag label="In memory" inverse /> : null}
          </View>
          {focus.fullNameLine ? (
            <Txt variant="secondary" color={fg} style={{ marginTop: 2 }}>
              {focus.fullNameLine}
            </Txt>
          ) : null}
          {focus.houseTag ? (
            <View style={{ marginTop: 10 }}>
              <Tag label={focus.houseTag} inverse />
            </View>
          ) : null}
        </Pressable>
      </View>
      <View style={{ marginTop: 10 }}>
        {focus.addNameLabel ? (
          <Button label={focus.addNameLabel} kind="primary" inverse onPress={onAddName} />
        ) : (
          <Button label="View or edit details" inverse onPress={onOpenDetails} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { paddingTop: 12, paddingBottom: 14, marginBottom: 2 },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  photoCol: { alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  relRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 },
});

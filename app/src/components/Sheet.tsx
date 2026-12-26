import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { Txt } from './Txt';

/**
 * Bottom sheet (kit `.sheet`): a title, "✕ Close", then rows. The screen
 * behind stays in view, dimmed. Close keeps everything on the screen behind
 * as it was (O4b keeps the typed family name).
 */
export function Sheet({
  visible,
  title,
  helper,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  helper?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View
          accessibilityViewIsModal
          style={[
            styles.sheet,
            { backgroundColor: t.color.background, borderColor: t.color.border, paddingBottom: Math.max(insets.bottom, 16), paddingHorizontal: t.space.pad },
          ]}>
          <View style={styles.head}>
            <Txt variant="name" accessibilityRole="header" style={{ flex: 1 }}>
              {title}
            </Txt>
            <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={{ minHeight: t.targetSmall, justifyContent: 'center' }}>
              <Txt variant="secondary" bold underline>
                ✕ Close
              </Txt>
            </Pressable>
          </View>
          <ScrollView style={{ flexGrow: 0 }} keyboardShouldPersistTaps="handled">
            {helper ? (
              <Txt variant="secondary" style={{ marginBottom: 8 }}>
                {helper}
              </Txt>
            ) : null}
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** A sheet row: one line, a quiet sub-line, and a tick when it is the current choice (kit `.sheet-row`). */
export function SheetRow({
  title,
  sub,
  current,
  onPress,
  role = 'button',
}: {
  title: string;
  sub?: string;
  current?: boolean;
  onPress: () => void;
  role?: 'button' | 'radio';
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityLabel={sub ? `${title}. ${sub}` : title}
      accessibilityState={role === 'radio' ? { checked: !!current } : { selected: !!current }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderTopColor: t.color.divider, minHeight: t.target, opacity: pressed ? 0.7 : 1 },
      ]}>
      <View style={{ flex: 1 }}>
        <Txt variant="large" bold={current}>
          {title}
        </Txt>
        {sub ? <Txt variant="secondary">{sub}</Txt> : null}
      </View>
      {current ? (
        <Txt variant="name" bold accessibilityElementsHidden importantForAccessibility="no">
          ✓
        </Txt>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, borderTopWidth: 2, paddingTop: 8, maxHeight: '90%' },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, paddingVertical: 10 },
});

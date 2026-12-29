import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useVeedu } from '@/theme/veedu';

import { MAX_WIDTH } from './chrome';
import { useKeyboardInset } from './keyboard';
import { Breakable, Button, Icon, Txt } from './kit';
import type { IconName } from './svgs';

/**
 * Bottom sheet: the only surface with a shadow. Title, Close, then content.
 * Every sheet has a visible Close (RULES.md 8.4); `noClose` is kept for a sheet that must be answered.
 */
export function Sheet({
  visible,
  title,
  onClose,
  children,
  noClose,
  instant,
  lead,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  noClose?: boolean;
  /** Drawn before the title in the header row, e.g. the person's small avatar in the photo sheet. Decorative. */
  lead?: ReactNode;
  /**
   * Close at once, with no fade: for a row that opens another page. A fade left running on a
   * page that is hidden finishes only when the page shows again, so the sheet flashed on return.
   */
  instant?: boolean;
}) {
  const t = useVeedu();
  const insets = useSafeAreaInsets();
  // The sheet sits on top of the keyboard, so its button is in view while typing (DESIGN.md "Sheet").
  const kb = useKeyboardInset();
  return (
    <Modal visible={visible} transparent animationType={instant ? 'none' : 'fade'} onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} enabled={Platform.OS !== 'web'} style={[styles.backdrop, { backgroundColor: t.color.scrim, paddingBottom: kb }]}>
        <Pressable accessibilityLabel={noClose ? undefined : 'Close'} accessible={!noClose} style={StyleSheet.absoluteFill} onPress={noClose ? undefined : onClose} />
        <View
          accessibilityViewIsModal
          aria-modal
          role="dialog"
          aria-label={title}
          style={[
            styles.sheet,
            {
              backgroundColor: t.color.bg,
              borderTopLeftRadius: t.radius.sheet,
              borderTopRightRadius: t.radius.sheet,
              paddingBottom: Math.max(insets.bottom, 20),
              paddingHorizontal: t.space.gutter,
              shadowColor: t.shadow.sheet.shadowColor,
              shadowOffset: t.shadow.sheet.shadowOffset,
              shadowOpacity: t.shadow.sheet.shadowOpacity,
              shadowRadius: t.shadow.sheet.shadowRadius,
              elevation: t.shadow.sheet.elevation,
            },
          ]}>
          <View style={[styles.grab, { backgroundColor: t.color.hairline }]} />
          <View style={styles.head}>
            {lead}
            {/* 12 above and below the words: the same gap under a title of one line or two (remove-link UX check). */}
            {/* A long name in the title breaks between syllables at large text, so Close stays on screen (RULES 6.6). */}
            <Txt variant="heading" accessibilityRole="header" style={{ flex: 1, minWidth: 0, paddingVertical: 12 }}>
              <Breakable>{title}</Breakable>
            </Txt>
            {noClose ? null : (
              // Level with the title's first line, so at large text Close stays in the top corner (story 1 UX audit 4).
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                style={[styles.close, { width: t.size.target, height: t.size.target, marginTop: Math.max(0, 12 + t.font.scale.heading.lineHeight / 2 - t.size.target / 2) }]}>
                <Icon name="close" />
              </Pressable>
            )}
          </View>
          {/* 6 of room at the sides, taken back by the margin: a field's 5 px focus ring is not cut off (UX audit F1). */}
          <ScrollView style={{ flexGrow: 0, marginHorizontal: -6 }} contentContainerStyle={{ paddingHorizontal: 6 }} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** A row in a sheet: one line, an optional sub-line, a tick when chosen. `accessibilityLabel` when the spoken name says more than the row. */
export function SheetRow({
  title,
  sub,
  current,
  onPress,
  icon,
  accessibilityLabel,
  danger,
}: {
  title: string;
  sub?: string;
  current?: boolean;
  onPress: () => void;
  icon?: IconName;
  accessibilityLabel?: string;
  /** The row that removes something: red text and icon, always the last row (RULES.md 2.4, photo sheet). */
  danger?: boolean;
}) {
  const t = useVeedu();
  const color = danger ? t.color.danger : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (sub ? `${title}. ${sub}` : title)}
      accessibilityState={{ selected: !!current }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { borderTopColor: t.color.hairline, minHeight: t.size.button, backgroundColor: pressed ? t.color.surface : 'transparent' }]}>
      {icon ? <Icon name={icon} size={20} color={color} /> : null}
      <View style={{ flex: 1 }}>
        <Txt variant="body" weight={current ? 'bold' : 'medium'} color={color}>
          {title}
        </Txt>
        {sub ? (
          <Txt variant="meta" color={t.color.inkMuted}>
            {sub}
          </Txt>
        ) : null}
      </View>
      {current ? <Icon name="check" size={22} strokeWidth={2.5} /> : null}
    </Pressable>
  );
}

/**
 * A confirmation (S3 Remove). The choice that loses nothing ("Keep Joy") is the black button; the
 * destructive one ("Remove Joy") is a red underlined link, placed last (RULES.md 1.1, 2.4).
 * Close and Back mean the safe choice (8.4).
 */
export function Confirm({
  visible,
  title,
  body,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  first,
  instant,
}: {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** The safe path, when there is one: one outlined button before the black (Remove sheet, merge-person M1). */
  first?: { label: string; onPress: () => void; accessibilityLabel?: string } | null;
  instant?: boolean;
}) {
  return (
    <Sheet visible={visible} instant={instant} title={title} onClose={onCancel}>
      <Txt variant="body" style={{ marginBottom: 20 }}>
        {body}
      </Txt>
      <View style={{ gap: 8 }}>
        {first ? <Button kind="secondary" label={first.label} accessibilityLabel={first.accessibilityLabel} onPress={first.onPress} /> : null}
        <Button label={cancelLabel} onPress={onCancel} />
        <Button label={confirmLabel} onPress={onConfirm} kind="danger" />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  sheet: { paddingTop: 8, maxHeight: '90%', width: '100%', maxWidth: MAX_WIDTH },
  grab: { alignSelf: 'center', width: 36, height: 4, borderRadius: 2, marginBottom: 4 },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, minHeight: 56 },
  close: { alignItems: 'center', justifyContent: 'center', marginRight: -12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderTopWidth: 1, paddingVertical: 10 },
});

/**
 * "Discard your changes to Joy?" (QA walkthrough issue 3): asked before leaving with something typed
 * and not saved, from the top-bar Back, the phone's Back or the browser's Back. Black "Keep editing"
 * first (the choice that loses nothing, RULES 1.1); "Discard" a red link, last (2.4).
 */
export function DiscardSheet({ visible, title, onKeep, onDiscard }: { visible: boolean; title: string; onKeep: () => void; onDiscard: () => void }) {
  return (
    <Sheet visible={visible} title={title} onClose={onKeep}>
      <Txt variant="body" style={{ marginTop: 4 }}>
        {"What you typed here hasn't been saved."}
      </Txt>
      <View style={{ gap: 8, marginTop: 20 }}>
        <Button label="Keep editing" onPress={onKeep} />
        <Button kind="danger" label="Discard" onPress={onDiscard} />
      </View>
    </Sheet>
  );
}

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { Txt } from './Txt';

/** Section header, a real heading for screen readers. Speaks about the centre ("Her children"). */
export function SectionHeader({ title }: { title: string }) {
  return (
    <View style={styles.head}>
      <Txt variant="body" bold accessibilityRole="header">
        {title}
      </Txt>
    </View>
  );
}

/**
 * A section that can start collapsed: a bordered row with the title, the count,
 * the word "Show" and a chevron (spec 5.2). Never a bare chevron.
 */
export function CollapsibleSection({
  title,
  countLabel,
  open,
  onToggle,
  children,
}: {
  title: string;
  countLabel: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${title}, ${countLabel}. ${open ? 'Hide' : 'Show'}`}
        onPress={onToggle}
        style={[
          styles.collapsed,
          { borderColor: t.color.border, borderRadius: t.radius, minHeight: t.target, borderWidth: open ? 0 : t.border.hair },
        ]}>
        <View style={{ flex: 1 }}>
          <Txt variant="body" bold accessibilityRole="header">
            {title}
          </Txt>
          <Txt variant="secondary">{countLabel}</Txt>
        </View>
        <Txt variant="secondary" bold underline>
          {open ? 'Hide ⌃' : 'Show ⌄'}
        </Txt>
      </Pressable>
      {open ? <View style={{ marginTop: 4 }}>{children}</View> : null}
    </View>
  );
}

/** Dashed box with one sentence and one button (empty birth family, "Add my family"). */
export function EmptyBox({ text, children }: { text: string; children?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.empty, { borderColor: t.color.border, borderRadius: t.radius }]}>
      <Txt variant="body">{text}</Txt>
      {children ? <View style={{ marginTop: 10 }}>{children}</View> : null}
    </View>
  );
}

/** The saved line (P9): ticked, bordered, stays until the user leaves the screen. No timer. */
export function SavedLine({ text }: { text: string }) {
  const t = useTheme();
  return (
    <View
      accessibilityLiveRegion="polite"
      style={[styles.saved, { borderColor: t.color.border, borderRadius: t.radius, borderWidth: t.border.strong }]}>
      <Txt variant="body" bold>
        ✓
      </Txt>
      <Txt variant="body" bold style={{ flex: 1 }}>
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { paddingTop: 8, paddingHorizontal: 8, marginBottom: 2, minHeight: 40, justifyContent: 'center' },
  collapsed: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, marginTop: 12, marginBottom: 4 },
  empty: { borderWidth: 2, borderStyle: 'dashed', padding: 14, marginVertical: 8 },
  saved: { flexDirection: 'row', gap: 8, paddingHorizontal: 12, paddingVertical: 10, marginTop: 12, marginBottom: 4 },
});

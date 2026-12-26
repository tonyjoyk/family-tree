import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTheme } from '@/theme';

import { Avatar } from './Avatar';
import { HomeIcon, SearchIcon } from './Icons';
import { Txt } from './Txt';

/** A screen: safe area at the top, then the bars, then a scrolling body. */
export function Screen({ children }: { children: ReactNode }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return <View style={{ flex: 1, backgroundColor: t.color.background, paddingTop: insets.top }}>{children}</View>;
}

export function Body({ children }: { children: ReactNode }) {
  const t = useTheme();
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: t.space.edge, paddingBottom: 24 }}
      showsVerticalScrollIndicator={false}>
      {children}
    </ScrollView>
  );
}

/**
 * Top bar: Back (optional), the page title, and on Home and Dates the viewer
 * control on its own row under the title (P5, FS-16).
 */
export function TopBar({ title, showBack, viewer }: { title: string; showBack?: boolean; viewer?: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.topbar, { borderBottomColor: t.color.border, paddingHorizontal: t.space.pad }]}>
      <View style={styles.titleRow}>
        {showBack ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back"
            onPress={() => router.back()}
            style={{ minHeight: t.targetSmall, justifyContent: 'center', marginLeft: -6, paddingRight: 4 }}>
            <Txt variant="secondary" bold underline>
              ‹ Back
            </Txt>
          </Pressable>
        ) : null}
        <Txt variant="name" accessibilityRole="header" style={{ flex: 1 }}>
          {title}
        </Txt>
      </View>
      {viewer}
    </View>
  );
}

/** "Using as Tony · Change". One target; only "Change" is underlined (P5). Opens "Who is using the app?". */
export function ViewerControl({ name, initial, onPress }: { name: string; initial: string; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Using the app as ${name}. Change.`}
      onPress={onPress}
      style={{ minHeight: t.targetSmall, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Avatar initial={initial} size={t.avatar.small} />
      <Txt variant="secondary" style={{ flexShrink: 1 }}>
        {'Using as '}
        <Txt variant="secondary" bold>
          {name}
        </Txt>
        <Txt variant="secondary" bold>
          {'  ·  '}
        </Txt>
        <Txt variant="secondary" bold underline>
          Change
        </Txt>
      </Txt>
    </Pressable>
  );
}

export interface Crumb {
  key: string;
  label: string;
  onPress?: () => void;
}

/**
 * The trail (P6). First crumb: house icon and "My family", goes Home. Up to
 * two people after it show in full; three or more collapse to
 * "My family › 2 more › Annu Chechi", where "2 more" opens "How you got here".
 * The current crumb is bold and not a link. It never scrolls sideways.
 * TODO(screens): the 200% text variant (two lines, P6 amendment).
 */
export function Trail({ onHome, crumbs, onMore }: { onHome: () => void; crumbs: Crumb[]; onMore: () => void }) {
  const t = useTheme();
  const current = crumbs[crumbs.length - 1];
  const middle = crumbs.slice(0, -1);
  const collapsed = crumbs.length >= 3;
  const sep = (k: string) => (
    <Txt key={k} variant="secondary" bold>
      ›
    </Txt>
  );
  const parts: ReactNode[] = [
    <Pressable
      key="home"
      accessibilityRole="link"
      accessibilityLabel="My family. Go home"
      onPress={onHome}
      style={[styles.crumb, { minHeight: t.targetSmall, flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
      <HomeIcon color={t.color.text} />
      <Txt variant="secondary" bold underline numberOfLines={1}>
        My family
      </Txt>
    </Pressable>,
  ];
  if (collapsed) {
    parts.push(sep('s-more'));
    parts.push(
      <Pressable key="more" accessibilityRole="button" accessibilityLabel={`${middle.length} more. How you got here`} onPress={onMore} style={[styles.crumb, { minHeight: t.targetSmall, minWidth: t.targetSmall, alignItems: 'center' }]}>
        <Txt variant="secondary" underline numberOfLines={1}>
          {`${middle.length} more`}
        </Txt>
      </Pressable>,
    );
  } else {
    for (const c of middle) {
      parts.push(sep(`s-${c.key}`));
      parts.push(
        <Pressable key={c.key} accessibilityRole="link" onPress={c.onPress} style={[styles.crumb, { minHeight: t.targetSmall }]}>
          <Txt variant="secondary" underline numberOfLines={1}>
            {c.label}
          </Txt>
        </Pressable>,
      );
    }
  }
  if (current) {
    parts.push(sep('s-current'));
    parts.push(
      <View key="current" style={[styles.crumb, { minHeight: t.targetSmall, flexShrink: 1 }]}>
        <Txt variant="secondary" bold numberOfLines={1}>
          {current.label}
        </Txt>
      </View>,
    );
  }
  return (
    <View
      accessibilityRole="toolbar"
      style={[styles.trail, { borderBottomColor: t.color.border, paddingHorizontal: t.space.pad, minHeight: t.targetSmall }]}>
      {parts}
    </View>
  );
}

/** Home's search button (D17): same screen as the Search tab. */
export function SearchButton({ onPress }: { onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="search"
      accessibilityLabel="Search by name or relation"
      onPress={onPress}
      style={[styles.search, { minHeight: t.target, borderColor: t.color.border, borderRadius: t.radius, borderWidth: t.border.strong }]}>
      <SearchIcon color={t.color.text} />
      <Txt variant="body">Search by name or relation</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  topbar: { borderBottomWidth: 1, paddingVertical: 4, minHeight: 56, justifyContent: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  trail: { flexDirection: 'row', alignItems: 'center', flexWrap: 'nowrap', gap: 6, borderBottomWidth: 1, overflow: 'hidden' },
  crumb: { justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, marginTop: 12, marginBottom: 4 },
});

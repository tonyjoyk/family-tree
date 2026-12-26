import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

import { DatesIcon, FamilyIcon, SearchIcon } from './Icons';
import { Txt } from './Txt';

const TABS: Record<string, { label: string; Icon: typeof FamilyIcon }> = {
  '(family)': { label: 'My family', Icon: FamilyIcon },
  search: { label: 'Search', Icon: SearchIcon },
  dates: { label: 'Dates', Icon: DatesIcon },
};

/**
 * Bottom navigation in the kit style: the current tab is bold with an inverse
 * pill and a bar on top. "My family" always goes back to Home (spec 2.1, D7).
 */
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const t = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { borderTopColor: t.color.border, backgroundColor: t.color.background, paddingBottom: insets.bottom }]}>
      {state.routes.map((route, index) => {
        const tab = TABS[route.name];
        if (!tab) return null;
        const focused = index === state.index;
        const fg = focused ? t.color.tabActiveText : t.color.text;
        const onPress = () => {
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (event.defaultPrevented) return;
          if (!focused) navigateToTab(route.key);
          if (route.name === '(family)') {
            // Always Home, even from three people deep.
            setTimeout(() => {
              if (router.canDismiss()) router.dismissAll();
            }, 0);
          }
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: focused }}
            accessibilityLabel={tab.label}
            onPress={onPress}
            style={styles.item}>
            {focused ? <View style={[styles.topMark, { backgroundColor: t.color.text }]} /> : null}
            <View style={[styles.pill, focused && { backgroundColor: t.color.tabActiveBackground }]}>
              <tab.Icon color={fg} size={22} />
            </View>
            <Txt variant="secondary" bold={focused} style={{ textAlign: 'center' }}>
              {tab.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: 2, minHeight: 64 },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 6, minHeight: 64 },
  pill: { width: 56, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  topMark: { position: 'absolute', top: -2, left: 12, right: 12, height: 4 },
});

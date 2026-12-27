import { router, useFocusEffect, useRoute } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { TreeState } from '@/remote/RemoteTreeStore';
import { useVeedu } from '@/theme/veedu';

import { datesHref, goFamilies, searchHref } from '../nav';
import { Brand, enterPresses, Icon, Txt } from './kit';
import type { IconName } from './svgs';

/**
 * Screen chrome: the top bar (left action, centred brand, right action), the
 * S7 status line, a scrolling body, an optional dock (button at the foot)
 * and the three tabs. On a wide screen the app sits in a phone-width column.
 */

export const MAX_WIDTH = 560;

export function Screen({
  top,
  status,
  children,
  dock,
  afterDock,
  tabs,
  scroll = true,
  onScroll,
}: {
  top?: ReactNode;
  status?: ReactNode;
  children: ReactNode;
  dock?: ReactNode;
  /**
   * What comes after the dock in reading order: the Edit form's Remove link (RULES.md 2.4, 4.5:
   * fields, Save, remove). On the web the dock then sits in the scroll after the content and
   * sticks to the foot of the screen, so it still looks docked while screen readers and Tab
   * reach Save before Remove; at the end of the scroll Remove shows under Save.
   */
  afterDock?: ReactNode;
  tabs?: ReactNode;
  scroll?: boolean;
  /** Called as the body scrolls (the find screen closes the keyboard on the first movement). */
  onScroll?: () => void;
}) {
  const t = useVeedu();
  const insets = useSafeAreaInsets();
  const [dockHeight, setDockHeight] = useState(0);
  const dockStyle = { paddingHorizontal: t.space.gutter, paddingTop: 12, paddingBottom: tabs ? 8 : Math.max(insets.bottom, 16), backgroundColor: t.color.bg };
  const sticky = !!dock && !!afterDock && scroll && Platform.OS === 'web';
  return (
    <View style={{ flex: 1, backgroundColor: t.color.bg, alignItems: 'center' }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[styles.column, { paddingTop: insets.top }]}>
        {top}
        {status}
        {scroll ? (
          <ScrollView
            // A field brought into view by focus stops above the sticky dock, not under it.
            style={[{ flex: 1 }, sticky ? ({ scrollPaddingBottom: dockHeight + 8 } as object) : null]}
            contentContainerStyle={[{ paddingHorizontal: t.space.gutter, paddingBottom: 40 }, sticky ? { flexGrow: 1 } : null]}
            keyboardShouldPersistTaps="handled"
            onScroll={onScroll}
            scrollEventThrottle={onScroll ? 16 : undefined}>
            {children}
            {sticky ? (
              <>
                {/* Short content: the spacer keeps Save at the foot of the screen. */}
                <View style={{ flexGrow: 1 }} />
                <View
                  onLayout={(e) => setDockHeight(Math.round(e.nativeEvent.layout.height))}
                  style={[dockStyle, { marginHorizontal: -t.space.gutter, zIndex: 1 }, { position: 'sticky', bottom: 0 } as object]}>
                  {dock}
                </View>
                {afterDock}
              </>
            ) : (
              afterDock
            )}
          </ScrollView>
        ) : (
          <View style={{ flex: 1, paddingHorizontal: t.space.gutter }}>{children}</View>
        )}
        {dock && !sticky ? <View style={dockStyle}>{dock}</View> : null}
        {tabs}
      </KeyboardAvoidingView>
    </View>
  );
}

function Slot({ icon, label, onPress, text }: { icon?: IconName; label?: string; onPress?: () => void; text?: string }) {
  const t = useVeedu();
  if (!icon || !onPress) return <View style={{ width: t.size.target, height: t.size.target }} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.slot,
        { minWidth: t.size.target, minHeight: t.size.target, borderRadius: t.radius.sm, backgroundColor: pressed ? t.color.surface : 'transparent' },
        // A word beside the icon ("Share", "Edit"): a text button, 48 high and at least 72 wide (DESIGN.md, Top bar).
        text ? { flexDirection: 'row', gap: 6, paddingHorizontal: 12, minWidth: 72 } : null,
      ]}>
      <Icon name={icon} size={text ? 20 : 24} />
      {text ? (
        // Grows with the text size up to 135%, as the tab labels do, so at 200% it never runs into the centred mark.
        <Txt variant="button" numberOfLines={1} style={{ fontSize: Math.round(17 * Math.min(t.textScale, 1.35)), lineHeight: Math.round(24 * Math.min(t.textScale, 1.35)) }}>
          {text}
        </Txt>
      ) : null}
    </Pressable>
  );
}

export function TopBar({
  left,
  onLeft,
  leftLabel,
  right,
  onRight,
  rightLabel,
  rightText,
}: {
  left?: IconName;
  onLeft?: () => void;
  leftLabel?: string;
  right?: IconName;
  onRight?: () => void;
  rightLabel?: string;
  /** A word shown beside the right icon: "Share" on S1, "Edit" on S3. Its spoken name is `rightLabel`. */
  rightText?: string;
}) {
  const t = useVeedu();
  return (
    <View style={[styles.topbar, { minHeight: t.size.topBar }]}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Brand />
      </View>
      <Slot icon={left} label={leftLabel ?? (left === 'close' ? 'Close' : 'Back')} onPress={onLeft} />
      <Slot icon={right} label={rightLabel} onPress={onRight} text={rightText} />
    </View>
  );
}

/** A screen title, under the top bar. */
export function Title({ children, sub, overline }: { children: ReactNode; sub?: ReactNode; overline?: string }) {
  const t = useVeedu();
  return (
    <View style={{ marginTop: 8 }}>
      {overline ? (
        <Txt variant="meta" weight="medium" color={t.color.inkMuted}>
          {overline}
        </Txt>
      ) : null}
      <Txt variant="title" accessibilityRole="header" aria-level={1} style={{ overflowWrap: 'anywhere' } as object}>
        {children}
      </Txt>
      {sub ? <View style={{ marginTop: 4 }}>{sub}</View> : null}
    </View>
  );
}

/** Re-render every `ms` while `on`, for time-based copy ("Saving…" after 1 second). */
function useTick(on: boolean, ms = 500) {
  const [, set] = useState(0);
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => set((n) => n + 1), ms);
    return () => clearInterval(id);
  }, [on, ms]);
}

/** The moment this screen last came into view: "Saved" stays until the user leaves. */
function useFocusedSince(): number {
  const [since, setSince] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setSince(Date.now());
    }, []),
  );
  return since;
}

/** Status lines expire (QA walkthrough issues 3 and 4). */
const FLASH_MS = 10000;
const WARN_MS = 20000;
const SAVED_MS = 10000;
const FRESH_MS = 10000;
/** A line made just before navigating (the save, then back) still shows on the screen we land on. */
const CARRY_MS = 2500;

/** Bring a row into view on landing (audit B-req 1, 21): PersonRow's `row-<id>` on the web. */
function revealRow(id: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const go = () => document.getElementById(`row-${id}`)?.scrollIntoView({ block: 'center' });
  // After the page has laid out the new row.
  requestAnimationFrame(() => requestAnimationFrame(go));
}

/**
 * S7, one line under the top bar. Changes show at once; this line says
 * whether they reached everyone.
 *
 * With Undo (RULES.md 6.3, audit B-req 1 to 5): the result line belongs to the page it was made
 * for (`state.undo.page`, this screen's navigation key), has no timer, and clears on leaving the
 * page, on the next change or on Undo. A warning (offline, read only, not saved) sits under it
 * instead of replacing it. Undo is a 48 px target with 8 px clear above it, so it never crowds
 * Edit in the top bar.
 */
export function StatusLine({ state, onRetry, onUndo, onLeavePage }: { state: TreeState; onRetry: () => void; onUndo?: () => void; onLeavePage?: (page: string) => void }) {
  const t = useVeedu();
  const since = useFocusedSince();
  const page = useRoute().key;
  const leave = useRef(onLeavePage);
  leave.current = onLeavePage;
  // Leaving this page clears its Undo line.
  useFocusEffect(
    useCallback(() => {
      return () => leave.current?.(page);
    }, [page]),
  );
  const undo = state.undo && state.undo.page === page ? state.undo : null;
  const revealed = useRef(0);
  const reveal = undo?.reveal ? { id: undo.reveal, at: undo.at } : state.flash?.reveal ? { id: state.flash.reveal, at: state.flash.at } : null;
  useEffect(() => {
    if (!reveal || revealed.current === reveal.at || reveal.at < since - CARRY_MS) return;
    revealed.current = reveal.at;
    revealRow(reveal.id);
  }, [reveal?.id, reveal?.at, since]);
  const now = Date.now();
  const pending = state.pendingCount > 0;
  const flash = state.flash;
  const warnFlash = flash?.kind === 'warn';
  // A line belongs to the screen it was made on (or landed on right after); leaving clears it.
  const flashOn = !!flash && now - flash.at < (warnFlash ? WARN_MS : FLASH_MS) && (warnFlash || flash.at >= since - CARRY_MS);
  const freshOn = !!state.lastRemoteChangeAt && now - state.lastRemoteChangeAt < FRESH_MS;
  const savedOn = !!state.lastSavedAt && state.lastSavedAt >= since - CARRY_MS && now - state.lastSavedAt < SAVED_MS && !pending;
  useTick(pending || flashOn || freshOn || savedOn);

  let kind: 'ok' | 'muted' | 'warn' = 'muted';
  let text: string | null = null;
  let retry = false;
  if (!state.online || state.sync === 'offline') {
    text = "You're offline. Your changes will be sent when you're back online.";
    kind = 'warn';
  } else if (state.sync === 'readonly') {
    text = "This family tree can't be changed right now. You can still look around.";
    kind = 'warn';
  } else if (state.sync === 'failed' && pending) {
    text = "Couldn't save. We'll try again.";
    kind = 'warn';
    retry = true;
  } else if (pending && state.pendingSince != null && now - state.pendingSince >= 1000) {
    text = 'Saving…';
  } else if (flashOn && warnFlash) {
    text = flash!.text;
    kind = 'warn';
  } else if (freshOn && (!state.lastSavedAt || state.lastRemoteChangeAt! > state.lastSavedAt) && (!flash || state.lastRemoteChangeAt! > flash.at)) {
    text = 'Updated just now.';
  } else if (flashOn) {
    text = flash!.text;
    kind = 'ok';
  } else if (savedOn) {
    text = 'Saved';
    kind = 'ok';
  } else if (freshOn) {
    text = 'Updated just now.';
  }

  // With Undo, only a warning still shows, under the result line; "Saving…" and the like wait.
  if (undo && kind !== 'warn') text = null;
  // A result ("Undone. …", "Added …") made while a warning shows sits above the warning, as the
  // Undo line does, instead of being hidden by it.
  const resultAbove = !undo && kind === 'warn' && flashOn && !warnFlash && flash!.text !== text ? flash!.text : null;

  const undoLine = undo ? (
    <View style={[styles.status, styles.undoLine, { borderBottomColor: t.color.hairline, paddingHorizontal: t.space.gutter, backgroundColor: t.color.bg }]}>
      <Icon name="check" color={t.color.accentInk} size={20} strokeWidth={2.5} />
      <Txt variant="meta" weight="semibold" color={t.color.accentInk} style={{ flex: 1 }}>
        {undo.text}
      </Txt>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={undo.label}
        onPress={onUndo}
        {...(onUndo ? enterPresses(onUndo) : {})}
        style={({ pressed }) => [styles.undoButton, { minHeight: t.size.target, minWidth: t.size.target, backgroundColor: pressed ? t.color.surface : 'transparent' }]}>
        <Txt variant="meta" weight="semibold" color={t.color.link} style={{ textDecorationLine: 'underline' }}>
          Undo
        </Txt>
      </Pressable>
    </View>
  ) : resultAbove ? (
    <View style={[styles.status, { borderBottomColor: t.color.hairline, paddingHorizontal: t.space.gutter, backgroundColor: t.color.bg }]}>
      <Icon name="check" color={t.color.accentInk} size={20} strokeWidth={2.5} />
      <Txt variant="meta" weight="semibold" color={t.color.accentInk} style={{ flex: 1 }}>
        {resultAbove}
      </Txt>
    </View>
  ) : null;

  return (
    <View accessibilityLiveRegion="polite" aria-live="polite" role="status">
      {undoLine}
      <View style={text ? [styles.status, { borderBottomColor: t.color.hairline, paddingHorizontal: t.space.gutter, backgroundColor: kind === 'warn' ? t.color.warnTint : t.color.bg }] : undefined}>
        {text ? (
          <>
            {kind === 'ok' ? <Icon name="check" color={t.color.accentInk} size={20} strokeWidth={2.5} /> : null}
            <Txt variant="meta" weight={kind === 'ok' ? 'semibold' : kind === 'warn' ? 'medium' : 'regular'} color={kind === 'ok' ? t.color.accentInk : kind === 'warn' ? t.color.ink : t.color.inkMuted} style={{ flex: 1 }}>
              {text}
            </Txt>
            {retry ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={onRetry} style={{ minHeight: t.size.target, justifyContent: 'center', paddingHorizontal: 4 }}>
                <Txt variant="meta" weight="semibold" color={t.color.link} style={{ textDecorationLine: 'underline' }}>
                  Try again
                </Txt>
              </Pressable>
            ) : null}
          </>
        ) : null}
      </View>
    </View>
  );
}

export interface TrailItem {
  key: string;
  label: string;
  onPress: () => void;
}

/**
 * The trail: house icon and "Families", then the family and people.
 * More than two crumbs after the first collapse to "Families › 2 more › Appu".
 * The current crumb is bold and not a link.
 */
export function Trail({ onFamilies, items, current, onMore }: { onFamilies: () => void; items: TrailItem[]; current: string; onMore: () => void }) {
  const t = useVeedu();
  const collapsed = items.length >= 2 || (t.textScale >= 1.5 && items.length >= 1);
  const sep = (k: string) => <Icon key={k} name="chev" color={t.color.border} size={16} />;
  const crumb = (key: string, label: string, onPress: () => void, icon?: IconName, a11y?: string) => (
    <Pressable key={key} accessibilityRole="link" accessibilityLabel={a11y ?? label} onPress={onPress} {...enterPresses(onPress)} style={[styles.crumb, { minHeight: t.size.target }]}>
      {icon ? <Icon name={icon} color={t.color.inkMuted} size={18} /> : null}
      <Txt variant="meta" weight="medium" color={t.color.inkMuted} style={collapsed && key === 'more' ? { textDecorationLine: 'underline' } : undefined}>
        {label}
      </Txt>
    </Pressable>
  );
  const parts: ReactNode[] = [crumb('home', 'Families', onFamilies, 'home', 'Families. Go to all families')];
  if (collapsed) {
    parts.push(sep('s-more'), crumb('more', `${items.length} more`, onMore, undefined, `${items.length} more. How you got here`));
  } else {
    for (const it of items) parts.push(sep(`s-${it.key}`), crumb(it.key, it.label, it.onPress));
  }
  parts.push(
    sep('s-cur'),
    <View key="cur" style={[styles.crumb, { minHeight: t.size.target, flexShrink: 1 }]} aria-current="page">
      <Txt variant="meta" weight="bold">
        {current}
      </Txt>
    </View>,
  );
  return (
    <View accessibilityRole="navigation" aria-label="How you got here" style={styles.trail}>
      {parts}
    </View>
  );
}

const TABS: { id: 'families' | 'search' | 'dates'; label: string; icon: IconName }[] = [
  { id: 'families', label: 'Families', icon: 'home' },
  { id: 'search', label: 'Search', icon: 'search' },
  { id: 'dates', label: 'Dates', icon: 'cal' },
];

/** Three tabs. Families always returns to S1. */
export function TabBar({ treeKey, active }: { treeKey: string; active?: 'families' | 'search' | 'dates' }) {
  const t = useVeedu();
  const insets = useSafeAreaInsets();
  const go = (id: string) => {
    if (id === 'families') return goFamilies(treeKey);
    if (id === active) return;
    if (active === 'search' || active === 'dates') router.replace(id === 'search' ? searchHref(treeKey) : datesHref(treeKey));
    else router.push(id === 'search' ? searchHref(treeKey) : datesHref(treeKey));
  };
  const k = Math.min(t.textScale, 1.35);
  return (
    <View accessibilityRole="tablist" style={[styles.tabs, { borderTopColor: t.color.hairline, backgroundColor: t.color.bg, paddingBottom: insets.bottom }]}>
      {TABS.map((tab) => {
        const on = tab.id === active;
        return (
          <Pressable
            key={tab.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            aria-selected={on}
            accessibilityLabel={tab.label}
            onPress={() => go(tab.id)}
            style={[styles.tab, { minHeight: t.size.tabBar - 8 }]}>
            {on ? <View style={[styles.tabMark, { backgroundColor: t.color.ink }]} /> : null}
            <Icon name={tab.icon} color={on ? t.color.ink : t.color.inkMuted} strokeWidth={on ? 2.5 : 2} />
            <Txt variant="tab" weight={on ? 'bold' : 'medium'} color={on ? t.color.ink : t.color.inkMuted} style={{ fontSize: Math.round(14 * k), lineHeight: Math.round(18 * k) }}>
              {tab.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { flex: 1, width: '100%', maxWidth: MAX_WIDTH },
  topbar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  slot: { alignItems: 'center', justifyContent: 'center' },
  status: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingVertical: 8, borderBottomWidth: 1 },
  // 48 px Undo with 8 px clear above and below: the line is at least 64 high (audit B-req 5).
  undoLine: { minHeight: 64 },
  undoButton: { justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8, borderRadius: 8 },
  trail: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 6, paddingTop: 4, paddingBottom: 4 },
  crumb: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, position: 'relative' },
  tabMark: { position: 'absolute', top: -6, width: 32, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3 },
});

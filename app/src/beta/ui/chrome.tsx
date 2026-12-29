import { router, useFocusEffect, useRoute } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { TreeState } from '@/remote/RemoteTreeStore';
import { useLargeText, useVeedu } from '@/theme/veedu';

import { datesHref, goFamilies, searchHref } from '../nav';
import { Brand, BRAND_LOCKUP_WIDTH, enterPresses, Icon, signSize, Txt } from './kit';
import { holdKeyboard, searchTabAgain, useKeyboardInset } from './keyboard';
import { CARRY_MS, statusOf } from './status';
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
  onUserScroll,
  dockEdge,
  onScrollY,
  pinDock,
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
  /**
   * Called when the person scrolls the body by hand: a drag, a touch move or a wheel (the find screen
   * closes the keyboard then). Never for a scroll the page makes itself, such as a focused field
   * brought into view or a layout change (code review minor 9).
   */
  onUserScroll?: () => void;
  /**
   * A line on top of the dock, so text scrolling under it reads as passing under an edge, not cut
   * (built-screens audit 6): `border` grey; 'hairline' on "Which one is you?" only (UX audit 5).
   */
  dockEdge?: boolean | 'hairline';
  /** The body's scroll position, for the sticky name (RULES.md 8.10). */
  onScrollY?: (y: number) => void;
  /**
   * On the web, the dock is fixed to the foot of the visible screen whatever the page does, and sits
   * right on top of the on-screen keyboard (iPhone Safari only shrinks the visual viewport): "Which
   * one is you?" (owner, 29 Dec 2026, on his iPhone). The list ends with room for it.
   */
  pinDock?: boolean;
}) {
  const t = useVeedu();
  const insets = useSafeAreaInsets();
  const [dockHeight, setDockHeight] = useState(0);
  const dockStyle = {
    paddingHorizontal: t.space.gutter,
    paddingTop: 12,
    paddingBottom: tabs ? 8 : Math.max(insets.bottom, 16),
    backgroundColor: t.color.bg,
    ...(dockEdge ? { borderTopWidth: 1, borderTopColor: dockEdge === 'hairline' ? t.color.hairline : t.color.border } : {}),
  };
  const sticky = !!dock && !!afterDock && scroll && Platform.OS === 'web';
  const pinned = !!dock && !!pinDock && Platform.OS === 'web';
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
            onScrollBeginDrag={onUserScroll}
            onScroll={onScrollY ? (e) => onScrollY(e.nativeEvent.contentOffset.y) : undefined}
            scrollEventThrottle={onScrollY ? 16 : undefined}
            onTouchMove={onUserScroll}
            {...(onUserScroll && Platform.OS === 'web' ? ({ onWheel: onUserScroll } as object) : {})}>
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
            {/* The pinned dock covers the foot of the list: the last row scrolls clear of it. */}
            {pinned ? <View style={{ height: dockHeight }} /> : null}
          </ScrollView>
        ) : (
          <View style={{ flex: 1, paddingHorizontal: t.space.gutter }}>{children}</View>
        )}
        {pinned ? (
          <PinnedDock style={dockStyle} onHeight={setDockHeight}>
            {dock}
          </PinnedDock>
        ) : dock && !sticky ? (
          <View style={dockStyle}>{dock}</View>
        ) : null}
        {tabs}
      </KeyboardAvoidingView>
    </View>
  );
}

/** The dock of `pinDock`: fixed to the foot of the visible screen, lifted by what the keyboard covers. */
function PinnedDock({ style, onHeight, children }: { style: object; onHeight: (h: number) => void; children: ReactNode }) {
  const kb = useKeyboardInset();
  return (
    <View testID="pinned-dock" style={[{ left: 0, right: 0, bottom: kb, zIndex: 10, alignItems: 'center' }, { position: 'fixed' } as object]}>
      <View onLayout={(e) => onHeight(Math.round(e.nativeEvent.layout.height))} style={[style, { width: '100%', maxWidth: MAX_WIDTH }]}>
        {children}
      </View>
    </View>
  );
}

function Slot({ icon, label, onPress, text, wordsOnly }: { icon?: IconName; label?: string; onPress?: () => void; text?: string; wordsOnly?: boolean }) {
  const t = useVeedu();
  if ((!icon && !(text && wordsOnly)) || !onPress) return <View style={{ width: t.size.target, height: t.size.target }} />;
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
      {icon ? <Icon name={icon} size={text ? 20 : 24} /> : null}
      {text ? (
        // Grows with the text size up to 135%, as the tab labels do, so at 200% it never runs into the centred mark.
        <Txt variant="button" numberOfLines={1} style={{ fontSize: Math.round(17 * Math.min(t.textScale, 1.35)), lineHeight: Math.round(24 * Math.min(t.textScale, 1.35)) }}>
          {text}
        </Txt>
      ) : null}
    </Pressable>
  );
}

/** One action of a top bar with two at the right: an icon and a word, with its full spoken name. */
export interface BarAction {
  icon: IconName;
  text: string;
  label: string;
  onPress: () => void;
}

export function TopBar({
  left,
  onLeft,
  leftLabel,
  right,
  onRight,
  rightLabel,
  rightText,
  rightWords,
  title,
  actions,
}: {
  /**
   * The sticky name (RULES.md 8.10): shown in the mark's place once the big name has scrolled under
   * the bar. Hidden from screen readers: the H1 is still on the page.
   */
  title?: string | null;
  left?: IconName;
  onLeft?: () => void;
  leftLabel?: string;
  right?: IconName;
  onRight?: () => void;
  rightLabel?: string;
  /** A word shown beside the right icon: "Share" on S1, "Edit" on S3. Its spoken name is `rightLabel`. */
  rightText?: string;
  /** `rightText` alone, with no icon: "Not now" on "Which one is you?" (DESIGN.md, Top bar; your-families step 1). */
  rightWords?: boolean;
  /**
   * Two actions at the right, "Share" then "Edit" (every family page; your-families step 1, story F).
   * The logo is centred in the room left between Back and them, and is its mark alone where the
   * lockup does not fit; the sticky name takes the same room. Under 280 wide, icons alone.
   */
  actions?: BarAction[];
}) {
  const t = useVeedu();
  const large = useLargeText();
  const { width } = useWindowDimensions();
  const [room, setRoom] = useState(0);
  if (actions?.length) {
    const iconsOnly = width < 280;
    if (title && large) {
      // At 150% text and over the sticky name has no room between Back and the two actions: it takes its own line under them, wrapping, never cut (6.6).
      return (
        <View style={{ borderBottomWidth: 1, borderBottomColor: t.color.hairline, paddingBottom: 4 }}>
          <View style={[styles.topbar, { minHeight: t.size.topBar }]}>
            <Slot icon={left} label={leftLabel ?? (left === 'close' ? 'Close' : 'Back')} onPress={onLeft} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {actions.map((a) => (
                <Slot key={a.label} icon={a.icon} label={a.label} onPress={a.onPress} text={iconsOnly ? undefined : a.text} />
              ))}
            </View>
          </View>
          <Txt
            testID="bar-title"
            variant="heading"
            aria-hidden
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={[{ paddingHorizontal: t.space.gutter, paddingBottom: 4 }, { overflowWrap: 'anywhere' } as object]}>
            {title}
          </Txt>
        </View>
      );
    }
    return (
      <View style={[styles.topbar, { minHeight: t.size.topBar }, title ? { borderBottomWidth: 1, borderBottomColor: t.color.hairline } : null]}>
        <Slot icon={left} label={leftLabel ?? (left === 'close' ? 'Close' : 'Back')} onPress={onLeft} />
        <View style={{ flex: 1, minWidth: 0, alignItems: title && large ? 'flex-start' : 'center', justifyContent: 'center', paddingHorizontal: 4 }} onLayout={(e) => setRoom(Math.round(e.nativeEvent.layout.width))}>
          {title ? (
            <Txt
              testID="bar-title"
              variant="heading"
              aria-hidden
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[{ paddingVertical: 8, textAlign: large ? 'left' : 'center', alignSelf: 'stretch' }, { overflowWrap: 'anywhere' } as object]}>
              {title}
            </Txt>
          ) : (
            // The mark alone where the lockup does not fit, and at 150% text and over (5.5).
            <Brand mark={large || room < BRAND_LOCKUP_WIDTH + 8} />
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {actions.map((a) => (
            <Slot key={a.label} icon={a.icon} label={a.label} onPress={a.onPress} text={iconsOnly ? undefined : a.text} />
          ))}
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.topbar, { minHeight: t.size.topBar }, title ? { borderBottomWidth: 1, borderBottomColor: t.color.hairline, gap: 4 } : null]}>
      {title ? null : (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <Brand />
        </View>
      )}
      <Slot icon={left} label={leftLabel ?? (left === 'close' ? 'Close' : 'Back')} onPress={onLeft} />
      {title ? (
        // Centred at normal text; at 150% and over left after Back, wrapping to two lines, never cut (6.6).
        <Txt
          testID="bar-title"
          variant="heading"
          aria-hidden
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={[{ flex: 1, minWidth: 0, paddingVertical: 8, textAlign: large ? 'left' : 'center' }, { overflowWrap: 'anywhere' } as object]}>
          {title}
        </Txt>
      ) : null}
      <Slot icon={right} label={rightLabel} onPress={onRight} text={rightText} wordsOnly={rightWords} />
    </View>
  );
}

/**
 * The sticky name (RULES.md 8.10; edit-and-sticky option A): `shown` once the body has scrolled past
 * `bottom`, the foot of the big name in the scroll content. `part(key)` is an onLayout that records
 * one offset; the bottom is their sum, so a name nested in a row adds the row's y, its column's y and
 * its own y and height.
 */
export function useStickyName(): { shown: boolean; onScrollY: (y: number) => void; part: (key: string, withHeight?: boolean) => (e: { nativeEvent: { layout: { y: number; height: number } } }) => void } {
  const [shown, setShown] = useState(false);
  const parts = useRef<Record<string, number>>({});
  const lastY = useRef(0);
  const bottom = () => {
    const v = Object.values(parts.current);
    return v.length ? v.reduce((a, b) => a + b, 0) : Infinity;
  };
  const onScrollY = useCallback((y: number) => {
    lastY.current = y;
    const next = y >= bottom();
    setShown((was) => (was === next ? was : next));
  }, []);
  const part = useCallback(
    (key: string, withHeight = false) =>
      (e: { nativeEvent: { layout: { y: number; height: number } } }) => {
        parts.current[key] = e.nativeEvent.layout.y + (withHeight ? e.nativeEvent.layout.height : 0);
      },
    [],
  );
  return { shown, onScrollY, part };
}

/** The browser tab's title while this screen is in front ("Clara · Parambil family"), announced on arrival. */
export function useDocumentTitle(text: string) {
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'web' || typeof document === 'undefined' || !text) return;
      const before = document.title;
      document.title = text;
      return () => {
        document.title = before;
      };
    }, [text]),
  );
}

/** A screen title, under the top bar. */
export function Title({
  children,
  sub,
  overline,
  aside,
  asideBelow,
  onLayout,
  onHeadingLayout,
}: {
  children: ReactNode;
  sub?: ReactNode;
  overline?: string;
  /** A quiet action beside the name ("Share" on every family page): level with its first line, the name wrapping beside it. */
  aside?: ReactNode;
  /** At 150% text and up: the aside on its own line under `sub` (DESIGN.md "Share beside the family name"). */
  asideBelow?: boolean;
  onLayout?: (e: { nativeEvent: { layout: { y: number; height: number } } }) => void;
  onHeadingLayout?: (e: { nativeEvent: { layout: { y: number; height: number } } }) => void;
}) {
  const t = useVeedu();
  const inline = !!aside && !asideBelow;
  const heading = (
    <Txt variant="title" accessibilityRole="header" aria-level={1} style={[{ overflowWrap: 'anywhere' } as object, inline ? { flex: 1, minWidth: 0 } : null]} onLayout={inline ? undefined : onHeadingLayout}>
      {children}
    </Txt>
  );
  return (
    <View style={{ marginTop: 8 }} onLayout={onLayout}>
      {overline ? (
        <Txt variant="meta" weight="medium" color={t.color.inkMuted}>
          {overline}
        </Txt>
      ) : null}
      {inline ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }} onLayout={onHeadingLayout}>
          {heading}
          {/* Centred on the name's first line; the target's padding reaches into the gutter. */}
          <View style={{ marginTop: Math.min(0, (t.font.scale.title.lineHeight - t.size.target) / 2), marginRight: -12 }}>{aside}</View>
        </View>
      ) : (
        heading
      )}
      {sub ? <View style={{ marginTop: 4 }}>{sub}</View> : null}
      {aside && asideBelow ? <View style={{ marginTop: 8, marginLeft: -12, alignSelf: 'flex-start' }}>{aside}</View> : null}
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
export function StatusLine({
  state,
  onRetry,
  onUndo,
  onLeavePage,
  warningsOnly,
  fresh,
}: {
  state: TreeState;
  onRetry: () => void;
  onUndo?: () => void;
  onLeavePage?: (page: string) => void;
  /** The find screen: warnings only (status.ts). */
  warningsOnly?: boolean;
  /** A form: no line made before it opened (status.ts). */
  fresh?: boolean;
}) {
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
  const revealed = useRef(0);
  const lineUndo = !warningsOnly && state.undo && state.undo.page === page ? state.undo : null;
  const reveal = warningsOnly ? null : lineUndo?.reveal ? { id: lineUndo.reveal, at: lineUndo.at } : state.flash?.reveal ? { id: state.flash.reveal, at: state.flash.at } : null;
  useEffect(() => {
    if (!reveal || revealed.current === reveal.at || reveal.at < since - CARRY_MS) return;
    revealed.current = reveal.at;
    revealRow(reveal.id);
  }, [reveal?.id, reveal?.at, since]);
  const { text, kind, retry, undo, resultAbove, ticking } = statusOf(state, { now: Date.now(), since, page, warningsOnly, fresh });
  useTick(ticking);

  const undoLine = undo ? (
    <View style={[styles.status, styles.undoLine, { borderBottomColor: t.color.hairline, paddingHorizontal: t.space.gutter, backgroundColor: t.color.bg }]}>
      <Icon name="check" color={t.color.accentInk} size={signSize(t.textScale)} strokeWidth={2.5} />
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
          {undo.action ?? 'Undo'}
        </Txt>
      </Pressable>
    </View>
  ) : resultAbove ? (
    <View style={[styles.status, { borderBottomColor: t.color.hairline, paddingHorizontal: t.space.gutter, backgroundColor: t.color.bg }]}>
      <Icon name="check" color={t.color.accentInk} size={signSize(t.textScale)} strokeWidth={2.5} />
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
            {kind === 'ok' ? <Icon name="check" color={t.color.accentInk} size={signSize(t.textScale)} strokeWidth={2.5} /> : null}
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
    if (id === active) {
      // Search tapped again on Search: the cursor goes back into the field.
      if (id === 'search') searchTabAgain();
      return;
    }
    // The keyboard opens inside this tap (iPhone Safari needs that); Search's field takes it on arrival.
    if (id === 'search') holdKeyboard();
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

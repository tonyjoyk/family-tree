import { createContext, createElement, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, PixelRatio, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type TextProps, type TextStyle, type ViewStyle } from 'react-native';

import { join, keepPhrases, lineBreaks, lineWords, NAME_NOT_ADDED, phraseRuns, plainText, softHyphens, type LineWord } from '@/beta/model/labels';
import type { PersonPhoto } from '@/beta/model/types';
import { blurUri, PhotoBaseContext, photoUri } from '@/beta/photo/url';
import { textStyle, useVeedu, type TextVariant, type Weight } from '@/theme/veedu';

import { avatarMark, avatarPaint, figureBox, figureSvg, rowLabel, withYou, type Gender } from './avatar';
import { BRAND_NAME, BRAND_TOP_BAR } from './brand';
import { ICON_PATHS, type IconName } from './svgs';

/**
 * The Veedu UI kit, matched to design/veedu/comps (veedu.css). Every value
 * comes from the theme. Components: text, icon, buttons, tags, banner, group
 * header, avatar, person row (and its add-row and family-row variants), family card, detail line.
 */

export function Txt({
  variant = 'body',
  weight,
  color,
  style,
  ...rest
}: TextProps & { variant?: TextVariant; weight?: Weight; color?: string }) {
  const t = useVeedu();
  return <Text {...rest} style={[textStyle(t, variant, weight), { color: color ?? t.color.ink }, style]} />;
}

/**
 * Soft hyphens at large text (150% and up), or always when `always` (a stepped row on the family
 * page, which has less room: "Chempakamattom" two steps in at 320 wide, code review minor).
 */
export function useBreakable(always = false): (text: string) => string {
  const t = useVeedu();
  return always || t.textScale >= 1.5 ? softHyphens : (x: string) => x;
}

/**
 * Web: text copied from the page never carries the soft hyphens shown at large text
 * (Breakable). Installed once by the root layout; returns the remover.
 */
export function stripSoftHyphensOnCopy(): () => void {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return () => undefined;
  const onCopy = (e: ClipboardEvent) => {
    const text = String(document.getSelection() ?? '');
    if (!text.includes('\u00AD') || !e.clipboardData) return;
    e.clipboardData.setData('text/plain', plainText(text));
    e.preventDefault();
  };
  document.addEventListener('copy', onCopy);
  return () => document.removeEventListener('copy', onCopy);
}

/** Visually hidden but read by screen readers (the plain copy of a hyphenated name). */
const srOnly = { position: 'absolute', width: 1, height: 1, margin: -1, padding: 0, overflow: 'hidden', clip: 'rect(0 0 0 0)', clipPath: 'inset(50%)', whiteSpace: 'nowrap', border: 0, userSelect: 'none' } as const;

/**
 * Shown as `children`, read as `said` (a family code heard one number at a time: "Family code: 4 8 2 1 3").
 * Web: what is shown is aria-hidden and a visually hidden copy is read (react-native-web drops
 * `accessible`, and a label on a plain div is not read); elsewhere `said` is the label.
 */
export function SaidAs({ said, children, style }: { said: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  if (Platform.OS !== 'web') {
    return (
      <View accessible accessibilityLabel={said} style={style}>
        {children}
      </View>
    );
  }
  return (
    <View style={style}>
      <View aria-hidden>{children}</View>
      {createElement('span', { style: srOnly }, said)}
    </View>
  );
}

/**
 * Text that may break between syllables at large text (useBreakable), for use inside a Txt.
 * Screen readers never meet the soft hyphens (U+00AD): on the web the hyphenated copy is
 * aria-hidden and a visually hidden plain copy is read; elsewhere the plain text is its label.
 * Copying it is handled by stripSoftHyphensOnCopy; search and the name fields strip them too.
 */
export function Breakable({ children, always }: { children: string; always?: boolean }) {
  const br = useBreakable(always);
  const shown = br(children);
  if (shown === children) return <>{children}</>;
  if (Platform.OS !== 'web') return <Text accessibilityLabel={children}>{shown}</Text>;
  return (
    <>
      {createElement('span', { 'aria-hidden': true }, shown)}
      {createElement('span', { style: srOnly }, children)}
    </>
  );
}

/**
 * A second line built from phrases (DESIGN.md "Person row"), for use inside a Txt. Screen readers
 * get the plain line.
 * - Web: the line is laid out word by word (labels.lineBreaks): the fewest lines, breaks after a dot
 *   first, never a line holding a single word when another break does as well, never a cut inside a
 *   word (a word wider than the line takes a line of its own and breaks between syllables). The words
 *   are measured once the row is on screen, and again when its width changes; until then (and if
 *   measuring is not possible) each kept phrase is an inline block (PhraseRun.blocks), as before.
 * - Native: the same phrases with no-break spaces inside the short ones (keepPhrases).
 * `lead` is a first phrase in `semibold` ink ("Birthday" on Dates), laid out with the rest.
 */
export function Phrases({ line, always, lead }: { line: string; always?: boolean; lead?: string }) {
  if (Platform.OS !== 'web') return <NativePhrases line={line} always={always} lead={lead} />;
  return <WebPhrases line={line} always={always} lead={lead} />;
}

function LeadTxt({ children }: { children: ReactNode }) {
  const t = useVeedu();
  return (
    <Txt variant="meta" weight="semibold" color={t.color.ink}>
      {children}
    </Txt>
  );
}

function NativePhrases({ line, always, lead }: { line: string; always?: boolean; lead?: string }) {
  if (!lead) return <Breakable always={always}>{keepPhrases(line)}</Breakable>;
  return (
    <>
      <LeadTxt>{lead}</LeadTxt>
      {'\u00A0· '}
      <Breakable always={always}>{keepPhrases(line)}</Breakable>
    </>
  );
}

/** The words of a Phrases line, the lead first. */
function phraseWords(line: string, lead?: string): (LineWord & { lead?: boolean })[] {
  const words = lineWords(line);
  if (!lead) return words;
  return [{ text: `${lead}\u00A0·`, before: null, lead: true }, ...words.map((w, i) => (i === 0 ? { ...w, before: 'dot' as const } : w))];
}

let measureCtx: CanvasRenderingContext2D | null | undefined;
/** Text widths in the font an element shows, by a canvas (null when the browser has none). */
function measurer(el: Element): ((text: string) => number) | null {
  if (measureCtx === undefined) measureCtx = typeof document !== 'undefined' ? (document.createElement('canvas').getContext?.('2d') ?? null) : null;
  const ctx = measureCtx;
  if (!ctx) return null;
  const cs = getComputedStyle(el);
  return (text: string) => {
    ctx.font = cs.font || `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing;
    return ctx.measureText(text).width;
  };
}

/** The nearest box that is not inline: its width is the room on the line. */
function lineBox(el: HTMLElement): HTMLElement | null {
  let box = el.parentElement;
  while (box && getComputedStyle(box).display === 'inline') box = box.parentElement;
  return box;
}

function WebPhrases({ line, always, lead }: { line: string; always?: boolean; lead?: string }) {
  const t = useVeedu();
  const br = useBreakable(always);
  const words = phraseWords(line, lead);
  const probe = useRef<HTMLElement | null>(null);
  const leadProbe = useRef<HTMLElement | null>(null);
  const [starts, setStarts] = useState<number[] | null>(null);
  const key = `${lead ?? ''}|${line}|${t.textScale}`;
  useLayoutEffect(() => {
    const el = probe.current;
    const box = el && lineBox(el);
    if (!el || !box || typeof getComputedStyle !== 'function') return;
    const lay = () => {
      const plain = measurer(el);
      const bold = leadProbe.current ? measurer(leadProbe.current) : plain;
      const cs = getComputedStyle(box);
      const room = box.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
      if (!plain || !bold || !(room > 0)) return setStarts(null);
      // The lead is semibold; its dot is not (as on Dates before).
      const widths = words.map((w) => (w.lead ? bold(lead ?? '') + plain('\u00A0·') : plain(plainText(w.text))));
      const next = lineBreaks(words, widths, plain(' '), room);
      setStarts((prev) => (prev && prev.join() === next.join() ? prev : next));
    };
    lay();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(lay) : null;
    ro?.observe(box);
    void document.fonts?.ready.then(lay);
    return () => ro?.disconnect();
    // `key` stands for the words and the text size.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const hyphenated = br(line) !== line;
  const show = (w: LineWord & { lead?: boolean }, i: number): ReactNode => (w.lead ? <LeadTxt key={i}>{lead}</LeadTxt> : br(w.text));
  const dot = (w: LineWord & { lead?: boolean }) => (w.lead ? ['\u00A0·'] : []);
  let body: ReactNode[];
  if (starts) {
    // One line after another; the space before each break keeps the text as it reads.
    body = words.flatMap((w, i) => [...(i === 0 ? [] : starts.includes(i) ? [' ', createElement('br', { key: `b${i}` })] : [' ']), show(w, i), ...dot(w)]);
  } else {
    // Before measuring: each kept phrase is an inline block, as PhraseRun.blocks.
    const blocks = phraseRuns(line).flatMap((run) => run.blocks);
    body = [
      ...(lead ? [<LeadTxt key="lead">{lead}</LeadTxt>, '\u00A0· '] : []),
      ...blocks.flatMap((b, i) => [...(i > 0 ? [' '] : []), createElement('span', { key: i, style: { display: 'inline-block', maxWidth: '100%' } }, br(b))]),
    ];
  }
  const probes = [
    createElement('span', { key: 'probe', ref: probe, 'aria-hidden': true, style: { position: 'absolute', width: 0, height: 0, overflow: 'hidden' } }),
    ...(lead ? [createElement('span', { key: 'lead-probe', 'aria-hidden': true, style: { position: 'absolute', width: 0, height: 0, overflow: 'hidden' } }, <Txt variant="meta" weight="semibold"><span ref={(e) => { leadProbe.current = e; }} /></Txt>)] : []),
  ];
  // Plain text reads as it is; with soft hyphens (large text) screen readers get a plain copy, as in Breakable.
  const plainLine = lead ? `${lead} · ${line}` : line;
  if (!hyphenated) return <>{[...probes, ...body]}</>;
  return (
    <>
      {probes}
      {createElement('span', { 'aria-hidden': true }, body)}
      {createElement('span', { style: srOnly }, plainLine)}
    </>
  );
}

const svgUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

/** An SVG picture: a plain <img> on the web (the beta's platform), an Image elsewhere. */
function SvgImg({ svg, width, height, label, figure }: { svg: string; width: number; height: number; label?: string; figure?: string }) {
  if (Platform.OS === 'web') {
    return createElement('img', {
      src: svgUri(svg),
      // Avatar figures carry "man" or "woman" for the end-to-end checks (wireframe audit fix 4).
      'data-figure': figure,
      width,
      height,
      alt: label ?? '',
      'aria-hidden': label ? undefined : true,
      draggable: false,
      style: { display: 'block', width, height, flexShrink: 0, pointerEvents: 'none' },
    });
  }
  return <Image source={{ uri: svgUri(svg) }} style={{ width, height }} accessibilityLabel={label} accessible={!!label} />;
}

/** A 24-unit stroke icon from the design set, drawn in `color`. Decorative: always pair with words. */
export function Icon({ name, color, size = 24, strokeWidth = 2, style }: { name: IconName; color?: string; size?: number; strokeWidth?: number; style?: StyleProp<ViewStyle> }) {
  const t = useVeedu();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${color ?? t.color.ink}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]}</svg>`;
  return (
    <View style={[{ width: size, height: size }, style]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <SvgImg svg={svg} width={size} height={size} />
    </View>
  );
}

/** An inline SVG picture (the mark, spot illustrations). */
export function SvgPicture({ svg, width, height, label }: { svg: string; width: number; height: number; label?: string }) {
  // Illustrations shrink to fit very narrow screens, such as a phone at 200% browser zoom (QA BUG-4).
  const { width: screen } = useWindowDimensions();
  const room = Math.max(48, screen - 48);
  const k = width > room ? room / width : 1;
  return <SvgImg svg={svg} width={Math.round(width * k)} height={Math.round(height * k)} label={label} />;
}

/**
 * The centred brand: the colour lockup (mark plus "Veedu") from brand/, written into ./brand.ts by
 * `npm run brand`. The picture is decorative; the header's name is "Veedu".
 */
export function Brand({ mark }: { mark?: boolean }) {
  return (
    <View style={styles.brand} accessibilityRole="header" aria-label={BRAND_NAME}>
      {mark ? <SvgImg svg={BRAND_MARK_SVG} width={BRAND_TOP_BAR.height} height={BRAND_TOP_BAR.height} /> : <SvgImg svg={BRAND_TOP_BAR.svg} width={BRAND_TOP_BAR.width} height={BRAND_TOP_BAR.height} />}
    </View>
  );
}

/** The mark alone (story F: where the lockup does not fit the top bar): the lockup's first 160 x 160, which holds the mark. */
const BRAND_MARK_SVG = BRAND_TOP_BAR.svg.replace(/width="\d+" height="(\d+)" viewBox="0 0 \d+ (\d+)"/, 'width="$1" height="$1" viewBox="0 0 $2 $2"');
export const BRAND_LOCKUP_WIDTH = BRAND_TOP_BAR.width;

/** 'thin': the Quiet outlined button, a 1px `border` line ("Which one is you?" only; RULES Exceptions, 29 Dec 2026). */
export type ButtonKind = 'primary' | 'secondary' | 'thin' | 'quiet' | 'text' | 'danger';

/** Buttons are verbs. Primary is black, 56 high, radius 8. One primary per screen. */
export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  disabled,
  accessibilityLabel,
  style,
}: {
  label: string;
  onPress?: () => void;
  kind?: ButtonKind;
  icon?: IconName;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useVeedu();
  const c = t.color;
  const fg = kind === 'primary' ? c.primaryInk : kind === 'danger' ? c.danger : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={disabled ? { disabled: true } : undefined}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        {
          minHeight: kind === 'text' || kind === 'danger' ? t.size.target : t.size.button,
          borderRadius: t.radius.button,
          backgroundColor:
            kind === 'primary' ? (disabled ? c.primaryDisabled : pressed ? c.primaryPressed : c.primary) : kind === 'quiet' ? (pressed ? c.surfacePressed : c.surface) : pressed ? c.surface : 'transparent',
          borderWidth: kind === 'secondary' ? t.border.control : kind === 'thin' ? 1 : 0,
          borderColor: kind === 'thin' ? c.border : c.ink,
        },
        (kind === 'secondary' || kind === 'thin') && { backgroundColor: pressed ? c.surface : c.bg },
        style,
      ]}>
      {icon ? <Icon name={icon} color={fg} size={20} /> : null}
      <Txt variant="button" color={fg} style={[{ textAlign: 'center', flexShrink: 1 }, kind === 'danger' && styles.underline]}>
        {label}
      </Txt>
    </Pressable>
  );
}

/**
 * Enter opens a link from the keyboard. react-native-web leaves Enter on role="link" to the browser,
 * which only acts on a real <a href>, so our links did nothing from the keyboard (QA BUG-3).
 */
export function enterPresses(onPress: () => void): object {
  if (Platform.OS !== 'web') return {};
  return {
    onKeyDown: (e: { nativeEvent?: { key?: string }; key?: string; preventDefault?: () => void }) => {
      if ((e.nativeEvent?.key ?? e.key) === 'Enter') {
        e.preventDefault?.();
        onPress();
      }
    },
  };
}

/** A link inside text or on its own: blue, semibold, underlined, 48 tall when standalone. */
export function TextLink({
  label,
  onPress,
  accessibilityLabel,
  variant = 'meta',
  inline,
  style,
  danger,
  icon,
}: {
  label: string;
  onPress: () => void;
  accessibilityLabel?: string;
  variant?: TextVariant;
  inline?: boolean;
  /** The red link of an action that removes something (RULES.md 2.4). */
  danger?: boolean;
  /** A 20 px icon before the label, in the link's colour; it stays beside the label at large text (RULES.md 8.3). */
  icon?: IconName;
  /** Standalone only: e.g. stacked links whose 48 px tap areas grow away from each other (RULES.md 4.4). */
  style?: StyleProp<ViewStyle>;
}) {
  const t = useVeedu();
  const text = (
    <Txt variant={variant} weight="semibold" color={danger ? t.color.danger : t.color.link} style={[styles.underline, styles.wrapAnywhere]}>
      {label}
    </Txt>
  );
  if (inline) {
    return (
      <Text accessibilityRole="link" onPress={onPress} {...enterPresses(onPress)} accessibilityLabel={accessibilityLabel} style={[textStyle(t, variant, 'semibold'), { color: t.color.link }, styles.underline]}>
        {label}
      </Text>
    );
  }
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} {...enterPresses(onPress)} style={[{ minHeight: t.size.target, justifyContent: 'center', alignSelf: 'flex-start', maxWidth: '100%', flexShrink: 1 }, style]}>
      {icon ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%' }}>
          <Icon name={icon} size={20} color={danger ? t.color.danger : t.color.link} />
          <View style={{ flexShrink: 1 }}>{text}</View>
        </View>
      ) : (
        text
      )}
    </Pressable>
  );
}

/** Tags: BETA (ink), NEW (yellow), In memory (slate pill with the lamp). */
/** The person who is "You" on this phone, in the tree on screen (your-families step 1, 5.7); null: nobody chosen. */
export const YouContext = createContext<string | null>(null);
export const useYou = () => useContext(YouContext);

export function Tag({ kind }: { kind: 'beta' | 'memory' | 'you' }) {
  const t = useVeedu();
  if (kind === 'you') {
    // The "In memory" tag's shape, no icon: "You" in 14/700 `accentInk` on `accentTint` (7.0:1). Heard in the row's label, not here.
    return (
      <View aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.tagYou, { backgroundColor: t.color.accentTint, minHeight: Math.round(26 * t.textScale) }]}>
        <Txt variant="overline" color={t.color.accentInk} style={{ letterSpacing: 0, fontSize: t.font.scale.tab.fontSize }}>
          You
        </Txt>
      </View>
    );
  }
  if (kind === 'memory') {
    return (
      <View style={[styles.tagMem, { backgroundColor: t.color.memoryTint, minHeight: Math.round(26 * t.textScale) }]}>
        <Icon name="lamp" color={t.color.memoryInk} size={14} />
        <Txt variant="overline" color={t.color.memoryInk} style={{ letterSpacing: 0, fontSize: t.font.scale.tab.fontSize }}>
          In memory
        </Txt>
      </View>
    );
  }
  return (
    <View style={[styles.tag, { backgroundColor: t.color.ink, minHeight: Math.round(24 * t.textScale), borderRadius: t.radius.xs }]}>
      <Txt variant="overline" color={t.color.inkInverse} style={{ fontSize: Math.round(13 * t.textScale), lineHeight: Math.round(18 * t.textScale) }}>
        BETA
      </Txt>
    </View>
  );
}

/**
 * The beta notice: "Beta: Anyone with the link…" in `meta` `inkMuted` on `surface`. With `onClose`, a close × at its right (48 target, "Close this notice"); the
 * screen decides how long it stays closed (Tony, 28 Dec 2026: until the page reloads).
 */
export function Banner({ children, onClose, onMore, moreLabel }: { children: ReactNode; onClose?: () => void; onMore?: () => void; moreLabel?: string }) {
  const t = useVeedu();
  return (
    <View style={[styles.banner, { backgroundColor: t.color.bannerBg, borderRadius: t.radius.card }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        {/* Minimal (Tony, 28 Dec 2026): "Beta:" leads the sentence in the same grey, no black chip. */}
        <Txt variant="meta" color={t.color.inkMuted} style={styles.wrapAnywhere}>
          <Txt variant="meta" weight="semibold" color={t.color.inkMuted}>
            {'Beta: '}
          </Txt>
          {children}
        </Txt>
        {/* The privacy note, one tap (PRIVACY-NOTE.md); its 48 target grows into the banner's padding. */}
        {onMore ? <TextLink label="Read more" accessibilityLabel={moreLabel} onPress={onMore} style={{ marginBottom: -10 }} /> : null}
      </View>
      {onClose ? (
        // The 48 target grows into the banner's padding, so the banner keeps its size.
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close this notice"
          onPress={onClose}
          style={({ pressed }) => ({ width: t.size.target, height: t.size.target, marginTop: -13, marginRight: -12, marginBottom: -13, marginLeft: -4, borderRadius: t.size.target / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: pressed ? t.color.surfacePressed : 'transparent' })}>
          <Icon name="close" size={20} color={t.color.inkMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * "GENERATION 1  the eldest ———". `highlight` draws the title as a yellow tag ("Today" on Dates).
 * `stackSub`: at 150% text and over the note drops to its own line under the header (the count
 * under `NOT LINKED YET`, backlog batch 1), instead of wrapping beside it in two ragged columns.
 */
export function GroupHeader({ title, sub, first, highlight, stackSub }: { title: string; sub?: string; first?: boolean; highlight?: boolean; stackSub?: boolean }) {
  const t = useVeedu();
  if (stackSub && sub && !highlight && t.textScale >= 1.5) {
    return (
      <View style={{ marginTop: first ? 20 : 28, paddingBottom: 4, gap: 4 }} accessibilityRole="header">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Txt variant="overline" style={{ textTransform: 'uppercase', flexShrink: 1 }}>
            {title}
          </Txt>
          <View style={[styles.groupRule, { backgroundColor: t.color.hairline }]} />
        </View>
        <Txt variant="meta" weight="semibold" color={t.color.inkMuted} style={{ fontSize: Math.round(15 * t.textScale) }}>
          {sub}
        </Txt>
      </View>
    );
  }
  return (
    <View style={[styles.group, { marginTop: first ? 20 : 28 }]} accessibilityRole="header">
      {highlight ? (
        <View style={[styles.tag, { backgroundColor: t.color.yellow, minHeight: Math.round(24 * t.textScale), borderRadius: t.radius.xs }]}>
          <Txt variant="meta" weight="semibold">
            {title}
          </Txt>
        </View>
      ) : (
        <Txt variant="overline" style={{ textTransform: 'uppercase' }}>
          {title}
        </Txt>
      )}
      {sub ? (
        <Txt variant="meta" weight="semibold" color={t.color.inkMuted} style={{ fontSize: Math.round(15 * t.textScale) }}>
          {sub}
        </Txt>
      ) : null}
      <View style={[styles.groupRule, { backgroundColor: t.color.hairline }]} />
    </View>
  );
}

/**
 * The avatar (DESIGN.md "Avatar"; avatar v2, option B2): a man's figure in pale blue on a blue
 * tint, a woman's in pale pink on a pink tint, or the first letter on slate when no gender is added.
 * A family's square keeps its family tint and letter (`tintIndex` is for squares only).
 * "Name not added": white with a dashed ring, the figure in its man or woman colour, or "?" with no gender.
 * Sizes stay 48 and 72 whatever the text size. Hidden from screen readers: the row says it.
 * A person's photo comes first (DESIGN.md: photo, then figure, then letter): the blur preview at once,
 * the picture over it once loaded, and the figure or letter underneath if the picture fails. The photo
 * layer is its own component, so the figure can be redrawn without touching it.
 */
export function Avatar({ name, tintIndex, size = 48, square, placeholder, gender, photo, busy, radius }: { name: string; tintIndex?: number; size?: number; square?: boolean; placeholder?: boolean; gender?: Gender; photo?: PersonPhoto | null; busy?: boolean; /** A square's corner (the welcome page's 88 square: 20). */ radius?: number }) {
  const t = useVeedu();
  const paint = avatarPaint({ gender: square ? null : gender, placeholder: !square && placeholder, square, tintIndex });
  const mark = avatarMark({ name, gender, placeholder, square });
  const base = useContext(PhotoBaseContext);
  const uri = square || placeholder ? null : photoUri(base, photo, size > 48 ? 'profile' : 'thumb');
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: square ? (radius ?? t.radius.card) : size / 2,
        backgroundColor: paint.ground,
        borderWidth: placeholder ? t.border.control : 0,
        borderStyle: placeholder ? 'dashed' : 'solid',
        borderColor: t.color.border,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        zIndex: 1,
      }}>
      {mark.kind === 'figure' ? (
        <SvgImg svg={figureSvg(mark.figure, paint.mark, size)} width={figureBox(size).box} height={figureBox(size).box} figure={mark.figure} />
      ) : (
        <Text style={[textStyle(t, 'name', square ? 'bold' : 'semibold'), { fontSize: Math.round(size * 0.4), lineHeight: Math.round(size * 0.5), color: paint.mark }]}>{mark.letter}</Text>
      )}
      {uri ? <AvatarPhoto key={uri} uri={uri} hash={photo?.hash} /> : null}
      {busy ? (
        <View style={[StyleSheet.absoluteFill, styles.avatarBusy, { backgroundColor: t.color.scrim }]}>
          <ActivityIndicator color={t.color.bg} />
        </View>
      ) : null}
    </View>
  );
}

/** The photo layer of an avatar: blur preview, then the picture fading in; nothing once it fails. */
function AvatarPhoto({ uri, hash }: { uri: string; hash?: string }) {
  const t = useVeedu();
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading');
  if (state === 'failed') return null;
  const blur = state === 'loading' ? blurUri(hash) : null;
  return (
    <>
      {blur ? <Image source={{ uri: blur }} style={StyleSheet.absoluteFill} resizeMode="cover" /> : null}
      <Image
        testID="avatar-photo"
        source={{ uri }}
        style={[StyleSheet.absoluteFill, { opacity: state === 'loaded' ? 1 : 0 }, webOnly({ transition: 'opacity 200ms' }) as object]}
        resizeMode="cover"
        onLoad={() => setState('loaded')}
        onError={() => setState('failed')}
      />
      {/* A 1 px edge, so a pale photo keeps its circle on the white page (photos UX audit 10). */}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 9999, borderWidth: 1, borderColor: t.color.hairline }]} />
    </>
  );
}

/** Space above a row's extra line: 4, and 8 at 150% text and over (in-app or the phone's own size; UX audit m4). */
export const extraLineGap = (textScale: number, fontScale = 1) => (textScale * (fontScale > 0 ? fontScale : 1) >= 1.5 ? 8 : 4);

/**
 * A person row: avatar, name (with NEW or In memory), the relation line, a
 * chevron. `thread` draws the thin teal line (threadStyle) joining a married-in partner to
 * their spouse above. The whole row is one target.
 */
export function PersonRow({
  name: given,
  line,
  tintIndex,
  onPress,
  inMemory,
  thread,
  threadDown,
  divider,
  placeholder,
  action,
  accessibilityLabel,
  square,
  indent = 0,
  hyphenate,
  rowId,
  noChevron,
  extraLine,
  gender,
  lineNamesRelation,
  photo,
  realName,
  spokenLine,
  realNameAt,
  personId,
}: {
  name: string;
  /** The second line; left out for a one-line add row ("Add Joy's wife"). */
  line?: ReactNode;
  /** A family row's tint (with `square`); person avatars take their colour from `gender`. */
  tintIndex?: number;
  onPress?: () => void;
  inMemory?: boolean;
  thread?: boolean;
  /** The teal couple thread goes on down from this avatar (a married son or daughter whose 2A fold row is open below them). */
  threadDown?: boolean;
  divider?: boolean;
  placeholder?: boolean;
  action?: ReactNode;
  accessibilityLabel?: string;
  /** A family row (S3 Families): the family's square avatar. */
  square?: boolean;
  /** Steps in on a family page thread (RULES.md 5.5): the row starts this much further right. */
  indent?: number;
  /** Long words break between syllables at every text size (stepped family page rows; Breakable keeps screen readers plain). */
  hyphenate?: boolean;
  /** The person's id: the row is `row-<id>` on the web, so a page can bring a new row into view. */
  rowId?: string;
  /** A row whose tap explains instead of opening (find screen, "can't be linked"): no chevron (7.2). */
  noChevron?: boolean;
  /**
   * The one extra `meta` line under line 2 that only says something (RULES 5.3, 5.5): the husband or
   * wife of a couple both born in the family ("Annie's husband"). No dot, 4 above; 8 at 150% text and over.
   */
  extraLine?: string | null;
  /** Draws the man or woman figure (DESIGN.md "Avatar"); none: the letter. */
  gender?: Gender;
  /** Line 2 was built from a gendered relation ("Joy's son"): the label adds no "man" or "woman". */
  lineNamesRelation?: boolean;
  /** The person's photo: shown in place of the figure or letter (DESIGN.md "Avatar"). */
  photo?: PersonPhoto | null;
  /**
   * The real given name (labels.realName), the first phrase of line 2 in the same quiet style:
   * "Monamma · Achachen's wife · age 80". Only screens whose line says who the person is pass it.
   */
  realName?: string | null;
  /**
   * What screen readers hear as line 2 when the row shows a shorter one: on a family page the row
   * says "Son" and the label says "Antony Ittoop's son" (Tony, 28 Dec 2026).
   */
  spokenLine?: string;
  /** 'second': the real name follows the relation ("Son · Jose · age 45"); else it leads line 2. */
  realNameAt?: 'start' | 'second';
  /** The person on the row (else `rowId`): their row carries "You" when it is her (5.7). */
  personId?: string;
}) {
  const t = useVeedu();
  const { fontScale } = useWindowDimensions();
  // One rule (UX audit m2): no name, "Name not added" with the dashed ring.
  const name = given.trim() ? given : NAME_NOT_ADDED;
  const dashed = !!placeholder || (!square && name === NAME_NOT_ADDED);
  // The real name leads line 2; with nothing else to say it stands alone; with neither there is no line 2.
  const shownLine = typeof line === 'string' ? (realNameAt === 'second' && line ? join(line.split(' · ')[0], realName, ...line.split(' · ').slice(1)) : join(realName, line)) : line;
  const youId = useYou();
  const you = !!youId && !dashed && !square && (personId ?? rowId) === youId;
  const label = accessibilityLabel
    ? you
      ? withYou(accessibilityLabel, name)
      : accessibilityLabel
    : rowLabel({ name, realName: typeof line === 'string' ? realName : null, gender, lineNamesRelation, inMemory, you, line: spokenLine ?? (typeof line === 'string' ? line : null), extraLine });
  const body = (
    <>
      {divider && !thread ? <View style={[styles.prowRule, { left: t.space.gutter + indent + 62, right: t.space.gutter, backgroundColor: t.color.hairline }]} /> : null}
      {thread ? <View style={[styles.thread, { ...threadStyle(t.space.gutter + indent + 24), backgroundColor: t.color.accent }]} /> : null}
      {threadDown ? <View pointerEvents="none" style={{ position: 'absolute', top: '50%', marginTop: 24, bottom: 0, ...threadStyle(t.space.gutter + indent + 24), backgroundColor: t.color.accent }} /> : null}
      <Avatar name={name} tintIndex={tintIndex} placeholder={dashed} square={square} gender={square ? null : gender} photo={square || dashed ? null : photo} />
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={styles.nameRow}>
          <Txt variant="name" color={dashed ? t.color.inkMuted : t.color.ink} style={[{ flexShrink: 1 }, styles.wrapAnywhere]}>
            <Breakable always={hyphenate}>{name}</Breakable>
          </Txt>
          {inMemory ? <Tag kind="memory" /> : null}
          {you ? <Tag kind="you" /> : null}
        </View>
        {typeof shownLine === 'string' ? (
          shownLine ? (
            <Txt variant="meta" color={t.color.inkMuted} style={[{ marginTop: 1 }, styles.wrapAnywhere]}>
              <Phrases line={shownLine} always={hyphenate} />
            </Txt>
          ) : null
        ) : (
          shownLine
        )}
        {extraLine ? (
          // 4 above; 8 at 150% text and over, where 4 is lost beside the taller lines (UX audit m4).
          <Txt variant="meta" color={t.color.inkMuted} style={[{ marginTop: extraLineGap(t.textScale, fontScale) }, styles.wrapAnywhere]}>
            <Phrases line={extraLine} always={hyphenate} />
          </Txt>
        ) : null}
        {action}
      </View>
      {onPress && !noChevron ? <RowChevron /> : null}
    </>
  );
  // A row you can't open is a plain container, not a disabled button, so a link inside it
  // ("Add his name") works from the keyboard and is not announced as disabled (QA BUG-3).
  const pad = { paddingLeft: t.space.gutter + indent, paddingRight: t.space.gutter };
  const nativeID = rowId ? `row-${rowId}` : undefined;
  if (!onPress)
    return (
      <View nativeID={nativeID} style={[styles.prow, pad]}>
        {body}
      </View>
    );
  return (
    <Pressable
      nativeID={nativeID}
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.prow, pad, { backgroundColor: pressed ? t.color.surface : 'transparent' }]}>
      {body}
    </Pressable>
  );
}

/**
 * The family page's lines (Tony, 28 Dec 2026: "still too dark"): one device pixel wide, half a CSS
 * pixel on 2x and 3x screens and a whole one on a 1x screen, where half a pixel could vanish; the
 * colour stays the darker `border` grey (Tony: thinner, not lighter).
 * Browsers draw a 0.5 px box two device pixels wide, so the line is 1 px scaled to half from its left
 * edge, which starts on a whole device pixel. Supporting only: every row says the relation in words.
 */
export function threadStyle(x: number): ViewStyle {
  const r = PixelRatio.get() || 1;
  if (r < 2) return { left: Math.round(x - 0.5), width: 1 };
  return { left: Math.round(x * r) / r, width: 1, transform: [{ scaleX: 0.5 }], transformOrigin: 'left' } as ViewStyle;
}

/**
 * The chevron of a row (DESIGN.md "Person row"): 20, in `border`. The icon's empty sides run into
 * the gap and the padding, so the glyph sits on the right gutter, 8 + its own inset after the text:
 * 11 more for the text at every size (QA of batch 1: "Thomas's daughter ·" fits two steps in at 320).
 */
function RowChevron() {
  const t = useVeedu();
  return <Icon name="chev" color={t.color.border} size={20} style={{ marginLeft: -6, marginRight: -5 }} />;
}

/**
 * The quiet add row (RULES.md 5.4, DESIGN.md "Quiet add row"): one component on every page. A
 * 20 px plus with no circle in the avatar's column, one line of `meta` 500 in `inkMuted` lined up
 * with the names, no chevron. The whole row is one 48 px target; pressed, `surfacePressed`.
 * People outrank add rows: the row is there, never louder than the people it adds to.
 */
/** The plus of an add row and the tick of the status line grow with the text, to 32 at most (UX audit m5). */
export const signSize = (textScale: number) => Math.min(32, Math.round(20 * Math.max(1, textScale)));

export function QuietAddRow({ label, accessibilityLabel, onPress, indent = 0, divider, style }: { label: string; accessibilityLabel?: string; onPress: () => void; indent?: number; divider?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useVeedu();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      style={({ pressed }) => [styles.quiet, { minHeight: t.size.target, paddingLeft: t.space.gutter + indent, paddingRight: t.space.gutter, backgroundColor: pressed ? t.color.surfacePressed : 'transparent' }, style]}>
      {divider ? <View style={[styles.prowRule, { left: t.space.gutter + indent, right: t.space.gutter, backgroundColor: t.color.hairline }]} /> : null}
      <View aria-hidden style={[styles.quietPlus, { height: Math.round(22 * t.textScale), minWidth: signSize(t.textScale) }]}>
        <Icon name="plus" size={signSize(t.textScale)} strokeWidth={2} color={t.color.inkMuted} />
      </View>
      <Txt variant="meta" weight="medium" color={t.color.inkMuted} style={[{ flex: 1, minWidth: 0 }, styles.wrapAnywhere]}>
        {label}
      </Txt>
    </Pressable>
  );
}

/**
 * The one Children row (RULES 5.3, 5.5; fold-lines-check M1): "Children: Bibin and Binu", names 600
 * `ink` after "Children: " in `inkMuted`, the whole row one 48 target. Two jobs, told apart by the
 * chevron: right, with the family line under it, opens the sheet of children who belong to another
 * family; down (`fold`) opens a folded line in place. `noArrow`: the round button on the line already
 * points at a folded row, so it has no arrow of its own (Tony, 28 Dec 2026: one arrow, not two).
 */
export function ChildrenRow({ names, family, fold, noArrow, onPress, accessibilityLabel, indent = 0, hyphenate, nativeID }: { names: string; family?: string; fold?: boolean; noArrow?: boolean; onPress: () => void; accessibilityLabel: string; indent?: number; hyphenate?: boolean; nativeID?: string }) {
  const t = useVeedu();
  return (
    <Pressable
      nativeID={nativeID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      {...(fold ? { 'aria-expanded': false } : {})}
      onPress={onPress}
      style={({ pressed }) => [styles.kids, { paddingLeft: t.space.gutter + indent + 62, paddingRight: t.space.gutter, minHeight: t.size.target, backgroundColor: pressed ? t.color.surface : 'transparent' }]}>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="meta" weight="semibold">
          <Txt variant="meta" color={t.color.inkMuted}>
            {'Children: '}
          </Txt>
          {/* Long names and family names break between syllables, as in the person rows (UX audit M2). */}
          <Breakable always={hyphenate}>{names}</Breakable>
        </Txt>
        {family ? (
          <Txt variant="meta" color={t.color.inkMuted}>
            <Breakable always={hyphenate}>{family}</Breakable>
          </Txt>
        ) : null}
      </View>
      {noArrow ? null : fold ? <Icon name="down" color={t.color.border} size={20} style={{ marginLeft: -6, marginRight: -5 }} /> : <RowChevron />}
    </Pressable>
  );
}

/**
 * An open line's "Hide Memachan's children" (F1) where no line can carry the round button: the flat
 * list at 150% text and over, and a parent at the last step. `meta` in `inkMuted`, an up chevron,
 * aligned with the names, the whole row one 48 target; it wraps.
 */
export function HideChildrenRow({ label, onPress, indent = 0, nativeID }: { label: string; onPress: () => void; indent?: number; nativeID?: string }) {
  const t = useVeedu();
  return (
    <Pressable
      nativeID={nativeID}
      accessibilityRole="button"
      accessibilityLabel={label}
      aria-expanded
      onPress={onPress}
      style={({ pressed }) => [styles.kids, { paddingLeft: t.space.gutter + indent + 62, paddingRight: t.space.gutter, minHeight: t.size.target, backgroundColor: pressed ? t.color.surface : 'transparent' }]}>
      <Txt variant="meta" color={t.color.inkMuted} style={[{ flex: 1, minWidth: 0 }, styles.wrapAnywhere]}>
        {label}
      </Txt>
      <Icon name="down" color={t.color.border} size={20} style={{ marginLeft: -6, marginRight: -5, transform: [{ rotate: '180deg' }] }} />
    </Pressable>
  );
}

/**
 * Option 2A's fold row (married-in partner round 2, RULES 5.5): full width, right under a married son
 * or daughter, at their step. A 24 round button (the line's circle: 1px `border` ring, chevron in
 * `inkMuted`, down folded, up open) centred in their avatar column, the words in their name column:
 * "Children: Jose and Mary" ("Wife: Elsa") folded, "Hide wife and children" open. The whole row is one
 * 48 target and says its state in words and to screen readers (aria-expanded). Open, the teal couple
 * thread runs through it, behind the circle, from the son or daughter to their husband or wife below.
 */
export function PartnerFoldRow({
  open,
  lead,
  names,
  hide,
  accessibilityLabel,
  onPress,
  indent = 0,
  hyphenate,
  nativeID,
  thread,
  divider,
}: {
  open: boolean;
  lead: string;
  names: string;
  hide: string;
  accessibilityLabel: string;
  onPress: () => void;
  indent?: number;
  hyphenate?: boolean;
  nativeID?: string;
  thread?: boolean;
  divider?: boolean;
}) {
  const t = useVeedu();
  return (
    <Pressable
      nativeID={nativeID}
      testID="partner-fold"
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      aria-expanded={open}
      onPress={onPress}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: t.size.target, paddingVertical: 6, position: 'relative' },
        { paddingLeft: t.space.gutter + indent, paddingRight: t.space.gutter, backgroundColor: pressed ? t.color.surface : 'transparent' },
      ]}>
      {divider ? <View style={[styles.prowRule, { left: t.space.gutter + indent + 62, right: t.space.gutter, backgroundColor: t.color.hairline }]} /> : null}
      {thread ? <View pointerEvents="none" style={{ position: 'absolute', top: 0, bottom: 0, ...threadStyle(t.space.gutter + indent + 24), backgroundColor: t.color.accent }} /> : null}
      <View style={{ width: 48, alignItems: 'center' }} aria-hidden>
        <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: t.color.border, backgroundColor: t.color.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="down" size={16} color={t.color.inkMuted} style={open ? { transform: [{ rotate: '180deg' }] } : undefined} />
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        {open ? (
          <Txt variant="meta" color={t.color.inkMuted} style={styles.wrapAnywhere}>
            {hide}
          </Txt>
        ) : (
          <Txt variant="meta" weight="semibold">
            <Txt variant="meta" color={t.color.inkMuted}>
              {lead}
            </Txt>
            <Breakable always={hyphenate}>{names}</Breakable>
          </Txt>
        )}
      </View>
    </Pressable>
  );
}

/**
 * A typed name that finds nobody (RULES 5.8, one way everywhere: Search, the find screen): "No one
 * called "Jojy" yet." and, 16 below, the outlined full-width 56-high "Add Jojy as a new person", which
 * opens the form with the name filled in.
 */
export function NobodyYet({ name, onPress, accessibilityLabel }: { name: string; onPress: () => void; accessibilityLabel?: string }) {
  return (
    <View style={{ marginTop: 20 }}>
      <Txt variant="body">{`No one called "${name}" yet.`}</Txt>
      <Button kind="secondary" label={`Add ${name} as a new person`} accessibilityLabel={accessibilityLabel} onPress={onPress} style={{ marginTop: 16 }} />
    </View>
  );
}

/** S1 family card: square tint with the initial, the family name, the count. */
/** A family card; `count` missing: the name alone (the "Your family trees" list on Start). */
export function FamilyCard({ name, count, tintIndex, onPress }: { name: string; count?: string; tintIndex: number; onPress: () => void }) {
  const t = useVeedu();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count ? `${name}. ${count}` : name}
      onPress={onPress}
      style={({ pressed }) => [styles.fcard, { borderColor: t.color.hairline, borderRadius: t.radius.card, backgroundColor: pressed ? t.color.surface : t.color.bg }]}>
      <Avatar name={name} tintIndex={tintIndex} square />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="name">{name}</Txt>
        {count ? (
          <Txt variant="meta" color={t.color.inkMuted}>
            {count}
          </Txt>
        ) : null}
      </View>
      <Icon name="chev" color={t.color.border} size={20} />
    </Pressable>
  );
}

/**
 * A detail line under the S3 heading (DESIGN.md, Person heading): icon 20 in `inkMuted`, then the
 * label in `body` `inkMuted` and the value in `body` 500 ink on one line, wrapping under itself.
 * `children` replaces the text (the "Add family" link). Screen readers read the line as it shows.
 */
export function Detail({ icon, label, value, children }: { icon: IconName; label?: string; value?: string; children?: ReactNode }) {
  const t = useVeedu();
  const body = textStyle(t, 'body');
  const iconTop = Math.max(0, Math.round(((body.lineHeight ?? 26) - 20) / 2));
  return (
    <View style={styles.detail}>
      <Icon name={icon} size={20} color={t.color.inkMuted} style={children ? { alignSelf: 'center' } : { marginTop: iconTop }} />
      {children ?? (
        <Txt variant="body" style={[{ flex: 1, minWidth: 0 }, styles.wrapAnywhere]}>
          {label ? (
            <Txt variant="body" color={t.color.inkMuted}>
              {`${label} `}
            </Txt>
          ) : null}
          <Txt variant="body" weight="medium">
            <Breakable>{value ?? ''}</Breakable>
          </Txt>
        </Txt>
      )}
    </View>
  );
}

/** "Search for a person": a button that looks like a field (S1). */
export function SearchButton({ onPress }: { onPress: () => void }) {
  const t = useVeedu();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Search for a person"
      onPress={onPress}
      style={[styles.search, { borderColor: t.color.hairline, borderRadius: t.radius.field, minHeight: t.size.field }]}>
      <Icon name="search" size={22} />
      <Txt variant="body" color={t.color.inkPlaceholder}>
        Search for a person
      </Txt>
    </Pressable>
  );
}

/** Body copy paragraph helper with muted colour. */
export function Muted({ children, style, center }: { children: ReactNode; style?: StyleProp<TextStyle>; center?: boolean }) {
  const t = useVeedu();
  return (
    <Txt variant="meta" color={t.color.inkMuted} style={[center && { textAlign: 'center' }, style]}>
      {children}
    </Txt>
  );
}

export const webOnly = <T,>(v: T): T | undefined => (Platform.OS === 'web' ? v : undefined);

const styles = StyleSheet.create({
  avatarBusy: { alignItems: 'center', justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', paddingHorizontal: 20, paddingVertical: 12 },
  underline: { textDecorationLine: 'underline' },
  // Long single words (family names such as "Chempakamattom") break instead of running off the screen at large text (QA BUG-5).
  wrapAnywhere: { overflowWrap: 'anywhere' } as object,
  tag: { justifyContent: 'center', paddingHorizontal: 8, alignSelf: 'flex-start' },
  tagMem: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 999, paddingLeft: 8, paddingRight: 10 },
  tagYou: { flexDirection: 'row', alignItems: 'center', borderRadius: 999, paddingHorizontal: 10 },
  banner: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 10, paddingHorizontal: 14 },
  group: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 4, flexWrap: 'wrap' },
  groupRule: { flex: 1, height: 1, minWidth: 16 },
  prow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 76, paddingVertical: 12, position: 'relative' },
  prowRule: { position: 'absolute', top: 0, height: 1 },
  thread: { position: 'absolute', top: -14, height: 28 },
  quiet: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, paddingVertical: 13, position: 'relative' },
  quietPlus: { width: 48, alignItems: 'center', justifyContent: 'center' },
  kids: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingTop: 4, paddingBottom: 12, marginTop: -4 },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4 },
  fcard: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 80, paddingVertical: 14, paddingHorizontal: 16, borderWidth: 1 },
  detail: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, borderWidth: 1 },
});

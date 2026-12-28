import { createContext, createElement, useContext, type ReactNode } from 'react';
import type { TextStyle } from 'react-native';

import { familyTint as tintAt, veedu as base } from './veeduTokens';

/**
 * The Veedu theme: the one place for colours, type, radii, spacing and
 * shadows. Values come from `veeduTokens.ts`, a verbatim copy of
 * `design/veedu/tokens.ts` (copy it again to take a new version).
 * Components read roles from here and never hard-code a colour.
 *
 * Text scale: the web has no text-size setting, so `?textScale=2` shows 200%
 * text (as a phone's setting would). Touch targets do not change.
 */

export type TextVariant = keyof typeof base.font.scale;
export type Weight = keyof typeof base.font.expoFaces;

type Scale = Record<TextVariant, { fontSize: number; lineHeight: number; fontWeight: string; letterSpacing: number }>;

export interface VeeduTheme {
  color: typeof base.color;
  font: { family: string; faces: typeof base.font.expoFaces; scale: Scale };
  space: typeof base.space;
  radius: typeof base.radius;
  border: typeof base.border;
  size: typeof base.size;
  shadow: typeof base.shadow;
  /** 1 by default, 2 at 200% text. */
  textScale: number;
}

export function makeTheme(textScale = 1): VeeduTheme {
  const k = Math.min(3, Math.max(1, textScale || 1));
  const scale = Object.fromEntries(
    Object.entries(base.font.scale).map(([name, s]) => [name, { ...s, fontSize: Math.round(s.fontSize * k), lineHeight: Math.round(s.lineHeight * k) }]),
  ) as Scale;
  return {
    color: base.color,
    font: { family: base.font.family, faces: base.font.expoFaces, scale },
    space: base.space,
    radius: base.radius,
    border: base.border,
    size: base.size,
    shadow: base.shadow,
    textScale: k,
  };
}

const weightToFace: Record<string, Weight> = { '400': 'regular', '500': 'medium', '600': 'semibold', '700': 'bold' };

/** A text style for a variant, with the loaded face for its weight. */
export function textStyle(t: VeeduTheme, variant: TextVariant, weight?: Weight): TextStyle {
  const s = t.font.scale[variant];
  const face = weight ?? weightToFace[s.fontWeight] ?? 'regular';
  return {
    fontFamily: t.font.faces[face],
    fontSize: s.fontSize,
    lineHeight: s.lineHeight,
    letterSpacing: s.letterSpacing,
    fontWeight: base.font.weights[face] as TextStyle['fontWeight'],
  };
}

/** A family's avatar tint, stable by the family's position in the tree. */
export function familyTint(index: number) {
  return index < 0 ? base.familyTints[base.familyTints.length - 1] : tintAt(index);
}

const ThemeContext = createContext<VeeduTheme>(makeTheme(1));

export function VeeduThemeProvider({ theme, children }: { theme: VeeduTheme; children: ReactNode }) {
  return createElement(ThemeContext.Provider, { value: theme }, children);
}

export function useVeedu(): VeeduTheme {
  return useContext(ThemeContext);
}

/** True at 150% text and up: rows of fields stack. */
export function useLargeText(): boolean {
  return useVeedu().textScale >= 1.5;
}

/** The text sizes offered in the app (code review QA 1): Normal, Large, Larger. */
export const TEXT_SIZES = [
  { scale: 1, label: 'Normal' },
  { scale: 1.5, label: 'Large' },
  { scale: 2, label: 'Larger' },
] as const;

export const TEXT_SCALE_KEY = 'veedu/textScale';

const TextScaleContext = createContext<{ scale: number; setScale: (s: number) => void }>({ scale: 1, setScale: () => undefined });

export function TextScaleProvider({ value, children }: { value: { scale: number; setScale: (s: number) => void }; children: ReactNode }) {
  return createElement(TextScaleContext.Provider, { value }, children);
}

/** The text size chosen on this phone, and a way to change it (remembered on the phone). */
export function useTextScale() {
  return useContext(TextScaleContext);
}

/**
 * The in-app "Aa Text size" control, hidden for now (Tony, 28 Dec 2026; backlog). While it is hidden, a
 * size chosen with it earlier is ignored, so nobody is stuck on Larger: the app follows the phone's or
 * browser's text size. `?textScale=` still works, for this visit (tests and links).
 */
export const SHOW_TEXT_SIZE = false;

/** Which text size to start with: `?textScale=` wins; else the remembered choice while the control shows, else this visit's link. */
export function pickTextScale(o: { query: string; stored: string | null; visit: string | null; showControl: boolean }): number {
  const q = Number(new URLSearchParams(o.query).get('textScale'));
  if (q > 0) return q;
  return Number(o.showControl ? o.stored : o.visit) || 1;
}

/** Web: `?textScale=` on the link wins (and is remembered for the visit), else what pickTextScale says. */
export function initialTextScale(): number {
  if (typeof window === 'undefined') return 1;
  try {
    const query = window.location.search;
    const q = Number(new URLSearchParams(query).get('textScale'));
    if (q > 0) {
      window.sessionStorage?.setItem(TEXT_SCALE_KEY, String(q));
      if (SHOW_TEXT_SIZE) window.localStorage?.setItem(TEXT_SCALE_KEY, String(q));
    }
    return pickTextScale({ query, stored: window.localStorage?.getItem(TEXT_SCALE_KEY) ?? null, visit: window.sessionStorage?.getItem(TEXT_SCALE_KEY) ?? null, showControl: SHOW_TEXT_SIZE });
  } catch {
    return 1;
  }
}

export function saveTextScale(scale: number) {
  try {
    if (typeof window !== 'undefined') window.localStorage?.setItem(TEXT_SCALE_KEY, String(scale));
  } catch {
    // Private mode: the choice lasts for this visit only.
  }
}

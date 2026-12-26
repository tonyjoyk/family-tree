import { createContext, useContext, type ReactNode } from 'react';
import { useWindowDimensions } from 'react-native';

import { bwKit, type ThemeTokens } from './tokens';

const ThemeContext = createContext<ThemeTokens>(bwKit);

/** Wrap the app once. Pass another ThemeTokens object to apply a brand route. */
export function ThemeProvider({ tokens = bwKit, children }: { tokens?: ThemeTokens; children: ReactNode }) {
  return <ThemeContext.Provider value={tokens}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeTokens {
  return useContext(ThemeContext);
}

/**
 * True at large text (150% and up): the phone's text-size setting on Android
 * and iOS, or a scaled theme on the web. Rows of fields stack one per row
 * (kit `body.t200`).
 */
export function useLargeText(): boolean {
  const t = useTheme();
  const { fontScale } = useWindowDimensions();
  return fontScale >= 1.5 || t.size.body >= Math.round(bwBodySize * 1.5);
}

const bwBodySize = bwKit.size.body;

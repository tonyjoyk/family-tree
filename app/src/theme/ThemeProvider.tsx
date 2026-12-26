import { createContext, useContext, type ReactNode } from 'react';

import { bwKit, type ThemeTokens } from './tokens';

const ThemeContext = createContext<ThemeTokens>(bwKit);

/** Wrap the app once. Pass another ThemeTokens object to apply a brand route. */
export function ThemeProvider({ tokens = bwKit, children }: { tokens?: ThemeTokens; children: ReactNode }) {
  return <ThemeContext.Provider value={tokens}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeTokens {
  return useContext(ThemeContext);
}

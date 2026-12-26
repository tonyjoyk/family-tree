import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, type ReactNode } from 'react';

import { FamilyProvider, useFamily } from '@/store';
import { ThemeProvider } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/**
 * Root: theme, family data, then the navigator.
 * EXPO_PUBLIC_TODAY (YYYY-MM-DD) pins "today" for stable screenshots.
 */
const pinnedToday = process.env.EXPO_PUBLIC_TODAY ? new Date(`${process.env.EXPO_PUBLIC_TODAY}T12:00:00`) : undefined;

export default function RootLayout() {
  return (
    <ThemeProvider>
      <FamilyProvider today={pinnedToday}>
        <WhenReady>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="who-is-using" options={{ presentation: 'modal' }} />
          </Stack>
        </WhenReady>
      </FamilyProvider>
    </ThemeProvider>
  );
}

/** Data is local, so this is a few milliseconds. No spinner on read paths (spec 4). */
function WhenReady({ children }: { children: ReactNode }) {
  const { ready } = useFamily();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
  }, [ready]);
  return ready ? <>{children}</> : null;
}

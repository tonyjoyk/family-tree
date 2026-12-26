import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, type ReactNode } from 'react';

import { Platform } from 'react-native';

import { FamilyProvider, useFamily } from '@/store';
import { bwKit, ThemeProvider, withTextScale } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/**
 * Root: theme, family data, then the navigator.
 * EXPO_PUBLIC_TODAY (YYYY-MM-DD) pins "today" for stable screenshots.
 *
 * A phone with no family opens the first run (onboarding/, O1 to O6). Once it
 * is done, the app opens on Home and the first run never shows again.
 * `demo` (the example family) is a development route; see demo.tsx.
 */
const pinnedToday = process.env.EXPO_PUBLIC_TODAY ? new Date(`${process.env.EXPO_PUBLIC_TODAY}T12:00:00`) : undefined;

/** Web only: `?textScale=2` shows 200% text, as a phone's text-size setting would (see withTextScale). */
const webTextScale =
  Platform.OS === 'web' && typeof window !== 'undefined'
    ? Math.min(3, Math.max(1, Number(new URLSearchParams(window.location.search).get('textScale')) || 1))
    : 1;
const tokens = withTextScale(bwKit, webTextScale);

export default function RootLayout() {
  return (
    <ThemeProvider tokens={tokens}>
      <FamilyProvider today={pinnedToday}>
        <WhenReady>
          <RootStack />
        </WhenReady>
      </FamilyProvider>
    </ThemeProvider>
  );
}

function RootStack() {
  const { onboardingStep } = useFamily();
  const done = onboardingStep === 'done';
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!done} redirectTo="(tabs)">
        <Stack.Screen name="onboarding" />
      </Stack.Protected>
      <Stack.Protected guard={done} redirectTo="onboarding">
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="who-is-using" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Screen name="demo" />
    </Stack>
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

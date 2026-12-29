import '@/remote/setup';
// First, before the router: the phone's and the browser's Back ask before typed work is lost (backGuard).
import '@/beta/ui/backGuard';
// Also first: a link's `#p=` (a link for one person) is read on the phone and taken out of the address bar (your-families step 1).
import '@/beta/ui/entry';

import { HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold, useFonts } from '@expo-google-fonts/hanken-grotesk';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useMemo, useState } from 'react';
import { Platform } from 'react-native';

import { phoneActive } from '@/beta/metrics';
import { AppErrorBoundary } from '@/beta/screens/common';
import { stripSoftHyphensOnCopy } from '@/beta/ui/kit';
import { initialTextScale, makeTheme, saveTextScale, TextScaleProvider, VeeduThemeProvider } from '@/theme/veedu';

export { AppErrorBoundary as ErrorBoundary };

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Web: the "Text size" choice on the home screen, remembered on the phone; `?textScale=2` still works. */
const startScale = Platform.OS === 'web' ? initialTextScale() : 1;

/**
 * The Veedu beta: one shared family tree behind a private link. No viewer,
 * no accounts. The Round 2 viewer screens are in src/legacy (not routed).
 */
export default function RootLayout() {
  const [scale, setScaleState] = useState(startScale);
  const theme = useMemo(() => makeTheme(scale), [scale]);
  const textScale = useMemo(
    () => ({
      scale,
      setScale: (s: number) => {
        saveTextScale(s);
        setScaleState(s);
      },
    }),
    [scale],
  );
  const [loaded, error] = useFonts({ HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold });
  // Never wait more than 2.5 s for fonts: the system font is fine.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setWaited(true), 2500);
    return () => clearTimeout(id);
  }, []);
  // Usage count: Veedu opened on this phone, said at most once a week (success-metrics.md section 4).
  // The owner's numbers page is not use of Veedu.
  useEffect(() => {
    if (!(Platform.OS === 'web' && typeof location !== 'undefined' && location.pathname.startsWith('/admin'))) phoneActive();
  }, []);
  // Copying a name shown at large text leaves out its soft hyphens.
  useEffect(() => stripSoftHyphensOnCopy(), []);
  const ready = loaded || !!error || waited;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.title = 'Veedu';
  }, [ready]);
  if (!ready) return null;
  return (
    <TextScaleProvider value={textScale}>
      <VeeduThemeProvider theme={theme}>
        <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'default', contentStyle: { backgroundColor: theme.color.bg } }} />
      </VeeduThemeProvider>
    </TextScaleProvider>
  );
}

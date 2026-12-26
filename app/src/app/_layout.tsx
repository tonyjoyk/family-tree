import '@/remote/setup';

import { HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold, useFonts } from '@expo-google-fonts/hanken-grotesk';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { makeTheme, VeeduThemeProvider } from '@/theme/veedu';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Web only: `?textScale=2` shows 200% text, as a phone's text-size setting would. */
const webTextScale =
  Platform.OS === 'web' && typeof window !== 'undefined' ? Number(new URLSearchParams(window.location.search).get('textScale')) || 1 : 1;
const theme = makeTheme(webTextScale);

/**
 * The Veedu beta: one shared family tree behind a private link. No viewer,
 * no accounts. The Round 2 viewer screens are in src/legacy (not routed).
 */
export default function RootLayout() {
  const [loaded, error] = useFonts({ HankenGrotesk_400Regular, HankenGrotesk_500Medium, HankenGrotesk_600SemiBold, HankenGrotesk_700Bold });
  // Never wait more than 2.5 s for fonts: the system font is fine.
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setWaited(true), 2500);
    return () => clearTimeout(id);
  }, []);
  const ready = loaded || !!error || waited;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => undefined);
    if (Platform.OS === 'web' && typeof document !== 'undefined') document.title = 'Veedu';
  }, [ready]);
  if (!ready) return null;
  return (
    <VeeduThemeProvider theme={theme}>
      <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'default', contentStyle: { backgroundColor: theme.color.bg } }} />
    </VeeduThemeProvider>
  );
}

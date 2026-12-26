import { Stack } from 'expo-router';
import { Platform } from 'react-native';

export { AppErrorBoundary as ErrorBoundary } from '@/beta/screens/common';

/** Every page of one tree. Deep links and reloads work on each (the server serves an SPA fallback). */
export default function TreeLayout() {
  return <Stack screenOptions={{ headerShown: false, animation: Platform.OS === 'web' ? 'none' : 'default' }} />;
}

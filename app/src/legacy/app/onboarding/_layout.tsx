import { Stack } from 'expo-router';

/** The first run: O1 welcome, O2 you, O3 father, O4 mother, O5 words, O6 the reveal. No tab bar. */
export default function OnboardingStack() {
  return <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />;
}

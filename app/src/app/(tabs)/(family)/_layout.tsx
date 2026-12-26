import { Stack } from 'expo-router';

/** The My family stack: Home, family pages (the trail), Details and Add. */
export default function FamilyStack() {
  return <Stack screenOptions={{ headerShown: false }} />;
}

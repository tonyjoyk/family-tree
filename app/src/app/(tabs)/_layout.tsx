import { Tabs } from 'expo-router/js-tabs';

import { TabBar } from '@/components';

/** Three tabs (spec 2.1): My family, Search, Dates. */
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="(family)" options={{ title: 'My family' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
      <Tabs.Screen name="dates" options={{ title: 'Dates' }} />
    </Tabs>
  );
}

import { Tabs } from "expo-router/js-tabs";

import { TabBar } from "@/components/tab-bar";
import { colors } from "@/theme/colors";

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {/* Search is the index so the tabs own "/". */}
      <Tabs.Screen name="index" />
      <Tabs.Screen name="saved" />
      <Tabs.Screen name="requests" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="post-ad" />
    </Tabs>
  );
}

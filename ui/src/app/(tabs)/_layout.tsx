import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";

import { TabBar } from "@/components/tab-bar";
import { useAuth } from "@/lib/auth";
import { colors } from "@/theme/colors";

export default function TabsLayout() {
  const { user } = useAuth();

  // First login: onboarding (Figma 163:9374) until it's finished or skipped. Accounts made
  // before onboarding existed were marked as onboarded by the migration.
  if (user && !user.onboarded_at) {
    return <Redirect href={{ pathname: "/onboarding/[step]", params: { step: "1" } }} />;
  }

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

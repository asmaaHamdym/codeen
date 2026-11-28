import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";

import { TabBar } from "@/components/tab-bar";
import { useAuth } from "@/lib/auth";
import { colors } from "@/theme/colors";

export default function TabsLayout() {
  const { user } = useAuth();

  // First login: onboarding (Figma 163:9374) until it's finished or skipped. Accounts made
  // before onboarding existed were marked as onboarded by the migration. Strictly null: an
  // older API that doesn't send the field at all must not trap everyone in onboarding.
  if (user && user.onboarded_at === null) {
    return <Redirect href={{ pathname: "/onboarding/[step]", params: { step: "1" } }} />;
  }

  return (
    <Tabs
      // Back from a listing returns to wherever it was opened (search list, Saved, Requests…).
      backBehavior="history"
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
      {/* Pages opened from the tabs. No `href: null`: hidden screens redirect to the first tab.
          TabBar gives them no button because they aren't in its list. */}
      <Tabs.Screen name="search/[kind]" />
      <Tabs.Screen name="listing/[id]" />
      <Tabs.Screen name="user/[id]" />
    </Tabs>
  );
}

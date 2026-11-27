import { useRouter } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { useEffect } from "react";

import { TabBar } from "@/components/tab-bar";
import { useAuth } from "@/lib/auth";
import { colors } from "@/theme/colors";

export default function TabsLayout() {
  const router = useRouter();
  const { consumeNewAccount } = useAuth();

  // Right after sign-up, open the lifestyle questionnaire once (prompts/08). Done here rather
  // than in auth.tsx, because the Stack.Protected swap to the tabs races with navigation.
  useEffect(() => {
    if (consumeNewAccount()) {
      router.push({ pathname: "/lifestyle/[step]", params: { step: "1", from: "signup" } });
    }
  }, [consumeNewAccount, router]);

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

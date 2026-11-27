/**
 * Verify intro (Figma 1:1589). The copy assumes the lifestyle questionnaire just finished, so
 * this is the entry point after the questionnaire (not built yet). Profile goes straight to
 * /verify/document.
 */
import { useRouter } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Text } from "@/components/text";
import { VerifyHero } from "@/components/verify-hero";
import { useAuth } from "@/lib/auth";

export default function VerifyIntro() {
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
    >
      <VerifyHero />
      <View className="px-5">
        {/* Figma sets this on one unwrapped line (~355px), a bit wider than the 350 column. */}
        <Text variant="display-title" accessibilityRole="header" className="-mx-2 mt-4.5 text-center">
          Increase trust with tenants
        </Text>
        <Text tone="secondary" className="mt-2 text-center">
          Your lifestyle profile is ready, {user?.first_name}. One last step helps sisters trust
          who they’re talking to.
        </Text>

        <View className="mt-5.5 flex-row items-center gap-2.5 rounded-lg bg-surface-accent p-4">
          {/* Emoji is design copy (1:1597), like the auth screen's trust pills. */}
          <Text aria-hidden variant="heading-listing">
            🪪
          </Text>
          <View className="flex-1">
            <Text variant="label-strong">Get your Verified ID badge</Text>
            <Text variant="body-secondary" tone="secondary">
              Takes about 2 minutes.
            </Text>
          </View>
        </View>

        <Button
          title="Verify my ID"
          className="mt-5.5"
          onPress={() => router.push("/verify/document")}
        />
        <Pressable
          accessibilityRole="button"
          className="mt-2 items-center py-3.5 active:opacity-70"
          onPress={() => router.dismissTo("/")}
        >
          <Text variant="label-button" tone="secondary">
            Start searching
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

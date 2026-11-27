/** All set (Figma 73:1510). The subtitle is designed here so "all set" doesn't read as "verified". */
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { BackHandler, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { Text } from "@/components/text";
import { VerifyHero } from "@/components/verify-hero";

export default function VerifyDone() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const close = useCallback(() => router.dismissTo("/"), [router]);

  // Android back closes the flow instead of returning to the camera steps.
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        close();
        return true;
      });
      return () => sub.remove();
    }, [close]),
  );

  return (
    <View className="flex-1 bg-background" style={{ paddingBottom: insets.bottom + 24 }}>
      <VerifyHero />
      <View className="flex-1 items-center px-5">
        <Text
          variant="display-title"
          accessibilityRole="header"
          className="mt-4.5 max-w-65.5 text-center"
        >
          MashaAllah, you’re all set!
        </Text>
        <Text tone="secondary" className="mt-2 text-center">
          We’re reviewing your ID. Your Verified badge appears on your profile once it’s approved.
        </Text>
      </View>
      <View className="px-5">
        <Button title="Start searching" onPress={close} />
      </View>
    </View>
  );
}

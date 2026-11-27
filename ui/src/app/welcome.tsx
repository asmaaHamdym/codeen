/**
 * TEMPORARY onboarding screen. There's no design for it yet; replace it with the
 * designer's version when it lands (prompts/04-onboarding-auth.md).
 *
 * Photo: Unsplash _X8ScnC9vnY by Nguyễn Hiệp (Unsplash License, no attribution required).
 */
import { Image } from "expo-image";
import { router } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { Button } from "@/components/button";
import { Text } from "@/components/text";
import { Wordmark } from "@/components/wordmark";
import { colors } from "@/theme/colors";

const photo = require("@/assets/images/onboarding-doorway.jpg");

export default function Onboarding() {
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-background">
      {/* Photo fills the top and fades into the background behind the text. */}
      <View className="absolute inset-x-0 top-0 h-3/5" aria-hidden>
        <Image source={photo} contentFit="cover" style={{ flex: 1 }} accessible={false} />
        <View className="absolute inset-x-0 bottom-0 h-1/2">
          <Svg width="100%" height="100%" preserveAspectRatio="none">
            <Defs>
              <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.background} stopOpacity={0} />
                <Stop offset="1" stopColor={colors.background} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#fade)" />
          </Svg>
        </View>
      </View>

      <View className="flex-1 justify-end gap-8 px-5" style={{ paddingBottom: insets.bottom + 24 }}>
        <View className="gap-3">
          <Wordmark />
          <Text tone="secondary">
            A women-only, faith-first community for finding sisters to share a home with.
          </Text>
        </View>

        <View className="gap-3">
          <Button
            title="Get started"
            onPress={() => router.push({ pathname: "/auth", params: { mode: "signup" } })}
          />
          <Button
            title="I already have an account"
            variant="outline"
            onPress={() => router.push({ pathname: "/auth", params: { mode: "login" } })}
          />
        </View>
      </View>
    </View>
  );
}

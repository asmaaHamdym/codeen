/** First-login onboarding (Figma 163:9374): loads the schema once, then one screen per step. */
import { Stack } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { FormAlert } from "@/components/form-alert";
import { Text } from "@/components/text";
import * as api from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { draftFrom, ProvideOnboardingFlow } from "@/lib/onboarding-flow";
import { useApi } from "@/lib/use-api";
import { colors } from "@/theme/colors";

export default function OnboardingLayout() {
  const { user } = useAuth();
  const schema = useApi(api.getSchema);
  const insets = useSafeAreaInsets();
  // Read once: later user updates (the final save) must not reset the draft.
  const [initial] = useState(() => draftFrom(user));

  if (!schema.data) {
    return (
      <View
        className="flex-1 justify-center gap-3 bg-background px-4"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        {schema.error ? (
          <>
            <FormAlert message="Couldn't load the questions. Check your connection and try again." />
            <Pressable accessibilityRole="button" hitSlop={8} onPress={schema.reload} className="self-start">
              <Text variant="link" tone="accent">
                Retry
              </Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator color={colors.accent} accessibilityLabel="Loading" />
        )}
      </View>
    );
  }

  return (
    <ProvideOnboardingFlow schema={schema.data} initial={initial}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </ProvideOnboardingFlow>
  );
}

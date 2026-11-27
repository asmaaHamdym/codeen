/** Lifestyle questionnaire (prompts/08): loads the schema + answers once, then one screen per question. */
import { Stack, useRouter } from "expo-router";
import { ActivityIndicator, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Button } from "@/components/button";
import { FormAlert } from "@/components/form-alert";
import { Text } from "@/components/text";
import { ProvideLifestyleFlow, useLifestyleLoader } from "@/lib/lifestyle-flow";
import { colors } from "@/theme/colors";

export default function LifestyleLayout() {
  const state = useLifestyleLoader();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  if (state.status !== "ready") {
    return (
      <View
        className="flex-1 justify-center gap-3 bg-background px-5"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        {state.status === "loading" ? (
          <ActivityIndicator color={colors.accent} accessibilityLabel="Loading questions" />
        ) : (
          <>
            <FormAlert message="Couldn't load the questions. Check your connection and try again." />
            <Pressable accessibilityRole="button" hitSlop={8} onPress={state.retry} className="self-start">
              <Text variant="link" tone="accent">
                Retry
              </Text>
            </Pressable>
            <Button title="Close" variant="outline" className="mt-3" onPress={() => router.back()} />
          </>
        )}
      </View>
    );
  }

  return (
    <ProvideLifestyleFlow flow={state.flow}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
    </ProvideLifestyleFlow>
  );
}

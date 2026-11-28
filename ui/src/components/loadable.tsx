import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { colors } from "@/theme/colors";

import { Card } from "./card";
import { FormAlert } from "./form-alert";
import { Text } from "./text";

/** Spinner while the first load runs, an error with Retry, otherwise the content. */
export function Loadable<T>({
  state,
  errorMessage,
  children,
}: {
  state: { data: T | undefined; error: unknown; loading: boolean; reload: () => void };
  errorMessage: string;
  children: (data: T) => ReactNode;
}) {
  if (state.data !== undefined) return children(state.data);
  if (state.error) {
    return (
      <View className="gap-2">
        <FormAlert message={errorMessage} />
        <Pressable accessibilityRole="button" hitSlop={8} onPress={state.reload} className="self-start">
          <Text variant="link" tone="accent">
            Retry
          </Text>
        </Pressable>
      </View>
    );
  }
  return (
    <Card variant="panel">
      <ActivityIndicator color={colors.accent} accessibilityLabel="Loading" />
    </Card>
  );
}

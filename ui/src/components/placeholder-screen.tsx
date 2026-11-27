import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "./text";

/** PLACEHOLDER for screens that aren't built yet (prompts/05). Delete once none use it. */
export function PlaceholderScreen({ title, note }: { title: string; note?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      className="flex-1 items-center justify-center gap-1 bg-background px-4"
      style={{ paddingBottom: insets.bottom }}
    >
      <Text variant="heading-card">{title}</Text>
      <Text tone="secondary" className="text-center">
        {note ?? "Coming soon."}
      </Text>
    </View>
  );
}

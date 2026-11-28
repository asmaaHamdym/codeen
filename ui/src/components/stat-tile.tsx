import { View } from "react-native";

import { Text } from "./text";

/** Flatmate page stat (Figma 135:5071): radius 20, padding 14, label over a bold value. */
export function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      className="flex-1 gap-1 rounded-lg border border-border bg-surface p-3.5"
    >
      <Text variant="body-secondary" tone="secondary">
        {label}
      </Text>
      <Text variant="label-stat" numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

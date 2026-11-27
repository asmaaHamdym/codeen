import { View } from "react-native";

import { Text } from "./text";

export type ChipProps = {
  label: string;
  /** Layout only. */
  className?: string;
};

/** Display-only lifestyle chip (Figma "Chips", 109:3663): 38 tall, radius 20, 13px label. */
export function Chip({ label, className }: ChipProps) {
  return (
    <View
      className={`h-9.5 items-center justify-center rounded-lg border border-border bg-surface px-3 ${className ?? ""}`}
    >
      <Text variant="body-secondary" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

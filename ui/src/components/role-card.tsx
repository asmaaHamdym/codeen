import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Text } from "./text";

export type RoleCardProps = {
  title: string;
  description: string;
  /** 24px glyph shown above the title. */
  icon: ReactNode;
  selected: boolean;
  onPress: () => void;
  /** Layout only. */
  className?: string;
};

/**
 * Seeker / Host choice on sign-up (Figma "Frame 60", node 109:4174). Values estimated
 * from a screenshot until the node can be read: radius 16, padding 14, lavender
 * border and tint when selected. Use inside an `accessibilityRole="radiogroup"` row.
 */
export function RoleCard({ title, description, icon, selected, onPress, className }: RoleCardProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}. ${description}`}
      onPress={onPress}
      className={`gap-1 rounded-md border p-3.5 active:opacity-80 ${
        selected ? "border-accent bg-accent-muted" : "border-border-strong bg-surface"
      } ${className ?? ""}`}
    >
      <View className="mb-1.5 size-6 items-center justify-center">{icon}</View>
      <Text variant="label-strong">{title}</Text>
      <Text variant="label-counter" tone="secondary">
        {description}
      </Text>
    </Pressable>
  );
}

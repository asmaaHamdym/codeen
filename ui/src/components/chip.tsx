import { Pressable, View } from "react-native";

import { Icon } from "./icon";
import { Text } from "./text";

export type ChipProps = {
  label: string;
  /** Selected state (lavender border, Figma "Chips" selected variant 136:5769). */
  selected?: boolean;
  /** Makes the chip a toggle. `single` reads as a radio button, otherwise a checkbox. */
  onPress?: () => void;
  single?: boolean;
  /** Shows the close icon and makes the chip remove itself (Figma 137:7422). */
  onRemove?: () => void;
  /** Layout only. */
  className?: string;
};

/** Lifestyle chip (Figma "Chips", 109:3663): 38 tall, radius 20, 13px label. */
export function Chip({
  label,
  selected = false,
  onPress,
  single = false,
  onRemove,
  className,
}: ChipProps) {
  const box = `h-9.5 flex-row items-center justify-center gap-2.5 rounded-lg border bg-surface px-3 ${
    selected ? "border-accent" : "border-border"
  } ${className ?? ""}`;

  const content = (
    <>
      <Text variant="body-secondary" numberOfLines={1}>
        {label}
      </Text>
      {onRemove && <Icon name="close" />}
    </>
  );

  if (onRemove) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Remove ${label}`}
        onPress={onRemove}
        hitSlop={4}
        className={`${box} active:opacity-70`}
      >
        {content}
      </Pressable>
    );
  }

  if (onPress) {
    return (
      <Pressable
        accessibilityRole={single ? "radio" : "checkbox"}
        accessibilityState={single ? { selected } : { checked: selected }}
        onPress={onPress}
        className={`${box} active:opacity-70`}
      >
        {content}
      </Pressable>
    );
  }

  return <View className={box}>{content}</View>;
}

import { Pressable, View } from "react-native";

import { Text } from "./text";

export type SegmentedOption<T extends string> = { value: T; label: string };

export type SegmentedControlProps<T extends string> = {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Layout only. */
  className?: string;
};

/**
 * Pill tabs (Figma "HorizontalBorder" 109:3482, used by auth and Post ad): 46 tall track
 * with 4 padding, 38 tall pills, active pill #414047, semibold 14 labels.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  return (
    <View
      accessibilityRole="tablist"
      className={`flex-row rounded-full border border-border-subtle bg-surface p-1 ${className ?? ""}`}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`min-h-9.5 flex-1 items-center justify-center rounded-lg px-3 ${
              selected ? "bg-border-muted" : "active:opacity-70"
            }`}
          >
            <Text variant="label" tone={selected ? "fg" : "secondary"}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

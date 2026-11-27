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
 * Pill tabs from the auth screen ("Sign up" / "Log in"). Sizes estimated from a
 * screenshot (prompts/04-onboarding-auth.md): track ~44 tall, lighter active pill.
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
      className={`flex-row rounded-full border border-border bg-surface p-1 ${className ?? ""}`}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={`min-h-9 flex-1 items-center justify-center rounded-full px-3 ${
              // Active pill ≈ #3c3b42 in the screenshot; nearest token is border-subtle.
              selected ? "bg-border-subtle" : "active:opacity-70"
            }`}
          >
            <Text variant="label-chip" tone={selected ? "fg" : "secondary"}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

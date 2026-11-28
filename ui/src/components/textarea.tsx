import { useState } from "react";
import { TextInput, View, type TextInputProps } from "react-native";

import { colors } from "@/theme/colors";

import { Text } from "./text";

/** Same states as `Input`, on the darker textarea fill (Figma "Textarea", Post ad 137:7371). */
const states = {
  default: "border border-border-field",
  focused: "border-2 border-accent shadow-focus",
  error: "border-hairline-strong border-alert",
} as const;

export type TextareaProps = Omit<
  TextInputProps,
  "style" | "multiline" | "placeholderTextColor"
> & {
  /** Accessible name; the visible label comes from the surrounding `Field`. */
  label: string;
  error?: string;
  /** Layout only. */
  className?: string;
};

/** Multiline input: min 108 tall, radius 16 (Figma 15), padding 15/14, Body/Default. */
export function Textarea({
  label,
  error,
  className,
  onFocus,
  onBlur,
  ...props
}: TextareaProps) {
  const [focused, setFocused] = useState(false);
  const state: keyof typeof states = focused
    ? "focused"
    : error
      ? "error"
      : "default";

  return (
    <View className={`gap-1.5 ${className ?? ""}`}>
      <TextInput
        multiline
        textAlignVertical="top"
        accessibilityLabel={label}
        accessibilityHint={error}
        placeholderTextColor={colors.fgSecondary}
        cursorColor={colors.accent}
        selectionColor={colors.accent}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        className={`min-h-27 rounded-md bg-surface-field px-3.75 py-3.5 font-inter text-body text-fg ${states[state]}`}
        {...props}
      />
      {error ? (
        <Text
          variant="label-counter"
          tone="alert"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

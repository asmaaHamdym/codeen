import { useState, type ComponentRef, type Ref } from "react";
import { TextInput, View, type TextInputProps } from "react-native";

import { colors } from "@/theme/colors";

import { Text } from "./text";

/**
 * Figma "Input" component (node 110:23): 48 tall, radius 16, Inter Regular 16.
 * Inset is 20 left / 16 right, widened from Figma's 14 by request. Hover (web) looks the same as default.
 */
const states = {
  default: "bg-surface border border-border",
  /** Has a value and is not focused */
  filled: "bg-surface-inset border border-border",
  focused: "bg-surface border-2 border-accent shadow-focus",
  error: "bg-surface border-hairline-strong border-alert",
  disabled: "bg-background border border-surface opacity-70",
} as const;

export type InputProps = Omit<
  TextInputProps,
  "style" | "editable" | "placeholderTextColor"
> & {
  /** Accessible name. Figma shows no visible label, so this is read by screen readers only. */
  label: string;
  /** Error message shown under the field; also puts the field in its error state. */
  error?: string;
  disabled?: boolean;
  /** Layout only (width, margins, flex). */
  className?: string;
  ref?: Ref<ComponentRef<typeof TextInput>>;
};

export function Input({
  label,
  error,
  disabled = false,
  className,
  value,
  onFocus,
  onBlur,
  ref,
  ...props
}: InputProps) {
  const [focused, setFocused] = useState(false);

  const state: keyof typeof states = disabled
    ? "disabled"
    : focused
      ? "focused"
      : error
        ? "error"
        : value
          ? "filled"
          : "default";

  return (
    <View className={`gap-1.5 ${className ?? ""}`}>
      <TextInput
        ref={ref}
        value={value}
        editable={!disabled}
        accessibilityLabel={label}
        accessibilityHint={error}
        accessibilityState={{ disabled }}
        // Secondary grey so a placeholder never reads as a typed value (7.3:1 on surface).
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
        className={`min-h-12 rounded-md py-0 pl-5 pr-4 font-inter text-input text-fg ${states[state]}`}
        {...props}
      />
      {error && !disabled ? (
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

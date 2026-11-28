import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "./text";

export type FieldProps = {
  /** Visible label (Figma "Ad title field" label: Label/Strong). */
  label: string;
  /** Line under the label, e.g. "Choose everything that describes you." */
  hint?: string;
  /** Line under the control, e.g. "Add as many postcodes as you like." */
  helper?: string;
  /** Error under the control. Use it for controls that have no error state of their own. */
  error?: string;
  children: ReactNode;
  /** Layout only. */
  className?: string;
};

/** A labelled form field (Figma "Ad title field", Post ad 137:7037): label, 7 gap, control. */
export function Field({
  label,
  hint,
  helper,
  error,
  children,
  className,
}: FieldProps) {
  return (
    <View className={`gap-1.75 ${className ?? ""}`}>
      <Text variant="label-strong" accessibilityRole="header">
        {label}
      </Text>
      {hint ? (
        <Text variant="label-chip" tone="secondary">
          {hint}
        </Text>
      ) : null}
      {children}
      {helper ? (
        <Text variant="body-secondary" tone="secondary">
          {helper}
        </Text>
      ) : null}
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

import { View } from "react-native";

import { Text } from "./text";

export type FormAlertProps = {
  message: string;
  /** Layout only. */
  className?: string;
};

/**
 * Form-level error (wrong credentials, offline, server error). Not in Figma: designed
 * with the CoDeen palette to sit with the Input error state (alert border + text).
 * Field-specific errors go on `Input`'s `error` prop instead.
 */
export function FormAlert({ message, className }: FormAlertProps) {
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className={`rounded-md border border-alert bg-surface px-3.5 py-3 ${className ?? ""}`}
    >
      <Text variant="body-secondary" tone="alert">
        {message}
      </Text>
    </View>
  );
}

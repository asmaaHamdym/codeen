import { useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { Icon } from "./icon";
import { Text } from "./text";

export type ToastTone = "success" | "info" | "error";

export type ToastProps = {
  message: string;
  /** Called after `duration` ms so the parent can hide it. */
  onHide: () => void;
  duration?: number;
  /** success: check icon; info: text only; error: alert-colored text. */
  tone?: ToastTone;
  /** Layout only (position). The pill hugs its text and centres in this box. */
  className?: string;
  /** Layout only, for values that depend on insets. */
  style?: StyleProp<ViewStyle>;
};

/**
 * Short confirmation (Figma "Ad removed" toast 4:2023: surface-raised, field border, semibold 14).
 * Figma draws it full width like a pill button; here it hugs its text, uses a softer radius and
 * leads with a check so it never reads as a second CTA next to the real buttons.
 */
export function Toast({
  message,
  onHide,
  duration = 3000,
  tone = "success",
  className,
  style,
}: ToastProps) {
  useEffect(() => {
    const id = setTimeout(onHide, duration);
    return () => clearTimeout(id);
  }, [onHide, duration]);

  return (
    <View pointerEvents="none" style={style} className={`items-center ${className ?? ""}`}>
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        className="max-w-full flex-row items-center gap-2 rounded-md border border-border-field bg-surface-raised px-4 py-2.5 shadow-toast"
      >
        {tone === "success" && <Icon name="check" size={16} color="accent" />}
        <Text variant="label" tone={tone === "error" ? "alert" : "fg"} className="shrink">
          {message}
        </Text>
      </View>
    </View>
  );
}

import { useEffect } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { Text } from "./text";

export type ToastProps = {
  message: string;
  /** Called after `duration` ms so the parent can hide it. */
  onHide: () => void;
  duration?: number;
  /** Layout only (position). */
  className?: string;
  /** Layout only, for values that depend on insets. */
  style?: StyleProp<ViewStyle>;
};

/** Short confirmation pill (Figma "Ad removed" toast 4:2023): 43 tall, semibold 14, centered. */
export function Toast({
  message,
  onHide,
  duration = 3000,
  className,
  style,
}: ToastProps) {
  useEffect(() => {
    const id = setTimeout(onHide, duration);
    return () => clearTimeout(id);
  }, [onHide, duration]);

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={style}
      className={`min-h-10.75 items-center justify-center rounded-full border border-border-field bg-surface-raised px-4 py-2.5 shadow-toast ${className ?? ""}`}
    >
      <Text variant="label" className="text-center">
        {message}
      </Text>
    </View>
  );
}

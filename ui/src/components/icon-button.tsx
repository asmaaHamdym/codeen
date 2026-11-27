import type { ReactNode } from "react";
import { Pressable } from "react-native";

/** Figma "Buttons/Icon/*" (node 111:308): 40x40 circle, 18px glyph. */
const variants = {
  /** Icon border alternate: used by Back, Save and the listing-card heart. */
  default: "border-border-subtle",
  /** Icon border: tab bar and options. */
  strong: "border-border-strong",
} as const;

export type IconButtonProps = {
  /** The 18px icon, colored with `colors.fg`. */
  children: ReactNode;
  /** Required: icon-only controls have no visible label ("Back", "Save"). */
  accessibilityLabel: string;
  variant?: keyof typeof variants;
  disabled?: boolean;
  onPress?: () => void;
  /** Layout only. */
  className?: string;
};

export function IconButton({
  children,
  accessibilityLabel,
  variant = "default",
  disabled = false,
  onPress,
  className,
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      className={`size-10 items-center justify-center rounded-full border bg-surface active:opacity-70 ${
        variants[variant]
      } ${disabled ? "opacity-40" : ""} ${className ?? ""}`}
    >
      {children}
    </Pressable>
  );
}

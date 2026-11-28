import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { colors } from "@/theme/colors";

import { Text, type TextTone } from "./text";

/** Figma "Buttons" component (node 109:3235). Bracketed names are the Figma variants. */
const variants = {
  /** [Primary] light pill */
  primary: { container: "bg-primary", tone: "on-primary", spinner: colors.onPrimary },
  /** Yellow pill: the landing CTA only (prompts/17). */
  highlight: { container: "bg-highlight", tone: "on-highlight", spinner: colors.onHighlight },
  /** [Secondary] lavender pill */
  secondary: { container: "bg-accent", tone: "on-primary", spinner: colors.onPrimary },
  /** [Active Text button] dark pill with outline */
  outline: {
    container: "bg-surface-inset border border-border",
    tone: "fg",
    spinner: colors.fg,
  },
  /** [Disabled Extra Small] grey filled pill: "Pending" on a request (138:8260, 153:8506). Pass `disabled`. */
  inactive: { container: "bg-border-strong", tone: "on-inactive", spinner: colors.border },
  /** "Reset" next to the filter CTA */
  ghost: { container: "", tone: "secondary", spinner: colors.fgSecondary },
} as const satisfies Record<
  string,
  { container: string; tone: TextTone; spinner: string }
>;

/** Heights come from Figma; min-height + padding lets text grow with the system text size. */
const sizes = {
  /** [Large / Medium / Small]: 48 tall. Figma's 350/310/238 are widths, set by the caller. */
  lg: { container: "min-h-12 px-4 py-3 gap-1", text: "label-button" },
  /** [Extra Small]: 36 tall */
  md: { container: "min-h-9 px-4 py-1.5 gap-1", text: "label-button" },
  /** [Text button]: 32 tall */
  sm: { container: "min-h-8 px-3 py-1.5 gap-1", text: "label-chip" },
} as const;

/** [Disabled Text Button], applied to every variant. */
const disabledContainer = "bg-border border border-border";

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export type ButtonProps = {
  title: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Glyph before the label: 18px for lg/md, 15px for sm. */
  icon?: ReactNode;
  /** Glyph after the label, e.g. an arrow on a "next" CTA. */
  iconEnd?: ReactNode;
  loading?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  /** Layout only (width, margins, flex). */
  className?: string;
};

export function Button({
  title,
  variant = "primary",
  size = "lg",
  icon,
  iconEnd,
  loading = false,
  disabled = false,
  onPress,
  className,
}: ButtonProps) {
  const v = variants[variant];
  const s = sizes[size];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      className={`flex-row items-center justify-center rounded-full active:opacity-70 ${s.container} ${
        disabled && variant !== "inactive" ? disabledContainer : v.container
      } ${className ?? ""}`}
    >
      {loading ? (
        <ActivityIndicator color={v.spinner} />
      ) : (
        <>
          {icon ? <View>{icon}</View> : null}
          <Text variant={s.text} tone={disabled && variant !== "inactive" ? "secondary" : v.tone}>
            {title}
          </Text>
          {iconEnd ? <View>{iconEnd}</View> : null}
        </>
      )}
    </Pressable>
  );
}

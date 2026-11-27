import { Text } from "react-native";

const sizes = {
  /** Headers: 26px */
  sm: "text-wordmark-sm",
  /** Welcome / auth screens: 44px */
  lg: "text-wordmark-lg",
} as const;

export type WordmarkProps = {
  size?: keyof typeof sizes;
  /** Layout only (margins, alignment). */
  className?: string;
};

/**
 * codeen wordmark: Outfit Black (the only place that font is used), all lowercase
 * with tight tracking, "co" in the primary text color and "deen" in the lavender accent.
 */
export function Wordmark({ size = "lg", className }: WordmarkProps) {
  return (
    <Text
      accessibilityRole="header"
      accessibilityLabel="CoDeen"
      className={`font-wordmark text-fg ${sizes[size]} ${className ?? ""}`}
    >
      co
      <Text className="text-accent">deen</Text>
    </Text>
  );
}

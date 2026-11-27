import { Text } from "react-native";

const sizes = {
  /** Headers: 24px */
  sm: "text-wordmark-sm",
  /** Welcome / auth screens: 40px */
  lg: "text-wordmark-lg",
} as const;

export type WordmarkProps = {
  size?: keyof typeof sizes;
  /** Layout only (margins, alignment). */
  className?: string;
};

/**
 * CoDeen wordmark: Playfair Display Bold (the only place that font is used),
 * "Co" in the primary text color and "Deen" in the lavender accent.
 * Chosen from the font comparison canvas (option 3).
 */
export function Wordmark({ size = "lg", className }: WordmarkProps) {
  return (
    <Text
      accessibilityRole="header"
      accessibilityLabel="CoDeen"
      className={`font-wordmark text-fg ${sizes[size]} ${className ?? ""}`}
    >
      Co
      <Text className="text-accent">Deen</Text>
    </Text>
  );
}

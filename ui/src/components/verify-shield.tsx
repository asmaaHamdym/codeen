import { Image } from "expo-image";
import { View } from "react-native";

/**
 * "Identity verification · Hand-drawn shield" (Figma 109:3307): four SVG layers in a 32px box.
 * Positions are the Figma insets (left/top % of 32) and sizes are each SVG's root size, so the
 * layers line up exactly as drawn. Illustration geometry, not layout, hence inline numbers.
 */
const layers = [
  { source: require("@/assets/illustrations/verify-shield/shield.svg"), left: 3.31, top: 2.71, width: 22.79, height: 26.81 },
  { source: require("@/assets/illustrations/verify-shield/paper-flecks.svg"), left: 6, top: 4.75, width: 16.35, height: 20.7 },
  { source: require("@/assets/illustrations/verify-shield/check.svg"), left: 7.43, top: 10.41, width: 14.75, height: 10.8 },
  { source: require("@/assets/illustrations/verify-shield/sparkle.svg"), left: 25.2, top: 2.5, width: 5.05, height: 6 },
] as const;

export function VerifyShield() {
  return (
    <View aria-hidden className="size-8 overflow-hidden">
      {layers.map(({ source, ...box }, i) => (
        <Image key={i} source={source} style={{ position: "absolute", ...box }} contentFit="fill" />
      ))}
    </View>
  );
}

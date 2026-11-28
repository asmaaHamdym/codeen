import { Image } from "expo-image";
import { View } from "react-native";

/**
 * "Host · Welcoming home" (Figma 109:3722): six SVG layers in a 32px box, used on the
 * "Create your first listing" card. Same approach as VerifyShield: left/top are the Figma
 * insets (% of 32), sizes are each SVG's root size. Illustration geometry, not layout.
 */
const layers = [
  { source: require("@/assets/illustrations/welcoming-home/house-body.svg"), left: 4.74, top: 6, width: 22.26, height: 23 },
  { source: require("@/assets/illustrations/welcoming-home/roof.svg"), left: 1.8, top: 3.3, width: 27.24, height: 13.87 },
  { source: require("@/assets/illustrations/welcoming-home/doorway.svg"), left: 13, top: 17.2, width: 7.1, height: 11.2 },
  { source: require("@/assets/illustrations/welcoming-home/window.svg"), left: 7.2, top: 17.3, width: 3.8, height: 3.85 },
  { source: require("@/assets/illustrations/welcoming-home/sparkle.svg"), left: 24.1, top: 2.6, width: 5.65, height: 6.3 },
  { source: require("@/assets/illustrations/welcoming-home/paper-flecks.svg"), left: 6.3, top: 4.9, width: 18.8, height: 20.85 },
] as const;

export function WelcomingHome() {
  return (
    <View aria-hidden className="size-8 overflow-hidden">
      {layers.map(({ source, ...box }, i) => (
        <Image key={i} source={source} style={{ position: "absolute", ...box }} contentFit="fill" />
      ))}
    </View>
  );
}

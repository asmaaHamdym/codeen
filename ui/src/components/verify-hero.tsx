import { Image } from "expo-image";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const hero = require("@/assets/illustrations/verify-hero.svg");

/**
 * Verify intro / done hero (Figma 1:1606, 73:1527): 210 tall `accent-muted` band with the
 * circles illustration, extended under the status bar so the band reaches the top edge.
 */
export function VerifyHero() {
  const insets = useSafeAreaInsets();
  return (
    <View aria-hidden className="w-full overflow-hidden bg-accent-muted" style={{ paddingTop: insets.top }}>
      <Image source={hero} style={{ width: "100%", height: 210 }} contentFit="cover" />
    </View>
  );
}

import { View } from "react-native";

import { Icon } from "./icon";
import { Text } from "./text";

/**
 * "Verified ID" badge next to a host's name (Figma I129:4350;129:4330): lavender on the
 * accent surface, about 6.6:1. The word carries the meaning, not the color.
 */
export function VerifiedPill() {
  return (
    <View className="flex-row items-center gap-1 rounded-full bg-surface-accent py-0.75 pl-1.75 pr-2.25">
      <Icon name="check" color="accent" size={11} />
      <Text variant="label-badge" tone="accent">
        Verified ID
      </Text>
    </View>
  );
}

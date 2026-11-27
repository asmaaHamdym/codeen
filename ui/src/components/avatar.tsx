import { Image } from "expo-image";
import { View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

import { colors } from "@/theme/colors";

import { Text } from "./text";

const SIZE = 84;

export type AvatarProps = {
  /** Shown as the uppercase initial when there's no photo. */
  name: string;
  /** Photo URL; replaces the initial when set. */
  uri?: string | null;
  /** Layout only. */
  className?: string;
};

/**
 * Profile photo (Figma 109:3457): 84px circle, lavender gradient with a 1px border and the
 * first letter. A real photo (not designed) keeps the same circle and border.
 */
export function Avatar({ name, uri, className }: AvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase();

  return (
    <View
      aria-hidden
      className={`size-21 items-center justify-center overflow-hidden rounded-full ${className ?? ""}`}
    >
      {uri ? (
        <>
          <Image source={{ uri }} style={{ width: SIZE, height: SIZE }} contentFit="cover" />
          <View className="absolute inset-0 rounded-full border border-avatar-border" />
        </>
      ) : (
        <>
          <Svg width={SIZE} height={SIZE} style={{ position: "absolute" }}>
            <Defs>
              <LinearGradient id="avatar" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.avatarFrom} />
                <Stop offset="1" stopColor={colors.avatarTo} />
              </LinearGradient>
            </Defs>
            <Circle
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={SIZE / 2 - 0.5}
              fill="url(#avatar)"
              stroke={colors.avatarBorder}
              strokeWidth={1}
            />
          </Svg>
          {/* Figma nudges the letter 2px above center. */}
          <Text variant="display-initial" tone="on-avatar" className="-mt-1">
            {initial}
          </Text>
        </>
      )}
    </View>
  );
}

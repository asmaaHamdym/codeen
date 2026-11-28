/**
 * Search landing entry tiles (Figma 57:1164 "Rooms", 57:1218 "Flatmates"): 95 tall, radius 16,
 * light gradient, faded illustration on the right and an arrow circle. Positions are measured
 * from the right edge so the tile stretches on wider phones.
 */
import { Image } from "expo-image";
import { Pressable, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { colors } from "@/theme/colors";

import { Icon } from "./icon";
import { Text } from "./text";

const tiles = {
  rooms: {
    title: "Rooms",
    description: "Browse homes and see your match",
    image: require("@/assets/illustrations/search-rooms.svg"),
    // 128 x 132.286 in Figma (bottom 3.35% clipped by the tile); 28 from the right edge.
    imageStyle: { width: 128, height: 132.286, right: 28 },
    // Rooms spaces all three lines 3 apart; Flatmates keeps eyebrow + title tight, then 5.
    gap: "gap-0.75",
    innerGap: "gap-0.75",
  },
  flatmates: {
    title: "Flatmates",
    description: "Find people who fit how you live",
    image: require("@/assets/illustrations/search-flatmates.svg"),
    imageStyle: { width: 128, height: 128, right: 25 },
    gap: "gap-1.25",
    innerGap: "",
  },
} as const;

export type SearchTileProps = {
  kind: keyof typeof tiles;
  onPress: () => void;
};

export function SearchTile({ kind, onPress }: SearchTileProps) {
  const tile = tiles[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Search for ${tile.title.toLowerCase()}`}
      accessibilityHint={tile.description}
      onPress={onPress}
      className="h-23.75 overflow-hidden rounded-md active:opacity-90"
    >
      <View className="absolute inset-0" aria-hidden>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id={`tile-${kind}`} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={colors.tileFrom} />
              <Stop offset="1" stopColor={colors.tileTo} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#tile-${kind})`} />
        </Svg>
      </View>
      <Image
        source={tile.image}
        contentFit="contain"
        style={{ position: "absolute", top: 0, ...tile.imageStyle }}
        aria-hidden
      />
      <View className="flex-1 flex-row items-center gap-5.5 pl-5 pr-7">
        <View className={`flex-1 ${tile.gap}`}>
          <View className={tile.innerGap}>
            <Text variant="label-eyebrow" tone="on-tile-muted" className="opacity-85">
              search for
            </Text>
            <Text variant="heading-tile" tone="on-primary">
              {tile.title}
            </Text>
          </View>
          <Text variant="label-eyebrow" tone="on-tile-soft" className="opacity-85" numberOfLines={1}>
            {tile.description}
          </Text>
        </View>
        <View className="size-9.5 items-center justify-center rounded-full bg-tile-overlay">
          <Icon name="arrow-sketch" color="tileIcon" />
        </View>
      </View>
    </Pressable>
  );
}

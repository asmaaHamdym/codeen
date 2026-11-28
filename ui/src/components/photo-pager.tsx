/**
 * Listing hero (Figma 129:4217 room, 135:5052 flatmate): 360 tall, swipeable photos, and a
 * "1 / 2" counter pill (135:5056) when there is more than one. Overlay controls (back, save)
 * come in as `children`. prompts/13-listing-details.md.
 */
import { Image } from "expo-image";
import { useState, type ReactNode } from "react";
import { FlatList, View } from "react-native";

import { Icon } from "./icon";
import { Text } from "./text";

export const HERO_HEIGHT = 360;

export type PhotoPagerProps = {
  /** Full image URLs, in display order. Empty shows the quiet camera mark. */
  uris: string[];
  /** For screen readers: "Photo 1 of 3, <label>". */
  label: string;
  /** Floating controls drawn over the photos. */
  children?: ReactNode;
};

export function PhotoPager({ uris, label, children }: PhotoPagerProps) {
  // Each page is exactly as wide as the hero itself (not the window), so a photo always
  // fills its frame and never spills sideways on web or in a narrower container.
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);

  return (
    <View
      className="h-90 w-full overflow-hidden bg-surface-raised"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {width === 0 ? null : uris.length === 0 ? (
        // No photo at all: designed here, the same camera mark as the cards.
        <View className="absolute inset-0 items-center justify-center">
          <Icon name="camera" color="fgSecondary" />
        </View>
      ) : (
        <FlatList
          data={uris}
          keyExtractor={(uri, i) => `${i}:${uri}`}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          style={{ width, height: HERO_HEIGHT }}
          getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
          onScroll={(e) => {
            const next = Math.round(e.nativeEvent.contentOffset.x / width);
            if (next !== index) setIndex(next);
          }}
          renderItem={({ item, index: i }) => (
            <Image
              source={{ uri: item }}
              contentFit="cover"
              style={{ width, height: HERO_HEIGHT }}
              accessibilityLabel={`Photo ${i + 1} of ${uris.length}, ${label}`}
              accessibilityIgnoresInvertColors
            />
          )}
        />
      )}
      {uris.length > 1 && (
        // Page dots (designed here): one per photo, so it's clear the photo swipes. bottom-12
        // centres them on the counter pill and clears the sheet's 24px overlap. Decorative:
        // the counter and each photo's label already announce the position.
        <View
          aria-hidden
          pointerEvents="none"
          className="absolute bottom-12 left-0 right-0 flex-row justify-center gap-1.5"
        >
          {uris.map((uri, i) => (
            <View
              key={`${i}:${uri}`}
              className={`size-1.5 rounded-full ${i === index ? "bg-accent" : "bg-fg opacity-60"}`}
            />
          ))}
        </View>
      )}
      {uris.length > 1 && (
        <View
          pointerEvents="none"
          className="absolute bottom-10 right-5 rounded-full bg-surface px-2.75 py-1.25"
        >
          <Text variant="label-pager" tone="accent">
            {index + 1} / {uris.length}
          </Text>
        </View>
      )}
      {children}
    </View>
  );
}

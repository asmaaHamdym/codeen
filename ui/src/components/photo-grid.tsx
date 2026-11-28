import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import type { Photo } from "@/lib/api";
import { compressPhoto } from "@/lib/compress-photo";
import { colors } from "@/theme/colors";

import { Icon } from "./icon";

export const MAX_PHOTOS = 4;

export type PhotoGridProps = {
  photos: readonly Photo[];
  onChange: (photos: Photo[]) => void;
  /** Error state: every empty slot gets the alert border. The message goes on the `Field`. */
  invalid?: boolean;
};

/**
 * Post ad photo picker (Figma "Photo grid" 137:7342): 2 rows of 2 slots, 84 tall, gap 10.
 * Empty slot: dashed #414047 border on #1C1C1F with the camera glyph. Photos fill slots in
 * order, the first is the cover. Filled slot and remove button are designed here.
 */
export function PhotoGrid({
  photos,
  onChange,
  invalid = false,
}: PhotoGridProps) {
  // True while picked photos are being shrunk; the add slots wait so nothing is picked twice.
  const [processing, setProcessing] = useState(false);

  const pick = async () => {
    if (processing) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      // Full quality here: compressPhoto does the only JPEG encode.
      quality: 1,
      allowsMultipleSelection: true,
      selectionLimit: MAX_PHOTOS - photos.length,
    });
    if (result.canceled) return;
    setProcessing(true);
    try {
      const picked = await Promise.all(
        result.assets.map((a) =>
          compressPhoto({ uri: a.uri, mimeType: a.mimeType, file: a.file }, "listing"),
        ),
      );
      onChange([...photos, ...picked].slice(0, MAX_PHOTOS));
    } finally {
      setProcessing(false);
    }
  };

  const remove = (index: number) =>
    onChange(photos.filter((_, i) => i !== index));

  const slot = (index: number) => {
    const photo = photos[index];
    if (photo) {
      return (
        <View
          key={index}
          className="h-21 flex-1 overflow-hidden rounded-lg bg-surface-field"
        >
          <Image
            source={{ uri: photo.uri }}
            contentFit="cover"
            style={{ width: "100%", height: "100%" }}
            accessibilityLabel={
              index === 0 ? "Photo 1, cover" : `Photo ${index + 1}`
            }
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Remove photo ${index + 1}`}
            onPress={() => remove(index)}
            hitSlop={8}
            className="absolute right-2 top-2 size-7 items-center justify-center rounded-full bg-surface active:opacity-70"
          >
            <Icon name="close" />
          </Pressable>
        </View>
      );
    }
    // Designed here: the first empty slot shows a spinner while photos are prepared.
    const busy = processing && index === photos.length;
    return (
      <Pressable
        key={index}
        accessibilityRole="button"
        accessibilityLabel={busy ? "Preparing photos" : `Add photo ${index + 1}`}
        accessibilityState={{ disabled: processing, busy }}
        disabled={processing}
        onPress={pick}
        className={`h-21 flex-1 items-center justify-center rounded-lg border-2 border-dashed bg-surface-field active:opacity-70 ${
          invalid ? "border-alert" : "border-border-muted"
        }`}
      >
        {busy ? (
          <ActivityIndicator color={colors.accent} />
        ) : (
          <Icon name="camera" color="fgSecondary" />
        )}
      </Pressable>
    );
  };

  return (
    <View className="gap-2.5">
      <View className="flex-row gap-2.5">
        {slot(0)}
        {slot(1)}
      </View>
      <View className="flex-row gap-2.5">
        {slot(2)}
        {slot(3)}
      </View>
    </View>
  );
}

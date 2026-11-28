/**
 * Camera or library picker for a single photo (prompts/16-profile-photo.md): square crop,
 * full quality from the picker, then one compressPhoto encode.
 */
import * as ImagePicker from "expo-image-picker";

import type { Photo } from "./api";
import { compressPhoto, type PhotoPreset } from "./compress-photo";

export type PhotoSource = "camera" | "library";

export type PickResult = { photo: Photo } | { canceled: true } | { denied: true };

export async function pickPhoto(source: PhotoSource, preset: PhotoPreset): Promise<PickResult> {
  const options: ImagePicker.ImagePickerOptions = {
    mediaTypes: ["images"],
    quality: 1,
    // Android and iOS only (iOS always crops square); on web the circle crops with cover.
    allowsEditing: true,
    aspect: [1, 1],
  };
  let result: ImagePicker.ImagePickerResult;
  if (source === "camera") {
    // Does nothing on web, where the browser asks for itself.
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { denied: true };
    result = await ImagePicker.launchCameraAsync(options);
  } else {
    result = await ImagePicker.launchImageLibraryAsync(options);
  }
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { canceled: true };
  return {
    photo: await compressPhoto({ uri: asset.uri, mimeType: asset.mimeType, file: asset.file }, preset),
  };
}

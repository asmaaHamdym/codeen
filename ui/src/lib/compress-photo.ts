/**
 * Shrinks a picked or captured photo before upload (prompts/12-photo-compression.md).
 * The longest edge is scaled down to the preset's limit (never up, aspect kept) and the
 * result is saved once as JPEG, so uploads are small and fast on mobile data.
 */
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

import type { Photo } from "./api";

const PRESETS = {
  /** Listing photos: sharp on a phone screen, about 200–400 KB. */
  listing: { maxEdge: 1600, compress: 0.7 },
  /** ID document and selfie: larger and less compressed so the reviewer can read the text. */
  id: { maxEdge: 2000, compress: 0.8 },
  /** Profile photo: shown at 84 px, or across a seeker ad's hero at most. */
  avatar: { maxEdge: 800, compress: 0.75 },
} as const;

export type PhotoPreset = keyof typeof PRESETS;

/**
 * Returns a resized JPEG copy of `photo`. If anything fails, the original is returned, so a
 * user is never blocked from uploading (the server still caps file size).
 */
export async function compressPhoto(photo: Photo, preset: PhotoPreset): Promise<Photo> {
  const { maxEdge, compress } = PRESETS[preset];
  let context: ReturnType<typeof ImageManipulator.manipulate> | undefined;
  try {
    // Bounding both sides limits the longest edge; large photos are downsampled while decoding.
    context = ImageManipulator.manipulate(photo.uri, { maxWidth: maxEdge, maxHeight: maxEdge });
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({ compress, format: SaveFormat.JPEG });
      // No `file`: the upload is built from the new URI (see photoPart in api.ts).
      return { uri: result.uri, mimeType: "image/jpeg" };
    } finally {
      image.release();
    }
  } catch (error) {
    if (__DEV__) console.warn("[photos] compression failed, uploading the original:", error);
    return photo;
  } finally {
    context?.release();
  }
}

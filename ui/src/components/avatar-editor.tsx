import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import type { Photo } from "@/lib/api";
import { pickPhoto, type PhotoSource } from "@/lib/pick-photo";
import { colors } from "@/theme/colors";

import { Avatar } from "./avatar";
import { Icon } from "./icon";
import { PhotoSourceSheet } from "./photo-source-sheet";

export type AvatarEditorProps = {
  name: string;
  uri?: string | null;
  /** Spinner over the photo while it saves; presses are ignored. */
  busy?: boolean;
  /** Offer "Remove photo". Defaults to whether there is a photo. */
  canRemove?: boolean;
  onChange: (photo: Photo) => void;
  onRemove: () => void;
  /** Camera permission was refused (the library still works). */
  onDenied: () => void;
  /** Layout only. */
  className?: string;
};

/**
 * Tap-to-change avatar (designed here, prompts/16): the 84px `Avatar` with a camera badge
 * bottom-right (the `PhotoGrid` remove-button pairing), opening `PhotoSourceSheet`.
 */
export function AvatarEditor({
  name,
  uri,
  busy = false,
  canRemove = !!uri,
  onChange,
  onRemove,
  onDenied,
  className,
}: AvatarEditorProps) {
  const [open, setOpen] = useState(false);
  const [picking, setPicking] = useState(false);
  const working = busy || picking;

  const pick = async (source: PhotoSource) => {
    setPicking(true);
    try {
      const result = await pickPhoto(source, "avatar");
      if ("photo" in result) onChange(result.photo);
      else if ("denied" in result) onDenied();
    } finally {
      setPicking(false);
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={uri ? "Change profile photo" : "Add profile photo"}
        accessibilityState={{ busy: working }}
        disabled={working}
        onPress={() => setOpen(true)}
        className={`size-21 active:opacity-80 ${className ?? ""}`}
      >
        <Avatar name={name} uri={uri} />
        {working && (
          <View className="absolute inset-0 items-center justify-center rounded-full bg-background/70">
            <ActivityIndicator color={colors.fg} />
          </View>
        )}
        <View className="absolute bottom-0 right-0 size-7 items-center justify-center rounded-full border border-avatar-border bg-surface">
          <Icon name="camera" size={14} />
        </View>
      </Pressable>
      <PhotoSourceSheet
        visible={open}
        canRemove={canRemove}
        onPick={pick}
        onRemove={onRemove}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

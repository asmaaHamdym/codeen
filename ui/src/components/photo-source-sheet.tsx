import { Modal, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { PhotoSource } from "@/lib/pick-photo";
import { webColumn } from "@/lib/web-column";

import { Icon, type IconName } from "./icon";
import { Text, type TextTone } from "./text";

export const PHOTO_HINT = "Any photo that feels like you. It doesn't have to show your face.";

export type PhotoSourceSheetProps = {
  visible: boolean;
  /** Shows "Remove photo" (only when there is a photo to remove). */
  canRemove: boolean;
  onPick: (source: PhotoSource) => void;
  onRemove: () => void;
  onClose: () => void;
};

/**
 * Profile photo sheet (designed here, prompts/16): the same bottom sheet as `Select`, with the
 * privacy hint, Take photo, Choose from library, Remove photo (alert, worded) and Cancel.
 */
export function PhotoSourceSheet({ visible, canRemove, onPick, onRemove, onClose }: PhotoSourceSheetProps) {
  const insets = useSafeAreaInsets();
  const choose = (action: () => void) => {
    onClose();
    action();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          className="absolute inset-0 bg-background/70"
        />
        <View
          className={`rounded-t-lg border border-border bg-surface pt-4 ${webColumn}`}
          style={{ paddingBottom: insets.bottom + 8 }}
        >
          <View className="gap-1 px-5 pb-2">
            <Text variant="heading-section" accessibilityRole="header">
              Profile photo
            </Text>
            <Text variant="body-secondary" tone="tertiary">
              {PHOTO_HINT}
            </Text>
          </View>
          <Row icon="camera" label="Take photo" onPress={() => choose(() => onPick("camera"))} />
          <Row icon="plus" label="Choose from library" onPress={() => choose(() => onPick("library"))} />
          {canRemove && (
            <Row icon="close" label="Remove photo" tone="alert" onPress={() => choose(onRemove)} />
          )}
          <Row label="Cancel" tone="secondary" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

function Row({
  icon,
  label,
  tone = "fg",
  onPress,
}: {
  icon?: IconName;
  label: string;
  tone?: TextTone;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="min-h-12 flex-row items-center gap-3 px-5 active:bg-border-muted"
    >
      {icon && <Icon name={icon} size={18} color={tone === "alert" ? "alert" : "fg"} />}
      <Text variant="label" tone={tone} className="flex-1">
        {label}
      </Text>
    </Pressable>
  );
}

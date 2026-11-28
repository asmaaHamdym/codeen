/**
 * Camera step body for the verify flow (prompts/07): a live camera inside the designed frame
 * (Figma 1:1012 ID frame, 1:1032 face oval), the hint, the capture button and an
 * "Upload a photo instead" fallback. Permission, error and loading states are designed here
 * (AGENTS.md → Missing variations).
 */
import { CameraView, useCameraPermissions, type CameraType } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { useIsFocused } from "expo-router";
import { useRef, useState } from "react";
import { ActivityIndicator, Linking, Platform, Pressable, View } from "react-native";

import type { Photo } from "@/lib/api";
import { compressPhoto } from "@/lib/compress-photo";
import { colors } from "@/theme/colors";

import { Button } from "./button";
import { Text } from "./text";

export type CaptureBoxProps = {
  /** "id" draws the dashed document frame + scan line; "face" draws the oval. */
  overlay: "id" | "face";
  facing: CameraType;
  /** Box height from Figma: 230 for the ID, 236 for the selfie. */
  height: number;
  hint: string;
  /** Selfie hint is 13px (1:1036); ID hint is 16px (1:1009). */
  hintVariant: "body" | "body-secondary";
  captureLabel: string;
  /** "scan your ID" / "take a selfie", used in the permission copy. */
  purpose: string;
  onPhoto: (photo: Photo) => void;
};

// Full quality from the camera and picker: compressPhoto does the only JPEG encode.
const QUALITY = 1;

export function CaptureBox({
  overlay,
  facing,
  height,
  hint,
  hintVariant,
  captureLabel,
  purpose,
  onPhoto,
}: CaptureBoxProps) {
  const [permission, requestPermission] = useCameraPermissions();
  // Only one preview can run at a time, so the camera unmounts when this screen loses focus.
  const focused = useIsFocused();
  const camera = useRef<CameraView>(null);
  const [ready, setReady] = useState(false);
  const [mountError, setMountError] = useState(false);
  const [capturing, setCapturing] = useState(false);

  const granted = permission?.granted === true;
  const live = granted && focused && !mountError;

  const capture = async () => {
    if (!camera.current || capturing) return;
    setCapturing(true);
    try {
      const picture = await camera.current.takePictureAsync({ quality: QUALITY, shutterSound: false });
      const photo = { uri: picture.uri, mimeType: picture.format === "png" ? "image/png" : "image/jpeg" };
      // Kept inside `capturing` so the button stays in its loading state until it's ready.
      onPhoto(await compressPhoto(photo, "id"));
    } catch {
      setMountError(true);
    } finally {
      setCapturing(false);
    }
  };

  const upload = async () => {
    if (capturing) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      quality: QUALITY,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    setCapturing(true);
    try {
      onPhoto(await compressPhoto({ uri: asset.uri, mimeType: asset.mimeType, file: asset.file }, "id"));
    } finally {
      setCapturing(false);
    }
  };

  return (
    <View>
      <View
        className={`overflow-hidden rounded-lg bg-surface-inset ${overlay === "id" ? "mt-5" : "mt-3.5"}`}
        style={{ height }}
      >
        {live && (
          <CameraView
            ref={camera}
            facing={facing}
            style={{ position: "absolute", top: 0, right: 0, bottom: 0, left: 0 }}
            onCameraReady={() => setReady(true)}
            onMountError={() => setMountError(true)}
          />
        )}

        {live ? (
          overlay === "id" ? <IdFrame /> : <FaceOval />
        ) : (
          <View className="flex-1 items-center justify-center gap-3 px-6">
            {!permission ? (
              <ActivityIndicator color={colors.accent} accessibilityLabel="Starting camera" />
            ) : mountError ? (
              <Text variant="body-secondary" className="text-center">
                We couldn’t start the camera.
              </Text>
            ) : !granted && permission.canAskAgain ? (
              <>
                <Text variant="body-secondary" className="text-center">
                  Allow camera access to {purpose}.
                </Text>
                <Button title="Allow camera" variant="outline" size="sm" onPress={requestPermission} />
              </>
            ) : !granted ? (
              <>
                <Text variant="body-secondary" className="text-center">
                  {Platform.OS === "web"
                    ? "Allow camera access in your browser settings."
                    : "Camera access is off. You can turn it on in Settings."}
                </Text>
                {Platform.OS !== "web" && (
                  <Button
                    title="Open settings"
                    variant="outline"
                    size="sm"
                    onPress={() => Linking.openSettings()}
                  />
                )}
              </>
            ) : null}
          </View>
        )}
      </View>

      <Text
        variant={hintVariant}
        tone="secondary"
        className={`text-center ${overlay === "id" ? "mt-1.5 px-8.5" : "mt-5"}`}
      >
        {hint}
      </Text>

      <Button
        title={captureLabel}
        className="mt-5"
        disabled={!live || !ready}
        loading={capturing}
        onPress={capture}
      />
      <Pressable
        accessibilityRole="button"
        hitSlop={8}
        onPress={upload}
        className="mt-3 items-center self-center py-1 active:opacity-70"
      >
        <Text variant="link" tone="accent">
          Upload a photo instead
        </Text>
      </Pressable>
    </View>
  );
}

/** Dashed ID frame at the Figma insets (1:1013: 21% / 11%) with the scan line (1:1015). */
function IdFrame() {
  return (
    <View pointerEvents="none" className="absolute inset-0">
      {/* Percent insets are frame geometry from Figma, hence inline style. */}
      <View
        className="absolute items-center justify-center rounded-frame border-2 border-dashed border-accent"
        style={{ top: "21%", bottom: "21%", left: "11%", right: "11%" }}
      >
        <Text variant="body-secondary" tone="accent">
          Fit ID inside the frame
        </Text>
      </View>
      <View className="absolute h-0.5 bg-accent shadow-scan" style={{ top: "50%", left: "10%", right: "10%" }} />
    </View>
  );
}

/** Face oval (1:1033): 150 × 190, 2px accent border, 26 from the top of the box. */
function FaceOval() {
  return (
    <View pointerEvents="none" className="absolute inset-0 items-center pt-6.5">
      <View className="h-47.5 w-37.5 items-center justify-center rounded-full border-2 border-accent">
        <Text variant="body-secondary" tone="accent">
          Centre your face
        </Text>
      </View>
    </View>
  );
}

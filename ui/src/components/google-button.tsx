/**
 * "Continue with Google" for the Android app (prompts/17). The web build uses google-button.web.tsx.
 * @react-native-google-signin is native code, so it is hidden in Expo Go and on iOS
 * (iPhone users use the web link), and loaded lazily so Expo Go never imports it.
 */
import Constants, { ExecutionEnvironment } from "expo-constants";
import { Image } from "expo-image";
import { useState } from "react";
import { Platform } from "react-native";

import { Button } from "./button";

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const logo = require("@/assets/illustrations/google-g.svg");

export const isGoogleAvailable =
  Platform.OS === "android" &&
  Constants.executionEnvironment !== ExecutionEnvironment.StoreClient &&
  !!WEB_CLIENT_ID;

export type GoogleButtonProps = {
  /** Called with Google's ID token; may throw, which shows as an error via onError. */
  onIdToken: (idToken: string) => Promise<void>;
  onError: (err: unknown) => void;
  className?: string;
};

type GoogleModule = typeof import("@react-native-google-signin/google-signin");

async function signIn(): Promise<string | null> {
  // Lazy on purpose: a top-level import would crash Expo Go, which lacks the native module.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { GoogleSignin, isSuccessResponse } = require("@react-native-google-signin/google-signin") as GoogleModule;
  GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
  await GoogleSignin.hasPlayServices();
  // Always show the account picker, so a different account can be chosen next time.
  await GoogleSignin.signOut().catch(() => {});
  const res = await GoogleSignin.signIn();
  if (!isSuccessResponse(res)) return null; // cancelled
  return res.data.idToken ?? (await GoogleSignin.getTokens()).idToken;
}

export function GoogleButton({ onIdToken, onError, className }: GoogleButtonProps) {
  const [busy, setBusy] = useState(false);
  if (!isGoogleAvailable) return null;

  const press = async () => {
    setBusy(true);
    try {
      const token = await signIn();
      if (token) await onIdToken(token);
    } catch (err) {
      onError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      title="Continue with Google"
      variant="outline"
      loading={busy}
      onPress={press}
      icon={<Image source={logo} accessible={false} style={{ width: 18, height: 18 }} />}
      className={className}
    />
  );
}

/**
 * Shareable link to someone's public profile page, `/user/{id}` (prompts/14).
 * `EXPO_PUBLIC_WEB_URL` is the deployed web app (public, never a secret). Without it, the web
 * build uses its own origin; on a phone there is no link anyone else could open, so null.
 */
import { Platform } from "react-native";

const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL ?? "").replace(/\/+$/, "");

export function profileLink(userId: number): string | null {
  const base =
    WEB_URL || (Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : "");
  return base ? `${base}/user/${userId}` : null;
}

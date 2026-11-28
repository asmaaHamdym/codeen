/**
 * "Continue with Google" on the web build (prompts/17): Google Identity Services draws the
 * button (an iframe, styled only through its options) and hands back an ID token.
 * Docs: https://developers.google.com/identity/gsi/web/guides/display-button
 */
import { useEffect, useRef, useState, type ComponentRef } from "react";
import { View } from "react-native";

import type { GoogleButtonProps } from "./google-button";

export type { GoogleButtonProps };

const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
/** GIS caps the button width at 400px. */
const MAX_WIDTH = 400;

export const isGoogleAvailable = !!WEB_CLIENT_ID;

type Gis = {
  accounts: {
    id: {
      initialize: (config: { client_id: string; callback: (r: { credential: string }) => void }) => void;
      renderButton: (parent: HTMLElement, options: Record<string, string | number>) => void;
    };
  };
};

let scriptPromise: Promise<Gis> | null = null;

function loadGis(): Promise<Gis> {
  scriptPromise ??= new Promise<Gis>((resolve, reject) => {
    const done = () => {
      const gis = (window as unknown as { google?: Gis }).google;
      if (gis?.accounts?.id) resolve(gis);
      else reject(new Error("Google sign-in didn't load."));
    };
    const script = document.createElement("script");
    script.src = SCRIPT_SRC;
    script.async = true;
    script.onload = done;
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Google sign-in didn't load."));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export function GoogleButton({ onIdToken, onError, className }: GoogleButtonProps) {
  const host = useRef<ComponentRef<typeof View>>(null);
  const [width, setWidth] = useState(0);
  // GIS keeps the first callback, so route it through refs to the latest props (role can change).
  const handlers = useRef({ onIdToken, onError });
  useEffect(() => {
    handlers.current = { onIdToken, onError };
  });

  useEffect(() => {
    if (!isGoogleAvailable || !width) return;
    let cancelled = false;
    loadGis()
      .then((gis) => {
        const el = host.current as unknown as HTMLElement | null;
        if (cancelled || !el) return;
        gis.accounts.id.initialize({
          client_id: WEB_CLIENT_ID!,
          callback: ({ credential }) => {
            handlers.current.onIdToken(credential).catch((err) => handlers.current.onError(err));
          },
        });
        el.innerHTML = "";
        gis.accounts.id.renderButton(el, {
          type: "standard",
          theme: "filled_black",
          size: "large",
          shape: "pill",
          text: "continue_with",
          logo_alignment: "center",
          width: Math.min(Math.round(width), MAX_WIDTH),
        });
      })
      .catch((err) => handlers.current.onError(err));
    return () => {
      cancelled = true;
    };
  }, [width]);

  if (!isGoogleAvailable) return null;

  return (
    <View className={`w-full items-center ${className ?? ""}`} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View ref={host} className="min-h-11" accessibilityLabel="Continue with Google" />
    </View>
  );
}

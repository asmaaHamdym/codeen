import { useCallback, useSyncExternalStore } from "react";

import type { ToastTone } from "@/components/toast";

import * as api from "./api";

/**
 * Optimistic heart toggle for listing cards and the listing page. Keeps local overrides on
 * top of the API's `is_favorited`, so lists from useApi don't need to be copied into state;
 * a failed request flips the heart back. The overrides are shared by every screen, so a
 * heart tapped on the listing page shows on the card when you go back (prompts/13).
 */
let saved: Record<number, boolean> = {};
const listeners = new Set<() => void>();

function setSaved(id: number, value: boolean) {
  saved = { ...saved, [id]: value };
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => saved;

type Saveable = { id: number; is_favorited: boolean };

export type SaveNotify = (message: string, tone: ToastTone) => void;

export function useSaveToggle() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const withSaved = useCallback(
    <T extends Saveable>(ad: T): T =>
      ad.id in current ? { ...ad, is_favorited: current[ad.id] } : ad,
    [current],
  );

  /**
   * `notify` gets a toast message right away ("Saved" / "Removed from saved"), and again
   * if the request is refused and the heart is flipped back.
   */
  const toggle = useCallback((ad: Saveable, notify?: SaveNotify) => {
    const next = !ad.is_favorited;
    setSaved(ad.id, next);
    notify?.(next ? "Saved" : "Removed from saved", next ? "success" : "info");
    api
      .toggleFavorite(ad.id)
      .then((favorited) => setSaved(ad.id, favorited))
      .catch(() => {
        setSaved(ad.id, !next);
        notify?.(next ? "Couldn't save it. Try again." : "Couldn't remove it. Try again.", "error");
      });
  }, []);

  return { withSaved, toggle };
}

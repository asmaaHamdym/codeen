import { useCallback, useSyncExternalStore } from "react";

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

export function useSaveToggle() {
  const current = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const withSaved = useCallback(
    <T extends Saveable>(ad: T): T =>
      ad.id in current ? { ...ad, is_favorited: current[ad.id] } : ad,
    [current],
  );

  /** `onError` runs after a refused toggle has been flipped back (e.g. to show a toast). */
  const toggle = useCallback((ad: Saveable, onError?: () => void) => {
    const next = !ad.is_favorited;
    setSaved(ad.id, next);
    api
      .toggleFavorite(ad.id)
      .then((favorited) => setSaved(ad.id, favorited))
      .catch(() => {
        setSaved(ad.id, !next);
        onError?.();
      });
  }, []);

  return { withSaved, toggle };
}

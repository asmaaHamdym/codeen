/**
 * Search list filters (prompts/11-search.md): the Filters sheet edits a draft of this,
 * and the list sends it to GET /api/recommendations/.
 */
import type { AdType, RecommendationQuery } from "./api";

export type SearchKind = "rooms" | "flatmates";

export const adTypeFor: Record<SearchKind, AdType> = {
  rooms: "room_ad",
  flatmates: "looking_for_room",
};

/** "rooms" / "people", for "5 rooms in …" and "Show 5 rooms". */
export function resultNoun(kind: SearchKind, count: number): string {
  if (kind === "rooms") return count === 1 ? "room" : "rooms";
  return count === 1 ? "person" : "people";
}

export type SearchFilters = {
  /** null = All */
  city: string | null;
  habitTags: string[];
  /** Raw text from the Min / Max inputs, whole pounds. */
  budgetMin: string;
  budgetMax: string;
};

export const emptyFilters: SearchFilters = { city: null, habitTags: [], budgetMin: "", budgetMax: "" };

function pounds(text: string): number | undefined {
  const t = text.trim();
  if (!/^\d+$/.test(t)) return undefined;
  return Number(t);
}

/** Error for the Max field, or null. Non-digits are blocked by the input. */
export function budgetError(f: SearchFilters): string | null {
  const min = pounds(f.budgetMin);
  const max = pounds(f.budgetMax);
  if (min != null && max != null && max < min) return "Max must be at least Min.";
  return null;
}

/** Filter groups in use (city, lifestyle, budget): the number on the filter button. */
export function activeGroupCount(f: SearchFilters): number {
  return (
    (f.city ? 1 : 0) +
    (f.habitTags.length ? 1 : 0) +
    (pounds(f.budgetMin) != null || pounds(f.budgetMax) != null ? 1 : 0)
  );
}

export function toQuery(
  f: SearchFilters,
  base: { ad_type: AdType; country: string; postcode?: string },
): RecommendationQuery {
  return {
    ...base,
    city: f.city ?? undefined,
    habit_tags: f.habitTags,
    price_min: pounds(f.budgetMin),
    price_max: pounds(f.budgetMax),
  };
}

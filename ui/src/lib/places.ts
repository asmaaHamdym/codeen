/**
 * Location options for the Post ad form (prompts/10-post-ad.md). Location data, not
 * preferences, so it lives in the app. `value` is what the API stores: seed data uses
 * country "UK" and plain city names.
 */
export const COUNTRIES = [
  { value: "UK", label: "United Kingdom", leading: "🇬🇧" },
] as const;

export type Country = (typeof COUNTRIES)[number]["value"];

export const CITIES: Record<Country, readonly string[]> = {
  UK: [
    "London",
    "Birmingham",
    "Bradford",
    "Bristol",
    "Cardiff",
    "Edinburgh",
    "Glasgow",
    "Leeds",
    "Leicester",
    "Liverpool",
    "Manchester",
    "Sheffield",
  ],
};

/** UK postcode, full ("N1 9AB") or outward code ("SW10"); same rule as the API. */
export const POSTCODE_RE = /^[A-Z]{1,2}\d[A-Z\d]?( ?\d[A-Z]{2})?$/;

/** Upper-cases and collapses spaces, as the API stores it. */
export function normalisePostcode(raw: string): string {
  return raw.trim().toUpperCase().split(/\s+/).join(" ");
}

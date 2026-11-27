/**
 * Display copy for lifestyle chips: emoji + short label per option value.
 *
 * EXCEPTION to AGENTS.md "never copy preference lists into the app" (user's call, prompts/05):
 * this is display copy only, never used for logic, filtering or scoring. Options missing here
 * fall back to the schema label, so a new backend option still renders.
 *
 * The 8 entries marked "Figma" come from frame 4:1960; the rest were designed here in the
 * same style (one emoji per preference) and need designer sign-off.
 */
import type { PreferenceSchema } from "./api";

const chips: Record<string, Record<string, string>> = {
  prayer: {
    not_a_focus: "🕌 Not a focus",
    sometimes: "🕌 Prays sometimes",
    five_daily: "🕌 Five daily prayers", // Figma
    daily_congregation: "🕌 Daily + congregation",
  },
  kitchen: {
    no_preference: "🍽️ Any kitchen",
    halal_meat_only: "🍽️ Halal meat only", // Figma
    strict_halal_no_alcohol: "🍽️ Strict halal, no alcohol",
  },
  cleanliness: {
    relaxed: "🧼 Relaxed",
    fairly_tidy: "🧼 Fairly tidy", // Figma
    spotless: "🧼 Spotless",
  },
  sleep: {
    early_bird: "🌙 Early bird", // Figma
    flexible: "🌙 Flexible sleep",
    night_owl: "🌙 Night owl",
  },
  guests: {
    rarely: "👋 Rarely",
    occasionally: "👋 Occasionally", // Figma
    often: "👋 Often",
  },
  smoking: {
    never: "🚭 Never", // Figma
    outside_only: "🚬 Outside only",
    yes: "🚬 Smokes indoors",
  },
  pets: {
    no_pets: "🐈 No pets",
    fine_with_pets: "🐈 Fine with pets", // Figma
    have_pets: "🐈 Has pets",
  },
  noise: {
    quiet: "🔈 Quiet",
    moderate: "🔈 Moderate", // Figma
    lively: "🔊 Lively",
  },
};

/** Chip labels for the answered preferences, in schema order. */
export function lifestyleChips(
  preferences: PreferenceSchema[],
  answers: Record<string, unknown>,
): { key: string; label: string }[] {
  return preferences.flatMap((pref) => {
    const value = answers[pref.key];
    if (typeof value !== "string" || !value) return [];
    const label =
      chips[pref.key]?.[value] ?? pref.options.find((o) => o.value === value)?.label ?? value;
    return [{ key: pref.key, label }];
  });
}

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

/**
 * Question wording per preference key, for the questionnaire (prompts/08). Same display-copy
 * exception as the chips above. Prayer is from Figma 1:1633; the other 7 were written here in
 * the same voice and need designer sign-off. Keys missing here fall back to the schema label.
 */
const questions: Record<string, { emoji: string; question: string }> = {
  prayer: { emoji: "🕌", question: "How central is prayer to your day?" }, // Figma
  kitchen: { emoji: "🍽️", question: "How do you keep your kitchen?" },
  cleanliness: { emoji: "🧼", question: "How tidy do you keep your space?" },
  sleep: { emoji: "🌙", question: "What does your sleep schedule look like?" },
  guests: { emoji: "👋", question: "How often do you have guests over?" },
  smoking: { emoji: "🚭", question: "Do you smoke?" },
  pets: { emoji: "🐈", question: "How do you feel about pets?" },
  noise: { emoji: "🔈", question: "What kind of home atmosphere suits you?" },
};

/** Title for a questionnaire step: "🕌 How central is prayer to your day?" */
export function questionTitle(pref: PreferenceSchema): string {
  const q = questions[pref.key];
  return q ? `${q.emoji} ${q.question}` : pref.label;
}

// ---------- Post ad form (prompts/10-post-ad.md) ----------
// Same exception as above: display copy only, keyed by the values /api/schema/ returns.
// Unknown values fall back to `fallbackLabel`. "Figma" = copy from frames 137:7011 / 138:7853.

/** `amenities`: "Nice to haves" (seeker) / "Home features" (host). */
export const amenityLabels: Record<string, string> = {
  garden: "🌳 Garden", // Figma
  disabled_access: "♿ Disabled access", // Figma
  parking: "🅿️ Parking", // Figma
  bike_storage: "🚲 Bike storage", // Figma
  washing_machine: "🧺 Washing machine", // Figma
  fast_wifi: "📶 Fast WiFi", // Figma
  balcony: "🌇 Balcony", // Figma
  terrace: "🏠 Terrace", // Figma
  ensuite: "🛁 Ensuite", // Figma
  near_mosque: "🕌 Near mosque", // Figma
  furnished: "🪑 Furnished", // Figma
  near_station: "🚉 Near station", // designed here
  bills_included: "💡 Bills included", // designed here (prompts/13)
};

/** `house_rules` on room ads (Figma "House rules field" 137:7223). Figma copy, no emoji. */
export const houseRuleLabels: Record<string, string> = {
  no_smoking: "No smoking",
  no_alcohol: "No alcohol",
  shoes_off: "Shoes off",
  quiet_after_10pm: "Quiet after 10pm",
  guests_with_notice: "Guests with notice",
  no_pets: "No pets",
};

/** `habit_tags`: "My habits". All 9 from Figma. */
export const habitLabels: Record<string, string> = {
  prays_five_daily: "🕌 Prays 5 times daily",
  non_smoker: "🚭 Non-smoker",
  early_sleeper: "🌙 Early sleeper",
  halal_kitchen: "🍽️ Halal kitchen",
  fine_with_pets: "🐾 Fine with pets",
  no_pets: "🐾 No pets",
  quran_dhikr_at_home: "🤲 Quran and dhikr at home",
  no_drinker: "🚫 No drinker",
  very_tidy: "🧼 Very tidy",
};

/**
 * `habit_tags` as Search filter chips (Filters sheet 136:5905): no emoji. The first four are
 * Figma's copy and order; the rest reuse the "My habits" wording (designed here).
 */
export const habitFilterLabels: Record<string, string> = {
  halal_kitchen: "Halal kitchen", // Figma
  non_smoker: "No smoking", // Figma
  prays_five_daily: "Prayer friendly", // Figma ("Prayer Friendly")
  fine_with_pets: "Pets welcome", // Figma
  early_sleeper: "Early sleeper",
  no_pets: "No pets",
  quran_dhikr_at_home: "Quran and dhikr at home",
  no_drinker: "No drinker",
  very_tidy: "Very tidy",
};

/** `room_types`: Figma says "One room" for a single room; "Ensuite room" is designed here. */
export const roomTypeLabels: Record<string, string> = {
  single_room: "One room",
  double_room: "Double room",
  studio: "Studio",
  ensuite_room: "Ensuite room",
};

/** Sorts schema values into the order of a label map (the Figma order); unknown values go last. */
export function inLabelOrder(values: readonly string[], labels: Record<string, string>): string[] {
  const order = Object.keys(labels);
  const rank = (v: string) => (order.includes(v) ? order.indexOf(v) : order.length);
  return [...values].sort((a, b) => rank(a) - rank(b));
}

/** Turns a stored value like `bike_storage` into "Bike storage" when no label is known. */
export function fallbackLabel(value: string): string {
  const text = value.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** "🕌 Prayer routine": the schema label with the question's emoji ("Why you match" rows, prompts/13). */
export function preferenceTitle(pref: PreferenceSchema): string {
  const q = questions[pref.key];
  return q ? `${q.emoji} ${pref.label}` : pref.label;
}

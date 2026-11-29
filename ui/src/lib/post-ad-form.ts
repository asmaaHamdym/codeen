/**
 * Post ad form state, validation and the request body (prompts/10-post-ad.md).
 * Pure functions, no React, so the screen stays about layout.
 */
import type { AdInput, AdType, Photo, User, UserPatch } from "./api";
import { CITIES, normalisePostcode, POSTCODE_RE, type Country } from "./places";

export type PostAdForm = {
  photos: Photo[];
  title: string;
  description: string;
  country: Country;
  city: string;
  /** Room ad postcode (`area`). */
  postcode: string;
  /** Seeker postcodes (`preferred_areas`), already normalised. */
  areas: string[];
  roomType: string | null;
  amenities: string[];
  /** Digits only. */
  price: string;
  day: string | null;
  month: string | null;
  year: string | null;
  age: string | null;
  occupation: string | null;
  languages: string[];
  habits: string[];
  /** Room ads only. */
  houseRules: string[];
  /** Seekers' ads only, digits only. */
  minStay: string;
  maxStay: string;
};

/** Error keys match the form fields; the screen scrolls to the first one. */
export type FieldKey =
  | "photos"
  | "title"
  | "price"
  | "postcode"
  | "areas"
  | "country"
  | "city"
  | "roomType"
  | "amenities"
  | "date"
  | "houseRules"
  | "minStay"
  | "maxStay"
  | "description"
  | "age"
  | "occupation"
  | "languages"
  | "habits";
export type FormErrors = Partial<Record<FieldKey, string>>;

export const MAX_AREAS = 20;
export const MAX_LANGUAGES = 10;
const MAX_PRICE = 99_999;
/** Matches the backend (ads/serializers.py MAX_STAY_MONTHS). */
export const MAX_STAY_MONTHS = 36;

/** The "about you" fields that come from the user's profile (prompts/18). */
export type ProfileAnswers = Pick<User, "age" | "occupation" | "languages" | "habit_tags">;
export const PROFILE_FIELDS = ["age", "occupation", "languages", "habits"] as const;
export type ProfileField = (typeof PROFILE_FIELDS)[number];

/** The form starts from the profile's age, occupation, languages and habits. */
export function initialForm(profile?: ProfileAnswers | null): PostAdForm {
  return {
    photos: [],
    title: "",
    description: "",
    country: "UK",
    city: CITIES.UK[0],
    postcode: "",
    areas: [],
    roomType: null,
    amenities: [],
    price: "",
    day: null,
    month: null,
    year: null,
    age: profile?.age ? String(profile.age) : null,
    occupation: profile?.occupation || null,
    languages: profile?.languages ?? [],
    habits: profile?.habit_tags ?? [],
    houseRules: [],
    minStay: "",
    maxStay: "",
  };
}

// ---------- Options ----------

export const DAY_OPTIONS = Array.from({ length: 31 }, (_, i) => {
  const v = String(i + 1);
  return { value: v, label: v };
});

export const MONTH_OPTIONS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
].map((label, i) => ({ value: String(i + 1), label }));

export function yearOptions(now = new Date()) {
  const y = now.getFullYear();
  return [y, y + 1].map((v) => ({ value: String(v), label: String(v) }));
}

/** 18–99, the server's range for users and ads. */
export const AGE_OPTIONS = Array.from({ length: 99 - 18 + 1 }, (_, i) => {
  const v = String(18 + i);
  return { value: v, label: v };
});

// ---------- Helpers ----------

/** Adds `value` to the list, or removes it if it's there. */
export function toggle(list: readonly string[], value: string): string[] {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value];
}

/** Normalises and checks a postcode typed into "Preferred areas". */
export function parsePostcode(
  raw: string,
): { code: string } | { error: string } {
  const code = normalisePostcode(raw);
  if (!code) return { error: "Type a postcode first." };
  if (!POSTCODE_RE.test(code))
    return { error: "Enter a UK postcode, like SW10 or N1 9AB." };
  return { code };
}

function pad(n: string) {
  return n.padStart(2, "0");
}

/** "YYYY-MM-DD", null when nothing is picked, or an error message. */
function parseDate(
  form: PostAdForm,
  today = new Date(),
): string | null | { error: string } {
  const { day, month, year } = form;
  if (!day && !month && !year) return null;
  if (!day || !month || !year) return { error: "Pick a day, month and year." };
  const date = new Date(Number(year), Number(month) - 1, Number(day));
  if (date.getMonth() !== Number(month) - 1)
    return { error: "That date doesn't exist." };
  const startOfToday = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate(),
  );
  if (date < startOfToday) return { error: "Pick today or a later date." };
  return `${year}-${pad(month)}-${pad(day)}`;
}

// ---------- Validation ----------

export function validate(type: AdType, form: PostAdForm): FormErrors {
  const errors: FormErrors = {};
  const room = type === "room_ad";

  if (room && form.photos.length === 0)
    errors.photos = "Add at least one photo of the room.";
  if (!form.title.trim()) errors.title = "Give your ad a title.";
  else if (form.title.trim().length > 200)
    errors.title = "Keep the title under 200 characters.";

  const price = Number(form.price);
  if (!form.price)
    errors.price = room
      ? "Enter the monthly rent."
      : "Enter your monthly budget.";
  else if (price < 1 || price > MAX_PRICE)
    errors.price = "Enter an amount between £1 and £99,999.";

  if (room) {
    const code = normalisePostcode(form.postcode);
    if (!code) errors.postcode = "Enter the postcode.";
    else if (!POSTCODE_RE.test(code))
      errors.postcode = "Enter a UK postcode, like SW10 or N1 9AB.";
  }

  if (!form.city) errors.city = "Pick a city.";

  const date = parseDate(form);
  if (date && typeof date === "object") errors.date = date.error;

  if (!room) {
    const stayError = (v: string) =>
      v && (Number(v) < 1 || Number(v) > MAX_STAY_MONTHS)
        ? `Enter 1 to ${MAX_STAY_MONTHS} months.`
        : undefined;
    const min = stayError(form.minStay);
    const max = stayError(form.maxStay);
    if (min) errors.minStay = min;
    if (max) errors.maxStay = max;
    if (!min && !max && form.minStay && form.maxStay && Number(form.maxStay) < Number(form.minStay))
      errors.maxStay = "Can't be shorter than the minimum.";
  }

  return errors;
}

/** Field order on screen, for scrolling to the first error. */
export function fieldOrder(type: AdType): FieldKey[] {
  return type === "room_ad"
    ? [
        "photos",
        "title",
        "price",
        "postcode",
        "country",
        "city",
        "roomType",
        "date",
        "amenities",
        "houseRules",
        "description",
        "age",
        "occupation",
        "languages",
        "habits",
      ]
    : [
        "title",
        "description",
        "country",
        "city",
        "areas",
        "roomType",
        "amenities",
        "price",
        "date",
        "minStay",
        "maxStay",
        "age",
        "occupation",
        "languages",
        "habits",
      ];
}

/** API field → form field, for server validation errors. */
export const SERVER_FIELDS: Record<string, FieldKey> = {
  title: "title",
  description: "description",
  price_per_month: "price",
  area: "postcode",
  preferred_areas: "areas",
  country: "country",
  city: "city",
  room_type: "roomType",
  amenities: "amenities",
  available_from: "date",
  age: "age",
  occupation: "occupation",
  languages: "languages",
  habit_tags: "habits",
  house_rules: "houseRules",
  min_stay_months: "minStay",
  max_stay_months: "maxStay",
};

/** The request body. Call after `validate` returned no errors. */
export function toInput(type: AdType, form: PostAdForm): AdInput {
  const date = parseDate(form);
  const room = type === "room_ad";
  return {
    ad_type: type,
    title: form.title.trim(),
    description: form.description.trim(),
    room_type: form.roomType ?? "",
    amenities: form.amenities,
    habit_tags: form.habits,
    price_per_month: String(Number(form.price)),
    country: form.country,
    city: form.city,
    area: room ? normalisePostcode(form.postcode) : "",
    preferred_areas: room ? [] : form.areas,
    available_from: typeof date === "string" ? date : null,
    age: form.age ? Number(form.age) : null,
    occupation: form.occupation ?? "",
    languages: form.languages,
    house_rules: room ? form.houseRules : [],
    min_stay_months: !room && form.minStay ? Number(form.minStay) : null,
    max_stay_months: !room && form.maxStay ? Number(form.maxStay) : null,
  };
}

// ---------- Profile answers (prompts/18) ----------

/** Which "about you" fields the profile already answers. */
export function profileFilled(profile?: ProfileAnswers | null): Set<ProfileField> {
  const filled = new Set<ProfileField>();
  if (!profile) return filled;
  if (profile.age) filled.add("age");
  if (profile.occupation) filled.add("occupation");
  if (profile.languages.length > 0) filled.add("languages");
  if (profile.habit_tags.length > 0) filled.add("habits");
  return filled;
}

const sameList = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((v) => b.includes(v));

/** The profile fields this form changes, for PATCH /api/auth/me/; null when nothing differs. */
export function profilePatch(form: PostAdForm, profile: ProfileAnswers): UserPatch | null {
  const patch: UserPatch = {};
  const age = form.age ? Number(form.age) : null;
  if (age !== profile.age) patch.age = age;
  if ((form.occupation ?? "") !== profile.occupation) patch.occupation = form.occupation ?? "";
  if (!sameList(form.languages, profile.languages)) patch.languages = form.languages;
  if (!sameList(form.habits, profile.habit_tags)) patch.habit_tags = form.habits;
  return Object.keys(patch).length > 0 ? patch : null;
}

/**
 * The one typed API client: base URL, auth header, token storage and refresh.
 * Screens never call fetch directly. Types follow backend/accounts/serializers.py.
 */
import { File } from "expo-file-system";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");
const TIMEOUT_MS = 15_000;

// ---------- Types (backend serializers) ----------

export type Role = "seeker" | "host";
export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";

/** UserSerializer: the signed-in user's own profile. */
export type User = {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  display_name: string;
  phone_number: string;
  date_of_birth: string | null;
  avatar: string | null;
  role: Role;
  country: string;
  city: string;
  /** From onboarding; same values as the ad fields of the same name. */
  age: number | null;
  occupation: string;
  languages: string[];
  habit_tags: string[];
  /** Null until onboarding is finished or skipped; the app shows onboarding while it's null. */
  onboarded_at: string | null;
  verification_status: VerificationStatus;
  is_verified: boolean;
  verified_at: string | null;
  email_notifications: boolean;
  push_notifications: boolean;
  created_at: string;
  updated_at: string;
};

export type RegisterInput = {
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  password: string;
};

type TokenPair = { access: string; refresh: string };
type LoginResponse = TokenPair & { user: User };

// ---------- Errors ----------

/** DRF errors: `{ field: ["msg"] }`, `{ detail: "msg" }`, `{ non_field_errors: [...] }` or `["msg"]`. */
export class ApiError extends Error {
  constructor(
    readonly kind: "network" | "http",
    readonly status: number,
    /** First message per field (DRF field errors). */
    readonly fieldErrors: Record<string, string> = {},
    /** `detail` or `non_field_errors`, when the error isn't about one field. */
    readonly detail?: string,
  ) {
    super(detail ?? `API error (${kind} ${status})`);
  }
}

function firstMessage(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];
  return undefined;
}

function parseError(status: number, body: unknown): ApiError {
  const fieldErrors: Record<string, string> = {};
  let detail: string | undefined;
  // A ValidationError raised outside a field (e.g. in serializer.create) arrives as a bare list.
  if (Array.isArray(body)) detail = firstMessage(body);
  else if (body && typeof body === "object") {
    for (const [key, value] of Object.entries(body)) {
      const msg = firstMessage(value);
      if (!msg) continue;
      if (key === "detail" || key === "non_field_errors") detail = msg;
      else fieldErrors[key] = msg;
    }
  }
  return new ApiError("http", status, fieldErrors, detail);
}

// ---------- Token storage ----------
// Secure Store on iOS/Android. It doesn't exist on web, so web keeps the access token in
// memory and the refresh token in sessionStorage: a reload keeps the session, closing the
// tab ends it (prompts/13). After a reload the first request 401s and refreshes as usual.

const ACCESS_KEY = "codeen.access";
const REFRESH_KEY = "codeen.refresh";
const isWeb = Platform.OS === "web";
const memory = new Map<string, string>();

/** sessionStorage can be missing or throw (private mode, blocked storage); memory still works. */
const tabStorage = {
  get(key: string): string | null {
    try {
      return globalThis.sessionStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      globalThis.sessionStorage?.setItem(key, value);
    } catch {}
  },
  remove(key: string) {
    try {
      globalThis.sessionStorage?.removeItem(key);
    } catch {}
  },
};

async function readToken(key: string): Promise<string | null> {
  if (isWeb) {
    return memory.get(key) ?? (key === REFRESH_KEY ? tabStorage.get(key) : null);
  }
  return SecureStore.getItemAsync(key);
}

async function saveTokens({ access, refresh }: TokenPair): Promise<void> {
  if (isWeb) {
    memory.set(ACCESS_KEY, access);
    memory.set(REFRESH_KEY, refresh);
    tabStorage.set(REFRESH_KEY, refresh);
    return;
  }
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_KEY, access),
    SecureStore.setItemAsync(REFRESH_KEY, refresh),
  ]);
}

export async function clearTokens(): Promise<void> {
  if (isWeb) {
    memory.clear();
    tabStorage.remove(REFRESH_KEY);
    return;
  }
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_KEY),
    SecureStore.deleteItemAsync(REFRESH_KEY),
  ]);
}

export async function hasSession(): Promise<boolean> {
  return (await readToken(REFRESH_KEY)) != null;
}

// ---------- Requests ----------

/** Called when refresh fails, so the session layer can sign the user out. */
let onSessionExpired: (() => void) | null = null;
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler;
}

type RequestOptions = { method?: string; body?: unknown; auth?: boolean; timeoutMs?: number };

async function send(
  path: string,
  { method = "GET", body, auth = true, timeoutMs = TIMEOUT_MS }: RequestOptions,
) {
  if (!BASE_URL) {
    console.warn("EXPO_PUBLIC_API_URL is not set. Copy ui/.env.example to ui/.env.");
  }
  const headers: Record<string, string> = { Accept: "application/json" };
  // FormData sets its own multipart Content-Type (with the boundary); JSON bodies need ours.
  const isForm = body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";
  if (auth) {
    const access = await readToken(ACCESS_KEY);
    if (access) headers.Authorization = `Bearer ${access}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (err) {
    // Offline, DNS failure, server down, or timeout. fetch also rejects for a body it can't
    // encode, so log the real cause in development instead of hiding it behind "network".
    if (__DEV__) console.warn(`[api] ${method} ${path} failed before a response:`, err);
    throw new ApiError("network", 0);
  } finally {
    clearTimeout(timer);
  }
}

async function parseBody(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** One refresh at a time: concurrent 401s wait for the same request. */
let refreshing: Promise<boolean> | null = null;

async function refreshTokens(): Promise<boolean> {
  refreshing ??= (async () => {
    const refresh = await readToken(REFRESH_KEY);
    if (!refresh) return false;
    const res = await send("/auth/refresh/", {
      method: "POST",
      body: { refresh },
      auth: false,
    });
    if (!res.ok) return false;
    // ROTATE_REFRESH_TOKENS is on, so the response carries a new refresh token.
    const data = (await parseBody(res)) as Partial<TokenPair> | null;
    if (!data?.access) return false;
    await saveTokens({ access: data.access, refresh: data.refresh ?? refresh });
    return true;
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  let res = await send(path, options);

  // Refresh once on a 401, then retry; if that fails the session is over.
  if (res.status === 401 && options.auth !== false) {
    if (await refreshTokens()) {
      res = await send(path, options);
    } else {
      await clearTokens();
      onSessionExpired?.();
    }
  }

  const body = await parseBody(res);
  if (!res.ok) throw parseError(res.status, body);
  return body as T;
}

// ---------- Auth endpoints ----------

export async function login(email: string, password: string): Promise<User> {
  const data = await request<LoginResponse>("/auth/login/", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
  await saveTokens(data);
  return data.user;
}

/** Register returns the user but no tokens, so this logs in right after. */
export async function register(input: RegisterInput): Promise<User> {
  await request<unknown>("/auth/register/", {
    method: "POST",
    // The design has no confirm field; the serializer requires one.
    body: { ...input, password_confirm: input.password },
    auth: false,
  });
  return login(input.email, input.password);
}

/**
 * Sign in (or, with `role`, sign up) with a Google ID token (prompts/17).
 * An unknown Google account without `role` throws a 404 ApiError with `fieldErrors.code === "no_account"`.
 */
export async function googleLogin(idToken: string, role?: Role): Promise<User> {
  const data = await request<LoginResponse>("/auth/google/", {
    method: "POST",
    body: role ? { id_token: idToken, role } : { id_token: idToken },
    auth: false,
  });
  await saveTokens(data);
  return data.user;
}

export function isNoAccountError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404 && err.fieldErrors.code === "no_account";
}

export function getMe(): Promise<User> {
  return request<User>("/auth/me/");
}

/** Writable fields of PATCH /api/auth/me/ (UserProfileUpdateSerializer). */
export type UserPatch = Partial<
  Pick<User, "phone_number" | "country" | "city" | "age" | "occupation" | "languages" | "habit_tags">
> & {
  /** true marks onboarding as done (the server sets `onboarded_at`). */
  onboarded?: boolean;
  /** null removes the profile photo (uploads go through uploadAvatar). */
  avatar?: null;
};

/** PATCH /api/auth/me/ (UserProfileUpdateSerializer). Returns the updated user. */
export function updateMe(patch: UserPatch): Promise<User> {
  return request<User>("/auth/me/", { method: "PATCH", body: patch });
}

/** PATCH /api/auth/me/ with a multipart `avatar`: sets the profile photo (max 10 MB). */
export async function uploadAvatar(photo: Photo): Promise<User> {
  const form = new FormData();
  await photoPart(form, "avatar", photo);
  return request<User>("/auth/me/", { method: "PATCH", body: form, timeoutMs: 60_000 });
}

/** Blacklists the refresh token. Local tokens are cleared even if the call fails. */
export async function logout(): Promise<void> {
  const refresh = await readToken(REFRESH_KEY);
  try {
    if (refresh) await request("/auth/logout/", { method: "POST", body: { refresh } });
  } catch {
    // Already invalid or offline: signing out locally is enough.
  } finally {
    await clearTokens();
  }
}

// ---------- Schema, lifestyle, ads ----------

/** GET /api/schema/ preference entry (core/preferences.py). */
export type PreferenceOption = { value: string; label: string; order: number };
export type PreferenceSchema = {
  key: string;
  weight: number;
  label: string;
  description: string;
  options: PreferenceOption[];
  ordered: boolean;
  dealbreaker_allowed: boolean;
};
export type Choice = { value: string; label: string };
export type Schema = {
  preferences: PreferenceSchema[];
  verification_document_types: Choice[];
  room_types: Choice[];
  amenities: string[];
  occupations: Choice[];
  habit_tags: string[];
  /** Room ads' house rules (prompts/13). */
  house_rules: string[];
  languages: Choice[];
};

/** LifestyleProfileSerializer. Answers are option values, null when skipped. */
export type LifestyleProfile = {
  id: number;
  prayer: string | null;
  kitchen: string | null;
  cleanliness: string | null;
  sleep: string | null;
  guests: string | null;
  smoking: string | null;
  pets: string | null;
  noise: string | null;
  completion_percentage: number;
  completed_at: string | null;
} & Record<string, unknown>;

/** The fields of AdSerializer this app reads. */
export type Ad = {
  id: number;
  title: string;
  ad_type: "room_ad" | "looking_for_room";
  price_per_month: string;
  currency: string;
  city: string;
  area: string;
  is_active: boolean;
};

export function getSchema(): Promise<Schema> {
  return request<Schema>("/schema/", { auth: false });
}

/** GET /api/profile/lifestyle/: the user's own answers (all null before the questionnaire). */
export function getLifestyle(): Promise<LifestyleProfile> {
  return request<LifestyleProfile>("/profile/lifestyle/");
}

/** PATCH /api/profile/lifestyle/: partial update, e.g. { prayer: "five_daily", prayer_dealbreaker: true }. */
export function updateLifestyle(patch: Record<string, string | boolean | null>): Promise<unknown> {
  return request("/profile/lifestyle/", { method: "PATCH", body: patch });
}

export type AdType = Ad["ad_type"];

/** POST /api/ads/ body (AdCreateUpdateSerializer). Optional fields may be left out. */
export type AdInput = {
  ad_type: AdType;
  title: string;
  description?: string;
  room_type?: string;
  amenities?: string[];
  habit_tags?: string[];
  /** Whole pounds as a string, e.g. "650". */
  price_per_month: string;
  country: string;
  city: string;
  /** A room ad's postcode. */
  area?: string;
  /** A seeker's postcodes. */
  preferred_areas?: string[];
  /** YYYY-MM-DD */
  available_from?: string | null;
  /** The poster's own age. */
  age?: number | null;
  occupation?: string;
  languages?: string[];
  /** Room ads only. */
  house_rules?: string[];
  /** Seekers' ads only, 1–36 months. */
  min_stay_months?: number | null;
  max_stay_months?: number | null;
};

/** POST /api/ads/: creates the ad (photos are uploaded after, see uploadAdPhoto). */
export function createAd(input: AdInput): Promise<Ad> {
  return request<Ad>("/ads/", { method: "POST", body: input });
}

/** POST /api/ads/{id}/photos/: adds one photo (max 4; the first becomes the cover). */
export async function uploadAdPhoto(adId: number, photo: Photo): Promise<void> {
  const form = new FormData();
  await photoPart(form, "image", photo);
  await request(`/ads/${adId}/photos/`, { method: "POST", body: form, timeoutMs: 60_000 });
}

/** GET /api/ads/my_ads/: the user's own ads, unpaginated. */
export function getMyAds(): Promise<Ad[]> {
  return request<Ad[]>("/ads/my_ads/");
}

// ---------- Search (prompts/11-search.md) ----------

/** AdListSerializer row from /api/recommendations/. */
export type ListingAd = {
  id: number;
  title: string;
  ad_type: AdType;
  room_type: string;
  price_per_month: string;
  currency: string;
  country: string;
  city: string;
  area: string;
  preferred_areas: string[];
  /** YYYY-MM-DD */
  available_from: string | null;
  age: number | null;
  occupation: string;
  primary_photo: { id: number; image: string } | null;
  /** First name + last initial. */
  owner_name: string;
  /** Profile photo; seekers' cards show it, since their ads have no photos. */
  owner_avatar: string | null;
  is_favorited: boolean;
  /** Null when there is nothing to compare; only shown once the user answered everything. */
  match_percent: number | null;
};

// ---------- Listing details (prompts/13-listing-details.md) ----------

/** One row of `calculate_match`'s breakdown; `user_a` is the viewer, `user_b` the poster. */
export type MatchBreakdownRow = {
  key: string;
  /** Schema label, e.g. "Prayer routine". */
  label: string;
  user_a: string | null;
  user_b: string | null;
  /** 0 to 1: 1 is the same answer, 0 the opposite. Null when either one skipped it. */
  agreement: number | null;
  points: number | null;
  weight: number;
  skipped: boolean;
};

/** AdSerializer from GET /api/ads/{id}/. */
export type AdDetail = Omit<
  ListingAd,
  "primary_photo" | "owner_name" | "owner_avatar"
> & {
  description: string;
  amenities: string[];
  habit_tags: string[];
  languages: string[];
  house_rules: string[];
  min_stay_months: number | null;
  max_stay_months: number | null;
  photos: { id: number; image: string; is_primary: boolean; order: number }[];
  owner: {
    id: number;
    display_name: string;
    avatar: string | null;
    role: Role;
    is_verified: boolean;
  };
  /** Null when signed out; empty when there is nothing to compare or a dealbreaker failed. */
  match_breakdown: MatchBreakdownRow[] | null;
  /** The viewer's own contact request on this ad, if any. */
  contact_request: { id: number; status: ContactRequestStatus } | null;
  /** The owner's email and phone, only once the viewer's request was accepted. */
  owner_contact: Contact | null;
};

export function getAd(id: number): Promise<AdDetail> {
  return request<AdDetail>(`/ads/${id}/`);
}

// ---------- Contact requests (prompts/14-contact-requests.md) ----------

export type ContactRequestStatus = "pending" | "accepted" | "declined";

/** ContactSerializer: only sent to the other side of an accepted request. */
export type Contact = { email: string; phone_number: string };

/** PublicUserSerializer, plus `age` from their ad or date of birth. */
export type PublicUser = {
  id: number;
  display_name: string;
  avatar: string | null;
  role: Role;
  country: string;
  city: string;
  verification_status: VerificationStatus;
  is_verified: boolean;
  created_at: string;
  age: number | null;
};

/** One row of GET /api/contact-requests/, from the signed-in user's side. */
export type ContactRequest = {
  id: number;
  status: ContactRequestStatus;
  /** `sent`: you asked for `ad`'s owner's contact. `received`: someone asked for yours. */
  direction: "sent" | "received";
  created_at: string;
  updated_at: string;
  responded_at: string | null;
  ad: ListingAd;
  /** The ad owner (sent) or the requester (received). */
  other_user: PublicUser;
  /** Received only: the requester's newest active ad. */
  requester_ad: ListingAd | null;
  /** Your match with `ad` (sent) or `requester_ad` (received). */
  match_percent: number | null;
  /** Their email and phone, once accepted. */
  contact: Contact | null;
};

/** Received pending requests first, then newest activity first. Not paginated. */
export function getContactRequests(): Promise<ContactRequest[]> {
  return request<ContactRequest[]>("/contact-requests/");
}

/** 400 for your own ad, an inactive ad, a repeat request, or unanswered lifestyle questions. */
export function sendContactRequest(adId: number): Promise<ContactRequest> {
  return request<ContactRequest>("/contact-requests/", { method: "POST", body: { ad: adId } });
}

export function acceptContactRequest(id: number): Promise<ContactRequest> {
  return request<ContactRequest>(`/contact-requests/${id}/accept/`, { method: "POST" });
}

export function declineContactRequest(id: number): Promise<ContactRequest> {
  return request<ContactRequest>(`/contact-requests/${id}/decline/`, { method: "POST" });
}

/** GET /api/auth/{id}/public/: the public profile page. */
export type PublicProfile = PublicUser & {
  /** Preference key -> answer value (null = skipped). */
  lifestyle: Record<string, string | null>;
  ads: ListingAd[];
  /** Filled only when an accepted request links you. */
  contact: Contact | null;
};

export function getPublicProfile(userId: number): Promise<PublicProfile> {
  return request<PublicProfile>(`/auth/${userId}/public/`);
}

/** DRF PageNumberPagination envelope. */
export type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export type RecommendationQuery = {
  ad_type: AdType;
  country?: string;
  city?: string;
  /** Outward code or full postcode, matched as a prefix. */
  postcode?: string;
  /** Free-text keywords; every word must appear in the ad's text, city, area or postcodes. */
  q?: string;
  /** Every tag must be on the ad. */
  habit_tags?: string[];
  price_min?: number;
  price_max?: number;
  page?: number;
};

/** GET /api/recommendations/: other people's active ads, best match first, 20 per page. */
export function getRecommendations(q: RecommendationQuery): Promise<Page<ListingAd>> {
  const params: Record<string, string> = { ad_type: q.ad_type };
  if (q.country) params.country = q.country;
  if (q.city) params.city = q.city;
  if (q.postcode) params.postcode = q.postcode;
  if (q.q) params.q = q.q;
  if (q.habit_tags?.length) params.habit_tags = q.habit_tags.join(",");
  if (q.price_min != null) params.price_per_month__gte = String(q.price_min);
  if (q.price_max != null) params.price_per_month__lte = String(q.price_max);
  if (q.page && q.page > 1) params.page = String(q.page);
  const query = Object.entries(params)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  return request<Page<ListingAd>>(`/recommendations/?${query}`);
}

/** POST /api/ads/{id}/favorite/: toggles the heart and returns the new state. */
export async function toggleFavorite(adId: number): Promise<boolean> {
  const res = await request<{ favorited: boolean }>(`/ads/${adId}/favorite/`, { method: "POST" });
  return res.favorited;
}

/** GET /api/ads/favorites/: your saved active ads, newest saved first, with match_percent. */
export function getFavorites(): Promise<ListingAd[]> {
  return request<ListingAd[]>("/ads/favorites/");
}

/** Photo URLs are absolute on R2 and relative ("/media/...") on a local server. */
export function mediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith("/") ? `${BASE_URL}${url}` : url;
}

// ---------- ID verification ----------

/** A captured or picked photo. `file` is set on web by the image picker. */
export type Photo = { uri: string; mimeType?: string | null; file?: Blob | null };

export type DocumentType = "passport" | "driving_licence" | "national_id";

/** One multipart file part: native takes { uri, name, type }, web needs a real Blob. */
async function photoPart(form: FormData, field: string, photo: Photo) {
  const type = photo.mimeType ?? "image/jpeg";
  const name = `${field}.${type === "image/png" ? "png" : "jpg"}`;
  if (Platform.OS === "web") {
    // The picker gives a File; the camera gives a data: URI, which fetch turns into a Blob.
    const blob = photo.file ?? (await (await fetch(photo.uri)).blob());
    form.append(field, blob, name);
  } else {
    // SDK 58 replaces fetch with expo/fetch, which rejects React Native's `{ uri }` parts
    // ("Unsupported FormDataPart implementation"). expo-file-system's File is a Blob it can read.
    form.append(field, new File(photo.uri), name);
  }
}

/**
 * POST /api/verification/: sends the ID photo and selfie for admin review and sets the
 * user to `pending`. Photos are never stored by the app or returned by the API.
 */
export async function submitVerification(input: {
  documentType: DocumentType;
  idPhoto: Photo;
  selfie: Photo;
}): Promise<void> {
  const form = new FormData();
  form.append("document_type", input.documentType);
  await photoPart(form, "id_document", input.idPhoto);
  await photoPart(form, "selfie", input.selfie);
  await request("/verification/", { method: "POST", body: form, timeoutMs: 60_000 });
}

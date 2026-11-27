/**
 * The one typed API client: base URL, auth header, token storage and refresh.
 * Screens never call fetch directly. Types follow backend/accounts/serializers.py.
 */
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

/** DRF errors: `{ field: ["msg"] }`, `{ detail: "msg" }` or `{ non_field_errors: [...] }`. */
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
  if (body && typeof body === "object" && !Array.isArray(body)) {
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
// Secure Store on iOS/Android. It doesn't exist on web, so web keeps tokens in memory only.

const ACCESS_KEY = "codeen.access";
const REFRESH_KEY = "codeen.refresh";
const isWeb = Platform.OS === "web";
const memory = new Map<string, string>();

async function readToken(key: string): Promise<string | null> {
  if (isWeb) return memory.get(key) ?? null;
  return SecureStore.getItemAsync(key);
}

async function saveTokens({ access, refresh }: TokenPair): Promise<void> {
  if (isWeb) {
    memory.set(ACCESS_KEY, access);
    memory.set(REFRESH_KEY, refresh);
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

type RequestOptions = { method?: string; body?: unknown; auth?: boolean };

async function send(path: string, { method = "GET", body, auth = true }: RequestOptions) {
  if (!BASE_URL) {
    console.warn("EXPO_PUBLIC_API_URL is not set. Copy ui/.env.example to ui/.env.");
  }
  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const access = await readToken(ACCESS_KEY);
    if (access) headers.Authorization = `Bearer ${access}`;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch {
    // Offline, DNS failure, server down, or timeout.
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

export function getMe(): Promise<User> {
  return request<User>("/auth/me/");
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
export type Schema = { preferences: PreferenceSchema[] };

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

type Page<T> = { count: number; next: string | null; previous: string | null; results: T[] };

export function getSchema(): Promise<Schema> {
  return request<Schema>("/schema/", { auth: false });
}

/**
 * The signed-in user's lifestyle answers, or null if they have none yet.
 * BACKEND BUG (prompts/05): the route is double-prefixed and GET hits `list`, so this reads
 * the first result of a page. Change to `request<LifestyleProfile>("/profile/lifestyle/")`
 * once the backend serves the documented route.
 */
export async function getLifestyle(): Promise<LifestyleProfile | null> {
  const page = await request<Page<LifestyleProfile>>("/profile/profile/lifestyle/");
  return page.results[0] ?? null;
}

/** GET /api/ads/my_ads/: the user's own ads, unpaginated. */
export function getMyAds(): Promise<Ad[]> {
  return request<Ad[]>("/ads/my_ads/");
}

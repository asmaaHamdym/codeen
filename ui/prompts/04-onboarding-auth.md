# 04 · Onboarding and authentication

Status: done

## Goal

A new user opens the app on a temporary onboarding screen, goes on to the auth screen, signs up as a Seeker or Host or logs in against the Django API, and lands on a placeholder home screen. They stay signed in across restarts and can log out. Every failure shows a clear error in the CoDeen palette.

## Design

Source: two screenshots of the auth frames, attached in chat (sign-up and log-in, 390 × 863). The Figma MCP rate limit was hit, so no node data was read. Every size below is **estimated from the image** and must be re-checked against Figma (`get_design_context`, role cards `109:4174`) once the limit resets. The designer drew no onboarding or error states: onboarding is temporary, and the error states are designed here.

### Auth screen (one screen, the segmented control switches modes)

Top to bottom, `px-5`, centered column, on `bg-background`:

1. **Illustration.** Two women, one in a lavender hijab, with lavender and peach sparkles. About 160 × 120, centered, top padding about 40. It's a Figma image asset we don't have locally (see You need to).
2. **Heading.** "Assalamu alaikum, sister", `heading-listing` (Bold 26), `fg`, centered, `mt-4`.
3. **Subtitle.** "A women-only community to find sisters to share a home with.", `body` (16 / 23.2), tone `secondary`, centered, `mt-2`.
4. **Trust pills.** One row: "🌸 Women only", "🪪 Verified ID", "🕌 Faith-first", `label-counter` (12), tone `secondary`, `gap-4`, `mt-6`. The emoji are the design's copy, not icons, so they stay. Flag this to the designer, because AGENTS.md bans emoji as icons.
5. **Segmented control.** "Sign up" / "Log in", full width, `mt-4`. Track: `bg-surface border border-border rounded-full p-1`, about 44 tall. Active segment: `bg-surface-raised rounded-full`, `label-chip` tone `fg`. Inactive: no fill, tone `secondary`. It has `accessibilityRole="tab"`, with `selected` state on each segment.
6. **Role cards (sign-up only).** Two equal cards in a row, `gap-3`, `mt-4`. Each is a `Pressable`: `rounded-md border p-3.5 gap-1`, with an icon (24) on top, then the title in `label-strong` and the hint in `label-counter` tone `secondary`.
   - Seeker: a lavender search glyph, "Seeker", "I'm looking for a room".
   - Host: a house glyph, "Host", "I have a room to share".
   - Selected: `border-accent` plus a lavender-tinted fill (proposed token `--color-accent-muted`, about `#25212f`). Unselected: `bg-surface border-border-strong`.
   - Accessibility: `accessibilityRole="radio"` with `checked`. The default selection is Seeker, as in the design.
   - The icons are Figma spot art we don't have. The placeholder is `<Icon name="search" color="accent">` plus a new `home` stroke icon. Swap both for the Figma glyphs when they're available.
7. **Fields.** `Input` components, `gap-3`, `mt-4`.
   - Sign-up: Full name, Email (placeholder "youremail@email.com", fixing the design's "youemail" typo), Password.
   - Log-in: Email, Password.
   - Each field gets the correct `autoComplete`, `textContentType`, `keyboardType` and `returnKeyType="next"`, and focus moves through the fields. The password uses `secureTextEntry`.
8. **CTA.** `Button` primary `lg`, full width, `mt-4`: "Create account" or "Log in". It shows `loading` while the request runs.
9. **Footer (sign-up only).** "Continuing as a seeker. You can verify your ID after sign-up.", `label-counter` tone `secondary`, centered, pinned near the bottom. "seeker" follows the selected role. The log-in screenshot still shows this footer, but it doesn't apply to log-in, so it's hidden there (flag this to the designer).

Layout: `KeyboardAvoidingView` plus `ScrollView` (`keyboardShouldPersistTaps="handled"`), with safe-area insets and no header. Switching modes keeps the email and password the user typed.

### Error states (designed here, CoDeen palette only)

- **Field errors.** Use the existing `Input` `error` prop: a 1.5px `border-alert` with `label-counter` tone `alert` text below the field. The first invalid field gets focus.
- **Form error banner.** A new `FormAlert` component, placed between the fields and the CTA: `bg-surface border border-alert rounded-md px-3.5 py-3`, text in `body-secondary` tone `alert`, `accessibilityRole="alert"` and `accessibilityLiveRegion="polite"`. It's used for errors that don't belong to one field.
- Client checks run before sending a request:
  - An empty full name: "Please enter your full name."
  - An email that isn't valid: "Please enter a valid email."
  - A password under 8 characters: "Use at least 8 characters."
  - In log-in mode, only empty email or password fields are checked.
- Server errors are mapped to these messages:

| Case | Where | Message |
|---|---|---|
| Login 401 | banner | "That email and password don't match. Try again." |
| Register `email` taken | email field | "An account with this email already exists. Log in instead?" plus an inline `link` (accent) that switches to Log in |
| Register `password` (Django validators) | password field | Server message as given (for example "This password is too common.") |
| Other field errors | that field | Server message as given |
| Network or timeout | banner | "Can't reach CoDeen right now. Check your connection and try again." |
| 5xx | banner | "Something went wrong on our side. Please try again." |

- Editing a field clears its error. Switching modes clears all errors.

### Temporary onboarding screen (no design: placeholder until the designer delivers)

- A full-bleed photo covers the top ~60% (`assets/images/onboarding-doorway.jpg`, Unsplash `_X8ScnC9vnY` by Nguyễn Hiệp, free under the Unsplash License, attribution not required). It's a view through a doorway into a warm room, which echoes the arch logo. It's shown with `expo-image` and `contentFit="cover"`.
- A vertical fade from transparent to `background` over the photo's lower half, drawn with `react-native-svg` `LinearGradient`, which is already installed, so no new dependency.
- Below the photo:
  - `<Wordmark size="lg" />`
  - "A home shared with sisters who live like you.", `body` tone `secondary`
  - `Button` primary "Get started", which goes to sign-up
  - `Button` outline "I already have an account", which goes to log-in
- The file is headed with a `TEMPORARY` comment.

## Decisions

- **Routes:**
  - `src/app/index.tsx` becomes the onboarding screen.
  - `src/app/auth.tsx` is the auth screen, with a `mode` search param (`signup` | `login`).
  - `src/app/home.tsx` is a placeholder signed-in screen showing "Signed in as {display_name}", the role, and "Log out".
  - The style guide moves to `src/app/style-guide.tsx`, which stays reachable by URL but isn't linked anywhere.
- **Guarding:** Expo Router `Stack.Protected` in `_layout.tsx`. Signed out: `index` and `auth`. Signed in: `home`. Check the SDK 58 docs before writing this.
- **Session:**
  - `src/lib/auth.tsx` is an `AuthProvider` with `useAuth()`, which returns `{ status: "loading" | "signedOut" | "signedIn", user, login, register, logout }`.
  - On launch it reads the refresh token, calls `/api/auth/refresh/`, then `GET /api/auth/me/`. The splash screen stays up until it finishes.
- **API client:** `src/lib/api.ts` is the one typed client. It holds the base URL from `EXPO_PUBLIC_API_URL` and the `Authorization: Bearer` header, and refreshes once on a 401 before logging out. It throws a typed `ApiError` (`status`, `fieldErrors`, `detail`, `kind: "network" | "http"`). Requests time out after 15 seconds.
- **Tokens:** stored with `expo-secure-store`, which is a **new dependency**: it's bundled in Expo Go and installed with `npx expo install expo-secure-store`. On web, Secure Store isn't available, so tokens stay in memory for the session. That's acceptable for the web build, which is a Could item.
- **Register contract (from the code, not the docs):**
  - `POST /api/auth/register/` needs `email`, `first_name`, `last_name`, `role`, `password` and `password_confirm`.
  - It returns the user but **no tokens**, so the app calls login right after.
  - "Full name" splits at the first space: the first part is `first_name`, the rest is `last_name` (it can be empty).
  - `password_confirm` is the same as `password`, because the design has no confirm field.
  - AGENTS.md's claim that register returns tokens is wrong. Flag it to the backend teammate rather than changing the backend.
- **Login:** `POST /api/auth/login/` with `{ email, password }` returns `{ access, refresh, user }`.
- **Logout:** `POST /api/auth/logout/` with the refresh token. The app clears its tokens even if the call fails.
- **API types** follow `UserSerializer`: `id`, `email`, `first_name`, `last_name`, `display_name`, `role`, `verification_status`, `is_verified`, and the other fields.
- **New tokens:**
  - `--color-accent-muted` (about `#25212f`, estimated) for the selected role card. It's mirrored nowhere in JS.
  - `home` icon: a placeholder stroke glyph until the Figma one is exported.
- **New components:**
  - `src/components/segmented-control.tsx`
  - `src/components/role-card.tsx`
  - `src/components/form-alert.tsx`
- **Env:** add `ui/.env.example` with `EXPO_PUBLIC_API_URL=`.

## Out of scope

- The designer's final onboarding, the lifestyle questionnaire after sign-up, forgot password, social login, and ID verification.
- Any backend change. Mismatches are listed for the backend teammate.

## Steps

### 1. Dependency and env
Run `npx expo install expo-secure-store` in `ui/` and add `.env.example`. Done when `npx expo-doctor` passes.

### 2. API client and session
- Write `src/lib/api.ts`: the fetch wrapper, token storage, single-flight refresh, `ApiError` that parses DRF errors (field arrays, `detail`, `non_field_errors`), the `login`, `register`, `me` and `logout` calls, and `User` and `Role` types.
- Write `src/lib/auth.tsx` (`AuthProvider` and `useAuth`).

Done when type check passes.

### 3. Routing
- Wrap `_layout.tsx` in `AuthProvider` and keep the splash screen up until both fonts and session are ready.
- Add the `Stack.Protected` groups with `headerShown: false`.
- Move the style guide to `style-guide.tsx`.
- Add a minimal `home.tsx`.

Done when the app opens on `index` signed out.

### 4. Components and tokens
- Add `--color-accent-muted` to `global.css` and the `home` icon to `icon.tsx`.
- Build `SegmentedControl`, `RoleCard` and `FormAlert` as described.
- Add them to the style guide.

Done when lint and type check pass.

### 5. Onboarding screen
Copy the photo from the scratchpad to `assets/images/onboarding-doorway.jpg` (resized to 1080 wide, under 250 KB) and build `index.tsx`. Done when the buttons open `/auth?mode=signup` and `/auth?mode=login`.

### 6. Auth screen
Build `auth.tsx` with the layout, validation, error mapping, loading state, and success leading to `home`. Use the illustration placeholder (a marked box) until the asset arrives.

## Verification

- `npx expo lint` and `npx tsc --noEmit` pass. A grep finds no hex values or `[..]` arbitrary values outside `global.css` and `colors.ts`.
- Web build against the local backend (`runserver` plus `seed_data`):
  - Sign up as a Seeker, then as a Host. Each lands on home with the right role.
  - Log out, then log in again.
  - Restart the app and confirm it stays signed in.
- Errors:
  - An empty submit gives field errors.
  - A bad email gives a field error.
  - A 7-character password gives a field error.
  - A taken email shows the message and its link switches to Log in.
  - A password like "password123" shows the server's "too common" message.
  - A wrong password shows the banner.
  - With the backend stopped, the network banner appears.
- Expired access token: set the access lifetime short, or corrupt the stored access token. The next `me` call refreshes and succeeds. With a bad refresh token, the app goes back to signed out.
- Compare a web screenshot of `auth` in both modes with the attached screenshots. List the differences, fix them, and repeat. Report which values were estimated.
- Phone (Expo Go): the keyboard doesn't cover the CTA, and Secure Store persists the session across a reload.

## AGENTS.md updates

- **Architecture → Auth:** register returns the user but not tokens, so the app logs in right after. The register payload needs `password_confirm`. On web, tokens stay in memory only.
- **Architecture → Routing (new line):** `index` is onboarding (temporary), `auth?mode=` covers sign-up and log-in, and signed-in screens sit behind `Stack.Protected`. `style-guide` is dev-only.
- **Design system:** add `SegmentedControl`, `RoleCard` and `FormAlert`, plus the error pattern (field errors on `Input`, form-level errors in `FormAlert`).

## Result

Built as planned.

- **Screens:** `src/app/index.tsx` is the temporary onboarding, `auth.tsx` handles sign-up and log-in, and `home.tsx` is a placeholder. The style guide moved to `style-guide.tsx`.
- **Client and session:** `src/lib/api.ts` and `src/lib/auth.tsx`.
- **New components:** `SegmentedControl`, `RoleCard` and `FormAlert`.
- **New token:** `--color-accent-muted`.

Deviations:

- **Illustration:** pasted from Figma as an SVG and saved as `assets/illustrations/sisters.svg`. It's rendered with `expo-image`, because Metro already bundles `.svg` as an asset, so it needs no transformer and keeps its colors out of the code.
- **No `home` icon:** the role cards use the existing Figma `search` and `location` glyphs as placeholders instead of a hand-drawn icon. Swap them for the Figma role icons when they're exported.
- **Active segment:** uses `bg-border-subtle`, not `surface-raised`. The screenshot measures about `#3c3b42` once corrected for its +7 brightness offset.
- **Password check:** the backend doesn't run Django's password validators on register, so the "too common" case can't happen. Only the 8-character minimum applies.

Verified:

- `tsc` and lint pass.
- Headless Chrome against Django on SQLite: 19 of 19 flow checks pass, covering field errors, the taken email with its "Log in instead" link, the bad-login banner, the network banner, Seeker and Host sign-up, log-in, log-out, the guard, and mode switching keeping the email.
- Expired token on logout: 401, then refresh 200, then retry 200.

Not checked: Expo Go on a phone (Secure Store persistence, keyboard) and a pixel comparison against Figma nodes, because of the MCP rate limit.

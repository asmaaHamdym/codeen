# 05 · Seeker profile and tab shell

Status: done

## Goal

A signed-in Seeker lands in a tab app with a floating 5-tab bar (Search, Saved, Requests, Profile, Post ad). The Profile tab shows their initial, name, role and verification status, a "Verify your identity" card, their ads (or an empty state), their lifestyle answers as chips, and Log out. The other tabs are marked placeholders.

## Design

Source: Figma `2BLf9XpQfCQCYErpbHtW5y`, frame `4:1960` ("392", 390 × 995), read with `get_design_context`. Child nodes: header `109:3520`, verify card `109:3384` / `109:3305`, my ads `109:3656`, lifestyle `109:3659`, tab bar `109:3151`, log out `4:2005`. Values below are from node data unless marked *estimated*.

### Screen (`(tabs)/profile.tsx`)

`bg-background`, `ScrollView` with `px-4` (16), top padding `insets.top + 36`, bottom padding that clears the tab bar (`72 + 20 + insets.bottom + 24`). One column, `gap-6` (24) between the header and the sections block.

1. **Header row** (`109:3520`): `flex-row items-center gap-6`.
   - **Avatar** (`109:3457`): 84 × 84 circle, vertical gradient `#DDD3EA` → `#A388CF`, 1px border `#C9B8E7`. Centered initial (first letter of `first_name`, uppercase) in Bold 34 / 48, color `#292031`. Drawn with `react-native-svg` `LinearGradient` (already installed). If `user.avatar` is set, show it with `expo-image` instead (not in design; same circle + border).
   - **Text column** (`109:3519`), `gap-2`:
     - Name: `first_name`, Bold 32 / 45 / -0.8, `fg` (new variant `display-name`).
     - Below, `gap-1`: role label ("Seeker" / "Host") Regular 16 / auto, tone `secondary` (new variant `label-meta`); then the verification line, `label-counter-strong` (Bold 12):

| `verification_status` | Line | Tone | "Increase trust" section |
|---|---|---|---|
| `unverified` (designed) | "Not verified yet" | `accent` | shown |
| `rejected` | "Verification not approved" | `alert` | shown, subtitle "Your last attempt wasn't approved. Please try again.", button "Try again" |
| `pending` | "Verification pending" | `secondary` | hidden |
| `verified` | "Verified" | `verified` | hidden |

   Only `unverified` is designed; the other rows are designed here (flag to the designer).

2. **Sections block** (`109:3652`): `gap-4` between sections. Each section: heading `heading-card` (Bold 20 / 25 / -0.4) then content, `gap-4`. Figma uses 16 / 15 / 13 for the three sections' inner gaps; they're normalized to 16 (flag to the designer).
   - **"Increase trust with tenants"** (`109:3653`): a panel card (see below) with:
     - Shield illustration, 32 × 32 (`109:3307`): four layered SVGs (shield, paper flecks, check, peach sparkle) at the Figma insets, saved to `assets/illustrations/verify-shield/` and rendered with `expo-image`.
     - Text group `gap-1`, centered, max width 270: "Verify your identity" `heading-section` `fg`; "ID + selfie. Takes about 2 minutes." `body-secondary` tone `tertiary`. Illustration → text gap is `gap-3`.
     - `Button` primary `lg` full width, "Start verification" → `/verify`.
   - **"My ads"** (`109:3656`), data from `GET /api/ads/my_ads/`:
     - Empty (designed): panel card, "No ads yet" `heading-section`, "You haven't posted an ad yet." `body-secondary` tone `tertiary`, `Button` primary "Post an ad" → the Post ad tab.
     - Has ads (not designed): one `Card` per ad with the title (`heading-section`) and "City · £650/mo" (`body-secondary` tone `tertiary`). Not tappable until listing details exist.
     - Loading: `ActivityIndicator` (accent) in the panel. Error: `FormAlert` "Couldn't load your ads." with a "Retry" link.
   - **"My lifestyle"** (`109:3659`), data from the lifestyle profile + `GET /api/schema/`:
     - `flex-row flex-wrap gap-2.5` (10) of `Chip`s, one per answered preference, in schema order.
     - Empty (not designed): `body-secondary` tone `tertiary` "You haven't answered the lifestyle questions yet."
     - Loading / error as in My ads.
3. **Log out** (`4:2005`): centered text button, SemiBold 15 / 21 (new variant `label-action`), color `#BBB7C4` snapped to tone `tertiary` (`#C7C4CD`). `mt-8` above it (*estimated*). Shows a small spinner while logging out. `accessibilityRole="button"`, `hitSlop` 12.

### Panel card (new `Card` variant `panel`)

`bg-surface rounded-md` (16), **no border**, `px-3 py-4` (12 / 16), `gap-5` (20), `items-center`. `Card` currently always adds `border`; the border class moves into each variant.

### Chip (new `src/components/chip.tsx`, display only)

`h-9.5` (38) `px-3` `rounded-lg` (20) `bg-surface border border-border`, centered text `body-secondary` (Regular 13 / 18.85) tone `fg`. Text is `"{emoji} {label}"`.

Chip text comes from an **app-side map** (`src/lib/lifestyle-labels.ts`): option value → `{ emoji, label }`, from the Figma copy. Options not in the map fall back to the schema's option label with no emoji, so a new backend option still renders. This knowingly breaks the AGENTS.md rule "never copy preference lists into the app" (user's choice); the map is display copy only, never used for logic or filtering. Figma gives 8 of the 25 options:

| Value | Chip |
|---|---|
| prayer `five_daily` | 🕌 Five daily prayers |
| guests `occasionally` | 👋 Occasionally |
| sleep `early_bird` | 🌙 Early bird |
| smoking `never` | 🚭 Never |
| noise `moderate` | 🔈 Moderate |
| pets `fine_with_pets` | 🐈 Fine with pets |
| cleanliness `fairly_tidy` | 🧼 Fairly tidy |
| kitchen `halal_meat_only` | 🍽️ Halal meat only |

The other 17 options get emoji picked here in the same style (listed in the file, flag to the designer for sign-off). The emoji are design copy, as in the auth screen's trust pills.

### Tab bar (`109:3151`, new `src/components/tab-bar.tsx`)

- Floating: `absolute` `left-3 right-3` (12), `bottom = 20 + insets.bottom`, height 72, `rounded-full`, `bg-surface border border-border` (`#44424A` snapped to `border` `#444149`), inner padding 5 / 6.
- Five equal items, 58 tall, `rounded-full`. Each: icon 23 (stroke 1) at top 8, label below in SemiBold 11 / 15 (new variant `label-tab`).
- Active: `bg-border` (`#444149`) fill, icon and label `fg`. Inactive: no fill, icon and label tone `secondary` (`#AAA7B0` / `#A8A7AF` snapped). Inactive icon color is *estimated* from the screenshot.
- Icons already in `icon.tsx`: `search`, `heart`, `mail`, `user`, `plus`.
- Accessibility: each item `accessibilityRole="tab"`, `selected` state, label as the accessible name.

### Designed here (missing variations, for designer review)

Built from the current palette and components only, per AGENTS.md → Building from designs → Missing variations. Contrast is measured against the background each item sits on: `background` `#101012` or `surface` `#202023`.

| Variation | Built from | Contrast (WCAG AA) |
|---|---|---|
| Status "Verification not approved" + "Try again" card | `label-counter-strong` tone `alert`; same panel card and primary button | alert on background 8.4:1 ✅ |
| Status "Verification pending" (card hidden) | tone `secondary` | 8.0:1 ✅ |
| Status "Verified" (card hidden) | tone `verified` | 11.7:1 ✅ |
| Has-ads list | default `Card`; title `fg`, meta tone `tertiary` | on surface: 14.7:1 / 9.4:1 ✅ |
| Empty lifestyle line | `body-secondary` tone `tertiary` | on background 11.0:1 ✅ |
| Loading spinner | `ActivityIndicator` `accent` | on surface 7.3:1 ✅ (≥ 3:1) |
| Load error + Retry | existing `FormAlert` (alert on surface) | 7.2:1 ✅ |
| Inactive tab icon + label | tone `secondary` | on surface 6.8:1 ✅ |
| Placeholder tabs and `/verify` | `heading-card` `fg` + `body` tone `secondary` | 17.2:1 / 8.0:1 ✅ |
| Avatar photo (when `user.avatar` is set) | same 84 circle and `avatar-border` | image, no text |
| Emoji for the 17 options not in Figma | same "emoji + short label" pattern | emoji are decorative; the label carries the meaning |

Every status color sits next to words, so the meaning never depends on color alone. The avatar initial (`on-avatar` on the gradient) comes from Figma and measures 5.2:1 at the darkest point ✅.

## Decisions

- **Scope:** tab shell + Profile. Search, Saved, Requests and Post ad are marked placeholder screens ("Coming soon", `heading-card` + `body` tone `secondary`). `home.tsx` is deleted.
- **Routes:**
  - `src/app/(tabs)/_layout.tsx`: Expo Router `Tabs` with `tabBar={(props) => <TabBar {...props} />}`, `headerShown: false`. Order: `search`, `saved`, `requests`, `profile`, `post-ad`. `initialRouteName="profile"` until Search is built, so sign-in lands on Profile (temporary).
  - `src/app/verify.tsx`: placeholder for the ID flow, stack screen with a header and back button.
  - Root `_layout.tsx`: the signed-in `Stack.Protected` group holds `(tabs)` and `verify`.
  - Check the SDK 58 Expo Router `Tabs` docs (custom `tabBar`) before writing this.
- **Hosts** see the same screen for now; their copy ("Increase trust with tenants") is the Seeker design. A host variant is later work.
- **Data:** a small `useApi(fn)` hook (`data`, `error`, `loading`, `reload`) in `src/lib/use-api.ts`; no new dependency. User and verification status come from `useAuth().user` (already loaded); no call to the verification endpoint. Profile refetches on tab focus (`useFocusEffect`).
- **API client additions** in `src/lib/api.ts`: `getSchema()`, `getLifestyle()`, `getMyAds()`, with `PreferenceSchema`, `LifestyleProfile` and `Ad` types following the serializers.
- **Backend routing bugs (not fixed here; handed to the backend teammate):**
  1. The lifestyle route is really `/api/profile/profile/lifestyle/` (double prefix), and `GET` hits `list`, not the get-or-create `retrieve`, so it returns a paginated `{count, results}` that is empty until the user has saved answers. The app calls the real URL today and reads `results[0]` (empty → empty state), behind one function in `api.ts`, so the fix is a one-line change.
  2. Verification has the same double prefix (`/api/verification/verification/…`). Not used by this screen.
  3. `API_DOCS.md` documents the single-prefix paths.
- **New tokens** (`global.css`, all from Figma node data, none are Figma variables):
  - Colors: `avatar-from` `#DDD3EA`, `avatar-to` `#A388CF`, `avatar-border` `#C9B8E7`, `on-avatar` `#292031`. Mirrored in `colors.ts` because the SVG gradient takes them as props.
  - Type: `display-name` 32 / 1.40625 / -0.8px (bold), `display-initial` 34 / 1.4118 (bold), `label-meta` 16 / auto (regular), `label-action` 15 / 1.4 (semibold), `label-tab` 11 / 1.3636 (semibold). Line heights as unitless ratios per AGENTS.md.
- **New components:** `Chip`, `TabBar`, `Avatar` (`src/components/avatar.tsx`), `VerifyShield` (the layered illustration). Add `Chip`, `Avatar` and the `panel` card to the style guide.

## Out of scope

- The real Search, Saved, Requests and Post ad screens, the ID verification flow, the lifestyle questionnaire and editing answers, a host-specific profile, avatar upload.
- Any backend change (bugs listed above go to the backend teammate).

## Steps

### 1. Tokens and small components
Add the colors and type tokens to `global.css` and `colors.ts`, the five `Text` variants, the `panel` `Card` variant (move `border` into variants), `Chip` and `Avatar`. Add them to the style guide. Done when lint and type check pass and the style guide renders them.

### 2. Shield illustration
Download the four SVG layers of `109:3307` from the Figma asset URLs into `assets/illustrations/verify-shield/` and build `VerifyShield` (32 × 32 box, each layer absolutely positioned at its Figma inset, rendered with `expo-image`). Done when it renders on web and matches the Figma screenshot.

### 3. API client and hook
Add `getSchema`, `getLifestyle`, `getMyAds` and types to `api.ts`, `use-api.ts`, and `lifestyle-labels.ts` (all 25 options). Done when type check passes and the three calls return data against the local backend with `seed_data`.

### 4. Tab shell
Build `TabBar`, `(tabs)/_layout.tsx`, the four placeholder tabs and `verify.tsx`, update the root layout, delete `home.tsx`. Done when sign-in lands on Profile, every tab switches, and the bar floats above content with safe-area spacing.

### 5. Profile screen
Build `(tabs)/profile.tsx` as described, with loading, error and empty states and the four verification states. Done when it matches the Figma screenshot on web.

## Verification

- `npx expo lint` and `npx tsc --noEmit` pass. A grep finds no hex values or `[..]` arbitrary values outside `global.css` and `colors.ts`.
- Web build against the local backend (`runserver` + `seed_data`):
  - Sign in as a seeker with no lifestyle answers and no ads: empty states for both, verify card shown.
  - `PATCH` lifestyle answers matching the Figma set: the 8 chips match the Figma copy and order.
  - Set `verification_status` to `pending`, `verified`, `rejected` in Django admin: status line and section follow the table.
  - Stop the backend: My ads and My lifestyle show their error with Retry, which recovers once the backend is back.
  - "Start verification" opens `/verify` with a back button; "Post an ad" switches to the Post ad tab; each tab switches; Log out returns to onboarding.
- Screenshot the web build at 390 wide and compare with the Figma frame. List differences, fix, repeat. Report estimated values (log out spacing, inactive icon color).
- Phone (Expo Go): tab bar clears the home indicator, content scrolls under the bar without being hidden.

## AGENTS.md updates

- **Building from designs:** added the "Missing variations" rule (palette only, WCAG AA contrast, words alongside color, clean, marked "designed here"). Already written to AGENTS.md during planning.

- **Architecture → Routing:** signed-in screens live in the `(tabs)` group (Search, Saved, Requests, Profile, Post ad) with the custom floating `TabBar`; `home` is gone. `initialRouteName="profile"` is temporary until Search exists.
- **Matching:** exception to "never hardcode preference lists": `src/lib/lifestyle-labels.ts` holds display-only emoji + short labels per option value, falling back to the schema label; never used for logic.
- **Design system:** add `Chip`, `Avatar`, `TabBar`, the `panel` card variant, and the new tokens.

## Result

Built as planned, with these deviations:

- **Routing.** Onboarding moved from `/` to `/welcome`, and Search became `(tabs)/index` (user's choice). When onboarding owned `/`, the guard sent a new sign-in to `/(tabs)` and showed "Unmatched Route", and a redirecting `(tabs)/index` looped on logout ("Maximum update depth exceeded").
- **Landing tab.** Sign-in lands on **Search**, not Profile. `unstable_settings.anchor` doesn't change where the guard lands. `initialRouteName` is deprecated in SDK 58 in favour of `anchor`.
- **Tabs import.** It comes from `expo-router/js-tabs`. The `tabBar` prop gets `{ state, descriptors, emitter, navigateToTab, insets }`, not React Navigation's `navigation`.
- **Logout destination.** Logout lands on `/auth` (log-in), the signed-out screen still in history.
- **Chip order.** Chips follow the schema order (prayer, kitchen, cleanliness, sleep, guests, smoking, pets, noise). Figma's order is different (prayer, guests, sleep, smoking, noise, pets, cleanliness, kitchen), so the 8 chips wrap to 3 rows instead of 4, and Log out sits about 46px higher. Flag the order to the designer; it isn't data-driven.
- **Tab bar spacing.** The icon-to-label gap is 2px (`gap-0.5`), derived from the node geometry.

Verified against the local backend on web (headless Chrome, 390 × 995):

- **Profile screen.** It matches Figma `4:1960` within about 3px: avatar, verify card, My ads and tab bar positions. The only difference is the chip order above.
- **States.** Unverified, rejected, pending, verified, has-ads, empty lifestyle and the error-with-Retry state all render as designed here. No console errors.
- **Navigation.** Sign-in goes to Search. Profile → Start verification → `/verify` → back. Post an ad → the Post ad tab. All five tabs switch. Log out → log-in.

Not checked: Expo Go on a phone (safe-area spacing of the tab bar, Android font rendering).

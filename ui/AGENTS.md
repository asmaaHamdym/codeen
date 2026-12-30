# CoDeen

A women-only, faith-first roommate-matching app for Muslim women, many of them immigrants. Hosts (people with a room) post listings, and Seekers (people looking for a room) browse listings and get matched on lifestyle compatibility, not just price and location. It is a standalone app.

This file is the project's memory: it holds every decision that is still true. Plans in `prompts/` are history.

## Product

Terminology
- Host: a user who has a room and posts a listing (an `Ad` with `ad_type=room_ad`)
- Seeker: a user looking for a room (may post `ad_type=looking_for_room`)
- Reviews: written by Seekers about a Host's place

Features by priority (MoSCoW)

- **Must:** sign-up/login with Host or Seeker role; lifestyle questionnaire; Host creates listing (photos, rent, location, house rules, lifestyle tags); all-listings and listing-details pages; filters (lifestyle, budget, city); compatibility matching with a "why you match" breakdown and a "Recommended for you" section; ID verification flow with a Verified badge; working build on a real phone via Expo Go backed by the deployed API.
- **Should:** reviews (Seekers only, star rating plus short structured questions); block and report (reviewed by admin); seed data (15-20 listings and profiles); customized Django admin for ID review and reports.
- **Could:** map view with pins; directions link; inquiry form; Stripe test mode (verified-listing fee); photo blur until mutual match; web build; LLM-written match summary; light/dark mode; in-app messaging. (The web build is done, plan 13.)
- **Won't (at first):** real-time chat; production-grade ID verification; real payments or rent processing; roommate agreement templates, community groups, rent split calculator; ML-based matching.

Do not start Could items until the Must and Should work is done.

## Architecture

```
backend/   Django + DRF API (source of truth for all data and logic)
ui/        Expo + React Native app (this folder), talks only to the API
```

- **Backend:** Django, Django REST Framework, simplejwt, PostgreSQL on Neon, hosted on Render, photos on Cloudflare R2 (private bucket, signed URLs). See `backend/API_DOCS.md` and Swagger at `/api/docs/`.
- **Deploy:** `render.yaml` (Blueprint, free plan, auto-deploy on commit). `backend/build.sh` installs `requirements.txt`, runs collectstatic and migrate, and seeds once when `SEED_DEMO_DATA=true` and there are no ads. Secrets (`DATABASE_URL`, R2 keys) are entered on the Render dashboard only. Free services sleep after 15 idle minutes (about 1 minute to wake), so open the app before a demo. Web build: EAS Hosting at https://codeen.expo.app, project `@asmahamdym/ui`. `ui/.eas/workflows/deploy.yml` (Expo Workflows) runs lint and the type check on each push to `main` that changes `ui/`, then deploys the web build and publishes the Android update, with env values from the EAS `preview` environment; `[eas skip]` in the commit message skips it. It needs the GitHub repo connected in the Expo project settings with base directory `ui`. To redeploy by hand, from `ui/`: `npx expo export -p web && npx eas-cli@latest deploy --prod`. The manual command ships the local working tree and bakes in `EXPO_PUBLIC_API_URL` from `.env.local`, so export only with the Render URL active. Its origin must stay in Render's `CORS_ALLOWED_ORIGINS`. No keep-alive pinger: the repo is private and it would use up the account's Actions minutes. Django 6 reads only `STORAGES`, not `STATICFILES_STORAGE`/`DEFAULT_FILE_STORAGE`. Seed data is hand-written in `backend/ads/seed_listings.py` (19 `userN@codeen.test` users, one ad each, all 8 lifestyle answers, unique titles). `seed_data --replace-seed` swaps only those users; `--clear` wipes all non-superusers. Seed photos are free Unsplash/Pexels photos in `backend/ads/seed_photos/`, credited in `CREDITS.md`. Each room ad names its set (`home-NN` = room + shared spaces, `room-NN` = one bedroom), and photos must show ordinary rooms, not renders. Seeker ads have no photos, so their cards show the poster's `avatar`: seed seekers get a faceless lifestyle photo from `people/` (never an identifiable face for a fake profile); real users add one from Profile or onboarding (multipart `PATCH /api/auth/me/`, `{"avatar": null}` removes it, the old file is deleted after commit), with a hint that it needn't show their face.
- **Demo app (Android):** `eas.json` profile `preview` builds an installable APK (`npx eas-cli@latest build -p android --profile preview`, package `com.codeen.app`); testers install it from the expo.dev build link. JS-only changes reach it with `npx eas-cli@latest update --channel preview --environment preview --message "…"` (runtime `appVersion`: bump `version` and rebuild after native changes). Its `EXPO_PUBLIC_*` values live in the EAS `preview` environment (`eas env:list --environment preview`), not `.env.local`. Expo Go can't open EAS Updates, and the App Store Expo Go stops at SDK 54, so iPhone users use the web link.
- **Auth:** simplejwt. `POST /api/auth/login/` returns `access`, `refresh` and `user`; `POST /api/auth/register/` needs `password_confirm` and returns only the user (no tokens), so the app logs in right after. `/api/auth/refresh/` rotates the refresh token, so store the new one. All of it lives in `src/lib/api.ts` (client, tokens, single-flight refresh, typed `ApiError`) and `src/lib/auth.tsx` (`AuthProvider` / `useAuth`). Tokens go in `expo-secure-store` (never AsyncStorage); on web, where Secure Store doesn't exist, the access token stays in memory and the refresh token goes in `sessionStorage`, so a reload keeps the session and closing the tab ends it. Google sign-in (prompts/17): `POST /api/auth/google/` takes a Google ID token (`aud` must be in the backend's `GOOGLE_CLIENT_IDS`), finds the user by `User.google_sub` then by email (and links it), and creates an account only when a `role` is sent (Sign up mode); otherwise 404 `no_account` and the app switches to Sign up. `GoogleButton` (`src/components/google-button[.web].tsx`) uses Google Identity Services on web and `@react-native-google-signin/google-signin` in the Android APK, and is hidden in Expo Go, on iOS native, and when `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` is unset. The client sends `Authorization: Bearer <access>` and refreshes once on a 401 before signing out. Role (`seeker` or `host`) lives on the Django `User`.
- **Routing:** signed out: `welcome` (the landing carousel: 3 photos + one line each, yellow "Get started" → sign up, "Log in" link; prompts/17) and `auth?mode=signup|login`, in one `Stack.Protected` group. Signed in: the `(tabs)` group and `verify`, in the other. `(tabs)` uses `Tabs` from `expo-router/js-tabs` (the `expo-router` export is deprecated) with the custom floating `TabBar`; Search is `(tabs)/index` so the tabs own `/` and sign-in lands there. The pages opened from the tabs (`search/[kind]`, `listing/[id]`, `user/[id]`) live inside `(tabs)` as plain screens that `TabBar` gives no button (never `href: null`: in expo-router 58 a hidden screen redirects to the first tab), so the tab bar stays on them. `backBehavior="history"` makes Back return to where they were opened, `TabBar` highlights the current tab, and on those pages keeps the last tab highlighted (React Navigation's tab `history` isn't available here, so it remembers it itself), and they pad their bottom content by `TAB_BAR_CLEARANCE` like the tabs do. The signed-in group has `redirectTo="/welcome"`, so a signed-out visit to `/` (or any signed-in page) lands on the landing page; without it the guard picks the first unguarded route alphabetically (`auth`). Keep `/` out of the signed-out group: if both groups own it, the guard lands on `/(tabs)` (unmatched), and a `<Redirect>` there loops on logout. `style-guide` is dev-only, reachable by URL.
- **Admin:** Django admin handles ID review, reports and moderation. No admin screens in the app.
- **API base URL:** `EXPO_PUBLIC_API_URL`. It is public, so only the URL goes there, never a secret.
- **Styling:** NativeWind v5 release candidate with Tailwind CSS v4: style with `className`, not `StyleSheet`. Theme tokens are defined in CSS (`src/global.css`); there is no `tailwind.config.js`. `nativewind` and `react-native-css` are pinned to matching exact RC versions, and `lightningcss` is pinned through `overrides` in `package.json`; upgrade them together and only on purpose. Check the v5 docs (https://www.nativewind.dev/v5), not v4 examples. Write `--text-*--line-height` tokens as unitless ratios (Figma px / font size), never px: the RC drops the unit and its native runtime multiplies a bare line height by the font size, so `20.8px` renders as 333dp on a phone while web looks fine. On native the RC also redirects every `react-native` import to a wrapper that lacks `AssetRegistry`; `metro.config.js` exempts `expo-asset` (without it every custom font fails to load on a phone), so keep that exemption until react-native-css exports it, and check new native-only failures against this first. On the web dev server, Tailwind only regenerates CSS when `global.css` changes, so a class used for the first time in a new file may be missing until you edit `global.css` or restart with `npx expo start --clear`; check this before debugging a style that "doesn't apply".
- **Design system:** tokens come from Figma file `2BLf9XpQfCQCYErpbHtW5y` (`Roommates/*` variables) and live in the `@theme` block of `src/global.css`: colors, Inter font families, `--text-*` type styles, radii, and `--spacing: 4px` (so `p-4` = 16). Use `<Text variant tone>` for all text and `Button` / `IconButton` / `Card` / `Input` from `src/components/` (`Input` takes a required `label` for screen readers and an `error` string that switches it to the error state), plus `SegmentedControl`, `RoleCard`, `FormAlert`, `Chip`, `Avatar`, `TabBar`, `VerifyShield`, `StepHeader` (back + 4-step progress + title), `CaptureBox` (camera frame with permission states and upload fallback), `VerifyHero`, and the form pieces `Field` (label + hint/helper/error), `Textarea`, `Select` (dropdown that opens a bottom-sheet `Modal`, `checkedValues` for add-to-list pickers), `PhotoGrid` (2×2 picker, max 4), `AvatarEditor` (tap-to-change avatar with camera badge) and `PhotoSourceSheet` (camera / library / remove sheet) and `Toast` (`tone` success/info/error; hugs its text so it never reads as a button), and for Search `SearchTile`, `RoomCard` / `FlatmateCard` (`listing-card.tsx`), `PostcodeSearch`, `FilterSheet`, `MatchGate`, `Loadable` and `WelcomingHome`, for listing details `PhotoPager`, `MatchCard`, `StatTile`, `VerifiedPill` and `HostCard`, and for requests `RequestCard` and `ContactConnect`; `Button variant="inactive"` (with `disabled`) is Figma's grey "Pending" pill; `Chip` takes `selected`, `onPress` (+`single` for radio) and `onRemove` (close icon); `Card variant="panel"` is the borderless centered profile panel. Errors: a field's error goes on its `Input`, a form-level error (wrong credentials, offline, server) goes in `FormAlert` above the CTA; `className` on them is for layout only, never color or type. Never use a hex value, an arbitrary `[..]` value or `fontWeight` outside `global.css`. `src/theme/colors.ts` mirrors only colors needed as JS props and must match `global.css`. The app is dark only. Yellow `highlight` / `on-highlight` (from the user's reference palette, prompts/17) is for the landing CTA only (`Button variant="highlight"`); lavender stays the brand accent. On web the app renders in a centred `max-w-app` (480px) column (`WebColumn` in `_layout.tsx`); a `Modal` sheet renders outside it, so sheets add `webColumn` from `src/lib/web-column.ts`. Icons are the Figma stroke glyphs in `src/components/icon.tsx` (`<Icon name color size strokeWidth />`, rendered with `react-native-svg`); add new ones there from Figma, never from another icon library or emoji. Multi-color illustrations from Figma are saved as `.svg` files in `assets/illustrations/` and rendered with `expo-image` (Metro bundles `.svg` as an asset), so their colors never enter the code. The product name is CoDeen (Figma's "Roommates" labels are working names); show the brand with `<Wordmark />` from `src/components/wordmark.tsx`, lowercase "codeen" in Outfit Black with tight tracking and "deen" in the lavender accent (Outfit is used for the wordmark only, everything else is Inter). The logo is the lavender arch doorway in `assets/logo/codeen-arch.svg`; the app icon, Android adaptive icon layers, splash glyph and favicon in `assets/images/` are exported from it, so change the SVG and re-export rather than editing the PNGs. Details and Figma conflicts: `prompts/03-design-system.md`.

## Search

- `(tabs)/index` is a role-aware landing: a host sees "Seekers who fit your home" (flatmate cards), a seeker sees "Rooms that fit you" (room cards), 3 top matches each. The verify card shows only while `unverified`/`rejected`, and "Create your first listing" only while the user has no ads. The Rooms/Flatmates tiles open `/search/[kind]` (`rooms` | `flatmates`).
- Lists use `GET /api/recommendations/`. It sorts by match % in Python (unscored last), drops dealbreaker failures and takes `postcode` (prefix match on `area` / `preferred_areas`) and `q`, the search box's free text (every word must appear in the title, description, city, area, preferred areas, room type or poster's first name). The Filters sheet's city comes from `places.ts` and its lifestyle chips are schema `habit_tags` (chip copy in `habitFilterLabels`). Its "Show N" button is a live count for the draft filters.
- `LifestyleProfile.get_dealbreakers()` returns `{preference_key: bool}`, the shape `calculate_match` reads. Before plan 11 it returned `*_dealbreaker` keys, so dealbreakers never applied.

## Post an ad

- One `(tabs)/post-ad` screen with a `Looking for a room` / `Room ad` toggle; both roles can post either, it opens on the user's role. Logic (validation, request body) lives in `src/lib/post-ad-form.ts`; location lists in `src/lib/places.ts` (country stored as `"UK"`, like seed data).
- Only room ads have photos (2×2 `PhotoGrid`, at least one required); the seeker form has none. Placeholders in `Input`, `Textarea` and `Select` use `fg-secondary` so they never read as typed values.
- Create is `POST /api/ads/` (JSON), then each photo `POST /api/ads/{id}/photos/`; failed photos get a retry, and success lands on Profile with an "Ad posted" toast (`?posted=1`). Photos are shrunk on the phone by `compressPhoto` (`src/lib/compress-photo.ts`, `expo-image-manipulator`) right after pick or capture: `listing` 1600 px longest edge / JPEG 0.7, `id` (ID and selfie) 2000 px / 0.8, `avatar` 800 px / 0.75 (single photos come from `pickPhoto` in `src/lib/pick-photo.ts`: camera or library, square crop); pickers and camera use `quality: 1` so it is the only encode. The server refuses any image over 10 MB (`backend/core/uploads.py`).
- `Ad` fields from the form: `area` (room ad postcode), `preferred_areas` (seeker postcodes), `languages` (values from schema `languages`), `age` (the poster's own age, one dropdown). Room ads also send `house_rules` (schema `house_rules`, copy in `houseRuleLabels`) and seekers' ads `min_stay_months` / `max_stay_months` (1–36); the server drops whichever doesn't fit the ad type. "Bills included" is the `bills_included` amenity. `habit_tags` are the 9 "My habits" chips. Chip copy and Figma display order live in `lifestyle-labels.ts` (`amenityLabels`, `habitLabels`, `roomTypeLabels`, `inLabelOrder`).

## Listing details

- `/listing/[id]` (Search and Home cards open it) loads `GET /api/ads/{id}/` and renders the room layout (Figma 129:4215) or the flatmate layout (135:5050) by `ad_type`. For room ads `description` is the host bio (the form's "About me" sits under "About you, the host"). `useSaveToggle` overrides are module-wide, so a heart stays in sync across screens.
- Both layouts use `MatchCard` (135:5064), which expands into "Why you match" from `match_breakdown`; `MatchGate` replaces it until all 8 answers are in, and your own ad shows neither nor the CTA. The footer follows `contact_request`: "Request Contact Info" (gated on all 8 answers, then a "Request sent to …" toast), disabled "Pending" (153:8506), disabled "Request declined", and once accepted no footer but `ContactConnect` (137:6828) under the price/name block.

## Requests

- `connections.ContactRequest` (requester → ad; the recipient is `ad.owner`), `pending | accepted | declined`, one per requester and ad, so a decline is final. API: `GET/POST /api/contact-requests/`, `POST …/{id}/accept|decline/` (owner only). Sending needs all 8 lifestyle answers, enforced by the server too. Accepting reveals email + phone **both ways**: the requester sees `owner_contact` on the listing, the owner sees `contact` on the requester's public profile and the request row.
- `(tabs)/requests` lists both directions with `RequestCard` (138:8221). A sent card shows the ad, a received card shows the person plus their newest ad (`requester_ad`); the header bubble counts received requests still pending. "Check it" opens the listing (sent) or `/user/[id]` (received). `/user/[id]` is the public profile page (`GET /api/auth/{id}/public/`). "Copy your profile link" copies `${EXPO_PUBLIC_WEB_URL}/user/{id}` (falls back to the web origin; hidden on native without it). Copy uses `expo-clipboard` (`src/lib/clipboard.ts`).
- Profile has a "Contact details" section: read-only email and an optional phone (`PATCH /api/auth/me/`, validated server-side). `UserViewSet` only lets you change or delete your own account.

## Saved

- `(tabs)/saved` lists `GET /api/ads/favorites/` (active ads only, newest saved first, with `match_percent`; unpaginated) behind a Rooms / Flatmates toggle with counts. Figma has no Saved screen; it is designed from Requests + Search. The list is filtered by `useSaveToggle`'s shared heart state, so unsaving there removes the card at once ("Removed from saved" toast) and a refused unsave brings it back (`toggle(ad, onError)`).

## Matching

- The shared preference schema lives in `backend/core/preferences.py` (fields, options, weights, dealbreaker flag). The app fetches it from `GET /api/schema/` and builds the questionnaire, listing tags and filter chips from it. Never hardcode or copy preference lists into the app. One exception: `src/lib/lifestyle-labels.ts` holds display-only copy (emoji + short chip labels per option value, and question wording per preference), falls back to the schema label, and is never used for logic.
- Scoring runs on the backend only. Each preference has a weight (for example halal kitchen = 5, quiet hours = 3, pets = 1). Dealbreakers are hard filters. For each remaining preference: exact match = full points, close = partial, opposite = zero. Sum weighted points, divide by the maximum, show a percentage.
- The API returns `match_percent` and `match_breakdown`; the app renders the "why you match" breakdown from that and never recalculates the score.
- Scoring must stay transparent and explainable.
- The lifestyle questionnaire (`src/app/lifestyle/[step].tsx`, 8 schema-driven questions with Skip and a Must-have toggle, saved per question via `PATCH /api/profile/lifestyle/`) opens once after sign-up (`/lifestyle/1?from=signup`, triggered by `consumeNewAccount()` in `(tabs)/_layout`) and from Profile (empty-state button, Edit → `?from=profile`). Signup ends at the verify intro, or Search if everything was skipped; edit ends back on Profile.
- Browsing listings never requires answers. Showing a match % or "why you match", and sending a request, require all 8 answers (`completion_percentage === 100`); until then show "Answer the lifestyle questions to see your match" with a link to the questionnaire. Build this into the Search, listing and Requests screens. (Scores over a partial overlap are misleading: one shared answer can read 100%.)
- Candidate extra questions (not built; decide before seeding demo data, since weights must total 100 and every match % shifts): **male visitors** (who visits, not just how often; first pick), **overnight guests**, and maybe **social style** (share meals/iftar vs keep to ourselves). Adding one is backend work (`core/preferences.py`, model fields + migration, rebalanced weights, matching tests) plus a question line in `lifestyle-labels.ts`; existing users drop below the all-answers rule until they answer it.

## ID verification

Mock flow: in the app, `/verify/document → scan → selfie → review → done` (`src/app/verify/`, state in memory only via `src/lib/verify-flow.tsx`; `/verify` is the post-questionnaire intro). Photos come from a live `expo-camera` preview, with an `expo-image-picker` library fallback, and are only ever sent to the server. The user picks a `document_type` (`passport`, `driving_licence`, `national_id`; labels from `/api/schema/` → `verification_document_types`) and uploads an ID and a selfie (`POST /api/verification/`), which sets their status to `pending` right away; a verified user can't resubmit, and a second submit while pending is refused. Status is `unverified`, `pending`, `verified` or `rejected`. An admin approves or rejects in Django admin, and every status change (list action or change form) goes through `VerificationRequest.approve` / `reject` so the user's status stays in sync. The app shows the status and a Verified badge from `verification_status`. Use test data only, never real ID documents. ID photos are never returned by the API or shown in the app. `approve` / `reject` (and deleting a request or its user) delete the ID and selfie from storage once the change commits; the request row keeps the status history. Any real provider (Didit sandbox, Stripe Identity) must sit behind the same status field.

## Commands

App (run in `ui/`):

```bash
npx expo install <package>  # ALWAYS use instead of npm install: resolves SDK-compatible versions
npx expo start              # dev server (scan the QR code with Expo Go)
npx expo lint               # lint
npx tsc --noEmit            # type check
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
npx eas-cli@latest <cmd>    # EAS builds, submits, and updates (use instead of bare `eas`)
```

Backend (run in `backend/` with the venv active): `python manage.py runserver 0.0.0.0:8000` (so a phone on the same Wi-Fi can reach it), `python manage.py migrate`, `python manage.py seed_data` (`--clear` wipes ads, photos and non-admin users first), `python manage.py test`.

## Expo

- Expo ships breaking changes every SDK release, so don't trust memory. Before touching an Expo, EAS, or React Native API, check the `expo` major version in `package.json` and read `https://docs.expo.dev/versions/v<major>.0.0/`. For anything else, start from https://docs.expo.dev/llms.txt and follow its links.
- Routes live in `src/app/`: every file is a screen and `_layout.tsx` files define navigators. Keep components, hooks, API client and utils outside `src/app/`. No Expo API routes: all server logic lives in Django.
- `ios/` and `android/` are generated. Never create or edit them by hand; configure native behavior in `app.json` and config plugins.
- SDK 58 replaces the global `fetch` on iOS/Android with `expo/fetch`, which rejects React Native's `{ uri, name, type }` FormData parts. Upload files as `new File(uri)` from `expo-file-system` (a Blob it can read); on web, append the picker's `file` or a Blob. `api.ts` logs the real cause of a pre-response fetch failure in development, so check the Metro log before assuming the network is down.
- The Must goal is Expo Go on a real phone, so only use libraries bundled in Expo Go. Ask before adding anything that needs a development build. The one exception so far is `@react-native-google-signin/google-signin` (Android APK only, lazily required so Expo Go never loads it); adding or upgrading it needs a new APK build.

## Rules

- The Django API is the source of truth. The app never stores business data locally except tokens and small UI conveniences.
- Keep one typed API client (for example `src/lib/api.ts`) for all requests, auth headers and token refresh. Screens don't call `fetch` directly.
- API types follow the backend serializers. If the app needs a field the API doesn't have, change the backend serializer rather than working around it in the app.
- Secrets (Django `SECRET_KEY`, database URL, R2 keys) live only in `backend/.env`. Never put them behind `EXPO_PUBLIC_`, which is bundled into the app. Never commit `.env`. Keep variable names, without values, in `.env.example`.
- Never show another user's email, phone or full last name; use `display_name` from the API. The one exception: email and phone go to the other side of an accepted contact request, and only through the API's `contact` / `owner_contact` fields.
- Backend changes need a migration and must pass `python manage.py check` and the tests before they're done.
- Ask before adding a dependency or service, changing a model once real data exists, or deleting data. Prefer Expo modules over third-party libraries.
- Never rely on memory for third-party tools, services or packages (Render, Neon, Cloudflare R2, Django, DRF, npm/pip packages, CLIs). Before installing, configuring, deploying, or writing config or setup steps for one, fetch its current official docs, and check its installed or latest version. Before installing a package or CLI, confirm it comes from the official publisher. Follow the docs over memory when they disagree, and mention any deprecation you find. In the report, link the doc pages used. If a page can't be fetched, say so and mark that part unverified.
- Never use or suggest a deprecated command, flag, API or package. Before giving the user a CLI command or running one, check its current `--help` or official docs (e.g. `npx eas-cli@latest <cmd> --help`), and use the replacement it names (e.g. `eas env:set`, not `eas env:create`).
- Whenever you need input from the user, ask through your tool's built-in question panel so they pick from options instead of typing. Give two to four clear options with the recommended one first. Fall back to plain text only if no such panel exists.

## How we build features

For a new feature or a change across several files. Small fixes and questions skip this.

1. **Understand.** Read the code involved, on both the app and API side. Open an earlier plan only if this feature builds directly on it (pick by file name). Read the current docs for the APIs you'll use, and load a matching skill if one exists. Don't write version-specific APIs from memory.
2. **Ask.** If a real decision is unclear (scope, visible behavior, data shape), ask in the question panel, batching questions into one round and following up only if the answers raise new ones. Pick defaults for the rest and list them. If a decision in this file looks wrong, raise it instead of changing it.
3. **Plan.** Copy `prompts/TEMPLATE.md` to `prompts/NN-feature-name.md` (next number) and fill it in. The plan must be self-contained, so a fresh session can build it from this file plus the plan alone.
4. **IMPORTANT: stop and wait.** Write no code until the user approves the plan. Ask for approval in the question panel (approve, or request changes). If they request changes, update the plan and ask again. On approval, set `Status: approved`.
5. **Build** step by step, checking each one. If a step turns out wrong, stop and explain instead of redesigning.
6. **Close out.**
   - Run the plan's Verification and give the report described under Reporting.
   - Add a short `## Result` to the plan and set `Status: done`.
   - Pushing to `main` redeploys the web build and the Android update (see Deploy). If the API changed too, push it first and wait until Render has deployed it. Confirm the workflow run passed. Put the deploy's result under Verified.
   - Update this file: put each lasting decision in the section it belongs to. Replace or remove rules that are no longer true instead of appending. Keep this file under 150 lines.

## Building from designs

Designs are attached in the chat. Screens must match them exactly: layout, spacing, sizes, colors, type, radii, icons, and copy.

- Icons, fonts, and brand images come from `assets/` or the chosen icon library, never recreated from a screenshot. Sample listing photos may be remote placeholder images. If an asset is missing, use a marked placeholder and list it.
- Map every color, font, spacing value, and radius to a design-system token. List values with no token in the plan as proposed new tokens instead of hardcoding them. When creating the design system itself, derive the tokens from the designs.
- **Missing variations** (a state, role, error, empty or loading view, or a step the designer didn't draw): design it in the plan from what exists, so it reads as part of the CoDeen flow, and don't block on the designer.
  - Use only the current palette, type styles and components, and copy the nearest designed pattern (e.g. an empty state reuses the panel card). Add no new colors, gradients, shadows or decorative assets.
  - Keep contrast accessible (WCAG AA): text at least 4.5:1 against its actual background (3:1 for 18px+ bold or 24px+ text), icons and control borders at least 3:1. State the ratio in the plan for any pairing the designs don't already use.
  - Never use color as the only signal: pair status colors (`accent`, `alert`, `verified`) with words.
  - Keep it clean: one emphasis per element, short plain copy in the designs' voice, and the designed spacing rhythm.
  - Mark each one "designed here" in the plan and list it for the designer to review.
- UI plans describe the design (elements, states, tokens, assets) well enough to build without the image. If building in a new session, ask for the design to be attached again.
- After building, compare the screen with the design (web build screenshot, Android emulator, or a phone screenshot from the user). List every difference, fix, and repeat. Report which values were estimated from an image.

## Reporting

End every piece of work that changes code (features and fixes, not answers to questions) with this report. Use these headings in this order, and leave out any section that would be empty.

- **Done:** one line on the outcome, then the files changed and what changed in each.
- **Verified:** each check with ✅ or ❌ and its evidence (command output, screenshot). List what wasn't checked as ❌ with the reason. Never mark something ✅ without running it.
- **You need to:** numbered actions only the user can take, such as keys, Render or Neon settings, admin steps, or assets to provide.
- **Test it yourself:** numbered steps to reproduce the result from a fresh start, ending with `Expected:` and what the user should see.
- **Notes:** defaults picked, trade-offs, and anything left for later.

## Checks

- App: lint and type check pass before any task is called done.
- Backend: `python manage.py check`, `makemigrations --check`, and tests pass.
- Screens that load data handle loading, error, and empty states.
- Auth flows are tried with an expired access token, not just a fresh login.

# CoDeen: backend project brief for the coding agent

You are helping me build the **backend** of CoDeen. Read this whole brief before writing any code. When something here is unclear or conflicts with what you see in the repo, ask me instead of guessing.

## 1. What CoDeen is
CoDeen is a mobile app (React Native + Expo) for **Muslim women, many of them immigrants, looking for a shared house or a room to rent**. It is a **women-only, faith-first, verified-ID community**. Users are matched on faith, routine and everyday habits, such as prayer, halal kitchen, tidiness, sleep and smoking.

It is a 2-week hackathon project. A team of 5 builds it: 1 frontend, **1 backend (me)**, 1 designer, 2 flex. The demo runs on real phones through Expo Go against a **deployed** API. Speed, simplicity and a working demo matter more than perfection.

## 2. My role and your role
- I own the Django backend: models, serializers, viewsets, auth, listings/ads API, filters, matching endpoint, permissions, Django admin, deployment.
- You write the code in my cloned repo (`backend/` folder), explain what you did in plain words (I am still learning Django terms), and tell me exactly which commands to run.
- Work in **small steps, one ticket at a time**. After each step tell me what changed, how to test it, and what is next.

## 3. Tech stack (do not swap without asking)
- Python 3.11+, **Django + Django REST Framework**
- **PostgreSQL** (hosted on Neon or Supabase), via `dj-database-url`
- Auth: **djangorestframework-simplejwt** (JWT access + refresh)
- Filtering: **django-filter**
- API docs: **drf-spectacular** (Swagger at `/api/docs/`). This is the contract the frontend builds against, so keep it accurate.
- CORS: **django-cors-headers**
- Deployment: **Render** free web service (`gunicorn` + `whitenoise`), auto-deploys from the GitHub `main` branch
- Image storage: **django-storages** with Cloudflare R2 or Cloudinary (never the server disk, because Render wipes it on deploy)
- Settings come from **environment variables** (`SECRET_KEY`, `DEBUG`, `ALLOWED_HOSTS`, `DATABASE_URL`, CORS origins, storage keys). **Never commit secrets.** `.env` is in `.gitignore`.
- Matching: a plain **rule-based weighted score in Python**. No ML and no AI.

## 4. Single source of truth: the preference schema
The file `backend/core/preferences.py` (ticket RM-02) defines every lifestyle question, its options, weight, whether it is ordered, and whether it can be a dealbreaker. **Everything must read from it**: the questionnaire API, model choices, filters, scoring, and validation. Never hardcode a preference or option anywhere else. If the schema must change, change that one file.

The 8 preferences and their weights (percent, summing to 100):
| key | weight | options (in scale order) |
|---|---|---|
| prayer | 20 | not_a_focus, sometimes, five_daily, daily_congregation |
| kitchen | 20 | no_preference, halal_meat_only, strict_halal_no_alcohol |
| cleanliness | 15 | relaxed, fairly_tidy, spotless |
| sleep | 15 | early_bird, flexible, night_owl |
| guests | 10 | rarely, occasionally, often |
| smoking | 10 | never, outside_only, yes |
| pets | 5 | no_pets, fine_with_pets, have_pets |
| noise | 5 | quiet, moderate, lively |

Rules:
- A user may **skip** any question, so every preference field is nullable. A skipped preference is left out of scoring.
- Questionnaire answers are **private**. Never expose another user's raw answers. Only the match result and breakdown are shown.
- `preferences.py` also holds the shared lists for the ad form: ad types, room types, amenities, occupations, habit tags, roles, and verification statuses. Reuse them.
- Expose the whole schema at `GET /api/schema/` using `schema_for_api()`, so the app can build its questionnaire and filter chips from it.

## 5. The product, as the prototype shows it
- **Sign up / log in** with email and password. The user picks a role, **Seeker** ("I'm looking for a room") or **Host** ("I have a room to share"). The app says "You can verify your ID after sign-up".
- **Lifestyle questionnaire**: 8 steps with a progress bar and a Skip option.
- **Search**: a country selector (the prototype shows New Zealand, and prices in £), then two modes: **Search rooms** ("Browse homes and see your match") and **Search roommates** ("Find people who fit how you live").
- **Recommended for you**: cards with a **match %**, a **Verified ID** badge, the monthly price, the title, the location (for example "Walthamstow E17, London") and the owner's first name plus initial.
- **Saved** tab: favorited rooms and roommates.
- **Profile**: avatar, role, Verified ID badge or status, "My ads", "My lifestyle" (editable).
- **Post ad** with two tabs, **"Room ad"** and **"Looking for a room"**. Fields: up to 4 photos, title, description, room type (one room, double room, studio, ensuite room), preferred amenities (multi-select: disabled access, balcony, terrace, garden, parking, bike storage, washing machine, fast WiFi, ensuite, furnished, near station, near mosque), budget or rent per month, age, occupation (student or professional), and habit tags (multi-select).

## 6. Data model (starting point, refine as we go)
- **User**: custom user model (`AbstractUser`), **email as the login**, `role` (seeker or host), `first_name`, `last_name`, `country`, `city`, and `verification_status` (unverified, pending, verified, rejected).
- **LifestyleProfile**: one-to-one with User. One nullable `CharField` per preference, with choices from `preferences.py`.
- **Ad**: `owner` (FK User), `ad_type` (room_ad or looking_for_room), title, description, `room_type`, `amenities` (list), `price_per_month` (rent for a room ad, budget for a looking-for-room ad), `currency`, `country`, `city`, `area` or postcode, `available_from`, `age`, `occupation`, `habit_tags` (list), `is_active`, and timestamps.
- **AdPhoto**: FK Ad, image (stored in R2 or Cloudinary), order. Max 4 per ad.
- **Favorite**: FK User and FK Ad, unique together.
- **VerificationRequest**: FK User, `id_document` image, `selfie` image, `status` (pending, verified, rejected), reviewer notes, timestamps. **These images are private and must never be returned by any public API.**
- **Review** (Should): FK Ad or host, FK reviewer (Seekers only), one per listing, star rating plus short structured answers.
- **Report** (Should): reporter, reported user or ad, reason, status (visible in admin). Block is a Could item.

Use a Postgres-friendly list approach for amenities and habit tags (`ArrayField` or `JSONField`), and make them filterable.

## 7. API (all under `/api/`, documented in Swagger)
- `GET /api/health/`
- `GET /api/schema/`: the preference schema and choice lists
- `POST /api/auth/register/` (with role), `POST /api/auth/login/`, `POST /api/auth/refresh/`, `GET/PATCH /api/auth/me/`
- `GET/PUT /api/profile/lifestyle/`: save and fetch my questionnaire answers
- `GET/POST /api/ads/`, `GET/PATCH/DELETE /api/ads/{id}/`: list with filters, create, detail. Only the owner can edit or delete.
- `POST/DELETE /api/ads/{id}/photos/`: photo upload
- Filters on `GET /api/ads/`: `ad_type`, `country`, `city`, `min_price`, `max_price`, `room_type`, `amenities`, `available_from`, and lifestyle fields (for example `?smoking=never&kitchen=strict_halal_no_alcohol`)
- `GET /api/recommendations/`: ads sorted by match % for the logged-in user, each with a breakdown. Support `?ad_type=room_ad` and `?ad_type=looking_for_room`, which map to "Search rooms" and "Search roommates".
- Ad list and detail responses include `match_percent` and `match_breakdown` for the logged-in user, plus the owner's `verified` flag.
- `GET/POST/DELETE /api/favorites/`
- `POST /api/verification/` (ID and selfie upload), `GET /api/verification/status/`
- `POST /api/ads/{id}/reviews/`, `POST /api/reports/` (Should-have)

## 8. Matching algorithm (explainable, no ML)
For the current user (A) and another user's ad owner (B):
1. Take each preference where **both** users answered. Skip the rest.
2. **Dealbreakers** act as hard filters: if A marked a preference as a must-have and B's answer is not acceptable, exclude that ad (or heavily penalize it).
3. For each compared preference, `agreement` is 1.0 for an exact match, partial credit by distance on the scale for ordered preferences (use `agreement()` in `preferences.py`), and 0 for opposite.
4. `points = weight * agreement`. `max_points = sum of weights of the compared preferences`.
5. `match_percent = round(100 * sum(points) / max_points)`. If nothing can be compared, return `null`.
6. Return a **per-preference breakdown** (key, A's answer, B's answer, agreement, points) so the app can show "why you match" and highlight the differences.

Implement the scoring as a **pure Python function** with no Django or database imports, and unit-test it on at least 5 example profiles (ticket RM-10).

## 9. Security, privacy and trust rules
- Women-only community. Verification status is shown as a **Verified ID badge** on profiles and ads.
- ID and selfie images are **never public**. Only admins can see them (in Django admin).
- Check permissions on every endpoint. Users edit only their own ads and profile. Validate required fields.
- Don't expose emails, exact addresses or private answers to other users.
- ID verification is **mocked**: uploading creates a `pending` request, and an admin changes it to `verified` in Django admin, which flips the badge. Use test data only, never real ID documents.

## 10. Django admin
Customize it for the demo: review verification requests with approve and reject actions, handle reports, and moderate ads. Use `list_display`, `list_filter` and search on the main models.

## 11. Build order (follow my tickets)
- **Day 1–2:** RM-02 preference schema, RM-03 Django setup (DRF, simplejwt, CORS, env-based settings, drf-spectacular), RM-04 deploy to Render with Neon and `/api/health/`
- **Day 3–7:** RM-05 models and migrations, RM-06 auth API, RM-07 questionnaire API, RM-08 ads API, RM-09 photo upload
- **Day 8–12:** RM-25 filters, RM-26 and RM-27 recommendations and match data on responses, RM-28 verification, RM-29 reviews, RM-30 reports, RM-31 permissions pass, RM-35 admin
- **Day 12:** feature freeze. No new features after it.
- Seed data (RM-22, RM-32): 15 to 20 realistic fake ads and about 10 profiles, loaded through a fixture or a management command.

## 12. Out of scope (don't build)
Real-time chat, real payments or rent processing, production-grade ID verification, roommate agreement templates, community groups, rent-split calculators, and ML-based matching. Could-haves (maps, inquiry form, Stripe test mode, photo blur, LLM summaries) come only if I say so.

## 13. Code conventions and workflow
- Folder layout: `backend/` (Django project) and `app/` (Expo app, not my concern). Keep apps small and named by purpose: `accounts`, `profiles`, `ads`, `matching`, `verification`, `core`.
- Use serializers and viewsets, `django-filter` filtersets, and drf-spectacular annotations (`extend_schema`) so Swagger stays correct.
- Keep the code simple and readable. Add short comments for non-obvious logic. Prefer boring and standard over clever.
- Git: never push to `main`. Work on a branch such as `backend/rm-06-auth`, with small commits and clear messages, and open a pull request for review.
- A ticket is "done" when it is merged through a PR, deployed, and checked on a real phone.
- Write a few tests for the scoring, permissions and key endpoints (`pytest-django` or Django's test runner).

## 14. How to answer me
1. Start by restating the ticket you're doing and the plan, in 3 to 5 lines.
2. Make the changes.
3. Tell me, in plain language, what each new file or concept is.
4. Give the exact commands to run (migrations, tests, server), and how to check it works (a curl call or the Swagger page).
5. If a decision affects the frontend, designer or other teammates (field names, response shapes), flag it so I can tell them.

**First task:** confirm you've read this brief and have looked at the repo's current state. Then do RM-03: set up the Django project in `backend/` with DRF, simplejwt, CORS, drf-spectacular, django-filter, environment-based settings, and a working `/api/health/`, and tell me how to run it.

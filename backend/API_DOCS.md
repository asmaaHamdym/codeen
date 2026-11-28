# CoDeen Backend API - Quick Reference for Frontend Team

## Base URL
```
Development: http://localhost:8000/api/
Production:  https://your-render-app.onrender.com/api/
```

## Authentication
- **JWT** (djangorestframework-simplejwt)
- Login: `POST /auth/login/` → returns `access` + `refresh` tokens
- Include in headers: `Authorization: Bearer <access_token>`
- Token expiry: 60 min (access), 7 days (refresh)

---

## Endpoints Overview

### 🔐 Auth (`/api/auth/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/register/` | Register new user (email, first_name, role, password) |
| POST | `/auth/login/` | Get JWT tokens + user data |
| POST | `/auth/google/` | Google sign-in: `{id_token, role?}` → same body as login (201 when created). Unknown Google account without `role` → 404 `{"code": "no_account"}`; bad/unverified token → 400. Needs `GOOGLE_CLIENT_IDS` |
| POST | `/auth/refresh/` | Refresh access token |
| GET/PUT/PATCH | `/me/` | Current user's profile. `phone_number` optional: 7–20 of digits, spaces, `+ - ( )`, at least 7 digits; trimmed. `avatar`: send the image as a multipart `PATCH` (max 10 MB), or JSON `{"avatar": null}` to remove it; the old file is deleted |
| GET | `/{id}/public/` | Someone's public profile page (see below) |
| POST | `/logout/` | Blacklist refresh token |
| POST | `/register_device/` | Register push notification token |

### 👤 Profile & Questionnaire (`/api/profile/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/profile/lifestyle/` | Get current user's lifestyle profile |
| PUT/PATCH | `/profile/lifestyle/` | Update answers (partial allowed) |

**8 Preference Fields** (all nullable = skipped):
- `prayer`, `kitchen`, `cleanliness`, `sleep`, `guests`, `smoking`, `pets`, `noise`
- Each has `*_dealbreaker` boolean flag

### 📋 Schema (`/api/schema/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/schema/` | **Complete schema** - use this to build questionnaire & filter chips |

Returns:
```json
{
  "preferences": [{ "key", "weight", "label", "description", "options": [{value,label,order}], "ordered", "dealbreaker_allowed" }],
  "ad_types": [{value,label}],
  "room_types": [{value,label}],
  "amenities": ["disabled_access", "balcony", ...],
  "occupations": [{value,label}],
  "habit_tags": ["prays_five_daily", "non_smoker", ...],
  "house_rules": ["no_smoking", "no_alcohol", "shoes_off", ...],
  "languages": [{value,label}],
  "verification_statuses": [{value,label}],
  "verification_document_types": [{value,label}],
  "user_roles": [{value,label}]
}
```

### 🏠 Ads (`/api/ads/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/ads/` | List ads (paginated, filtered) |
| POST | `/ads/` | Create ad |
| GET | `/ads/{id}/` | Ad detail |
| PATCH/DELETE | `/ads/{id}/` | Update/delete own ad |
| POST | `/ads/{id}/photos/` | Upload photo (max 4) |
| DELETE | `/ads/{id}/photos/` | Delete photo (`{"photo_id": 1}`) |
| GET | `/ads/my_ads/` | Current user's ads |
| POST | `/ads/{id}/favorite/` | Toggle favorite |
| GET | `/ads/favorites/` | Your favorited active ads, newest saved first, with `match_percent` (unpaginated list) |
| GET | `/favorites/` | Same as above (alt route) |

**Query Params for `/ads/` and `/recommendations/`**:
- `ad_type=room_ad` or `looking_for_room`
- `country`, `city`, `room_type`, `occupation`
- `price_per_month__gte`, `price_per_month__lte`
- `available_from__gte`, `available_from__lte`
- `amenities=balcony,fast_wifi` and `habit_tags=halal_kitchen,non_smoker` (comma list; the ad must have every tag)
- `verified_only=true`
- `search=keyword`
- `ordering=-price_per_month,available_from,created_at`

### 🎯 Recommendations / Matching (`/api/recommendations/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/recommendations/` | Other users' active ads, best match first |

Sorted by `match_percent` (highest first, unscored ads last, ties newest first), then paginated
(20 per page). Ads that fail either user's dealbreaker are left out. Extra param:
`postcode=E17` keeps room ads whose `area` starts with it and seeker ads with a
`preferred_areas` entry that starts with it. `ordering=` is ignored here.

**Response includes** (in addition to ad fields):
```json
{
  "match_percent": 85,
  "match_breakdown": [
    {"key": "prayer", "label": "Prayer routine", "user_a": "five_daily", "user_b": "five_daily", "agreement": 1.0, "points": 20.0, "weight": 20, "skipped": false},
    ...
  ]
}
```
> **Note**: Matching only works when BOTH users have completed lifestyle profiles. Returns `null` if either profile incomplete.

### 🛡️ Verification (`/api/verification/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/verification/` | Submit `document_type` + `id_document` + `selfie` (multipart/form-data). Sets the user to `pending`. |
| GET | `/verification/status/` | Current verification status |
| GET | `/verification/my-requests/` | History of requests |

**Status values**: `unverified`, `pending`, `verified`, `rejected`

**`document_type`** (optional, default `passport`): `passport`, `driving_licence`, `national_id`; labels in `/schema/` → `verification_document_types`.

### 🤝 Contact requests (`/api/contact-requests/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/contact-requests/` | Your sent and received requests (not paginated). Received + pending first, then newest activity |
| POST | `/contact-requests/` | `{"ad": 23}` → 201. 400 for your own ad, an inactive ad, a repeat request (any status; a decline is final), or lifestyle answers below 100% |
| POST | `/contact-requests/{id}/accept/` | Ad owner only (403 otherwise); 400 unless pending |
| POST | `/contact-requests/{id}/decline/` | Same rules as accept |

Each row:
```json
{
  "id": 4, "status": "pending|accepted|declined", "direction": "sent|received",
  "created_at": "...", "updated_at": "...", "responded_at": null,
  "ad": { /* Ad (List) */ },
  "other_user": { /* User (Public) */ "age": 30 },
  "requester_ad": null,          // received only: the requester's newest active ad
  "match_percent": 82,           // vs `ad` (sent) or `requester_ad` (received)
  "contact": null                // {"email", "phone_number"} of other_user once accepted
}
```
Email and phone are only ever returned to the two people on an **accepted** request, both ways:
here (`contact`), on `GET /ads/{id}/` (`owner_contact`) and on `GET /auth/{id}/public/` (`contact`).

**Public profile** `GET /auth/{id}/public/` (signed in; 404 for staff or inactive users): User (Public)
fields plus `age`, `lifestyle` (answers by preference key), `ads` (their active ads, Ad (List)) and `contact`.

### 📝 Reviews & Reports (`/api/reviews/`, `/api/reports/`)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET/POST | `/reviews/` | List/create reviews (Should-have) |
| GET | `/reviews/my_reviews/` | Reviews written by me |
| GET | `/reviews/received_reviews/` | Reviews on my ads |
| GET/POST | `/reports/` | Report user or ad |
| GET | `/ads/{ad_id}/reviews/` | Reviews for specific ad |

---

## Key Data Structures

### User (Public)
```json
{
  "id": 1,
  "display_name": "Aisha K.",
  "avatar": "/media/avatars/...",
  "role": "seeker|host",
  "country": "UK",
  "city": "London",
  "verification_status": "verified",
  "is_verified": true,
  "created_at": "2026-01-15T10:30:00Z"
}
```

### Ad (List)
```json
{
  "id": 1,
  "title": "Bright Single Room Near Mosque",
  "ad_type": "room_ad",
  "room_type": "single_room",
  "price_per_month": "650.00",
  "currency": "GBP",
  "country": "UK",
  "city": "London",
  "area": "SW1",
  "preferred_areas": ["SW10", "N1"],
  "available_from": "2026-02-01",
  "age": 25,
  "occupation": "professional",
  "languages": ["arabic", "english"],
  "primary_photo": {"id": 1, "image": "/media/ads/...", "is_primary": true},
  "owner_name": "Aisha K.",
  "owner_avatar": "/media/avatars/...",
  "owner_verified": true,
  "is_favorited": false,
  "match_percent": 85,
  "is_featured": false,
  "created_at": "2026-01-15T10:30:00Z"
}
```

Field notes (create/update validation):
- `area`: a room ad's postcode, trimmed and upper-cased.
- `preferred_areas`: a seeker's postcodes, up to 20, each a UK postcode or outward code (`SW10`, `N1 9AB`); upper-cased and de-duplicated.
- `languages`: up to 10 values from `/schema/` → `languages`; de-duplicated.
- `age`: the poster's own age, 18–99, optional.
- `habit_tags`: values from `/schema/` → `habit_tags`.
- `amenities`: values from `/schema/` → `amenities`; `bills_included` shows as "· bills included" next to the rent.
- `house_rules`: room ads only, values from `/schema/` → `house_rules`; de-duplicated. Dropped on a `looking_for_room` ad.
- `min_stay_months` / `max_stay_months`: seekers' ads only, 1–36, min ≤ max, both optional. Dropped (null) on a `room_ad`.

### Ad (Detail) - adds:
```json
{
  "description": "...",
  "amenities": ["fast_wifi", "near_mosque", "furnished"],
  "habit_tags": ["early_sleeper", "prays_five_daily"],
  "house_rules": ["no_smoking", "shoes_off"],
  "min_stay_months": null,
  "max_stay_months": null,
  "photos": [...],
  "owner": {...},
  "match_breakdown": [...],
  "contact_request": {"id": 4, "status": "pending"},  // your own request on this ad, or null
  "owner_contact": null,                               // {"email", "phone_number"} once accepted
  "views_count": 42
}
```

### Lifestyle Profile
```json
{
  "prayer": "five_daily",
  "kitchen": "strict_halal_no_alcohol",
  "cleanliness": "spotless",
  "sleep": "early_bird",
  "guests": "rarely",
  "smoking": "never",
  "pets": "no_pets",
  "noise": "quiet",
  "prayer_dealbreaker": true,
  "kitchen_dealbreaker": true,
  "cleanliness_dealbreaker": false,
  "sleep_dealbreaker": false,
  "guests_dealbreaker": false,
  "smoking_dealbreaker": false,
  "pets_dealbreaker": true,
  "noise_dealbreaker": false,
  "completion_percentage": 100,
  "completed_at": "2026-01-15T10:30:00Z"
}
```

---

## Quick Start for Frontend

1. **Load schema** on app start: `GET /api/schema/` → build questionnaire dynamically
2. **Register/Login** → store tokens securely
3. **Complete profile**: `PATCH /api/profile/lifestyle/` (can skip questions)
4. **Browse ads**: `GET /api/ads/?ad_type=room_ad&city=London`
5. **Get matches**: `GET /api/recommendations/?ad_type=room_ad` → shows `match_percent`
6. **Create ad**: `POST /api/ads/` (requires host role)
7. **Verify**: `POST /api/verification/` with `id_document` + `selfie` files

---

## Test Credentials (Development)
```
Admin: admin@codeen.app / admin123
Test users: user1@codeen.test ... user10@codeen.test / testpass123
```

Run seed data: `python manage.py seed_data --users 10 --ads 20`

---

## Swagger / OpenAPI
- **Swagger UI**: `http://localhost:8000/api/docs/`
- **OpenAPI Spec**: `http://localhost:8000/api/openapi/`

---

## Notes for Frontend
- All images served from `/media/` in dev, Cloudflare R2 in prod
- Pagination: `{count, next, previous, results[]}` format
- Errors: `{detail: "..."}` or field-specific `{field: ["error"]}`
- Dealbreakers = hard filters (match% = 0 if violated)
- Match% only calculated when both users have answered the same preferences
- `match_breakdown` explains exactly how score was computed
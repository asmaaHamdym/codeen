# CoDeen

A women-only, faith-first app that helps Muslim women, many of them immigrants, find a shared home or a room to rent. Members are matched on faith, routine and everyday habits, not just price and location.

## Features

- **Two roles:** hosts list a room, and seekers look for one. Either can post an ad.
- **Lifestyle matching:** eight questions (prayer, kitchen, cleanliness, sleep, guests, smoking, pets and noise) produce a match percentage and a "Why you match" breakdown. Any answer can be marked as a must-have.
- **Search:** recommended ads, with keyword search and filters.
- **Contact requests:** email and phone details are shared both ways only after a request is accepted.
- **ID verification:** members submit an ID and a selfie, an admin reviews them, and approved members get a Verified badge. The images are deleted after review.
- **Saved ads, public profiles and profile photos.**

## Tech stack

| Part | Built with |
|---|---|
| App (Android and web) | React Native, Expo SDK 58, Expo Router, NativeWind v5, TypeScript |
| API | Django 6, Django REST Framework, simplejwt |
| Database | PostgreSQL on Neon, or SQLite for local development |
| Photo storage | Cloudflare R2, or local files for development |
| Hosting | Render (API), EAS Hosting (web app) |

## Project structure

```
backend/        Django REST API
  accounts/       users, login, Google sign-in
  profiles/       lifestyle answers
  ads/            room and seeker ads, photos, demo data
  matching/       recommendations, reviews, reports
  connections/    contact requests
  verification/   ID verification
  core/           settings, URLs, shared preference schema
ui/             Expo app
  src/app/        screens (file-based routes)
  src/components/ shared components
  src/lib/        API client, auth, form logic
render.yaml     Render deployment
```

## Run it locally

You need Python 3.12 or newer, Node.js and npm.

### 1. Start the API

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python manage.py migrate
python manage.py createsuperuser
python manage.py seed_data       # optional: demo users and ads
python manage.py runserver
```

Without a `DATABASE_URL`, the API uses a local SQLite file. Check which database `.env` points to before you run `migrate` or `seed_data`. `seed_data --clear` deletes every ad and every non-superuser account.

- API docs (Swagger): http://127.0.0.1:8000/api/docs/
- Admin panel, for ID reviews and reports: http://127.0.0.1:8000/admin/
- Health check: http://127.0.0.1:8000/api/health/

### 2. Start the app

In a second terminal:

```bash
cd ui
npm install
cp .env.example .env.local
npm run web                      # or: npm run android
```

To use a physical phone:

1. Set `EXPO_PUBLIC_API_URL` to your computer's LAN address, for example `http://192.168.1.20:8000`.
2. Add that IP address to `ALLOWED_HOSTS` in `backend/.env`.
3. Start the API with `python manage.py runserver 0.0.0.0:8000`.

## Environment variables

Never commit `.env` files. The full lists are in [backend/.env.example](backend/.env.example) and [ui/.env.example](ui/.env.example).

**API (`backend/.env`)**

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | Django secret key |
| `DEBUG` | `True` locally, `False` in production |
| `ALLOWED_HOSTS` | Allowed hostnames, comma separated |
| `CORS_ALLOWED_ORIGINS` | Web origins allowed to call the API, comma separated |
| `DATABASE_URL` | PostgreSQL connection string; leave unset for SQLite |
| `AWS_*` | Cloudflare R2 storage; leave unset for local files |
| `GOOGLE_CLIENT_IDS` | OAuth client IDs for Google sign-in (optional) |

**App (`ui/.env.local`)**

These values are bundled into the app, so never put a secret here.

| Variable | Purpose |
|---|---|
| `EXPO_PUBLIC_API_URL` | Address of the API |
| `EXPO_PUBLIC_WEB_URL` | Address of the web app, used for profile links (optional) |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google web client ID (optional) |

## Tests and checks

```bash
# In backend/. The empty DATABASE_URL keeps tests on local SQLite.
DATABASE_URL= python manage.py test --parallel 4

# In ui/
npm run lint
npx tsc --noEmit
```

## Changing the lifestyle questions

The questions, options and match weights are defined in [backend/core/preferences.py](backend/core/preferences.py). The app loads them from `/api/schema/`, so don't copy the lists into the app. Short display labels are in [ui/src/lib/lifestyle-labels.ts](ui/src/lib/lifestyle-labels.ts).

## Deployment

**API:** [render.yaml](render.yaml) is a Render Blueprint. Create a Blueprint from this repo and enter `DATABASE_URL` and the R2 keys in the Render dashboard. Each push to the connected branch then redeploys the API and runs migrations. Set `SEED_DEMO_DATA` to `false` if you don't want demo ads in an empty database.

**Web app:** set `EXPO_PUBLIC_API_URL` to the deployed API, then run this in `ui/`:

```bash
npx expo export -p web
npx eas-cli@latest deploy --prod
```

Add the web app's address to `CORS_ALLOWED_ORIGINS` on Render.

**Android test build**, in `ui/`:

```bash
npx eas-cli@latest build -p android --profile preview
```

## More documentation

- [API reference](backend/API_DOCS.md)
- [App architecture and design decisions](ui/AGENTS.md)
- [Demo photo credits](backend/ads/seed_photos/CREDITS.md)

## Origins

CoDeen began as a two-week team hackathon project. Thank you to everyone who contributed to the original version.

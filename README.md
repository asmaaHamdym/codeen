# CoDeen

A women-only, faith-first app that helps Muslim women, many of them immigrants, find a shared home or a room to rent. Users are matched on faith, routine and everyday habits (prayer, halal kitchen, tidiness, sleep, smoking and more), and every member can verify their ID.

Built for a 2-week hackathon.

## Project structure

```
backend/   Django + Django REST Framework API
app/       React Native + Expo mobile app
```

## Tech stack

- **App:** React Native, Expo, NativeWind
- **API:** Django, Django REST Framework, simplejwt
- **Database:** PostgreSQL (Neon or Supabase)
- **Hosting:** Render (API), Cloudflare R2 or Cloudinary (photos)

## Run the backend locally

You need Python 3.11 or newer.

```bash
cd backend

# 1. Create and activate a virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Create your .env file (copy the example and fill in the values)
cp .env.example .env

# 4. Set up the database and create an admin user
python manage.py migrate
python manage.py createsuperuser

# 5. Start the server
python manage.py runserver
```

Then open:

- Health check: http://127.0.0.1:8000/api/health/
- API docs (Swagger): http://127.0.0.1:8000/api/docs/
- Admin panel: http://127.0.0.1:8000/admin/

## Environment variables

Set these in `backend/.env`. **Never commit this file.**

| Variable | What it is |
|---|---|
| `SECRET_KEY` | Django secret key |
| `DEBUG` | `True` locally, `False` in production |
| `ALLOWED_HOSTS` | Allowed hostnames, comma separated |
| `DATABASE_URL` | PostgreSQL connection string |
| `CORS_ALLOWED_ORIGINS` | App origins allowed to call the API |

## Shared preference schema

All lifestyle questions, options and weights live in one file, `backend/core/preferences.py`. The questionnaire, filters, listing tags and match score all read from it. Change a preference there and nowhere else.

## Team workflow

- Nobody pushes straight to `main`.
- Create a branch for each ticket, for example `backend/rm-06-auth`.
- Open a pull request and get one review before merging.
- Every merge to `main` redeploys the API automatically.
- A ticket is done when it is merged, deployed and checked on a real phone.

## Deployment

The API runs on Render and deploys from `main`.

- Build command: `pip install -r requirements.txt && python manage.py collectstatic --no-input && python manage.py migrate`
- Start command: `gunicorn <project_name>.wsgi`

The free Render service sleeps when idle, so open the app a minute before a demo.

## Team

| Role | Person |
|---|---|
| Backend | |
| Frontend | |
| Designer | |
| Flex A | |
| Flex B | |

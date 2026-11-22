# Co-Deen

We are creating a platform designed for Muslim women looking for shared housing when relocating.

The backend holds the server code (Django) and app holds the frontend.

## Backend Setup (Django)

### Prerequisites
- Python 3.10+
- pip

### Installation

```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set up environment variables
cp .env.example .env  # Edit with your settings

# Run migrations
python manage.py migrate

# Create superuser (optional)
python manage.py createsuperuser

# Run development server
python manage.py runserver
```

The API will be available at `http://localhost:8000/api/`

### API Endpoints

- **Authentication**: `/api/auth/token/` (POST username/email & password)
- **Users**: `/api/users/`
  - `GET /api/users/me/` - Current user profile
  - `PUT/PATCH /api/users/me/` - Update profile
  - `POST /api/users/me/logout/` - Logout
  - `GET /api/users/{id}/` - Public profile
- **Listings**: `/api/listings/`
  - `GET /api/listings/` - List with filters
  - `POST /api/listings/` - Create listing
  - `GET /api/listings/{id}/` - Listing details
  - `POST /api/listings/{id}/save/` - Save/unsave listing
  - `GET /api/listings/saved/` - User's saved listings
  - `POST /api/listings/{id}/inquire/` - Send inquiry
  - `GET /api/listings/my_listings/` - User's listings
- **Matches**: `/api/matches/`
  - `GET /api/matches/suggested/` - Suggested matches
  - `GET /api/matches/mutual/` - Mutual matches
  - `POST /api/matches/{id}/respond/` - Respond to match
  - `GET /api/matches/conversations/` - Conversations
  - `POST /api/matches/conversations/{id}/send_message/` - Send message

### Admin Interface
Available at `http://localhost:8000/admin/`

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| SECRET_KEY | Django secret key | (required) |
| DEBUG | Debug mode | True |
| ALLOWED_HOSTS | Comma-separated hosts | localhost,127.0.0.1 |
| CORS_ALLOWED_ORIGINS | Comma-separated CORS origins | http://localhost:3000,http://127.0.0.1:3000 |

### Project Structure

```
backend/
├── core/                 # Django project settings
│   ├── settings.py
│   ├── urls.py
│   └── wsgi.py
├── users/                # User management app
│   ├── models.py         # Custom User, Preferences, Reviews
│   ├── views.py
│   ├── serializers.py
│   ├── urls.py
│   └── admin.py
├── listings/             # Housing listings app
│   ├── models.py         # Listing, Images, Inquiries, Saved
│   ├── views.py
│   ├── serializers.py
│   └── urls.py
├── matches/              # Matching & messaging app
│   ├── models.py         # Match, Preferences, Feedback, Chat
│   ├── views.py
│   ├── serializers.py
│   └── urls.py
├── venv/                 # Virtual environment (not in git)
├── manage.py
├── requirements.txt
└── .env                  # Environment variables (not in git)
```

### Key Features

1. **Custom User Model** - Designed for Muslim women with religious/lifestyle preferences
2. **Housing Listings** - Detailed listings with amenities, house rules, media
3. **Smart Matching** - Compatibility algorithm based on lifestyle, religion, budget, location
4. **Messaging** - Real-time chat between matched users
5. **Trust Building** - User reviews, verification, ID checks
6. **Privacy & Safety** - Female-only, Muslim-preferred filters, anonymous reviews

### Development

```bash
# Run tests
python manage.py test

# Create new migrations after model changes
python manage.py makemigrations

# Apply migrations
python manage.py migrate

# Collect static files (production)
python manage.py collectstatic
```
#!/usr/bin/env bash
# Render build step. Runs on every deploy.
set -o errexit

pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate --no-input

# Seed demo data once, when SEED_DEMO_DATA=true and the database has no ads yet.
if [ "${SEED_DEMO_DATA:-false}" = "true" ]; then
  if python manage.py shell -c "from ads.models import Ad; import sys; sys.exit(0 if Ad.objects.exists() else 1)"; then
    echo "Ads already exist, skipping seed."
  else
    python manage.py seed_data
  fi
fi

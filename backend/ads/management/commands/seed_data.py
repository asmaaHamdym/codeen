"""
Seed the demo data: one @codeen.test user per entry in ads/seed_listings.py, with her
lifestyle answers and one ad. Room ads get their named photo set from ads/seed_photos/,
seekers get a faceless lifestyle photo from ads/seed_photos/people/ as their avatar.
(ui/prompts/12-realistic-seed.md)
"""
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from ads.models import Ad, AdPhoto
from ads.seed_listings import LISTINGS
from profiles.models import LifestyleProfile

User = get_user_model()

SEED_PHOTOS_DIR = Path(__file__).resolve().parents[2] / "seed_photos"
SEED_DOMAIN = "codeen.test"
PASSWORD = "testpass123"
PHOTO_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}


class Command(BaseCommand):
    help = "Seed hand-written demo users and ads (ads/seed_listings.py)"

    def add_arguments(self, parser):
        group = parser.add_mutually_exclusive_group()
        group.add_argument(
            "--clear",
            action="store_true",
            help="Delete ALL ads, photos and non-superuser users first",
        )
        group.add_argument(
            "--replace-seed",
            action="store_true",
            help=f"Delete only @{SEED_DOMAIN} users (and their ads) first; real accounts stay",
        )
        parser.add_argument(
            "--photos-dir",
            type=Path,
            default=SEED_PHOTOS_DIR,
            help="Folder with room photo sets and people/ (default: ads/seed_photos)",
        )

    def handle(self, *args, **options):
        photos_dir = options["photos_dir"]
        self.check_photos(photos_dir)

        if options["clear"]:
            self.stdout.write("Clearing all ads and non-superuser users...")
            self.delete_users(User.objects.exclude(is_superuser=True))
            self.delete_files(AdPhoto.objects.all())  # ads of superusers
            Ad.objects.all().delete()
        elif options["replace_seed"]:
            seed_users = User.objects.filter(email__iendswith=f"@{SEED_DOMAIN}")
            self.stdout.write(f"Removing {seed_users.count()} @{SEED_DOMAIN} users and their ads...")
            self.delete_users(seed_users)

        today = timezone.now().date()
        for i, entry in enumerate(LISTINGS, start=1):
            with transaction.atomic():
                user = self.create_user(i, entry, today, photos_dir)
                ad = self.create_ad(user, entry, today, featured=i <= 3)
                count = 0
                if entry["ad"].get("photos"):
                    count = self.add_photos(ad, photos_dir / entry["ad"]["photos"])
            extra = f"{count} photo{"s" if count != 1 else ""}" if count else "avatar"
            self.stdout.write(f"  {user.display_name}, {entry['ad']['city']}: {ad.title} ({extra})")

        self.stdout.write(self.style.SUCCESS(f"\nDone: {len(LISTINGS)} users and ads."))
        self.stdout.write(f"Log in as user1..user{len(LISTINGS)}@{SEED_DOMAIN} with password {PASSWORD}")

    # ---------- helpers ----------

    def check_photos(self, photos_dir):
        """Fail before deleting anything if a named photo set or avatar is missing."""
        missing = []
        for entry in LISTINGS:
            ad = entry["ad"]
            if ad.get("photos") and not self.photo_files(photos_dir / ad["photos"]):
                missing.append(ad["photos"] + "/")
            if ad.get("avatar") and not (photos_dir / "people" / ad["avatar"]).is_file():
                missing.append("people/" + ad["avatar"])
        if missing:
            raise CommandError(f"Missing seed photos in {photos_dir}: {', '.join(missing)}")

    def photo_files(self, folder):
        if not folder.is_dir():
            return []
        return sorted(p for p in folder.iterdir() if p.suffix.lower() in PHOTO_SUFFIXES)

    def delete_files(self, photos):
        # Django never deletes stored files on its own (local media or R2).
        for photo in photos:
            photo.image.delete(save=False)

    def delete_users(self, users):
        self.delete_files(AdPhoto.objects.filter(ad__owner__in=users))
        for user in users.exclude(avatar=""):
            user.avatar.delete(save=False)
        users.delete()  # cascades to ads, photos, lifestyle profiles

    def create_user(self, index, entry, today, photos_dir):
        email = f"user{index}@{SEED_DOMAIN}"
        if User.objects.filter(email=email).exists():
            raise CommandError(f"{email} already exists. Run with --replace-seed to swap the seed users.")
        user = User.objects.create_user(
            email=email,
            password=PASSWORD,
            first_name=entry["first_name"],
            last_name=entry["last_name"],
            role=entry["role"],
            # Ofcom's drama range: fictional numbers, safe to show in a demo.
            phone_number=f"+44 7700 900{index:03d}",
            country="UK",
            city=entry["ad"]["city"],
            # First of this month, so the age shown is exactly entry["age"] today.
            date_of_birth=today.replace(year=today.year - entry["age"], day=1),
        )
        avatar = entry["ad"].get("avatar")
        if avatar:
            path = photos_dir / "people" / avatar
            user.avatar.save(f"seed-{path.name}", ContentFile(path.read_bytes()), save=True)

        profile, _ = LifestyleProfile.objects.get_or_create(user=user)
        for key, value in entry["lifestyle"].items():
            setattr(profile, key, value)
            setattr(profile, f"{key}_dealbreaker", key in entry["dealbreakers"])
        profile.save()
        return user

    def create_ad(self, user, entry, today, featured):
        ad = entry["ad"]
        is_room = ad["ad_type"] == "room_ad"
        return Ad.objects.create(
            owner=user,
            ad_type=ad["ad_type"],
            title=ad["title"],
            description=ad["description"],
            room_type=ad.get("room_type", ""),
            amenities=ad.get("amenities", []),
            habit_tags=ad.get("habit_tags", []),
            house_rules=ad.get("house_rules", []),
            min_stay_months=ad.get("min_stay_months"),
            max_stay_months=ad.get("max_stay_months"),
            price_per_month=Decimal(ad["price"]),
            currency="GBP",
            country="UK",
            city=ad["city"],
            area=ad.get("area", "") if is_room else "",
            preferred_areas=ad.get("preferred_areas", []),
            available_from=today + timedelta(days=ad["available_in_days"]),
            age=entry["age"],
            occupation=entry["occupation"],
            languages=entry["languages"],
            is_active=True,
            is_featured=featured,
        )

    def add_photos(self, ad, folder):
        photos = self.photo_files(folder)
        for order, path in enumerate(photos):
            photo = AdPhoto(ad=ad, is_primary=(order == 0), order=order)
            photo.image.save(f"{folder.name}-{path.name}", ContentFile(path.read_bytes()), save=False)
            photo.save()
        return len(photos)


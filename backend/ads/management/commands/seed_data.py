"""
Management command to seed the database with realistic test data.
Creates 10 users with complete lifestyle profiles and 15-20 ads.
"""
import random
from decimal import Decimal
from pathlib import Path

from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.utils import timezone
from django.utils.text import slugify

from profiles.models import LifestyleProfile
from ads.models import Ad, AdPhoto
from core.preferences import (
    get_preference_choices, AD_TYPES, ROOM_TYPES,
    AMENITIES, OCCUPATIONS, HABIT_TAGS
)

User = get_user_model()

# One folder per home (home-01/, home-02/, ...), its photos named so the bedroom sorts first.
SEED_PHOTOS_DIR = Path(__file__).resolve().parents[2] / "seed_photos"


class Command(BaseCommand):
    help = "Seed database with test users and ads"

    def add_arguments(self, parser):
        parser.add_argument(
            "--users",
            type=int,
            default=10,
            help="Number of users to create (default: 10)",
        )
        parser.add_argument(
            "--ads",
            type=int,
            default=20,
            help="Number of ads to create (default: 20)",
        )
        parser.add_argument(
            "--clear",
            action="store_true",
            help="Clear existing data before seeding",
        )
        parser.add_argument(
            "--photos-dir",
            type=Path,
            default=SEED_PHOTOS_DIR,
            help="Folder of property photo sets (default: ads/seed_photos)",
        )

    def handle(self, *args, **options):
        if options["clear"]:
            self.stdout.write("Clearing existing data...")
            for photo in AdPhoto.objects.all():
                photo.image.delete(save=False)  # Django never deletes files on its own
            Ad.objects.all().delete()
            LifestyleProfile.objects.all().delete()
            User.objects.exclude(is_superuser=True).delete()

        num_users = options["users"]
        num_ads = options["ads"]

        # Preference choices for random selection
        preference_keys = [
            "prayer", "kitchen", "cleanliness", "sleep",
            "guests", "smoking", "pets", "noise"
        ]
        all_choices = {k: [c[0] for c in get_preference_choices(k)] for k in preference_keys}
        dealbreaker_keys = [k for k in preference_keys if k not in ["guests", "noise"]]

        # Cities and areas
        cities = [
            ("London", ["SW1", "N1", "E1", "W1", "SE1", "NW1", "EC1", "WC1"]),
            ("Birmingham", ["B1", "B5", "B12", "B15", "B16", "B29"]),
            ("Manchester", ["M1", "M3", "M4", "M14", "M15", "M20"]),
            ("Leeds", ["LS1", "LS2", "LS6", "LS7", "LS8", "LS9"]),
            ("Glasgow", ["G1", "G2", "G3", "G11", "G12", "G41"]),
            ("Liverpool", ["L1", "L3", "L7", "L8", "L17", "L18"]),
        ]

        # Realistic names for Muslim women
        first_names = [
            "Aisha", "Fatima", "Zahra", "Khadija", "Maryam", "Hafsa", "Safiya",
            "Asma", "Ruqayya", "Umm Kulthum", "Sumayya", "Zainab", "Ruqaya",
            "Amina", "Hawa", "Yusra", "Nadia", "Layla", "Samira", "Amal",
        ]
        last_names = [
            "Khan", "Ali", "Ahmed", "Hassan", "Hussein", "Mahmoud", "Abdullah",
            "Rahman", "Malik", "Qureshi", "Syed", "Shah", "Mirza", "Siddiqui",
            "Farooq", "Iqbal", "Naseer", "Raza", "Sultan", "Zaman",
        ]

        self.stdout.write(f"Creating {num_users} users with lifestyle profiles...")

        users = []
        for i in range(num_users):
            email = f"user{i+1}@codeen.test"
            if User.objects.filter(email=email).exists():
                user = User.objects.get(email=email)
            else:
                user = User.objects.create_user(
                    email=email,
                    first_name=random.choice(first_names),
                    last_name=random.choice(last_names),
                    password="testpass123",
                    role=random.choice(["seeker", "host"]),
                    country="UK",
                    city=random.choice([c[0] for c in cities]),
                    phone_number=f"+44 7{random.randint(700000000, 999999999)}",
                    date_of_birth=timezone.now().date().replace(
                        year=timezone.now().year - random.randint(20, 35)
                    ),
                )

            # Create or update lifestyle profile
            profile, _ = LifestyleProfile.objects.get_or_create(user=user)
            for key in preference_keys:
                setattr(profile, key, random.choice(all_choices[key]))
                if key in dealbreaker_keys:
                    setattr(profile, f"{key}_dealbreaker", random.choice([True, False]))
            profile.save()

            users.append(user)
            self.stdout.write(f"  Created {user.display_name} ({user.role}) - {profile.completion_percentage}% complete")

        photo_sets = self.load_photo_sets(options["photos_dir"])
        # Shuffled, then sorted so the fullest sets (room + shared spaces) are popped first.
        unused_sets = sorted(random.sample(photo_sets, k=len(photo_sets)), key=lambda s: len(s[1]))
        set_cities = {}  # set folder -> cities it is already shown in

        self.stdout.write(f"\nCreating {num_ads} ads...")

        ad_titles_room = [
            "Bright Single Room Near Mosque",
            "Cozy Double Room with Balcony",
            "Modern Studio Apartment",
            "Spacious Ensuite Room",
            "Quiet Room in Shared House",
            "Furnished Room with Fast WiFi",
            "Room Near University & Station",
            "Garden View Double Room",
            "Newly Renovated Single Room",
            "Peaceful Room in Muslim Household",
        ]

        ad_titles_seeking = [
            "Looking for Quiet Room Near Work",
            "Seeking Female Roommate - Professional",
            "Need Room Near Mosque & Halal Shops",
            "Student Looking for Affordable Room",
            "Professional Seeking Clean Shared House",
            "Looking for Room with Kitchen Access",
            "Seeking Peaceful Muslim Household",
            "Need Room ASAP - Flexible Dates",
            "Looking for Long-term Room Share",
            "Seeking Room Near University",
        ]

        descriptions_room = [
            "Beautiful {room_type} in a clean, peaceful Muslim household. "
            "Walking distance to mosque and halal shops. "
            "All bills included. Female only. Available from {date}.",
            "Spacious {room_type} with {amenities}. "
            "Quiet neighborhood, great transport links. "
            "Looking for respectful Muslim sister. Available {date}.",
            "Lovely {room_type} in shared house with {num} other Muslim sisters. "
            "Fully furnished, {amenities}. "
            "Close to station and mosque. Available {date}.",
        ]

        descriptions_seeking = [
            "Practicing Muslim {occupation} looking for a room in {city}. "
            "Prefer {prefs}. Budget £{budget}/month. Available from {date}.",
            "Clean, quiet {occupation} seeking roommate/house share. "
            "Must be {prefs}. Non-smoker preferred. Can move {date}.",
            "Looking for a room in a Muslim household. "
            "I am {occupation}, {prefs}. Budget up to £{budget}. Ready to move {date}.",
        ]

        for i in range(num_ads):
            owner = random.choice(users)
            ad_type = random.choice(AD_TYPES)[0]

            city, areas = random.choice(cities)
            area = random.choice(areas)

            if ad_type == "room_ad":
                title = random.choice(ad_titles_room)
                description = random.choice(descriptions_room).format(
                    room_type=random.choice(ROOM_TYPES)[0].replace("_", " "),
                    amenities=", ".join(random.sample(AMENITIES, k=random.randint(2, 5))),
                    num=random.randint(1, 3),
                    date=(timezone.now().date()).strftime("%B %Y"),
                )
            else:
                title = random.choice(ad_titles_seeking)
                description = random.choice(descriptions_seeking).format(
                    occupation=random.choice(OCCUPATIONS)[0],
                    city=city,
                    prefs=", ".join(random.sample(HABIT_TAGS, k=random.randint(2, 4))),
                    budget=random.randint(400, 800),
                    date=(timezone.now().date()).strftime("%B %Y"),
                )

            ad = Ad.objects.create(
                owner=owner,
                ad_type=ad_type,
                title=title,
                description=description,
                room_type=random.choice(ROOM_TYPES)[0] if ad_type == "room_ad" else "",
                amenities=random.sample(AMENITIES, k=random.randint(0, 5)),
                habit_tags=random.sample(HABIT_TAGS, k=random.randint(0, 4)),
                price_per_month=Decimal(random.randint(350, 900)),
                currency="GBP",
                country="UK",
                city=city,
                area=area,
                available_from=timezone.now().date(),
                age=random.randint(20, 35),
                occupation=random.choice(OCCUPATIONS)[0],
                is_active=True,
                is_featured=(i < 3),  # First 3 are featured
            )

            photo_count = 0
            if ad_type == "room_ad" and photo_sets:
                photo_set = self.pick_photo_set(photo_sets, unused_sets, set_cities, city)
                photo_count = self.add_photos(ad, photo_set)

            self.stdout.write(
                f"  Created: {ad.title} ({ad.get_ad_type_display()}) - £{ad.price_per_month}/{ad.city}"
                + (f" - {photo_count} photos" if photo_count else "")
            )

        self.stdout.write(self.style.SUCCESS(f"\nDone! Created {num_users} users and {num_ads} ads."))
        self.stdout.write("All test users have password: testpass123")
    def load_photo_sets(self, photos_dir):
        """Return [(set_name, [photo paths sorted, bedroom first])] for each non-empty set folder."""
        if not photos_dir.is_dir():
            self.stdout.write(self.style.WARNING(f"No photo sets at {photos_dir}, room ads get no photos."))
            return []
        sets = []
        for folder in sorted(p for p in photos_dir.iterdir() if p.is_dir()):
            photos = sorted(p for p in folder.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})
            if photos:
                sets.append((folder.name, photos))
        return sets

    def pick_photo_set(self, photo_sets, unused_sets, set_cities, city):
        """Use each home once; after that, reuse the least-used one not yet shown in this city."""
        if unused_sets:
            chosen = unused_sets.pop()
        else:
            elsewhere = [s for s in photo_sets if city not in set_cities.get(s[0], set())] or photo_sets
            fewest = min(len(set_cities[s[0]]) for s in elsewhere)
            chosen = random.choice([s for s in elsewhere if len(set_cities[s[0]]) == fewest])
        set_cities.setdefault(chosen[0], set()).add(city)
        return chosen

    def add_photos(self, ad, photo_set):
        set_name, photos = photo_set
        for order, path in enumerate(photos):
            photo = AdPhoto(ad=ad, is_primary=(order == 0), order=order)
            photo.image.save(f"{set_name}-{path.name}", ContentFile(path.read_bytes()), save=False)
            photo.save()
        return len(photos)

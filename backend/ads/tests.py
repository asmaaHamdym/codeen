import io
import shutil
import tempfile
from unittest.mock import patch

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from PIL import Image
from rest_framework.test import APITestCase

from .models import Ad

PHOTO_MEDIA_ROOT = tempfile.mkdtemp()
# Local temp storage, never the real bucket, even when .env configures R2.
LOCAL_STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}


def png(name):
    """A tiny in-memory PNG for upload tests."""
    buf = io.BytesIO()
    Image.new("RGB", (4, 4), "white").save(buf, format="PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")

User = get_user_model()


class TagFilterTests(APITestCase):
    """amenities / habit_tags are JSON lists filtered by hand (ads/filters.py)."""

    @classmethod
    def setUpTestData(cls):
        cls.host = User.objects.create_user(
            email="host@test.dev", first_name="Host", password="test-pass-123", role="host"
        )
        cls.seeker = User.objects.create_user(
            email="seeker@test.dev", first_name="Seeker", password="test-pass-123"
        )

        def ad(title, amenities, habit_tags):
            return Ad.objects.create(
                owner=cls.host, ad_type=Ad.AdType.ROOM_AD, title=title,
                price_per_month=700, country="UK", city="London",
                amenities=amenities, habit_tags=habit_tags,
            )

        cls.both = ad("Balcony and garden", ["balcony", "garden"], ["early_sleeper"])
        cls.balcony = ad("Balcony only", ["balcony"], ["no_pets"])
        cls.none = ad("No extras", [], [])

    def titles(self, url):
        res = self.client.get(url)
        self.assertEqual(res.status_code, 200, res.content)
        return {item["title"] for item in res.json()["results"]}

    def test_openapi_schema_builds(self):
        self.assertEqual(self.client.get("/api/openapi/").status_code, 200)

    def test_list_without_filters(self):
        self.assertEqual(len(self.titles("/api/ads/")), 3)

    def test_single_amenity(self):
        self.assertEqual(
            self.titles("/api/ads/?amenities=balcony"), {"Balcony and garden", "Balcony only"}
        )

    def test_all_listed_amenities_required(self):
        self.assertEqual(self.titles("/api/ads/?amenities=balcony,garden"), {"Balcony and garden"})

    def test_partial_tag_does_not_match(self):
        self.assertEqual(self.titles("/api/ads/?amenities=balc"), set())

    def test_habit_tags_and_amenities_combine(self):
        self.assertEqual(
            self.titles("/api/ads/?amenities=balcony&habit_tags=no_pets"), {"Balcony only"}
        )

    def test_recommendations_filter(self):
        self.client.force_authenticate(self.seeker)
        self.assertEqual(
            self.titles("/api/recommendations/?habit_tags=early_sleeper"), {"Balcony and garden"}
        )


class CreateAdTests(APITestCase):
    """POST /api/ads/ from the Post ad form (ui/prompts/10-post-ad.md)."""

    @classmethod
    def setUpTestData(cls):
        cls.user = User.objects.create_user(
            email="poster@test.dev", first_name="Poster", password="test-pass-123"
        )

    def setUp(self):
        self.client.force_authenticate(self.user)

    def post(self, **fields):
        data = {
            "ad_type": "looking_for_room", "title": "Quiet professional",
            "price_per_month": "650", "country": "UK", "city": "London",
        }
        data.update(fields)
        return self.client.post("/api/ads/", data, format="json")

    def test_seeker_ad_with_new_fields(self):
        res = self.post(
            preferred_areas=["sw10", " n1  9ab", "SW10"], languages=["arabic", "english", "arabic"],
            age=27, habit_tags=["prays_five_daily", "very_tidy"], amenities=["garden"],
            room_type="double_room", occupation="professional", available_from="2027-01-15",
        )
        self.assertEqual(res.status_code, 201, res.content)
        ad = Ad.objects.get(id=res.json()["id"])
        self.assertEqual(ad.owner, self.user)
        self.assertEqual(ad.preferred_areas, ["SW10", "N1 9AB"])
        self.assertEqual(ad.languages, ["arabic", "english"])
        self.assertEqual(ad.age, 27)

    def test_room_ad_postcode_is_normalised(self):
        res = self.post(ad_type="room_ad", area=" sw10 ")
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(Ad.objects.get(id=res.json()["id"]).area, "SW10")

    def test_detail_returns_new_fields(self):
        ad_id = self.post(languages=["urdu"], preferred_areas=["E1"]).json()["id"]
        body = self.client.get(f"/api/ads/{ad_id}/").json()
        self.assertEqual(body["languages"], ["urdu"])
        self.assertEqual(body["preferred_areas"], ["E1"])

    def test_schema_lists_languages_and_new_habits(self):
        body = self.client.get("/api/schema/").json()
        self.assertIn({"value": "arabic", "label": "Arabic"}, body["languages"])
        self.assertIn("quran_dhikr_at_home", body["habit_tags"])
        self.assertNotIn("night_owl", body["habit_tags"])

    def assert_rejected(self, field, **fields):
        res = self.post(**fields)
        self.assertEqual(res.status_code, 400, res.content)
        self.assertIn(field, res.json())

    def test_invalid_postcode(self):
        self.assert_rejected("preferred_areas", preferred_areas=["LONDON"])

    def test_too_many_postcodes(self):
        self.assert_rejected("preferred_areas", preferred_areas=[f"E{i}" for i in range(1, 22)])

    def test_unknown_language(self):
        self.assert_rejected("languages", languages=["klingon"])

    def test_too_many_languages(self):
        self.assert_rejected("languages", languages=[v for v in [
            "arabic", "english", "urdu", "bengali", "somali", "turkish",
            "persian", "pashto", "kurdish", "punjabi", "gujarati",
        ]])

    def test_age_under_18(self):
        self.assert_rejected("age", age=17)

    def test_old_habit_tag(self):
        self.assert_rejected("habit_tags", habit_tags=["night_owl"])

    # ---- Listing details fields (ui/prompts/13-listing-details.md) ----

    def test_room_ad_house_rules_and_bills(self):
        res = self.post(
            ad_type="room_ad", house_rules=["shoes_off", "no_smoking", "shoes_off"],
            amenities=["bills_included"], min_stay_months=6,
        )
        self.assertEqual(res.status_code, 201, res.content)
        body = self.client.get(f"/api/ads/{res.json()['id']}/").json()
        self.assertEqual(body["house_rules"], ["shoes_off", "no_smoking"])
        self.assertEqual(body["amenities"], ["bills_included"])
        # Stay lengths belong to seekers' ads, so a room ad drops them.
        self.assertIsNone(body["min_stay_months"])

    def test_seeker_ad_stay_lengths(self):
        res = self.post(min_stay_months=6, max_stay_months=12, house_rules=["no_pets"])
        self.assertEqual(res.status_code, 201, res.content)
        ad = Ad.objects.get(id=res.json()["id"])
        self.assertEqual((ad.min_stay_months, ad.max_stay_months), (6, 12))
        self.assertEqual(ad.house_rules, [])

    def test_unknown_house_rule(self):
        self.assert_rejected("house_rules", ad_type="room_ad", house_rules=["no_music"])

    def test_stay_out_of_range(self):
        self.assert_rejected("min_stay_months", min_stay_months=0)
        self.assert_rejected("max_stay_months", max_stay_months=37)

    def test_max_stay_shorter_than_min(self):
        self.assert_rejected("max_stay_months", min_stay_months=12, max_stay_months=6)

    def test_schema_lists_house_rules(self):
        body = self.client.get("/api/schema/").json()
        self.assertEqual(body["house_rules"][0], "no_smoking")
        self.assertIn("bills_included", body["amenities"])


@override_settings(MEDIA_ROOT=PHOTO_MEDIA_ROOT, STORAGES=LOCAL_STORAGES)
class PhotoUploadSizeTests(APITestCase):
    """POST /api/ads/{id}/photos/ refuses images over the server cap (ui/prompts/12)."""

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(PHOTO_MEDIA_ROOT, ignore_errors=True)

    def setUp(self):
        self.user = User.objects.create_user(email="host@test.dev", first_name="Host", password="test-pass-123")
        self.client.force_authenticate(self.user)
        self.ad = Ad.objects.create(
            owner=self.user, ad_type="room_ad", title="Sunny room",
            price_per_month=700, country="UK", city="London",
        )

    def upload(self):
        return self.client.post(f"/api/ads/{self.ad.id}/photos/", {"image": png("room.png")}, format="multipart")

    def test_normal_photo_is_accepted(self):
        self.assertEqual(self.upload().status_code, 201)

    def test_oversized_photo_is_refused(self):
        with patch("core.uploads.MAX_IMAGE_BYTES", 10):  # the tiny test PNG is bigger than 10 bytes
            res = self.upload()
        self.assertEqual(res.status_code, 400)
        self.assertIn("too large", str(res.data))
        self.assertFalse(self.ad.photos.exists())


class SeedDataTests(APITestCase):
    """seed_data builds the hand-written demo (ui/prompts/12-realistic-seed.md)."""

    def setUp(self):
        import shutil
        import tempfile

        from django.test import override_settings

        media = tempfile.mkdtemp()
        self.addCleanup(shutil.rmtree, media, ignore_errors=True)
        # Never write seed files to R2 from a test run.
        storage = override_settings(
            MEDIA_ROOT=media,
            STORAGES={
                "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
                "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
            },
        )
        storage.enable()
        self.addCleanup(storage.disable)

    def seed(self, *args):
        from io import StringIO

        from django.core.management import call_command

        call_command("seed_data", *args, stdout=StringIO())

    def test_seed_builds_every_listing_with_a_picture(self):
        from .seed_listings import LISTINGS

        self.seed()
        ads = Ad.objects.select_related("owner")
        self.assertEqual(ads.count(), len(LISTINGS))
        self.assertEqual(len({a.title for a in ads}), len(LISTINGS), "titles must be unique")
        for ad in ads:
            if ad.ad_type == Ad.AdType.ROOM_AD:
                self.assertGreater(ad.photos.count(), 0, ad.title)
            else:
                self.assertTrue(ad.owner.avatar, ad.title)
            self.assertEqual(ad.owner.lifestyle_profile.calculate_completion(), 100)

    def test_replace_seed_keeps_real_accounts(self):
        real = User.objects.create_user(email="real@test.dev", first_name="Real", password="test-pass-123")
        Ad.objects.create(owner=real, ad_type=Ad.AdType.ROOM_AD, title="Mine", price_per_month=500,
                          country="UK", city="London")
        self.seed()
        self.seed("--replace-seed")
        self.assertTrue(Ad.objects.filter(title="Mine").exists())
        self.assertEqual(User.objects.filter(email__endswith="@codeen.test").count(), 19)

    def test_second_plain_seed_refuses(self):
        from django.core.management.base import CommandError

        self.seed()
        with self.assertRaises(CommandError):
            self.seed()


class FavoritesListTests(APITestCase):
    """GET /api/ads/favorites/ feeds the Saved tab (ui/prompts/15-saved.md)."""

    @classmethod
    def setUpTestData(cls):
        from core.preferences import get_preference_choices, get_preference_keys
        from profiles.models import LifestyleProfile

        from .models import Favorite

        answers = {k: get_preference_choices(k)[0][0] for k in get_preference_keys()}
        cls.host = User.objects.create_user(
            email="favhost@test.dev", first_name="Host", password="test-pass-123", role="host"
        )
        cls.seeker = User.objects.create_user(
            email="favseeker@test.dev", first_name="Seeker", password="test-pass-123"
        )
        for user in (cls.host, cls.seeker):
            LifestyleProfile.objects.create(user=user, **answers)

        def ad(title, **fields):
            return Ad.objects.create(
                owner=cls.host, ad_type=Ad.AdType.ROOM_AD, title=title,
                price_per_month=700, country="UK", city="London", **fields,
            )

        cls.older = ad("Saved first")
        cls.newer = ad("Saved second")
        cls.hidden = ad("Taken down", is_active=False)
        for saved in (cls.older, cls.newer, cls.hidden):
            Favorite.objects.create(user=cls.seeker, ad=saved)

    def setUp(self):
        self.client.force_authenticate(self.seeker)

    def test_lists_active_ads_newest_saved_first(self):
        res = self.client.get("/api/ads/favorites/")
        self.assertEqual(res.status_code, 200, res.content)
        self.assertEqual([a["title"] for a in res.json()], ["Saved second", "Saved first"])

    def test_includes_match_percent(self):
        res = self.client.get("/api/ads/favorites/")
        for item in res.json():
            self.assertIsInstance(item["match_percent"], (int, float))
            self.assertTrue(item["is_favorited"])

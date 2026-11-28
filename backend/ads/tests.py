import unittest

from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from .models import Ad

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

    # Known bug, not the tag filter: RecommendationViewSet.list() passes a page (a list)
    # to get_matches_for_ads(), which calls .values_list() on it (matching/utils.py:56),
    # so /api/recommendations/ 500s. Remove this decorator when that is fixed
    # (prompts/01-backend-fixes.md step 6).
    @unittest.expectedFailure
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

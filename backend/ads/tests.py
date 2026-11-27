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

        cls.both = ad("Balcony and garden", ["balcony", "garden"], ["early_riser"])
        cls.balcony = ad("Balcony only", ["balcony"], ["night_owl"])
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
            self.titles("/api/ads/?amenities=balcony&habit_tags=night_owl"), {"Balcony only"}
        )

    # Known bug, not the tag filter: RecommendationViewSet.list() passes a page (a list)
    # to get_matches_for_ads(), which calls .values_list() on it (matching/utils.py:56),
    # so /api/recommendations/ 500s. Remove this decorator when that is fixed
    # (prompts/01-backend-fixes.md step 6).
    @unittest.expectedFailure
    def test_recommendations_filter(self):
        self.client.force_authenticate(self.seeker)
        self.assertEqual(
            self.titles("/api/recommendations/?habit_tags=early_riser"), {"Balcony and garden"}
        )

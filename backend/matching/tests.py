from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

from ads.models import Ad
from profiles.models import LifestyleProfile

User = get_user_model()


class RecommendationTests(APITestCase):
    """GET /api/recommendations/: best match first + postcode filter (ui/prompts/11-search.md)."""

    @classmethod
    def setUpTestData(cls):
        def user(email, **answers):
            u = User.objects.create_user(email=email, first_name="U", password="test-pass-123")
            if answers:
                LifestyleProfile.objects.create(user=u, **answers)
            return u

        cls.me = user("me@test.dev", sleep="early_bird", noise="quiet")
        cls.twin = user("twin@test.dev", sleep="early_bird", noise="quiet")
        cls.opposite = user("opp@test.dev", sleep="night_owl", noise="lively")
        cls.blank = user("blank@test.dev")
        cls.picky = user("picky@test.dev", sleep="night_owl", sleep_dealbreaker=True)

        def ad(owner, title, ad_type=Ad.AdType.ROOM_AD, **fields):
            return Ad.objects.create(
                owner=owner, ad_type=ad_type, title=title, price_per_month=700,
                country="UK", city=fields.pop("city", "London"), **fields,
            )

        # Created oldest first, so "newest" ties sort Blank-2 before Blank-1.
        ad(cls.opposite, "Opposite", area="E1 6AN")
        ad(cls.blank, "Blank-1", area="E17 4AB")
        ad(cls.twin, "Twin", area="SW10 9AA", habit_tags=["halal_kitchen"])
        ad(cls.blank, "Blank-2", city="Leeds")
        ad(cls.picky, "Picky")
        ad(cls.me, "Mine")
        ad(cls.twin, "Seeker E17", ad_type=Ad.AdType.LOOKING_FOR_ROOM, preferred_areas=["N1", "E17"])

    def setUp(self):
        self.client.force_authenticate(self.me)

    def get(self, query=""):
        res = self.client.get(f"/api/recommendations/{query}")
        self.assertEqual(res.status_code, 200, res.content)
        return res.json()

    def titles(self, query=""):
        return [row["title"] for row in self.get(query)["results"]]

    def test_best_match_first_unscored_last_newest_first(self):
        self.assertEqual(
            self.titles("?ad_type=room_ad"), ["Twin", "Opposite", "Blank-2", "Blank-1"]
        )

    def test_match_percent_and_breakdown_returned(self):
        twin = self.get("?ad_type=room_ad")["results"][0]
        self.assertEqual(twin["match_percent"], 100)
        self.assertIsInstance(twin["match_breakdown"], list)

    def test_dealbreaker_and_own_ads_excluded(self):
        titles = self.titles()
        self.assertNotIn("Picky", titles)
        self.assertNotIn("Mine", titles)

    def test_postcode_matches_area_prefix_and_preferred_areas(self):
        self.assertEqual(set(self.titles("?postcode=e17")), {"Blank-1", "Seeker E17"})
        self.assertEqual(self.titles("?postcode=SW10"), ["Twin"])

    def test_keyword_search_matches_any_text_field(self):
        self.assertEqual(set(self.titles("?q=e17")), {"Blank-1", "Seeker E17"})
        self.assertEqual(self.titles("?q=leeds"), ["Blank-2"])
        self.assertEqual(self.titles("?q=twin%20sw10"), ["Twin"])
        self.assertEqual(self.titles("?q=nowhere"), [])

    def test_filters_combine(self):
        self.assertEqual(
            self.titles("?city=London&habit_tags=halal_kitchen&price_per_month__lte=700"), ["Twin"]
        )
        self.assertEqual(self.titles("?price_per_month__gte=800"), [])

    def test_count_and_pagination(self):
        data = self.get("?ad_type=room_ad")
        self.assertEqual(data["count"], 4)
        self.assertIsNone(data["next"])

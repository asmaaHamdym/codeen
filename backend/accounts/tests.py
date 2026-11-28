from rest_framework.test import APITestCase

from .models import User


class OnboardingTests(APITestCase):
    """PATCH /api/auth/me/ with the first-login onboarding answers."""

    def setUp(self):
        self.user = User.objects.create_user("new@example.com", "New", password="pass12345")
        self.client.force_authenticate(self.user)

    def test_new_user_is_not_onboarded(self):
        res = self.client.get("/api/auth/me/")
        self.assertIsNone(res.data["onboarded_at"])

    def test_saves_answers_and_marks_onboarded(self):
        res = self.client.patch(
            "/api/auth/me/",
            {
                "country": "UK",
                "city": "Manchester",
                "habit_tags": ["non_smoker", "very_tidy"],
                "occupation": "student",
                "age": 24,
                "languages": ["english", "arabic"],
                "phone_number": "+44 7700 900123",
                "onboarded": True,
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200, res.data)
        self.assertIsNotNone(res.data["onboarded_at"])
        self.assertEqual(res.data["city"], "Manchester")
        self.assertEqual(res.data["languages"], ["english", "arabic"])
        self.assertEqual(res.data["age"], 24)

    def test_onboarded_at_is_set_once(self):
        self.client.patch("/api/auth/me/", {"onboarded": True}, format="json")
        first = User.objects.get(pk=self.user.pk).onboarded_at
        self.client.patch("/api/auth/me/", {"onboarded": True}, format="json")
        self.assertEqual(User.objects.get(pk=self.user.pk).onboarded_at, first)

    def test_rejects_unknown_choices(self):
        for field, value in [
            ("habit_tags", ["smokes_indoors"]),
            ("languages", ["klingon"]),
            ("occupation", "astronaut"),
            ("age", 12),
        ]:
            res = self.client.patch("/api/auth/me/", {field: value}, format="json")
            self.assertEqual(res.status_code, 400, field)
            self.assertIn(field, res.data)

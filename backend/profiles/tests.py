"""Lifestyle profile endpoint (prompts/06-backend-verification.md)."""
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase

User = get_user_model()
URL = "/api/profile/lifestyle/"


class LifestyleEndpointTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="seeker@test.dev", first_name="Seeker", password="test-pass-123"
        )
        self.client.force_authenticate(self.user)

    def test_get_returns_own_profile_before_any_answers(self):
        res = self.client.get(URL)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["user"], self.user.pk)
        self.assertIsNone(res.data["prayer"])

    def test_patch_persists_answer(self):
        res = self.client.patch(URL, {"prayer": "five_daily"}, format="json")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(self.client.get(URL).data["prayer"], "five_daily")

    def test_requires_auth(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(URL).status_code, 401)

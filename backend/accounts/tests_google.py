"""POST /api/auth/google/ (ui/prompts/17). Google's verifier is mocked; we test our checks around it."""
from unittest.mock import patch

from django.test import override_settings
from rest_framework.test import APITestCase

from .models import User

URL = "/api/auth/google/"
CLIENT = "web-client.apps.googleusercontent.com"


def claims(**over):
    base = {
        "iss": "https://accounts.google.com",
        "aud": CLIENT,
        "sub": "g-123",
        "email": "Amina@Example.com",
        "email_verified": True,
        "given_name": "Amina",
        "family_name": "Khan",
    }
    return {**base, **over}


@override_settings(GOOGLE_CLIENT_IDS=[CLIENT])
@patch("google.oauth2.id_token.verify_oauth2_token")
class GoogleAuthTests(APITestCase):
    def post(self, **body):
        return self.client.post(URL, {"id_token": "tok", **body}, format="json")

    def test_new_user_with_role_is_created(self, verify):
        verify.return_value = claims()
        res = self.post(role="host")
        self.assertEqual(res.status_code, 201)
        self.assertIn("access", res.data)
        self.assertIn("refresh", res.data)
        user = User.objects.get(email="amina@example.com")
        self.assertEqual((user.role, user.first_name, user.last_name, user.google_sub), ("host", "Amina", "Khan", "g-123"))
        self.assertFalse(user.has_usable_password())
        self.assertEqual(res.data["user"]["email"], "amina@example.com")

    def test_new_user_without_role_gets_no_account(self, verify):
        verify.return_value = claims()
        res = self.post()
        self.assertEqual(res.status_code, 404)
        self.assertEqual(res.data["code"], "no_account")
        self.assertFalse(User.objects.exists())

    def test_existing_email_is_linked_and_keeps_password(self, verify):
        user = User.objects.create_user(email="amina@example.com", first_name="A", password="secret-pass-1")
        verify.return_value = claims()
        res = self.post()
        self.assertEqual(res.status_code, 200)
        user.refresh_from_db()
        self.assertEqual(user.google_sub, "g-123")
        self.assertTrue(user.check_password("secret-pass-1"))
        self.assertEqual(user.role, "seeker")  # role in the body never changes an existing account

    def test_existing_sub_signs_in_even_if_email_changed(self, verify):
        User.objects.create_user(email="old@example.com", first_name="A", google_sub="g-123")
        verify.return_value = claims(email="new@example.com")
        res = self.post(role="host")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["user"]["email"], "old@example.com")
        self.assertEqual(User.objects.count(), 1)

    def test_wrong_audience_is_refused(self, verify):
        verify.return_value = claims(aud="someone-else")
        self.assertEqual(self.post(role="seeker").status_code, 400)

    def test_wrong_issuer_is_refused(self, verify):
        verify.return_value = claims(iss="evil.example.com")
        self.assertEqual(self.post(role="seeker").status_code, 400)

    def test_unverified_email_is_refused(self, verify):
        verify.return_value = claims(email_verified=False)
        self.assertEqual(self.post(role="seeker").status_code, 400)

    def test_string_true_email_verified_is_accepted(self, verify):
        verify.return_value = claims(email_verified="true")
        self.assertEqual(self.post(role="seeker").status_code, 201)

    def test_invalid_token_is_refused(self, verify):
        verify.side_effect = ValueError("bad signature")
        self.assertEqual(self.post(role="seeker").status_code, 400)
        self.assertFalse(User.objects.exists())

    def test_bad_role_and_missing_token(self, verify):
        verify.return_value = claims()
        self.assertEqual(self.post(role="admin").status_code, 400)
        self.assertEqual(self.client.post(URL, {}, format="json").status_code, 400)

    @override_settings(GOOGLE_CLIENT_IDS=[])
    def test_not_configured_is_refused(self, verify):
        verify.return_value = claims()
        self.assertEqual(self.post(role="seeker").status_code, 400)

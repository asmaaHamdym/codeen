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


def _png(name="avatar.png", size=(4, 4)):
    """A tiny real PNG, built with Pillow so ImageField accepts it."""
    import io

    from django.core.files.uploadedfile import SimpleUploadedFile
    from PIL import Image

    buf = io.BytesIO()
    Image.new("RGB", size, (180, 160, 220)).save(buf, format="PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


class AvatarTests(APITestCase):
    """PATCH /api/auth/me/ with a multipart `avatar`, or {"avatar": null} to remove it."""

    def setUp(self):
        import tempfile

        from django.test import override_settings

        self._media = tempfile.TemporaryDirectory()
        storages = {
            "default": {
                "BACKEND": "django.core.files.storage.FileSystemStorage",
                "OPTIONS": {"location": self._media.name},
            },
            "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
        }
        self._override = override_settings(STORAGES=storages, MEDIA_ROOT=self._media.name)
        self._override.enable()
        self.user = User.objects.create_user("photo@example.com", "Photo", password="pass12345")
        self.client.force_authenticate(self.user)

    def tearDown(self):
        self._override.disable()
        self._media.cleanup()

    def upload(self, file):
        # captureOnCommitCallbacks runs the after-commit file deletes inside the test transaction.
        with self.captureOnCommitCallbacks(execute=True):
            return self.client.patch("/api/auth/me/", {"avatar": file}, format="multipart")

    def stored(self, name):
        from django.core.files.storage import default_storage

        return default_storage.exists(name)

    def test_upload_sets_avatar(self):
        res = self.upload(_png())
        self.assertEqual(res.status_code, 200, res.data)
        self.user.refresh_from_db()
        self.assertTrue(self.user.avatar.name.startswith("avatars/"))
        self.assertTrue(self.stored(self.user.avatar.name))
        self.assertTrue(self.client.get("/api/auth/me/").data["avatar"])

    def test_replacing_deletes_old_file(self):
        self.upload(_png("first.png"))
        self.user.refresh_from_db()
        first = self.user.avatar.name
        self.upload(_png("second.png"))
        self.user.refresh_from_db()
        self.assertNotEqual(self.user.avatar.name, first)
        self.assertFalse(self.stored(first))
        self.assertTrue(self.stored(self.user.avatar.name))

    def test_null_removes_avatar_and_file(self):
        self.upload(_png())
        self.user.refresh_from_db()
        name = self.user.avatar.name
        with self.captureOnCommitCallbacks(execute=True):
            res = self.client.patch("/api/auth/me/", {"avatar": None}, format="json")
        self.assertEqual(res.status_code, 200, res.data)
        self.user.refresh_from_db()
        self.assertFalse(self.user.avatar)
        self.assertFalse(self.stored(name))

    def test_other_fields_keep_avatar(self):
        self.upload(_png())
        self.user.refresh_from_db()
        name = self.user.avatar.name
        with self.captureOnCommitCallbacks(execute=True):
            self.client.patch("/api/auth/me/", {"city": "Leeds"}, format="json")
        self.user.refresh_from_db()
        self.assertEqual(self.user.avatar.name, name)
        self.assertTrue(self.stored(name))

    def test_rejects_large_file(self):
        from unittest import mock

        with mock.patch("core.uploads.MAX_IMAGE_BYTES", 10):
            res = self.upload(_png())
        self.assertEqual(res.status_code, 400)
        self.assertIn("avatar", res.data)

    def test_rejects_non_image(self):
        from django.core.files.uploadedfile import SimpleUploadedFile

        res = self.upload(SimpleUploadedFile("a.png", b"not an image", content_type="image/png"))
        self.assertEqual(res.status_code, 400)
        self.assertIn("avatar", res.data)

    def test_deleting_account_deletes_file(self):
        self.upload(_png())
        self.user.refresh_from_db()
        name = self.user.avatar.name
        with self.captureOnCommitCallbacks(execute=True):
            self.user.delete()
        self.assertFalse(self.stored(name))

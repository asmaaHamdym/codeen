"""ID verification flow (prompts/06-backend-verification.md)."""
import io
import os
import shutil
import tempfile
from unittest.mock import patch

from django.contrib import admin
from django.contrib.auth import get_user_model
from django.contrib.messages.storage.fallback import FallbackStorage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import RequestFactory, override_settings
from PIL import Image
from rest_framework.test import APITestCase

from .admin import VerificationRequestAdmin
from .models import VerificationRequest

User = get_user_model()
MEDIA_ROOT = tempfile.mkdtemp()

SUBMIT = "/api/verification/"
STATUS = "/api/verification/status/"
MY_REQUESTS = "/api/verification/my-requests/"


def image(name):
    """A tiny in-memory PNG; test data only, never a real ID."""
    buf = io.BytesIO()
    Image.new("RGB", (4, 4), "white").save(buf, format="PNG")
    return SimpleUploadedFile(name, buf.getvalue(), content_type="image/png")


def files():
    return {"id_document": image("id.png"), "selfie": image("selfie.png")}


# Local temp storage, never the real bucket, even when .env configures R2.
LOCAL_STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage"},
}


@override_settings(MEDIA_ROOT=MEDIA_ROOT, STORAGES=LOCAL_STORAGES)
class VerificationTests(APITestCase):
    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        shutil.rmtree(MEDIA_ROOT, ignore_errors=True)

    def setUp(self):
        self.user = User.objects.create_user(
            email="seeker@test.dev", first_name="Seeker", password="test-pass-123"
        )
        self.admin = User.objects.create_superuser(
            email="admin@test.dev", first_name="Admin", password="test-pass-123"
        )
        self.client.force_authenticate(self.user)

    def submit(self):
        return self.client.post(SUBMIT, files(), format="multipart")

    # ---- submit ----

    def test_submit_sets_user_pending(self):
        res = self.submit()
        self.assertEqual(res.status_code, 201)
        self.assertEqual(VerificationRequest.objects.filter(user=self.user).count(), 1)
        self.user.refresh_from_db()
        self.assertEqual(self.user.verification_status, "pending")

    def test_second_submit_while_pending_is_refused(self):
        self.submit()
        res = self.submit()
        self.assertEqual(res.status_code, 400)
        self.assertEqual(VerificationRequest.objects.filter(user=self.user).count(), 1)

    def test_verified_user_cannot_resubmit(self):
        self.user.verification_status = "verified"
        self.user.save()
        res = self.submit()
        self.assertEqual(res.status_code, 400)
        self.assertFalse(VerificationRequest.objects.filter(user=self.user).exists())

    def test_resubmit_after_rejection_goes_pending(self):
        self.submit()
        VerificationRequest.objects.get(user=self.user).reject(self.admin, "Blurry photo")
        self.user.refresh_from_db()
        self.assertEqual(self.user.verification_status, "rejected")

        res = self.submit()
        self.assertEqual(res.status_code, 201)
        self.user.refresh_from_db()
        self.assertEqual(self.user.verification_status, "pending")

    def test_submit_requires_auth(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.submit().status_code, 401)

    # ---- review ----

    def test_approve_verifies_user(self):
        self.submit()
        VerificationRequest.objects.get(user=self.user).approve(self.admin)
        self.user.refresh_from_db()
        self.assertEqual(self.user.verification_status, "verified")
        self.assertIsNotNone(self.user.verified_at)

    def test_admin_action_counts_and_skips_non_pending(self):
        self.submit()
        other = User.objects.create_user(email="other@test.dev", first_name="Other")
        done = VerificationRequest.objects.create(
            user=other, id_document=image("a.png"), selfie=image("b.png")
        )
        done.reject(self.admin)

        model_admin = VerificationRequestAdmin(VerificationRequest, admin.site)
        request = RequestFactory().post("/")
        request.user = self.admin
        request.session = {}
        request._messages = FallbackStorage(request)

        model_admin.approve_selected(request, VerificationRequest.objects.all())

        self.assertEqual([m.message for m in request._messages], ["Approved 1 verification requests."])
        self.user.refresh_from_db()
        other.refresh_from_db()
        self.assertEqual(self.user.verification_status, "verified")
        self.assertEqual(other.verification_status, "rejected")  # not pending, left alone

    def test_admin_change_form_status_edit_updates_user(self):
        self.submit()
        vr = VerificationRequest.objects.get(user=self.user)
        self.client.force_login(self.admin)
        res = self.client.post(
            f"/admin/verification/verificationrequest/{vr.pk}/change/",
            {"status": "rejected", "reviewer_notes": "Name doesn't match"},
        )
        self.assertEqual(res.status_code, 302, getattr(res, "context", None) and res.context.get("errors"))
        vr.refresh_from_db()
        self.user.refresh_from_db()
        self.assertEqual(vr.status, "rejected")
        self.assertEqual(vr.reviewed_by, self.admin)
        self.assertEqual(self.user.verification_status, "rejected")

    # ---- read ----

    # ---- document type ----

    def test_document_type_is_stored_and_returned(self):
        res = self.client.post(SUBMIT, {**files(), "document_type": "driving_licence"}, format="multipart")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(VerificationRequest.objects.get(user=self.user).document_type, "driving_licence")
        self.assertEqual(self.client.get(MY_REQUESTS).data[0]["document_type"], "driving_licence")

    def test_document_type_defaults_to_passport(self):
        self.submit()
        self.assertEqual(VerificationRequest.objects.get(user=self.user).document_type, "passport")

    def test_invalid_document_type_is_refused(self):
        res = self.client.post(SUBMIT, {**files(), "document_type": "library_card"}, format="multipart")
        self.assertEqual(res.status_code, 400)
        self.assertIn("document_type", res.data)
        self.user.refresh_from_db()
        self.assertEqual(self.user.verification_status, "unverified")

    def test_schema_lists_document_types(self):
        res = self.client.get("/api/schema/")
        self.assertEqual(
            [t["value"] for t in res.data["verification_document_types"]],
            ["passport", "driving_licence", "national_id"],
        )

    def test_status_reports_pending_and_notes(self):
        self.submit()
        # force_authenticate reuses this object for every request; real requests load it fresh.
        self.user.refresh_from_db()
        res = self.client.get(STATUS)
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["status"], "pending")
        self.assertTrue(res.data["has_pending"])

        VerificationRequest.objects.get(user=self.user).reject(self.admin, "Blurry photo")
        self.user.refresh_from_db()
        res = self.client.get(STATUS)
        self.assertEqual(res.data["status"], "rejected")
        self.assertFalse(res.data["has_pending"])
        self.assertEqual(res.data["reviewer_notes"], "Blurry photo")

    def test_responses_never_include_images(self):
        submit = self.submit()
        for res in (submit, self.client.get(STATUS), self.client.get(MY_REQUESTS)):
            body = str(res.data)
            self.assertNotIn("id_document", body)
            self.assertNotIn("selfie", body)

    # ---- image deletion ----

    def stored_paths(self):
        vr = VerificationRequest.objects.get(user=self.user)
        paths = [vr.id_document.path, vr.selfie.path]
        for p in paths:
            self.assertTrue(os.path.exists(p))
        return vr, paths

    def test_approve_deletes_images(self):
        self.submit()
        vr, paths = self.stored_paths()
        with self.captureOnCommitCallbacks(execute=True):
            vr.approve(self.admin)
        vr.refresh_from_db()
        self.assertFalse(vr.id_document)
        self.assertFalse(vr.selfie)
        for p in paths:
            self.assertFalse(os.path.exists(p))

    def test_reject_deletes_images_and_resubmit_still_works(self):
        self.submit()
        vr, paths = self.stored_paths()
        with self.captureOnCommitCallbacks(execute=True):
            vr.reject(self.admin, "Blurry photo")
        for p in paths:
            self.assertFalse(os.path.exists(p))
        self.assertEqual(self.submit().status_code, 201)

    def test_admin_change_form_review_deletes_images(self):
        self.submit()
        vr, paths = self.stored_paths()
        self.client.force_login(self.admin)
        with self.captureOnCommitCallbacks(execute=True):
            res = self.client.post(
                f"/admin/verification/verificationrequest/{vr.pk}/change/",
                {"status": "verified", "reviewer_notes": ""},
            )
        self.assertEqual(res.status_code, 302)
        for p in paths:
            self.assertFalse(os.path.exists(p))

    def test_deleting_request_deletes_images(self):
        self.submit()
        vr, paths = self.stored_paths()
        with self.captureOnCommitCallbacks(execute=True):
            vr.delete()
        for p in paths:
            self.assertFalse(os.path.exists(p))

    def test_missing_file_does_not_block_review(self):
        self.submit()
        vr, paths = self.stored_paths()
        os.remove(paths[0])  # e.g. already gone from storage
        with self.captureOnCommitCallbacks(execute=True):
            vr.approve(self.admin)
        self.user.refresh_from_db()
        self.assertEqual(self.user.verification_status, "verified")

    # ---- size cap ----

    def test_oversized_image_is_refused(self):
        with patch("core.uploads.MAX_IMAGE_BYTES", 10):  # the tiny test PNG is bigger than 10 bytes
            res = self.submit()
        self.assertEqual(res.status_code, 400)
        self.assertIn("too large", str(res.data))
        self.assertFalse(VerificationRequest.objects.filter(user=self.user).exists())
        self.user.refresh_from_db()
        self.assertEqual(self.user.verification_status, "unverified")

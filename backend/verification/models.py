"""
ID Verification models.
"""
from django.db import models
from django.conf import settings
from django.utils.translation import gettext_lazy as _
from django.utils import timezone

from core.preferences import VERIFICATION_DOCUMENT_TYPES


class VerificationRequest(models.Model):
    """
    ID verification request - user uploads ID document and selfie.
    Admin reviews and approves/rejects.
    Images are PRIVATE - never returned by public API.
    """
    class Status(models.TextChoices):
        PENDING = "pending", _("Pending")
        VERIFIED = "verified", _("Verified")
        REJECTED = "rejected", _("Rejected")

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="verification_requests",
    )
    document_type = models.CharField(
        _("document type"),
        max_length=20,
        choices=VERIFICATION_DOCUMENT_TYPES,
        default="passport",
    )
    id_document = models.ImageField(_("ID document"), upload_to="verification/id_docs/")
    selfie = models.ImageField(_("selfie"), upload_to="verification/selfies/")
    status = models.CharField(
        _("status"),
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
    )
    reviewer_notes = models.TextField(_("reviewer notes"), blank=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        related_name="reviewed_verifications",
        null=True,
        blank=True,
    )
    reviewed_at = models.DateTimeField(_("reviewed at"), null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("verification request")
        verbose_name_plural = _("verification requests")
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "status"]),
            models.Index(fields=["status", "created_at"]),
        ]

    def __str__(self):
        return f"Verification for {self.user}: {self.get_status_display()}"

    def approve(self, reviewer, notes=""):
        """Approve verification - updates user status."""
        self.status = self.Status.VERIFIED
        self.reviewed_by = reviewer
        self.reviewed_at = timezone.now()
        self.reviewer_notes = notes
        self.save()

        # Update user
        self.user.verification_status = self.user.VerificationStatus.VERIFIED
        self.user.verified_at = timezone.now()
        self.user.save(update_fields=["verification_status", "verified_at"])

    def reject(self, reviewer, notes=""):
        """Reject verification."""
        self.status = self.Status.REJECTED
        self.reviewed_by = reviewer
        self.reviewed_at = timezone.now()
        self.reviewer_notes = notes
        self.save()

        # Update user
        self.user.verification_status = self.user.VerificationStatus.REJECTED
        self.user.save(update_fields=["verification_status"])
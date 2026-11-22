"""
Matching models - for future extension (reviews, reports, etc.)
Currently matching is computed on-the-fly.
"""
from django.db import models
from django.conf import settings
from django.utils.translation import gettext_lazy as _


class MatchLog(models.Model):
    """
    Log of match calculations for analytics and debugging.
    """
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="match_logs",
    )
    ad = models.ForeignKey(
        "ads.Ad",
        on_delete=models.CASCADE,
        related_name="match_logs",
    )
    match_percent = models.IntegerField(_("match %"))
    compared_count = models.IntegerField(_("preferences compared"))
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "created_at"]),
        ]

    def __str__(self):
        return f"Match {self.match_percent}%: {self.user} -> {self.ad}"


class Review(models.Model):
    """
    Review for an ad/host by a seeker (Should-have).
    """
    ad = models.ForeignKey(
        "ads.Ad",
        on_delete=models.CASCADE,
        related_name="reviews",
    )
    reviewer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reviews_given",
    )
    rating = models.IntegerField(_("rating (1-5)"), choices=[(i, i) for i in range(1, 6)])
    comment = models.TextField(_("comment"), blank=True, max_length=1000)

    # Structured answers
    cleanliness_rating = models.IntegerField(_("cleanliness"), choices=[(i, i) for i in range(1, 6)], null=True, blank=True)
    communication_rating = models.IntegerField(_("communication"), choices=[(i, i) for i in range(1, 6)], null=True, blank=True)
    accuracy_rating = models.IntegerField(_("accuracy"), choices=[(i, i) for i in range(1, 6)], null=True, blank=True)

    is_verified_stay = models.BooleanField(_("verified stay"), default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["ad", "reviewer"]
        ordering = ["-created_at"]

    def __str__(self):
        return f"Review by {self.reviewer} for {self.ad}: {self.rating}/5"


class Report(models.Model):
    """
    Report for user or ad (Should-have).
    """
    class Reason(models.TextChoices):
        INAPPROPRIATE = "inappropriate", _("Inappropriate content")
        FAKE_LISTING = "fake_listing", _("Fake/misleading listing")
        HARASSMENT = "harassment", _("Harassment")
        DISCRIMINATION = "discrimination", _("Discrimination")
        SCAM = "scam", _("Scam/fraud")
        OTHER = "other", _("Other")

    class Status(models.TextChoices):
        PENDING = "pending", _("Pending")
        REVIEWED = "reviewed", _("Reviewed")
        RESOLVED = "resolved", _("Resolved")
        DISMISSED = "dismissed", _("Dismissed")

    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reports_made",
    )
    reported_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reports_received",
        null=True,
        blank=True,
    )
    reported_ad = models.ForeignKey(
        "ads.Ad",
        on_delete=models.CASCADE,
        related_name="reports",
        null=True,
        blank=True,
    )
    reason = models.CharField(_("reason"), max_length=20, choices=Reason.choices)
    description = models.TextField(_("description"), max_length=2000)
    status = models.CharField(_("status"), max_length=20, choices=Status.choices, default=Status.PENDING)
    admin_notes = models.TextField(_("admin notes"), blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        target = self.reported_user or self.reported_ad
        return f"Report by {self.reporter} on {target}: {self.get_reason_display()}"
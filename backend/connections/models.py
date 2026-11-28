"""
Contact requests (ui/prompts/14-contact-requests.md).

A user asks an ad's owner for their contact details. Once the owner accepts, both sides
can see each other's email and phone number. A decline is final for that ad.
"""
from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone
from django.utils.translation import gettext_lazy as _


class ContactRequest(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", _("Pending")
        ACCEPTED = "accepted", _("Accepted")
        DECLINED = "declined", _("Declined")

    requester = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="contact_requests_sent",
    )
    ad = models.ForeignKey(
        "ads.Ad",
        on_delete=models.CASCADE,
        related_name="contact_requests",
    )
    status = models.CharField(
        _("status"), max_length=10, choices=Status.choices, default=Status.PENDING
    )
    created_at = models.DateTimeField(_("created at"), auto_now_add=True)
    updated_at = models.DateTimeField(_("updated at"), auto_now=True)
    responded_at = models.DateTimeField(_("responded at"), null=True, blank=True)

    class Meta:
        verbose_name = _("contact request")
        verbose_name_plural = _("contact requests")
        ordering = ["-updated_at"]
        constraints = [
            models.UniqueConstraint(fields=["requester", "ad"], name="one_request_per_ad"),
        ]

    def __str__(self):
        return f"{self.requester} -> {self.ad} ({self.status})"

    @property
    def recipient(self):
        return self.ad.owner

    def respond(self, status):
        self.status = status
        self.responded_at = timezone.now()
        self.save(update_fields=["status", "responded_at", "updated_at"])

    @classmethod
    def connected(cls, user_a, user_b) -> bool:
        """True when an accepted request links the two users, in either direction."""
        return cls.objects.filter(
            Q(requester=user_a, ad__owner=user_b) | Q(requester=user_b, ad__owner=user_a),
            status=cls.Status.ACCEPTED,
        ).exists()

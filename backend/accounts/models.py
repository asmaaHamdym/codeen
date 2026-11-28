"""
User model and authentication-related models.
"""
from django.db import models
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.utils.translation import gettext_lazy as _
from django.conf import settings

from core.preferences import OCCUPATIONS


class UserManager(BaseUserManager):
    """Custom manager for User model with email as username."""

    def create_user(self, email, first_name, password=None, **extra_fields):
        if not email:
            raise ValueError("Email is required")
        if not first_name:
            raise ValueError("First name is required")

        email = self.normalize_email(email)
        user = self.model(email=email, first_name=first_name, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, first_name, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email, first_name, password, **extra_fields)


class User(AbstractUser):
    """
    Custom user model for CoDeen.
    Email is the login identifier. Role determines seeker vs host.
    """
    class Role(models.TextChoices):
        SEEKER = "seeker", _("Seeker (looking for a room)")
        HOST = "host", _("Host (has a room to share)")

    class VerificationStatus(models.TextChoices):
        UNVERIFIED = "unverified", _("Unverified")
        PENDING = "pending", _("Pending")
        VERIFIED = "verified", _("Verified")
        REJECTED = "rejected", _("Rejected")

    # Use email as username
    username = None
    email = models.EmailField(_("email address"), unique=True)

    # Profile basics
    first_name = models.CharField(_("first name"), max_length=150)
    last_name = models.CharField(_("last name"), max_length=150, blank=True)
    phone_number = models.CharField(_("phone number"), max_length=20, blank=True)
    date_of_birth = models.DateField(_("date of birth"), null=True, blank=True)
    avatar = models.ImageField(_("avatar"), upload_to="avatars/", null=True, blank=True)

    # Role & location
    role = models.CharField(_("role"), max_length=10, choices=Role.choices, default=Role.SEEKER)
    country = models.CharField(_("country"), max_length=100, blank=True)
    city = models.CharField(_("city"), max_length=100, blank=True)

    # About you, from the first-login onboarding. Same values as the ad fields of the same name.
    age = models.PositiveIntegerField(_("age"), null=True, blank=True)
    # db_default too, so code from before these fields existed can still insert users.
    occupation = models.CharField(
        _("occupation"), max_length=20, choices=OCCUPATIONS, blank=True, default="", db_default=""
    )
    languages = models.JSONField(_("languages"), default=list, blank=True, db_default=[])
    habit_tags = models.JSONField(_("habit tags"), default=list, blank=True, db_default=[])
    # Null until the user finishes (or skips) onboarding; the app shows it while this is null.
    onboarded_at = models.DateTimeField(_("onboarded at"), null=True, blank=True)

    # Google account id (the ID token's `sub`), set by POST /api/auth/google/ (ui/prompts/17).
    google_sub = models.CharField(_("Google account id"), max_length=255, unique=True, null=True, blank=True)

    # Verification
    verification_status = models.CharField(
        _("verification status"),
        max_length=20,
        choices=VerificationStatus.choices,
        default=VerificationStatus.UNVERIFIED,
    )
    verified_at = models.DateTimeField(_("verified at"), null=True, blank=True)

    # Settings
    email_notifications = models.BooleanField(_("email notifications"), default=True)
    push_notifications = models.BooleanField(_("push notifications"), default=True)

    # Timestamps
    created_at = models.DateTimeField(_("created at"), auto_now_add=True)
    updated_at = models.DateTimeField(_("updated at"), auto_now=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name"]

    objects = UserManager()

    class Meta:
        verbose_name = _("user")
        verbose_name_plural = _("users")
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.get_full_name()} ({self.email})"

    @property
    def is_verified(self) -> bool:
        return self.verification_status == self.VerificationStatus.VERIFIED

    @property
    def display_name(self) -> str:
        """First name + last initial for public display."""
        if self.last_name:
            return f"{self.first_name} {self.last_name[0]}."
        return self.first_name


class UserDevice(models.Model):
    """Track user devices for push notifications."""
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="devices")
    device_token = models.CharField(max_length=255)
    platform = models.CharField(max_length=20, choices=[("ios", "iOS"), ("android", "Android"), ("web", "Web")])
    is_active = models.BooleanField(default=True)
    last_used = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["user", "device_token"]

    def __str__(self):
        return f"{self.user} - {self.platform}"
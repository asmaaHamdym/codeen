"""
Lifestyle profile model - stores questionnaire answers and dealbreakers.
"""
from django.db import models
from django.conf import settings
from django.utils.translation import gettext_lazy as _
from core.preferences import get_preference_choices


class LifestyleProfile(models.Model):
    """
    One-to-one with User. Stores all 8 lifestyle preferences + dealbreakers.
    Nullable fields = skipped questions.
    """
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="lifestyle_profile",
    )

    # The 8 preferences (nullable = skipped)
    prayer = models.CharField(
        _("prayer routine"),
        max_length=30,
        choices=get_preference_choices("prayer"),
        blank=True,
        null=True,
    )
    kitchen = models.CharField(
        _("kitchen & food"),
        max_length=30,
        choices=get_preference_choices("kitchen"),
        blank=True,
        null=True,
    )
    cleanliness = models.CharField(
        _("cleanliness"),
        max_length=30,
        choices=get_preference_choices("cleanliness"),
        blank=True,
        null=True,
    )
    sleep = models.CharField(
        _("sleep schedule"),
        max_length=30,
        choices=get_preference_choices("sleep"),
        blank=True,
        null=True,
    )
    guests = models.CharField(
        _("guests"),
        max_length=30,
        choices=get_preference_choices("guests"),
        blank=True,
        null=True,
    )
    smoking = models.CharField(
        _("smoking"),
        max_length=30,
        choices=get_preference_choices("smoking"),
        blank=True,
        null=True,
    )
    pets = models.CharField(
        _("pets"),
        max_length=30,
        choices=get_preference_choices("pets"),
        blank=True,
        null=True,
    )
    noise = models.CharField(
        _("noise level"),
        max_length=30,
        choices=get_preference_choices("noise"),
        blank=True,
        null=True,
    )

    # Dealbreaker flags (per preference)
    prayer_dealbreaker = models.BooleanField(_("prayer is dealbreaker"), default=False)
    kitchen_dealbreaker = models.BooleanField(_("kitchen is dealbreaker"), default=False)
    cleanliness_dealbreaker = models.BooleanField(_("cleanliness is dealbreaker"), default=False)
    sleep_dealbreaker = models.BooleanField(_("sleep is dealbreaker"), default=False)
    guests_dealbreaker = models.BooleanField(_("guests is dealbreaker"), default=False)
    smoking_dealbreaker = models.BooleanField(_("smoking is dealbreaker"), default=False)
    pets_dealbreaker = models.BooleanField(_("pets is dealbreaker"), default=False)
    noise_dealbreaker = models.BooleanField(_("noise is dealbreaker"), default=False)

    # Completion tracking
    completed_at = models.DateTimeField(_("completed at"), null=True, blank=True)
    completion_percentage = models.PositiveIntegerField(_("completion %"), default=0)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = _("lifestyle profile")
        verbose_name_plural = _("lifestyle profiles")

    def __str__(self):
        return f"Lifestyle profile for {self.user}"

    def get_answers(self) -> dict:
        """Return all preference answers as a dict."""
        from core.preferences import get_preference_keys
        keys = get_preference_keys()
        return {key: getattr(self, key) for key in keys}

    def get_dealbreakers(self) -> dict:
        """Return dealbreaker flags keyed by preference key, as calculate_match expects."""
        from core.preferences import get_preference_keys
        keys = get_preference_keys()
        return {key: getattr(self, f"{key}_dealbreaker") for key in keys}

    def calculate_completion(self) -> int:
        """Calculate completion percentage."""
        from core.preferences import get_preference_keys
        keys = get_preference_keys()
        answered = sum(1 for key in keys if getattr(self, key) is not None)
        return round(100 * answered / len(keys)) if keys else 0

    def save(self, *args, **kwargs):
        self.completion_percentage = self.calculate_completion()
        if self.completion_percentage == 100 and not self.completed_at:
            from django.utils import timezone
            self.completed_at = timezone.now()
        super().save(*args, **kwargs)
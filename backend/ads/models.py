"""
Ad models for room ads and roommate search ads.
"""
from django.db import models
from django.conf import settings
from django.utils.translation import gettext_lazy as _
from core.preferences import AD_TYPES, ROOM_TYPES, AMENITIES, OCCUPATIONS, HABIT_TAGS


class Ad(models.Model):
    """
    Main ad model - can be a room_ad (host offering) or looking_for_room (seeker seeking).
    """
    class AdType(models.TextChoices):
        ROOM_AD = "room_ad", _("Room ad (I have a room)")
        LOOKING_FOR_ROOM = "looking_for_room", _("Looking for room (I need a room)")

    class RoomType(models.TextChoices):
        SINGLE_ROOM = "single_room", _("Single room")
        DOUBLE_ROOM = "double_room", _("Double room")
        STUDIO = "studio", _("Studio")
        ENSUITE_ROOM = "ensuite_room", _("Ensuite room")

    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="ads",
    )
    ad_type = models.CharField(_("ad type"), max_length=20, choices=AdType.choices)

    # Basic info
    title = models.CharField(_("title"), max_length=200)
    description = models.TextField(_("description"), blank=True)
    room_type = models.CharField(_("room type"), max_length=20, choices=RoomType.choices, blank=True)

    # Amenities & habits (stored as JSON arrays)
    amenities = models.JSONField(_("amenities"), default=list, blank=True)
    habit_tags = models.JSONField(_("habit tags"), default=list, blank=True)
    # Room ads only (values from core.preferences.HOUSE_RULES).
    house_rules = models.JSONField(_("house rules"), default=list, blank=True)

    # Price
    price_per_month = models.DecimalField(_("price per month"), max_digits=10, decimal_places=2)
    currency = models.CharField(_("currency"), max_length=3, default="GBP")

    # Location
    country = models.CharField(_("country"), max_length=100)
    city = models.CharField(_("city"), max_length=100)
    area = models.CharField(_("area / postcode"), max_length=100, blank=True)
    # Looking-for-room ads: postcodes the seeker would like to live in.
    preferred_areas = models.JSONField(_("preferred areas"), default=list, blank=True)

    # Availability & demographics
    available_from = models.DateField(_("available from"), null=True, blank=True)
    age = models.PositiveIntegerField(_("age"), null=True, blank=True)
    # Looking-for-room ads only: how long the seeker wants to stay, in months.
    min_stay_months = models.PositiveSmallIntegerField(_("minimum stay (months)"), null=True, blank=True)
    max_stay_months = models.PositiveSmallIntegerField(_("maximum stay (months)"), null=True, blank=True)
    occupation = models.CharField(_("occupation"), max_length=20, choices=OCCUPATIONS, blank=True)
    # Languages the poster speaks (values from core.preferences.LANGUAGES).
    languages = models.JSONField(_("languages"), default=list, blank=True)

    # Status
    is_active = models.BooleanField(_("active"), default=True)
    is_featured = models.BooleanField(_("featured"), default=False)
    views_count = models.PositiveIntegerField(_("views"), default=0)

    # Timestamps
    created_at = models.DateTimeField(_("created at"), auto_now_add=True)
    updated_at = models.DateTimeField(_("updated at"), auto_now=True)
    expires_at = models.DateTimeField(_("expires at"), null=True, blank=True)

    class Meta:
        verbose_name = _("ad")
        verbose_name_plural = _("ads")
        ordering = ["-is_featured", "-created_at"]
        indexes = [
            models.Index(fields=["ad_type", "is_active", "country", "city"]),
            models.Index(fields=["price_per_month", "is_active"]),
            models.Index(fields=["available_from", "is_active"]),
            models.Index(fields=["owner", "is_active"]),
        ]

    def __str__(self):
        return f"{self.get_ad_type_display()}: {self.title} ({self.city})"

    @property
    def primary_photo(self):
        return self.photos.filter(is_primary=True).first() or self.photos.first()


class AdPhoto(models.Model):
    """Photos for an ad (max 4)."""
    ad = models.ForeignKey(Ad, on_delete=models.CASCADE, related_name="photos")
    image = models.ImageField(_("image"), upload_to="ads/")
    is_primary = models.BooleanField(_("primary"), default=False)
    order = models.PositiveIntegerField(_("order"), default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["order", "created_at"]

    def __str__(self):
        return f"Photo for {self.ad.title}"


class Favorite(models.Model):
    """User favorites for ads."""
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="favorites",
    )
    ad = models.ForeignKey(
        Ad,
        on_delete=models.CASCADE,
        related_name="favorited_by",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ["user", "ad"]
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} favorited {self.ad}"
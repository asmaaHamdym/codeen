"""
Serializers for contact requests. Contact details (email, phone) only ever leave the API
through `ContactSerializer`, and only to the other side of an accepted request.
"""
from datetime import date

from rest_framework import serializers

from accounts.serializers import ContactSerializer, PublicUserSerializer
from ads.models import Ad
from ads.serializers import AdListSerializer
from matching.utils import get_match_for_ad

from .models import ContactRequest

def user_age(user, ad=None):
    """The age the person gave on their ad, else at onboarding, else from their date of birth."""
    if ad is not None and ad.age:
        return ad.age
    if user.age:
        return user.age
    dob = user.date_of_birth
    if not dob:
        return None
    today = date.today()
    return today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))


def newest_active_ad(user):
    return (
        Ad.objects.filter(owner=user, is_active=True)
        .select_related("owner")
        .prefetch_related("photos")
        .order_by("-created_at")
        .first()
    )


class ContactRequestSerializer(serializers.ModelSerializer):
    """One row of GET /api/contact-requests/, seen from the signed-in user."""

    direction = serializers.SerializerMethodField()
    ad = serializers.SerializerMethodField()
    other_user = serializers.SerializerMethodField()
    requester_ad = serializers.SerializerMethodField()
    match_percent = serializers.SerializerMethodField()
    contact = serializers.SerializerMethodField()

    class Meta:
        model = ContactRequest
        fields = [
            "id", "status", "direction", "created_at", "updated_at", "responded_at",
            "ad", "other_user", "requester_ad", "match_percent", "contact",
        ]

    # --- helpers ---

    def _viewer(self):
        return self.context["request"].user

    def _sent(self, obj):
        return obj.requester_id == self._viewer().id

    def _requester_ad(self, obj):
        # Cached per row: used by other_user, requester_ad and match_percent.
        cache = self.context.setdefault("_requester_ads", {})
        if obj.requester_id not in cache:
            cache[obj.requester_id] = newest_active_ad(obj.requester)
        return cache[obj.requester_id]

    # --- fields ---

    def get_direction(self, obj):
        return "sent" if self._sent(obj) else "received"

    def get_ad(self, obj):
        return AdListSerializer(obj.ad, context=self.context).data

    def get_other_user(self, obj):
        if self._sent(obj):
            user, ad = obj.ad.owner, obj.ad
        else:
            user, ad = obj.requester, self._requester_ad(obj)
        data = PublicUserSerializer(user, context=self.context).data
        data["age"] = user_age(user, ad)
        return data

    def get_requester_ad(self, obj):
        if self._sent(obj):
            return None
        ad = self._requester_ad(obj)
        return AdListSerializer(ad, context=self.context).data if ad else None

    def get_match_percent(self, obj):
        ad = obj.ad if self._sent(obj) else self._requester_ad(obj)
        if ad is None:
            return None
        return get_match_for_ad(self._viewer(), ad).get("match_percent")

    def get_contact(self, obj):
        if obj.status != ContactRequest.Status.ACCEPTED:
            return None
        other = obj.ad.owner if self._sent(obj) else obj.requester
        return ContactSerializer(other).data


class ContactRequestCreateSerializer(serializers.Serializer):
    ad = serializers.PrimaryKeyRelatedField(queryset=Ad.objects.select_related("owner"))

    def validate_ad(self, ad):
        user = self.context["request"].user
        if ad.owner_id == user.id:
            raise serializers.ValidationError("You can't request your own listing.")
        if not ad.is_active:
            raise serializers.ValidationError("This listing is no longer available.")
        existing = ContactRequest.objects.filter(requester=user, ad=ad).first()
        if existing:
            raise serializers.ValidationError(
                f"You already sent a request for this listing ({existing.get_status_display().lower()})."
            )
        return ad

    def validate(self, attrs):
        user = self.context["request"].user
        profile = getattr(user, "lifestyle_profile", None)
        if profile is None or profile.completion_percentage < 100:
            raise serializers.ValidationError(
                "Answer all lifestyle questions before sending a request."
            )
        return attrs

    def create(self, validated_data):
        return ContactRequest.objects.create(
            requester=self.context["request"].user, ad=validated_data["ad"]
        )

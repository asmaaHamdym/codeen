"""
Serializers for ads, photos, and favorites.
"""
import re

from rest_framework import serializers
from django.db.models import Avg
from .models import Ad, AdPhoto, Favorite
from accounts.serializers import ContactSerializer, PublicUserSerializer
from core.preferences import calculate_match, AMENITIES, HABIT_TAGS, HOUSE_RULES, LANGUAGES
from core.uploads import validate_image_size
from matching.utils import get_match_for_ad


# UK postcode, full ("SW10 9AB") or outward code only ("SW10"), after upper-casing.
POSTCODE_RE = re.compile(r"^[A-Z]{1,2}\d[A-Z\d]?( ?\d[A-Z]{2})?$")
MAX_PREFERRED_AREAS = 20
MAX_LANGUAGES = 10
MAX_STAY_MONTHS = 36


class AdPhotoSerializer(serializers.ModelSerializer):
    class Meta:
        model = AdPhoto
        fields = ["id", "image", "is_primary", "order", "created_at"]
        read_only_fields = ["id", "created_at"]


class AdPhotoUploadSerializer(serializers.ModelSerializer):
    """For uploading photos - only image file required."""
    class Meta:
        model = AdPhoto
        fields = ["image"]

    def validate_image(self, value):
        return validate_image_size(value)


class AdSerializer(serializers.ModelSerializer):
    """Full ad serializer with nested data."""
    photos = AdPhotoSerializer(many=True, read_only=True)
    owner = PublicUserSerializer(read_only=True)
    is_favorited = serializers.SerializerMethodField()
    match_percent = serializers.SerializerMethodField()
    match_breakdown = serializers.SerializerMethodField()
    # The viewer's own contact request on this ad (ui/prompts/14-contact-requests.md).
    contact_request = serializers.SerializerMethodField()
    owner_contact = serializers.SerializerMethodField()

    class Meta:
        model = Ad
        fields = "__all__"
        read_only_fields = [
            "id", "owner", "views_count", "is_favorited",
            "match_percent", "match_breakdown", "contact_request", "owner_contact",
            "created_at", "updated_at",
        ]

    def get_is_favorited(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return obj.favorited_by.filter(user=request.user).exists()
        return False

    def get_match_percent(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            match = get_match_for_ad(request.user, obj)
            return match.get("match_percent")
        return None

    def get_match_breakdown(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            match = get_match_for_ad(request.user, obj)
            return match.get("breakdown")
        return None

    def _contact_request(self, obj):
        request = self.context.get("request")
        if not (request and request.user.is_authenticated):
            return None
        from connections.models import ContactRequest
        return ContactRequest.objects.filter(requester=request.user, ad=obj).first()

    def get_contact_request(self, obj):
        req = self._contact_request(obj)
        return {"id": req.id, "status": req.status} if req else None

    def get_owner_contact(self, obj):
        from connections.models import ContactRequest
        req = self._contact_request(obj)
        if req and req.status == ContactRequest.Status.ACCEPTED:
            return ContactSerializer(obj.owner).data
        return None


class AdListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views."""
    primary_photo = serializers.SerializerMethodField()
    owner_name = serializers.CharField(source="owner.display_name", read_only=True)
    owner_avatar = serializers.ImageField(source="owner.avatar", read_only=True)
    owner_verified = serializers.BooleanField(source="owner.is_verified", read_only=True)
    is_favorited = serializers.SerializerMethodField()
    match_percent = serializers.SerializerMethodField()

    class Meta:
        model = Ad
        fields = [
            "id", "title", "ad_type", "room_type",
            "price_per_month", "currency",
            "country", "city", "area", "preferred_areas",
            "available_from", "age", "occupation", "languages",
            "primary_photo", "owner_name", "owner_avatar", "owner_verified",
            "is_favorited", "match_percent",
            "is_featured", "created_at",
        ]

    def get_primary_photo(self, obj):
        primary = obj.photos.filter(is_primary=True).first()
        if primary:
            return AdPhotoSerializer(primary).data
        first = obj.photos.first()
        if first:
            return AdPhotoSerializer(first).data
        return None

    def get_is_favorited(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return obj.favorited_by.filter(user=request.user).exists()
        return False

    def get_match_percent(self, obj):
        # RecommendationViewSet scores every ad once and passes them in.
        matches = self.context.get("matches")
        if matches is not None and obj.id in matches:
            return matches[obj.id].get("match_percent")
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            match = get_match_for_ad(request.user, obj)
            return match.get("match_percent")
        return None


class AdCreateUpdateSerializer(serializers.ModelSerializer):
    """Serializer for creating/updating ads with photos."""
    photos = AdPhotoUploadSerializer(many=True, required=False, write_only=True)

    class Meta:
        model = Ad
        fields = "__all__"
        read_only_fields = ["id", "owner", "views_count", "created_at", "updated_at"]

    def validate_area(self, value):
        return value.strip().upper()

    def validate_preferred_areas(self, value):
        if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
            raise serializers.ValidationError("Must be a list of postcodes.")
        if len(value) > MAX_PREFERRED_AREAS:
            raise serializers.ValidationError(f"Add at most {MAX_PREFERRED_AREAS} postcodes.")
        cleaned = []
        for raw in value:
            code = " ".join(raw.upper().split())
            if not POSTCODE_RE.match(code):
                raise serializers.ValidationError(f"'{raw}' is not a UK postcode.")
            if code not in cleaned:
                cleaned.append(code)
        return cleaned

    def validate_languages(self, value):
        allowed = {v for v, _ in LANGUAGES}
        if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
            raise serializers.ValidationError("Must be a list of languages.")
        invalid = [v for v in value if v not in allowed]
        if invalid:
            raise serializers.ValidationError(f"Invalid languages: {invalid}")
        unique = list(dict.fromkeys(value))
        if len(unique) > MAX_LANGUAGES:
            raise serializers.ValidationError(f"Add at most {MAX_LANGUAGES} languages.")
        return unique

    def validate_age(self, value):
        if value is not None and not 18 <= value <= 99:
            raise serializers.ValidationError("Age must be between 18 and 99.")
        return value

    def validate_house_rules(self, value):
        if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
            raise serializers.ValidationError("Must be a list of house rules.")
        invalid = [v for v in value if v not in HOUSE_RULES]
        if invalid:
            raise serializers.ValidationError(f"Invalid house rules: {invalid}")
        return list(dict.fromkeys(value))

    def _validate_stay(self, value):
        if value is not None and not 1 <= value <= MAX_STAY_MONTHS:
            raise serializers.ValidationError(f"Stay must be between 1 and {MAX_STAY_MONTHS} months.")
        return value

    def validate_min_stay_months(self, value):
        return self._validate_stay(value)

    def validate_max_stay_months(self, value):
        return self._validate_stay(value)

    def validate(self, attrs):
        # Validate amenities and habit_tags are valid choices
        amenities = attrs.get("amenities", [])
        if amenities:
            invalid = [a for a in amenities if a not in AMENITIES]
            if invalid:
                raise serializers.ValidationError({"amenities": f"Invalid amenities: {invalid}"})

        habit_tags = attrs.get("habit_tags", [])
        if habit_tags:
            invalid = [h for h in habit_tags if h not in HABIT_TAGS]
            if invalid:
                raise serializers.ValidationError({"habit_tags": f"Invalid habit tags: {invalid}"})

        # House rules belong to room ads and stay lengths to seekers' ads; values sent for the
        # other ad type are dropped rather than refused.
        ad_type = attrs.get("ad_type", getattr(self.instance, "ad_type", None))
        if ad_type == Ad.AdType.ROOM_AD:
            attrs["min_stay_months"] = None
            attrs["max_stay_months"] = None
        elif ad_type == Ad.AdType.LOOKING_FOR_ROOM:
            attrs["house_rules"] = []

        min_stay = attrs.get("min_stay_months", getattr(self.instance, "min_stay_months", None))
        max_stay = attrs.get("max_stay_months", getattr(self.instance, "max_stay_months", None))
        if min_stay is not None and max_stay is not None and min_stay > max_stay:
            raise serializers.ValidationError(
                {"max_stay_months": "Maximum stay can't be shorter than the minimum."}
            )

        return attrs

    def create(self, validated_data):
        photos_data = validated_data.pop("photos", [])
        validated_data["owner"] = self.context["request"].user
        ad = Ad.objects.create(**validated_data)

        for i, photo_data in enumerate(photos_data):
            if i >= 4:
                break
            AdPhoto.objects.create(ad=ad, is_primary=(i == 0), order=i, **photo_data)

        return ad

    def update(self, instance, validated_data):
        photos_data = validated_data.pop("photos", None)

        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        if photos_data is not None:
            # Replace all photos
            instance.photos.all().delete()
            for i, photo_data in enumerate(photos_data):
                if i >= 4:
                    break
                AdPhoto.objects.create(ad=instance, is_primary=(i == 0), order=i, **photo_data)

        return instance


class FavoriteSerializer(serializers.ModelSerializer):
    ad = AdListSerializer(read_only=True)

    class Meta:
        model = Favorite
        fields = "__all__"
        read_only_fields = ["id", "user", "ad", "created_at"]


class FavoriteCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Favorite
        fields = ["ad"]
        read_only_fields = ["user"]

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)
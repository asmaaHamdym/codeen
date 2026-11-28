"""
Serializers for lifestyle profile questionnaire.
"""
from rest_framework import serializers
from .models import LifestyleProfile
from core.preferences import get_preference_keys, get_preference_choices, schema_for_api


class LifestyleProfileSerializer(serializers.ModelSerializer):
    """Full serializer for own lifestyle profile."""
    completion_percentage = serializers.IntegerField(read_only=True)
    completed_at = serializers.DateTimeField(read_only=True)

    class Meta:
        model = LifestyleProfile
        fields = [
            "id", "user",
            "prayer", "kitchen", "cleanliness", "sleep",
            "guests", "smoking", "pets", "noise",
            "prayer_dealbreaker", "kitchen_dealbreaker", "cleanliness_dealbreaker",
            "sleep_dealbreaker", "guests_dealbreaker", "smoking_dealbreaker",
            "pets_dealbreaker", "noise_dealbreaker",
            "completion_percentage", "completed_at",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "user", "completion_percentage", "completed_at", "created_at", "updated_at"]


class LifestyleProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating lifestyle answers (partial updates allowed)."""

    class Meta:
        model = LifestyleProfile
        fields = [
            "prayer", "kitchen", "cleanliness", "sleep",
            "guests", "smoking", "pets", "noise",
            "prayer_dealbreaker", "kitchen_dealbreaker", "cleanliness_dealbreaker",
            "sleep_dealbreaker", "guests_dealbreaker", "smoking_dealbreaker",
            "pets_dealbreaker", "noise_dealbreaker",
        ]

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Make all fields optional for partial updates
        for field in self.fields:
            self.fields[field].required = False


class PreferenceSchemaSerializer(serializers.Serializer):
    """Serializer for the preference schema endpoint."""
    key = serializers.CharField()
    weight = serializers.IntegerField()
    label = serializers.CharField()
    description = serializers.CharField()
    options = serializers.ListField(child=serializers.DictField())
    ordered = serializers.BooleanField()
    dealbreaker_allowed = serializers.BooleanField()


class SchemaSerializer(serializers.Serializer):
    """Full schema response for GET /api/schema/."""
    preferences = PreferenceSchemaSerializer(many=True)
    ad_types = serializers.ListField(child=serializers.DictField())
    room_types = serializers.ListField(child=serializers.DictField())
    amenities = serializers.ListField(child=serializers.CharField())
    occupations = serializers.ListField(child=serializers.DictField())
    habit_tags = serializers.ListField(child=serializers.CharField())
    languages = serializers.ListField(child=serializers.DictField())
    verification_statuses = serializers.ListField(child=serializers.DictField())
    user_roles = serializers.ListField(child=serializers.DictField())
"""
Serializers for authentication and user management.
"""
import re

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.utils import timezone

from core.preferences import HABIT_TAGS, LANGUAGES
from core.uploads import delete_file_after_commit, validate_image_size
from .models import User, UserDevice

PHONE_RE = re.compile(r"^[0-9+\-() ]{7,20}$")
MAX_LANGUAGES = 10

User = get_user_model()


class UserSerializer(serializers.ModelSerializer):
    """Full user serializer for own profile."""
    display_name = serializers.CharField(read_only=True)
    is_verified = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "email", "first_name", "last_name", "display_name",
            "phone_number", "date_of_birth", "avatar",
            "role", "country", "city",
            "age", "occupation", "languages", "habit_tags", "onboarded_at",
            "verification_status", "is_verified", "verified_at",
            "email_notifications", "push_notifications",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "email", "verification_status", "verified_at",
            "created_at", "updated_at", "display_name", "is_verified", "onboarded_at",
        ]


class PublicUserSerializer(serializers.ModelSerializer):
    """Limited serializer for other users' public profiles."""
    display_name = serializers.CharField(read_only=True)
    is_verified = serializers.BooleanField(read_only=True)

    class Meta:
        model = User
        fields = [
            "id", "display_name", "avatar",
            "role", "country", "city",
            "verification_status", "is_verified",
            "created_at",
        ]


class ContactSerializer(serializers.ModelSerializer):
    """Email and phone. Only sent to the other side of an accepted contact request (connections app)."""
    class Meta:
        model = User
        fields = ["email", "phone_number"]


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializer for user registration."""
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True)
    role = serializers.ChoiceField(choices=User.Role.choices, default=User.Role.SEEKER)

    class Meta:
        model = User
        fields = [
            "email", "first_name", "last_name", "role",
            "password", "password_confirm",
        ]

    def validate(self, attrs):
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})
        return attrs

    def create(self, validated_data):
        validated_data.pop("password_confirm")
        user = User.objects.create_user(**validated_data)
        return user


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for updating own profile (excludes email/role)."""
    # Write-only: true marks onboarding as done (sets onboarded_at once; false is ignored).
    onboarded = serializers.BooleanField(write_only=True, required=False)

    class Meta:
        model = User
        fields = [
            "first_name", "last_name", "phone_number", "date_of_birth", "avatar",
            "country", "city",
            "age", "occupation", "languages", "habit_tags", "onboarded",
            "email_notifications", "push_notifications",
        ]

    def validate_age(self, value):
        if value is not None and not 18 <= value <= 99:
            raise serializers.ValidationError("Age must be between 18 and 99.")
        return value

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

    def validate_habit_tags(self, value):
        if not isinstance(value, list) or not all(isinstance(v, str) for v in value):
            raise serializers.ValidationError("Must be a list of habit tags.")
        invalid = [v for v in value if v not in HABIT_TAGS]
        if invalid:
            raise serializers.ValidationError(f"Invalid habit tags: {invalid}")
        return list(dict.fromkeys(value))

    def validate_avatar(self, value):
        return validate_image_size(value)

    def update(self, instance, validated_data):
        if validated_data.pop("onboarded", False) and instance.onboarded_at is None:
            instance.onboarded_at = timezone.now()
        # Replacing or removing the photo (avatar: null) deletes the old file once saved.
        old = instance.avatar.name if "avatar" in validated_data and instance.avatar else None
        user = super().update(instance, validated_data)
        if old and old != (user.avatar.name if user.avatar else None):
            delete_file_after_commit(old, user.avatar.storage)
        return user

    def validate_phone_number(self, value):
        """Optional. Digits, spaces, + - ( ), 7-20 characters with at least 7 digits."""
        value = (value or "").strip()
        if not value:
            return ""
        digits = sum(c.isdigit() for c in value)
        if not PHONE_RE.match(value) or digits < 7:
            raise serializers.ValidationError("Enter a valid phone number, e.g. +44 7700 900123.")
        return value


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Custom JWT token with additional user info."""
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["email"] = user.email
        token["role"] = user.role
        token["name"] = user.get_full_name()
        token["verified"] = user.is_verified
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data


class UserDeviceSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserDevice
        fields = ["id", "device_token", "platform", "is_active", "last_used", "created_at"]
        read_only_fields = ["id", "user", "last_used", "created_at"]
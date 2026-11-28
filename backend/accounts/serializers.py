"""
Serializers for authentication and user management.
"""
import re

from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from .models import User, UserDevice

PHONE_RE = re.compile(r"^[0-9+\-() ]{7,20}$")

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
            "verification_status", "is_verified", "verified_at",
            "email_notifications", "push_notifications",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "id", "email", "verification_status", "verified_at",
            "created_at", "updated_at", "display_name", "is_verified",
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
    class Meta:
        model = User
        fields = [
            "first_name", "last_name", "phone_number", "date_of_birth", "avatar",
            "country", "city",
            "email_notifications", "push_notifications",
        ]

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
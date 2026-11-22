"""
Serializers for verification.
"""
from rest_framework import serializers
from .models import VerificationRequest


class VerificationRequestSerializer(serializers.ModelSerializer):
    """Serializer for verification request - excludes private images in responses."""
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = VerificationRequest
        fields = [
            "id", "status", "status_display", "reviewer_notes",
            "reviewed_at", "created_at",
        ]
        read_only_fields = fields  # All read-only for user


class VerificationRequestCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating verification request - includes image uploads."""
    class Meta:
        model = VerificationRequest
        fields = ["id_document", "selfie"]
        # Note: images are private, not returned in response

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        # Check if user already has a pending request
        existing = VerificationRequest.objects.filter(
            user=validated_data["user"],
            status=VerificationRequest.Status.PENDING
        ).first()
        if existing:
            raise serializers.ValidationError("You already have a pending verification request.")
        return super().create(validated_data)


class VerificationStatusSerializer(serializers.Serializer):
    """Serializer for GET /api/verification/status/"""
    status = serializers.CharField()
    status_display = serializers.CharField()
    has_pending = serializers.BooleanField()
    verified_at = serializers.DateTimeField(allow_null=True)
    reviewer_notes = serializers.CharField(allow_blank=True)
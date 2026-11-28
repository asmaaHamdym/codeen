"""
Serializers for verification.
"""
from django.db import transaction
from rest_framework import serializers
from core.uploads import validate_image_size

from .models import VerificationRequest


class VerificationRequestSerializer(serializers.ModelSerializer):
    """Serializer for verification request - excludes private images in responses."""
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = VerificationRequest
        fields = [
            "id", "status", "status_display", "document_type", "reviewer_notes",
            "reviewed_at", "created_at",
        ]
        read_only_fields = fields  # All read-only for user


class VerificationRequestCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating verification request - includes image uploads."""
    class Meta:
        model = VerificationRequest
        fields = ["document_type", "id_document", "selfie"]
        # document_type is optional (defaults to passport) so older clients keep working.
        # Note: images are private, not returned in response

    def validate_id_document(self, value):
        return validate_image_size(value)

    def validate_selfie(self, value):
        return validate_image_size(value)

    def create(self, validated_data):
        user = self.context["request"].user
        if user.verification_status == user.VerificationStatus.VERIFIED:
            raise serializers.ValidationError("You're already verified.")
        with transaction.atomic():
            # Lock the user row so two quick submits can't both pass the pending check.
            user = type(user).objects.select_for_update().get(pk=user.pk)
            if VerificationRequest.objects.filter(
                user=user, status=VerificationRequest.Status.PENDING
            ).exists():
                raise serializers.ValidationError("You already have a pending verification request.")
            request = super().create({**validated_data, "user": user})
            # The app shows "pending" from the user's status, so set it on submit, not on review.
            user.verification_status = user.VerificationStatus.PENDING
            user.save(update_fields=["verification_status"])
        return request


class VerificationStatusSerializer(serializers.Serializer):
    """Serializer for GET /api/verification/status/"""
    status = serializers.CharField()
    status_display = serializers.CharField()
    has_pending = serializers.BooleanField()
    verified_at = serializers.DateTimeField(allow_null=True)
    reviewer_notes = serializers.CharField(allow_blank=True)
"""Shared upload limits. The app compresses photos first; this is the server-side backstop."""
from rest_framework import serializers

MAX_IMAGE_MB = 10
MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024


def validate_image_size(file):
    """Refuse images over MAX_IMAGE_MB, before they're stored."""
    if file is not None and file.size > MAX_IMAGE_BYTES:
        raise serializers.ValidationError(f"Photo is too large (max {MAX_IMAGE_MB} MB).")
    return file

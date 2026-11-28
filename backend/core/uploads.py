"""Shared upload limits. The app compresses photos first; this is the server-side backstop."""
import logging

from django.db import transaction
from rest_framework import serializers

logger = logging.getLogger(__name__)

MAX_IMAGE_MB = 10
MAX_IMAGE_BYTES = MAX_IMAGE_MB * 1024 * 1024


def validate_image_size(file):
    """Refuse images over MAX_IMAGE_MB, before they're stored."""
    if file is not None and file.size > MAX_IMAGE_BYTES:
        raise serializers.ValidationError(f"Photo is too large (max {MAX_IMAGE_MB} MB).")
    return file


def delete_file_after_commit(name, storage):
    """Remove a stored file once the DB change commits, so a failed save never loses it."""
    if not name:
        return

    def remove():
        try:
            storage.delete(name)
        except Exception:  # a storage hiccup must not undo the save
            logger.exception("Could not delete stored file %s", name)

    transaction.on_commit(remove)

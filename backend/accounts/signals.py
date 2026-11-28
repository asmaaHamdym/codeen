"""Delete a user's stored avatar once their account is deleted."""
from django.db.models.signals import post_delete
from django.dispatch import receiver

from core.uploads import delete_file_after_commit

from .models import User


@receiver(post_delete, sender=User)
def delete_avatar_file(sender, instance, **kwargs):
    if instance.avatar:
        delete_file_after_commit(instance.avatar.name, instance.avatar.storage)

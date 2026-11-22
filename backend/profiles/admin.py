from django.contrib import admin
from .models import LifestyleProfile


@admin.register(LifestyleProfile)
class LifestyleProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user", "completion_percentage", "completed_at",
        "prayer", "kitchen", "cleanliness", "sleep",
        "guests", "smoking", "pets", "noise",
    )
    list_filter = (
        "prayer", "kitchen", "cleanliness", "sleep",
        "guests", "smoking", "pets", "noise",
        "prayer_dealbreaker", "kitchen_dealbreaker", "cleanliness_dealbreaker",
        "sleep_dealbreaker", "guests_dealbreaker", "smoking_dealbreaker",
        "pets_dealbreaker", "noise_dealbreaker",
        "completed_at",
    )
    search_fields = ("user__email", "user__first_name", "user__last_name")
    readonly_fields = ("created_at", "updated_at", "completed_at", "completion_percentage")
    raw_id_fields = ("user",)
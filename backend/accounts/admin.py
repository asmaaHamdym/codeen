from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.utils.translation import gettext_lazy as _
from .models import User, UserDevice


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ("email", "display_name", "role", "country", "city", "verification_status", "is_staff", "created_at")
    list_filter = ("role", "verification_status", "is_staff", "is_superuser", "country", "created_at")
    search_fields = ("email", "first_name", "last_name", "phone_number", "city", "country")
    ordering = ("-created_at",)
    readonly_fields = ("created_at", "updated_at", "last_login", "date_joined", "verified_at")

    fieldsets = (
        (None, {"fields": ("email", "password")}),
        (_("Personal info"), {"fields": ("first_name", "last_name", "phone_number", "date_of_birth", "avatar")}),
        (_("Role & Location"), {"fields": ("role", "country", "city")}),
        (_("Verification"), {"fields": ("verification_status", "verified_at")}),
        (_("Notifications"), {"fields": ("email_notifications", "push_notifications")}),
        (_("Permissions"), {"fields": ("is_active", "is_staff", "is_superuser", "groups", "user_permissions")}),
        (_("Timestamps"), {"fields": ("created_at", "updated_at", "last_login", "date_joined"), "classes": ("collapse",)}),
    )

    add_fieldsets = (
        (None, {
            "classes": ("wide",),
            "fields": ("email", "first_name", "last_name", "role", "password1", "password2"),
        }),
    )


@admin.register(UserDevice)
class UserDeviceAdmin(admin.ModelAdmin):
    list_display = ("user", "platform", "is_active", "last_used", "created_at")
    list_filter = ("platform", "is_active")
    search_fields = ("user__email", "device_token")
    readonly_fields = ("created_at", "last_used")
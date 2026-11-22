from django.contrib import admin
from .models import Ad, AdPhoto, Favorite


class AdPhotoInline(admin.TabularInline):
    model = AdPhoto
    extra = 0
    fields = ("image", "is_primary", "order", "created_at")
    readonly_fields = ("created_at",)


@admin.register(Ad)
class AdAdmin(admin.ModelAdmin):
    list_display = ("title", "owner", "ad_type", "city", "price_per_month", "currency", "is_active", "is_featured", "views_count", "created_at")
    list_filter = ("ad_type", "is_active", "is_featured", "country", "city", "room_type", "currency", "created_at")
    search_fields = ("title", "description", "owner__email", "owner__first_name", "city", "area")
    readonly_fields = ("views_count", "created_at", "updated_at")
    raw_id_fields = ("owner",)
    inlines = [AdPhotoInline]
    list_editable = ("is_active", "is_featured")
    date_hierarchy = "created_at"

    def get_queryset(self, request):
        return super().get_queryset(request).select_related("owner")


@admin.register(AdPhoto)
class AdPhotoAdmin(admin.ModelAdmin):
    list_display = ("ad", "is_primary", "order", "created_at")
    list_filter = ("is_primary",)
    raw_id_fields = ("ad",)


@admin.register(Favorite)
class FavoriteAdmin(admin.ModelAdmin):
    list_display = ("user", "ad", "created_at")
    raw_id_fields = ("user", "ad")
    search_fields = ("user__email", "ad__title")
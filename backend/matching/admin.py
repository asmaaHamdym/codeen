from django.contrib import admin
from .models import MatchLog, Review, Report


@admin.register(MatchLog)
class MatchLogAdmin(admin.ModelAdmin):
    list_display = ("user", "ad", "match_percent", "compared_count", "created_at")
    list_filter = ("match_percent", "created_at")
    search_fields = ("user__email", "ad__title")
    raw_id_fields = ("user", "ad")
    readonly_fields = ("created_at",)


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ("ad", "reviewer", "rating", "is_verified_stay", "created_at")
    list_filter = ("rating", "is_verified_stay", "created_at")
    search_fields = ("ad__title", "reviewer__email", "comment")
    raw_id_fields = ("ad", "reviewer")
    readonly_fields = ("created_at",)


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ("reporter", "reported_user", "reported_ad", "reason", "status", "created_at")
    list_filter = ("reason", "status", "created_at")
    search_fields = ("reporter__email", "reported_user__email", "reported_ad__title", "description")
    raw_id_fields = ("reporter", "reported_user", "reported_ad")
    readonly_fields = ("created_at", "resolved_at")
    actions = ["mark_reviewed", "mark_resolved", "mark_dismissed"]

    @admin.action(description="Mark selected as reviewed")
    def mark_reviewed(self, request, queryset):
        queryset.update(status=Report.Status.REVIEWED)

    @admin.action(description="Mark selected as resolved")
    def mark_resolved(self, request, queryset):
        from django.utils import timezone
        queryset.update(status=Report.Status.RESOLVED, resolved_at=timezone.now())

    @admin.action(description="Mark selected as dismissed")
    def mark_dismissed(self, request, queryset):
        queryset.update(status=Report.Status.DISMISSED)
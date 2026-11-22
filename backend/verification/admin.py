from django.contrib import admin
from .models import VerificationRequest


@admin.register(VerificationRequest)
class VerificationRequestAdmin(admin.ModelAdmin):
    list_display = ("user", "status", "reviewed_by", "reviewed_at", "created_at")
    list_filter = ("status", "reviewed_by", "created_at")
    search_fields = ("user__email", "user__first_name", "user__last_name", "reviewer_notes")
    raw_id_fields = ("user", "reviewed_by")
    readonly_fields = ("user", "id_document", "selfie", "created_at", "updated_at", "reviewed_at", "reviewed_by")
    actions = ["approve_selected", "reject_selected"]

    def has_change_permission(self, request, obj=None):
        # Allow viewing but not editing the images directly
        return True

    @admin.action(description="Approve selected verification requests")
    def approve_selected(self, request, queryset):
        pending = queryset.filter(status=VerificationRequest.Status.PENDING)
        for vr in pending:
            vr.approve(request.user)
        self.message_user(request, f"Approved {pending.count()} verification requests.")

    @admin.action(description="Reject selected verification requests")
    def reject_selected(self, request, queryset):
        pending = queryset.filter(status=VerificationRequest.Status.PENDING)
        for vr in pending:
            vr.reject(request.user, "Rejected via admin action")
        self.message_user(request, f"Rejected {pending.count()} verification requests.")
from django.contrib import admin
from .models import VerificationRequest


@admin.register(VerificationRequest)
class VerificationRequestAdmin(admin.ModelAdmin):
    list_display = ("user", "document_type", "status", "reviewed_by", "reviewed_at", "created_at")
    list_filter = ("status", "document_type", "reviewed_by", "created_at")
    search_fields = ("user__email", "user__first_name", "user__last_name", "reviewer_notes")
    raw_id_fields = ("user", "reviewed_by")
    readonly_fields = ("user", "document_type", "id_document", "selfie", "created_at", "updated_at", "reviewed_at", "reviewed_by")
    actions = ["approve_selected", "reject_selected"]

    def has_change_permission(self, request, obj=None):
        # Allow viewing but not editing the images directly
        return True

    @admin.action(description="Approve selected verification requests")
    def approve_selected(self, request, queryset):
        # list(): approving changes the status, so a lazy queryset would count 0 afterwards.
        pending = list(queryset.filter(status=VerificationRequest.Status.PENDING))
        for vr in pending:
            vr.approve(request.user)
        self.message_user(request, f"Approved {len(pending)} verification requests.")

    @admin.action(description="Reject selected verification requests")
    def reject_selected(self, request, queryset):
        pending = list(queryset.filter(status=VerificationRequest.Status.PENDING))
        for vr in pending:
            vr.reject(request.user, "Rejected via admin action")
        self.message_user(request, f"Rejected {len(pending)} verification requests.")

    def save_model(self, request, obj, form, change):
        """A status edit in the change form goes through approve/reject so the user stays in sync."""
        if change and "status" in form.changed_data:
            notes = obj.reviewer_notes
            if obj.status == VerificationRequest.Status.VERIFIED:
                obj.approve(request.user, notes)
                return
            if obj.status == VerificationRequest.Status.REJECTED:
                obj.reject(request.user, notes)
                return
        super().save_model(request, obj, form, change)
from django.contrib import admin

from .models import ContactRequest


@admin.register(ContactRequest)
class ContactRequestAdmin(admin.ModelAdmin):
    list_display = ["id", "requester", "ad", "recipient", "status", "created_at", "responded_at"]
    list_filter = ["status"]
    search_fields = ["requester__email", "ad__owner__email", "ad__title"]
    list_select_related = ["requester", "ad", "ad__owner"]
    readonly_fields = ["created_at", "updated_at", "responded_at"]
    raw_id_fields = ["requester", "ad"]

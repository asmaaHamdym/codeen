"""
Views for lifestyle profile and schema.
"""
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import LifestyleProfile
from .serializers import (
    LifestyleProfileSerializer,
    LifestyleProfileUpdateSerializer,
    SchemaSerializer,
)
from core.preferences import schema_for_api


class LifestyleProfileViewSet(viewsets.ModelViewSet):
    """Manage current user's lifestyle questionnaire."""
    serializer_class = LifestyleProfileSerializer
    permission_classes = [permissions.IsAuthenticated]
    http_method_names = ["get", "put", "patch"]

    def get_queryset(self):
        return LifestyleProfile.objects.filter(user=self.request.user)

    def get_object(self):
        """Get or create lifestyle profile for current user."""
        obj, created = LifestyleProfile.objects.get_or_create(user=self.request.user)
        return obj

    def get_serializer_class(self):
        if self.action in ["update", "partial_update"]:
            return LifestyleProfileUpdateSerializer
        return LifestyleProfileSerializer

    def retrieve(self, request, *args, **kwargs):
        """GET /api/profile/lifestyle/ - returns own profile."""
        return super().retrieve(request, *args, **kwargs)

    def update(self, request, *args, **kwargs):
        """PUT /api/profile/lifestyle/ - full update."""
        return super().update(request, *args, **kwargs)

    def partial_update(self, request, *args, **kwargs):
        """PATCH /api/profile/lifestyle/ - partial update (skip questions)."""
        return super().partial_update(request, *args, **kwargs)


@api_view(["GET"])
@permission_classes([permissions.AllowAny])
def schema_view(request):
    """
    GET /api/schema/
    Returns the complete preference schema and all choice lists.
    Used by frontend to build questionnaire and filter chips.
    """
    data = schema_for_api()
    return Response(data)
"""
URL configuration for CoDeen project.
All API endpoints under /api/
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from core.preferences import schema_for_api


class HealthCheckView(APIView):
    """Health check endpoint for Render."""
    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"status": "ok", "service": "codeen-api"})


class PreferenceSchemaView(APIView):
    """GET /api/schema/ - Returns the complete preference schema and all choice lists."""
    permission_classes = [AllowAny]

    def get(self, request):
        return Response(schema_for_api())


urlpatterns = [
    # Health check
    path("api/health/", HealthCheckView.as_view(), name="health"),

    # Preference Schema (for frontend questionnaire & filters)
    path("api/schema/", PreferenceSchemaView.as_view(), name="preference-schema"),

    # Admin
    path("admin/", admin.site.urls),

    # OpenAPI Schema (for API documentation)
    path("api/openapi/", SpectacularAPIView.as_view(), name="openapi-schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="openapi-schema"), name="swagger-ui"),
    path("api/redoc/", SpectacularRedocView.as_view(url_name="openapi-schema"), name="redoc"),

    # API Endpoints
    path("api/auth/", include("accounts.urls")),
    path("api/profile/", include("profiles.urls")),
    path("api/ads/", include("ads.urls")),
    path("api/", include("matching.urls")),
    path("api/verification/", include("verification.urls")),
    path("api/", include("connections.urls")),
]

# Serve media files in development
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
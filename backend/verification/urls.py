from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import VerificationViewSet

router = DefaultRouter()
router.register(r"", VerificationViewSet, basename="verification")

# Included at api/verification/ in core/urls.py, so no prefix here:
# POST /api/verification/, GET /api/verification/status/, GET /api/verification/my-requests/
urlpatterns = [
    path("", include(router.urls)),
]
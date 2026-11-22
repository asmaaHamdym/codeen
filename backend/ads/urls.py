from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import AdViewSet, FavoriteViewSet

router = DefaultRouter()
router.register(r"", AdViewSet, basename="ad")
router.register(r"favorites", FavoriteViewSet, basename="favorite")

urlpatterns = [
    path("", include(router.urls)),
]
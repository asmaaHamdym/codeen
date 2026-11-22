from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import LifestyleProfileViewSet, schema_view

router = DefaultRouter()
router.register(r"lifestyle", LifestyleProfileViewSet, basename="lifestyle")

urlpatterns = [
    path("profile/", include(router.urls)),
]
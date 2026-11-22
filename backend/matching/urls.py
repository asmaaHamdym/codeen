from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import RecommendationViewSet, ReviewViewSet, ReportViewSet

router = DefaultRouter()
router.register(r"recommendations", RecommendationViewSet, basename="recommendation")
router.register(r"reviews", ReviewViewSet, basename="review")
router.register(r"reports", ReportViewSet, basename="report")

urlpatterns = [
    path("", include(router.urls)),
    # Nested routes for reviews on specific ads
    path("ads/<int:ad_pk>/reviews/", ReviewViewSet.as_view({"get": "list", "post": "create"}), name="ad-reviews"),
]
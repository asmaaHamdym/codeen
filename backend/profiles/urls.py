from django.urls import path

from .views import LifestyleProfileViewSet

# One object per user (get_object does get-or-create), so no list/detail routes:
# GET / PUT / PATCH /api/profile/lifestyle/
lifestyle = LifestyleProfileViewSet.as_view(
    {"get": "retrieve", "put": "update", "patch": "partial_update"}
)

urlpatterns = [
    path("lifestyle/", lifestyle, name="lifestyle"),
]

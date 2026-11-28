"""
Views for ads, photos, and favorites.
"""
from rest_framework import viewsets, status, filters, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from drf_spectacular.utils import extend_schema, extend_schema_view
from .models import Ad, AdPhoto, Favorite
from .serializers import (
    AdSerializer, AdListSerializer, AdCreateUpdateSerializer,
    AdPhotoSerializer, AdPhotoUploadSerializer,
    FavoriteSerializer, FavoriteCreateSerializer,
)
from matching.utils import get_matches_for_ads
from .filters import TAG_FILTER_PARAMETERS, filter_by_tags


class IsOwnerOrReadOnly(permissions.BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in permissions.SAFE_METHODS:
            return True
        return obj.owner == request.user


@extend_schema_view(list=extend_schema(parameters=TAG_FILTER_PARAMETERS))
class AdViewSet(viewsets.ModelViewSet):
    """
    Ads API:
    - GET /api/ads/ - List with filters
    - POST /api/ads/ - Create ad
    - GET /api/ads/{id}/ - Detail
    - PATCH /api/ads/{id}/ - Update (owner only)
    - DELETE /api/ads/{id}/ - Delete (owner only)
    - POST /api/ads/{id}/photos/ - Upload photos (owner only)
    - GET /api/ads/my_ads/ - Current user's ads
    """
    queryset = Ad.objects.filter(is_active=True).select_related("owner").prefetch_related("photos")
    permission_classes = [IsOwnerOrReadOnly]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
        "ad_type": ["exact"],
        "country": ["exact"],
        "city": ["exact", "icontains"],
        "room_type": ["exact"],
        "price_per_month": ["gte", "lte"],
        "available_from": ["gte", "lte"],
        "occupation": ["exact"],
        # amenities / habit_tags: JSON lists, filtered in get_queryset (ads/filters.py)
    }
    search_fields = ["title", "description", "area"]
    ordering_fields = ["price_per_month", "available_from", "created_at", "views_count"]
    ordering = ["-is_featured", "-created_at"]

    def get_serializer_class(self):
        if self.action == "list":
            return AdListSerializer
        elif self.action in ["create", "update", "partial_update"]:
            return AdCreateUpdateSerializer
        return AdSerializer

    def get_queryset(self):
        queryset = filter_by_tags(super().get_queryset(), self.request.query_params)

        # For list view, also allow filtering by owner's verification status
        verified_only = self.request.query_params.get("verified_only")
        if verified_only == "true":
            queryset = queryset.filter(owner__verification_status=Ad.owner.field.related_model.VerificationStatus.VERIFIED)

        return queryset

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        # Increment view count
        instance.views_count += 1
        instance.save(update_fields=["views_count"])
        serializer = self.get_serializer(instance)
        return Response(serializer.data)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAuthenticated])
    def photos(self, request, pk=None):
        """Upload photos for an ad (max 4 total)."""
        ad = self.get_object()
        if ad.owner != request.user:
            return Response({"error": "Only the owner can upload photos."}, status=status.HTTP_403_FORBIDDEN)

        if ad.photos.count() >= 4:
            return Response({"error": "Maximum 4 photos allowed per ad."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = AdPhotoUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Determine order and primary
        order = ad.photos.count()
        is_primary = order == 0

        photo = AdPhoto.objects.create(ad=ad, order=order, is_primary=is_primary, **serializer.validated_data)
        return Response(AdPhotoSerializer(photo).data, status=status.HTTP_201_CREATED)

    @photos.mapping.delete
    def delete_photo(self, request, pk=None):
        """Delete a specific photo."""
        ad = self.get_object()
        photo_id = request.data.get("photo_id")
        if not photo_id:
            return Response({"error": "photo_id required"}, status=status.HTTP_400_BAD_REQUEST)

        photo = ad.photos.filter(id=photo_id).first()
        if not photo:
            return Response({"error": "Photo not found"}, status=status.HTTP_404_NOT_FOUND)

        was_primary = photo.is_primary
        photo.delete()

        # If deleted photo was primary, make the first remaining photo primary
        if was_primary:
            first = ad.photos.order_by("order").first()
            if first:
                first.is_primary = True
                first.save(update_fields=["is_primary"])

        return Response({"detail": "Photo deleted."})

    @action(detail=False, methods=["get"], permission_classes=[permissions.IsAuthenticated])
    def my_ads(self, request):
        """Current user's ads (including inactive)."""
        ads = Ad.objects.filter(owner=request.user).prefetch_related("photos")
        serializer = AdSerializer(ads, many=True, context={"request": request})
        return Response(serializer.data)

    @action(detail=True, methods=["post"], permission_classes=[permissions.IsAuthenticated])
    def favorite(self, request, pk=None):
        """Toggle favorite on an ad."""
        ad = self.get_object()
        favorite, created = Favorite.objects.get_or_create(user=request.user, ad=ad)

        if not created:
            favorite.delete()
            return Response({"favorited": False, "detail": "Removed from favorites."})

        return Response({"favorited": True, "detail": "Added to favorites."}, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"], permission_classes=[permissions.IsAuthenticated])
    def favorites(self, request):
        """Current user's favorited active ads, newest saved first, with match_percent."""
        favorites = (
            Favorite.objects.filter(user=request.user, ad__is_active=True)
            .select_related("ad", "ad__owner")
            .prefetch_related("ad__photos")
            .order_by("-created_at")
        )
        ads = [f.ad for f in favorites]
        context = {"request": request, "matches": get_matches_for_ads(request.user, ads)}
        serializer = AdListSerializer(ads, many=True, context=context)
        return Response(serializer.data)


class FavoriteViewSet(viewsets.ModelViewSet):
    """Favorites management."""
    serializer_class = FavoriteSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Favorite.objects.filter(user=self.request.user).select_related("ad", "ad__owner").prefetch_related("ad__photos")

    def get_serializer_class(self):
        if self.action == "create":
            return FavoriteCreateSerializer
        return FavoriteSerializer

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)
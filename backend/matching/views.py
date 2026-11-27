"""
Views for recommendations (matching) and reviews/reports.
"""
from rest_framework import viewsets, status, filters, permissions
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q
from ads.models import Ad
from ads.serializers import AdListSerializer
from ads.filters import TAG_FILTER_PARAMETERS, filter_by_tags
from drf_spectacular.utils import extend_schema, extend_schema_view
from matching.utils import get_matches_for_ads
from .models import Review, Report
from .serializers import ReviewSerializer, ReviewCreateSerializer, ReportSerializer, ReportCreateSerializer


@extend_schema_view(list=extend_schema(parameters=TAG_FILTER_PARAMETERS))
class RecommendationViewSet(viewsets.ReadOnlyModelViewSet):
    """
    GET /api/recommendations/
    Returns ads sorted by match % for the logged-in user.
    Supports ?ad_type=room_ad or ?ad_type=looking_for_room
    """
    serializer_class = AdListSerializer
    permission_classes = [permissions.IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = {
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

    def get_queryset(self):
        # Base queryset: active ads, not owned by current user
        queryset = Ad.objects.filter(is_active=True).exclude(owner=self.request.user).select_related("owner").prefetch_related("photos")

        # Filter by ad_type (maps to "Search rooms" vs "Search roommates")
        ad_type = self.request.query_params.get("ad_type")
        if ad_type in [Ad.AdType.ROOM_AD, Ad.AdType.LOOKING_FOR_ROOM]:
            queryset = queryset.filter(ad_type=ad_type)

        return filter_by_tags(queryset, self.request.query_params)

    def list(self, request, *args, **kwargs):
        queryset = self.filter_queryset(self.get_queryset())

        # Calculate matches for all ads in this page
        page = self.paginate_queryset(queryset)
        if page is not None:
            matches = get_matches_for_ads(request.user, page)
            serializer = self.get_serializer(page, many=True)
            data = serializer.data
            # Attach match data to each ad
            for ad_data in data:
                match = matches.get(ad_data["id"])
                if match:
                    ad_data["match_percent"] = match.get("match_percent")
                    ad_data["match_breakdown"] = match.get("breakdown")
            return self.get_paginated_response(data)

        matches = get_matches_for_ads(request.user, queryset)
        serializer = self.get_serializer(queryset, many=True)
        data = serializer.data
        for ad_data in data:
            match = matches.get(ad_data["id"])
            if match:
                ad_data["match_percent"] = match.get("match_percent")
                ad_data["match_breakdown"] = match.get("breakdown")
        return Response(data)


class ReviewViewSet(viewsets.ModelViewSet):
    """Reviews for ads (Should-have)."""
    serializer_class = ReviewSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Review.objects.filter(
            Q(reviewer=self.request.user) | Q(ad__owner=self.request.user)
        ).select_related("reviewer", "ad", "ad__owner")

    def get_serializer_class(self):
        if self.action == "create":
            return ReviewCreateSerializer
        return ReviewSerializer

    def perform_create(self, serializer):
        ad_id = self.kwargs.get("ad_pk") or self.request.data.get("ad")
        from ads.models import Ad
        ad = Ad.objects.get(pk=ad_id)
        serializer.save(ad=ad)

    @action(detail=False, methods=["get"])
    def my_reviews(self, request):
        """Reviews written by current user."""
        reviews = self.get_queryset().filter(reviewer=request.user)
        serializer = self.get_serializer(reviews, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["get"])
    def received_reviews(self, request):
        """Reviews received on current user's ads."""
        reviews = self.get_queryset().filter(ad__owner=request.user)
        serializer = self.get_serializer(reviews, many=True)
        return Response(serializer.data)


class ReportViewSet(viewsets.ModelViewSet):
    """Reports for users/ads (Should-have)."""
    serializer_class = ReportSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Report.objects.filter(reporter=self.request.user).select_related(
            "reporter", "reported_user", "reported_ad"
        )

    def get_serializer_class(self):
        if self.action == "create":
            return ReportCreateSerializer
        return ReportSerializer
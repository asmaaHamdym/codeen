"""
Tag filters for the JSON list fields on Ad (amenities, habit_tags).

django-filter can't auto-build a `contains` filter for a JSONField (it raised an
AssertionError, which turned /api/ads/ and /api/openapi/ into 500s), so these are
applied by hand in get_queryset.

Query: ?amenities=balcony,wifi&habit_tags=early_riser -> the ad must have every listed tag.
"""
from django.db import connection
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter

TAG_FIELDS = ("amenities", "habit_tags")

TAG_FILTER_PARAMETERS = [
    OpenApiParameter(
        name=field,
        type=OpenApiTypes.STR,
        location=OpenApiParameter.QUERY,
        required=False,
        description=f"Comma-separated {field.replace('_', ' ')}; the ad must have all of them.",
    )
    for field in TAG_FIELDS
]


def filter_by_tags(queryset, query_params):
    """Keep ads whose tag lists include every requested value."""
    for field in TAG_FIELDS:
        raw = query_params.get(field, "")
        for tag in (t.strip() for t in raw.split(",")):
            if not tag:
                continue
            if connection.features.supports_json_field_contains:
                # PostgreSQL: real JSON containment, ["balcony"] <@ amenities.
                queryset = queryset.filter(**{f"{field}__contains": [tag]})
            else:
                # SQLite has no JSON contains; match the quoted item in the stored
                # JSON text so "wifi" never matches a longer tag like "wifi_fast".
                queryset = queryset.filter(**{f"{field}__icontains": f'"{tag}"'})
    return queryset

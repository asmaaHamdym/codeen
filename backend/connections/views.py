"""
GET/POST /api/contact-requests/ and POST /api/contact-requests/{id}/accept|decline/.
"""
from django.db.models import Q
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, permissions, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from .models import ContactRequest
from .serializers import ContactRequestCreateSerializer, ContactRequestSerializer


class ContactRequestViewSet(
    mixins.ListModelMixin, mixins.CreateModelMixin, viewsets.GenericViewSet
):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ContactRequestSerializer
    pagination_class = None  # demo scale: a person has a handful of requests

    def get_queryset(self):
        user = self.request.user
        return (
            ContactRequest.objects.filter(Q(requester=user) | Q(ad__owner=user))
            .select_related("requester", "ad", "ad__owner")
            .prefetch_related("ad__photos")
        )

    def get_serializer_class(self):
        if self.action == "create":
            return ContactRequestCreateSerializer
        return ContactRequestSerializer

    def list(self, request, *args, **kwargs):
        rows = list(self.get_queryset())
        # Received requests still waiting for an answer first, then newest activity first.
        rows.sort(key=lambda r: r.updated_at, reverse=True)
        rows.sort(
            key=lambda r: not (r.status == ContactRequest.Status.PENDING and r.ad.owner_id == request.user.id)
        )
        return Response(ContactRequestSerializer(rows, many=True, context=self.get_serializer_context()).data)

    @extend_schema(request=ContactRequestCreateSerializer, responses={201: ContactRequestSerializer})
    def create(self, request, *args, **kwargs):
        serializer = ContactRequestCreateSerializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        obj = serializer.save()
        data = ContactRequestSerializer(obj, context=self.get_serializer_context()).data
        return Response(data, status=status.HTTP_201_CREATED)

    def _respond(self, pk, new_status):
        obj = self.get_object()
        if obj.ad.owner_id != self.request.user.id:
            raise PermissionDenied("Only the listing's owner can answer this request.")
        if obj.status != ContactRequest.Status.PENDING:
            raise ValidationError({"detail": "This request has already been answered."})
        obj.respond(new_status)
        return Response(ContactRequestSerializer(obj, context=self.get_serializer_context()).data)

    @extend_schema(request=None, responses=ContactRequestSerializer)
    @action(detail=True, methods=["post"])
    def accept(self, request, pk=None):
        return self._respond(pk, ContactRequest.Status.ACCEPTED)

    @extend_schema(request=None, responses=ContactRequestSerializer)
    @action(detail=True, methods=["post"])
    def decline(self, request, pk=None):
        return self._respond(pk, ContactRequest.Status.DECLINED)

"""
Views for ID verification.
"""
from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import VerificationRequest
from .serializers import (
    VerificationRequestSerializer,
    VerificationRequestCreateSerializer,
    VerificationStatusSerializer,
)
from accounts.models import User


class VerificationViewSet(viewsets.GenericViewSet):
    """
    Verification endpoints:
    - POST /api/verification/ - Submit ID document and selfie
    - GET /api/verification/status/ - Check current status
    """
    permission_classes = [permissions.IsAuthenticated]
    queryset = VerificationRequest.objects.all()

    def get_serializer_class(self):
        if self.action == "create":
            return VerificationRequestCreateSerializer
        return VerificationRequestSerializer

    def get_queryset(self):
        return VerificationRequest.objects.filter(user=self.request.user)

    def create(self, request, *args, **kwargs):
        """Submit verification request."""
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {"detail": "Verification request submitted. We'll review it shortly."},
            status=status.HTTP_201_CREATED
        )

    @action(detail=False, methods=["get"], url_path="status")
    def status(self, request):
        """Get current verification status for user."""
        user = request.user
        pending = VerificationRequest.objects.filter(
            user=user, status=VerificationRequest.Status.PENDING
        ).first()
        latest = VerificationRequest.objects.filter(user=user).order_by("-created_at").first()

        data = {
            "status": user.verification_status,
            "status_display": user.get_verification_status_display(),
            "has_pending": pending is not None,
            "verified_at": user.verified_at,
            "reviewer_notes": latest.reviewer_notes if latest else "",
        }
        serializer = VerificationStatusSerializer(data)
        return Response(serializer.data)

    @action(detail=False, methods=["get"], url_path="my-requests")
    def my_requests(self, request):
        """List all verification requests for current user."""
        requests = self.get_queryset().order_by("-created_at")
        serializer = VerificationRequestSerializer(requests, many=True)
        return Response(serializer.data)
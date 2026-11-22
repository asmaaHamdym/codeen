"""
Views for authentication and user management.
"""
from rest_framework import status, viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import get_user_model
from .models import User, UserDevice
from .serializers import (
    UserSerializer, PublicUserSerializer, UserRegistrationSerializer,
    UserProfileUpdateSerializer, CustomTokenObtainPairSerializer,
    UserDeviceSerializer
)

User = get_user_model()


class CustomTokenObtainPairView(TokenObtainPairView):
    """Login endpoint returning user data with tokens."""
    serializer_class = CustomTokenObtainPairSerializer


class CustomTokenRefreshView(TokenRefreshView):
    """Refresh token endpoint."""
    pass


class UserViewSet(viewsets.ModelViewSet):
    """User management - only own profile accessible."""
    queryset = User.objects.all()
    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.action == "create":
            return UserRegistrationSerializer
        elif self.action in ["update", "partial_update"]:
            return UserProfileUpdateSerializer
        elif self.action == "retrieve" and self.kwargs.get("pk") != "me":
            return PublicUserSerializer
        return UserSerializer

    def get_permissions(self):
        if self.action == "create":
            return [permissions.AllowAny()]
        return super().get_permissions()

    def get_queryset(self):
        if self.action == "list":
            # List only public profiles (for admin or future use)
            return User.objects.none()
        return User.objects.all()

    @action(detail=False, methods=["get", "put", "patch"], url_path="me")
    def me(self, request):
        """Get or update current user's profile."""
        if request.method == "GET":
            serializer = UserSerializer(request.user)
            return Response(serializer.data)
        elif request.method in ["PUT", "PATCH"]:
            serializer = UserProfileUpdateSerializer(
                request.user, data=request.data, partial=request.method == "PATCH"
            )
            serializer.is_valid(raise_exception=True)
            serializer.save()
            return Response(UserSerializer(request.user).data)

    @action(detail=False, methods=["post"])
    def logout(self, request):
        """Blacklist refresh token."""
        try:
            refresh_token = request.data.get("refresh")
            if refresh_token:
                token = RefreshToken(refresh_token)
                token.blacklist()
        except Exception:
            pass  # Token might already be blacklisted or invalid
        return Response({"detail": "Successfully logged out."})

    @action(detail=False, methods=["post"])
    def register_device(self, request):
        """Register device token for push notifications."""
        serializer = UserDeviceSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(user=request.user)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
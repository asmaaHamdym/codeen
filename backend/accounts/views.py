"""
Views for authentication and user management.
"""
from rest_framework import status, viewsets, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from rest_framework_simplejwt.tokens import RefreshToken
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import update_last_login
from .models import User, UserDevice
from .serializers import (
    UserSerializer, PublicUserSerializer, UserRegistrationSerializer,
    UserProfileUpdateSerializer, CustomTokenObtainPairSerializer,
    UserDeviceSerializer, ContactSerializer,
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
        if self.action in ["update", "partial_update", "destroy"]:
            # Only your own account can be changed or deleted.
            return User.objects.filter(pk=self.request.user.pk)
        if self.action == "public":
            return User.objects.filter(is_active=True, is_staff=False)
        return User.objects.all()

    @action(detail=True, methods=["get"])
    def public(self, request, pk=None):
        """
        GET /api/auth/{id}/public/: someone's public profile page (ui/prompts/14-contact-requests.md).
        `contact` (email, phone) is filled only when an accepted contact request links you.
        """
        from ads.models import Ad
        from ads.serializers import AdListSerializer
        from connections.models import ContactRequest
        from connections.serializers import user_age

        person = self.get_object()
        data = PublicUserSerializer(person, context={"request": request}).data
        ads = (
            Ad.objects.filter(owner=person, is_active=True)
            .select_related("owner").prefetch_related("photos").order_by("-created_at")
        )
        data["age"] = user_age(person, ads.first())
        profile = getattr(person, "lifestyle_profile", None)
        data["lifestyle"] = profile.get_answers() if profile else {}
        data["ads"] = AdListSerializer(ads, many=True, context={"request": request}).data
        connected = person != request.user and ContactRequest.connected(request.user, person)
        data["contact"] = ContactSerializer(person).data if connected else None
        return Response(data)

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

class GoogleAuthView(APIView):
    """
    POST /api/auth/google/ {id_token, role?}: sign in or sign up with a Google ID token
    (ui/prompts/17). Returns the same body as login: access, refresh, user.

    The user is found by Google's `sub`, then by email (and linked). A new account is
    only created when `role` is sent; otherwise 404 {"code": "no_account"}.
    """
    permission_classes = [permissions.AllowAny]
    authentication_classes = []

    def post(self, request):
        token = request.data.get("id_token")
        role = request.data.get("role")
        if not token or not isinstance(token, str):
            return Response({"detail": "id_token is required."}, status=status.HTTP_400_BAD_REQUEST)
        if role is not None and role not in User.Role.values:
            return Response({"role": ["Choose seeker or host."]}, status=status.HTTP_400_BAD_REQUEST)

        info = verify_google_token(token)
        if info is None:
            return Response(
                {"detail": "Google sign-in failed. Please try again."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        sub, email = info["sub"], User.objects.normalize_email(info["email"]).lower()
        created = False
        user = User.objects.filter(google_sub=sub).first()
        if user is None:
            user = User.objects.filter(email__iexact=email).first()
            if user is not None:
                user.google_sub = sub
                user.save(update_fields=["google_sub"])
        if user is None:
            if role is None:
                return Response(
                    {"code": "no_account", "detail": "No account yet. Sign up first."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            user = User.objects.create_user(
                email=email,
                first_name=(info.get("given_name") or email.split("@")[0])[:150],
                last_name=(info.get("family_name") or "")[:150],
                password=None,  # unusable password: Google-only until they set one
                role=role,
                google_sub=sub,
            )
            created = True

        if not user.is_active:
            return Response({"detail": "This account is disabled."}, status=status.HTTP_403_FORBIDDEN)

        refresh = CustomTokenObtainPairSerializer.get_token(user)
        update_last_login(None, user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


GOOGLE_ISSUERS = {"accounts.google.com", "https://accounts.google.com"}


def verify_google_token(token: str):
    """The token's claims if Google signed it for one of our clients and the email is verified, else None."""
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token

    if not settings.GOOGLE_CLIENT_IDS:
        return None
    try:
        # Checks the signature and expiry; audience is checked below against every client ID.
        info = id_token.verify_oauth2_token(token, google_requests.Request())
    except ValueError:
        return None
    if info.get("aud") not in settings.GOOGLE_CLIENT_IDS or info.get("iss") not in GOOGLE_ISSUERS:
        return None
    if info.get("email_verified") not in (True, "true") or not info.get("email") or not info.get("sub"):
        return None
    return info

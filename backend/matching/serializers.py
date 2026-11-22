"""
Serializers for matching, reviews, and reports.
"""
from rest_framework import serializers
from .models import Review, Report
from ads.serializers import AdListSerializer
from accounts.serializers import PublicUserSerializer


class ReviewSerializer(serializers.ModelSerializer):
    reviewer = PublicUserSerializer(read_only=True)
    ad_title = serializers.CharField(source="ad.title", read_only=True)

    class Meta:
        model = Review
        fields = "__all__"
        read_only_fields = ["id", "reviewer", "ad", "created_at"]


class ReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = [
            "rating", "comment",
            "cleanliness_rating", "communication_rating", "accuracy_rating",
        ]

    def validate(self, attrs):
        # Ensure user hasn't already reviewed this ad
        request = self.context.get("request")
        ad = self.context.get("ad")
        if Review.objects.filter(ad=ad, reviewer=request.user).exists():
            raise serializers.ValidationError("You have already reviewed this ad.")
        return attrs

    def create(self, validated_data):
        validated_data["reviewer"] = self.context["request"].user
        validated_data["ad"] = self.context["ad"]
        return super().create(validated_data)


class ReportSerializer(serializers.ModelSerializer):
    reporter = PublicUserSerializer(read_only=True)

    class Meta:
        model = Report
        fields = "__all__"
        read_only_fields = ["id", "reporter", "status", "admin_notes", "resolved_at", "created_at"]


class ReportCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Report
        fields = ["reason", "description", "reported_user", "reported_ad"]

    def validate(self, attrs):
        if not attrs.get("reported_user") and not attrs.get("reported_ad"):
            raise serializers.ValidationError("Must report either a user or an ad.")
        if attrs.get("reported_user") and attrs.get("reported_ad"):
            raise serializers.ValidationError("Cannot report both a user and an ad at once.")
        return attrs

    def create(self, validated_data):
        validated_data["reporter"] = self.context["request"].user
        return super().create(validated_data)
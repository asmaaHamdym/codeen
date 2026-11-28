"""
Matching utilities - pure functions for calculating match scores.
"""
from core.preferences import calculate_match, get_preference_keys


def get_user_preference_data(user):
    """
    Extract preference answers and dealbreakers from a user's lifestyle profile.
    Returns (answers_dict, dealbreakers_dict).
    """
    try:
        profile = user.lifestyle_profile
    except Exception:
        return {}, {}

    answers = profile.get_answers()
    dealbreakers = profile.get_dealbreakers()
    return answers, dealbreakers


def get_match_for_ad(current_user, ad):
    """
    Calculate match between current user and an ad's owner.
    Returns dict with match_percent and breakdown.
    """
    # Skip if same user
    if current_user == ad.owner:
        return {"match_percent": None, "breakdown": [], "compared_count": 0, "excluded": False}

    # Get preference data for both users
    user_a_answers, user_a_dealbreakers = get_user_preference_data(current_user)
    user_b_answers, user_b_dealbreakers = get_user_preference_data(ad.owner)

    # For "looking_for_room" ads, the seeker's preferences are in their lifestyle profile
    # For "room_ad" ads, the host's preferences are in their lifestyle profile
    # The matching is always between the current user and the ad owner

    return calculate_match(
        user_a_answers=user_a_answers,
        user_a_dealbreakers=user_a_dealbreakers,
        user_b_answers=user_b_answers,
        user_b_dealbreakers=user_b_dealbreakers,
    )


def get_matches_for_ads(current_user, ads_queryset):
    """
    Calculate match for multiple ads efficiently.
    `ads_queryset` may be a queryset or a list (a paginated page).
    Returns dict of ad_id -> match_data.
    """
    # Get current user's data once
    user_a_answers, user_a_dealbreakers = get_user_preference_data(current_user)

    # Get all ad owners' profiles in one query
    owner_ids = {ad.owner_id for ad in ads_queryset}
    from profiles.models import LifestyleProfile
    profiles = LifestyleProfile.objects.filter(user_id__in=owner_ids).select_related("user")

    # Build lookup
    owner_data = {}
    for profile in profiles:
        owner_data[profile.user_id] = (
            profile.get_answers(),
            profile.get_dealbreakers(),
        )

    # Calculate matches
    results = {}
    for ad in ads_queryset:
        owner_id = ad.owner_id
        if owner_id in owner_data:
            user_b_answers, user_b_dealbreakers = owner_data[owner_id]
        else:
            user_b_answers, user_b_dealbreakers = {}, {}

        match = calculate_match(
            user_a_answers=user_a_answers,
            user_a_dealbreakers=user_a_dealbreakers,
            user_b_answers=user_b_answers,
            user_b_dealbreakers=user_b_dealbreakers,
        )
        results[ad.id] = match

    return results
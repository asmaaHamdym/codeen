"""
Single source of truth for all lifestyle preferences, choices, and weights.
Everything reads from here: questionnaire API, model choices, filters, scoring, validation.
"""

from dataclasses import dataclass
from typing import List, Dict, Any, Optional


@dataclass
class PreferenceOption:
    """A single option in a preference scale."""
    value: str
    label: str
    order: int  # For ordered preferences, used in agreement calculation


@dataclass
class PreferenceSchema:
    """Complete definition of one lifestyle preference."""
    key: str
    weight: int  # Percent, sum to 100
    label: str
    description: str
    options: List[PreferenceOption]
    ordered: bool  # Whether options form a scale (for partial credit)
    dealbreaker_allowed: bool  # Can user mark this as must-have


# ============================================================
# THE 8 PREFERENCES (weights sum to 100)
# ============================================================

PREFERENCES = [
    PreferenceSchema(
        key="prayer",
        weight=20,
        label="Prayer routine",
        description="How often you pray",
        options=[
            PreferenceOption("not_a_focus", "Not a focus for me", 0),
            PreferenceOption("sometimes", "Sometimes", 1),
            PreferenceOption("five_daily", "Five daily prayers", 2),
            PreferenceOption("daily_congregation", "Daily + congregation", 3),
        ],
        ordered=True,
        dealbreaker_allowed=True,
    ),
    PreferenceSchema(
        key="kitchen",
        weight=20,
        label="Kitchen & food",
        description="Your halal kitchen requirements",
        options=[
            PreferenceOption("no_preference", "No preference", 0),
            PreferenceOption("halal_meat_only", "Halal meat only", 1),
            PreferenceOption("strict_halal_no_alcohol", "Strict halal, no alcohol", 2),
        ],
        ordered=True,
        dealbreaker_allowed=True,
    ),
    PreferenceSchema(
        key="cleanliness",
        weight=15,
        label="Cleanliness",
        description="How tidy you keep your space",
        options=[
            PreferenceOption("relaxed", "Relaxed", 0),
            PreferenceOption("fairly_tidy", "Fairly tidy", 1),
            PreferenceOption("spotless", "Spotless", 2),
        ],
        ordered=True,
        dealbreaker_allowed=True,
    ),
    PreferenceSchema(
        key="sleep",
        weight=15,
        label="Sleep schedule",
        description="When you typically sleep and wake",
        options=[
            PreferenceOption("early_bird", "Early bird (sleep ~10pm, wake ~6am)", 0),
            PreferenceOption("flexible", "Flexible / varies", 1),
            PreferenceOption("night_owl", "Night owl (sleep ~2am, wake ~10am)", 2),
        ],
        ordered=True,
        dealbreaker_allowed=True,
    ),
    PreferenceSchema(
        key="guests",
        weight=10,
        label="Guests",
        description="How often you have visitors",
        options=[
            PreferenceOption("rarely", "Rarely", 0),
            PreferenceOption("occasionally", "Occasionally", 1),
            PreferenceOption("often", "Often", 2),
        ],
        ordered=True,
        dealbreaker_allowed=False,
    ),
    PreferenceSchema(
        key="smoking",
        weight=10,
        label="Smoking",
        description="Your smoking habits",
        options=[
            PreferenceOption("never", "Never", 0),
            PreferenceOption("outside_only", "Outside only", 1),
            PreferenceOption("yes", "Yes, indoors OK", 2),
        ],
        ordered=True,
        dealbreaker_allowed=True,
    ),
    PreferenceSchema(
        key="pets",
        weight=5,
        label="Pets",
        description="Your pet situation",
        options=[
            PreferenceOption("no_pets", "No pets, prefer none", 0),
            PreferenceOption("fine_with_pets", "Fine with pets", 1),
            PreferenceOption("have_pets", "I have pet(s)", 2),
        ],
        ordered=False,
        dealbreaker_allowed=True,
    ),
    PreferenceSchema(
        key="noise",
        weight=5,
        label="Noise level",
        description="Preferred home atmosphere",
        options=[
            PreferenceOption("quiet", "Quiet", 0),
            PreferenceOption("moderate", "Moderate", 1),
            PreferenceOption("lively", "Lively", 2),
        ],
        ordered=True,
        dealbreaker_allowed=False,
    ),
]

# ============================================================
# SHARED CHOICE LISTS FOR AD FORMS
# ============================================================

AD_TYPES = [
    ("room_ad", "I have a room to share (Room ad)"),
    ("looking_for_room", "I'm looking for a room (Looking for roommate)"),
]

ROOM_TYPES = [
    ("single_room", "Single room"),
    ("double_room", "Double room"),
    ("studio", "Studio"),
    ("ensuite_room", "Ensuite room"),
]

AMENITIES = [
    "disabled_access",
    "balcony",
    "terrace",
    "garden",
    "parking",
    "bike_storage",
    "washing_machine",
    "fast_wifi",
    "ensuite",
    "furnished",
    "near_station",
    "near_mosque",
    "bills_included",
]

# House rules a host can set on a room ad (Figma "House rules field" 137:7223, in its order).
# Display copy lives in the app (ui/src/lib/lifestyle-labels.ts).
HOUSE_RULES = [
    "no_smoking",
    "no_alcohol",
    "shoes_off",
    "quiet_after_10pm",
    "guests_with_notice",
    "no_pets",
]

OCCUPATIONS = [
    ("student", "Student"),
    ("professional", "Professional"),
]

# The "My habits" chips on the ad form (Figma 137:7624). Display copy and emoji live in the
# app (ui/src/lib/lifestyle-labels.ts); these are the stored values.
HABIT_TAGS = [
    "prays_five_daily",
    "non_smoker",
    "early_sleeper",
    "halal_kitchen",
    "fine_with_pets",
    "no_pets",
    "quran_dhikr_at_home",
    "no_drinker",
    "very_tidy",
]

# Languages the poster speaks (Ad.languages), picked from a dropdown on the ad form.
LANGUAGES = [
    ("arabic", "Arabic"),
    ("english", "English"),
    ("urdu", "Urdu"),
    ("bengali", "Bengali"),
    ("somali", "Somali"),
    ("turkish", "Turkish"),
    ("persian", "Persian"),
    ("pashto", "Pashto"),
    ("kurdish", "Kurdish"),
    ("punjabi", "Punjabi"),
    ("gujarati", "Gujarati"),
    ("hindi", "Hindi"),
    ("french", "French"),
    ("malay", "Malay"),
    ("indonesian", "Indonesian"),
    ("hausa", "Hausa"),
    ("swahili", "Swahili"),
    ("amharic", "Amharic"),
    ("tigrinya", "Tigrinya"),
    ("spanish", "Spanish"),
]

VERIFICATION_STATUSES = [
    ("unverified", "Unverified"),
    ("pending", "Pending"),
    ("verified", "Verified"),
    ("rejected", "Rejected"),
]

# ID types a user can verify with (verification.VerificationRequest.document_type).
VERIFICATION_DOCUMENT_TYPES = [
    ("passport", "Passport"),
    ("driving_licence", "Driving licence"),
    ("national_id", "National ID card"),
]

USER_ROLES = [
    ("seeker", "Seeker"),
    ("host", "Host"),
]

# ============================================================
# HELPER FUNCTIONS
# ============================================================

def get_preference(key: str) -> Optional[PreferenceSchema]:
    """Get a preference schema by key."""
    for p in PREFERENCES:
        if p.key == key:
            return p
    return None


def get_preference_keys() -> List[str]:
    """Get all preference keys in order."""
    return [p.key for p in PREFERENCES]


def get_preference_choices(key: str) -> List[tuple]:
    """Get Django model choices for a preference."""
    pref = get_preference(key)
    if not pref:
        return []
    return [(opt.value, opt.label) for opt in pref.options]


def get_all_preference_choices() -> Dict[str, List[tuple]]:
    """Get all preference choices as a dict."""
    return {p.key: get_preference_choices(p.key) for p in PREFERENCES}


def schema_for_api() -> Dict[str, Any]:
    """Export the full schema for the GET /api/schema/ endpoint."""
    return {
        "preferences": [
            {
                "key": p.key,
                "weight": p.weight,
                "label": p.label,
                "description": p.description,
                "options": [
                    {"value": opt.value, "label": opt.label, "order": opt.order}
                    for opt in p.options
                ],
                "ordered": p.ordered,
                "dealbreaker_allowed": p.dealbreaker_allowed,
            }
            for p in PREFERENCES
        ],
        "ad_types": [{"value": v, "label": l} for v, l in AD_TYPES],
        "room_types": [{"value": v, "label": l} for v, l in ROOM_TYPES],
        "amenities": AMENITIES,
        "occupations": [{"value": v, "label": l} for v, l in OCCUPATIONS],
        "habit_tags": HABIT_TAGS,
        "house_rules": HOUSE_RULES,
        "languages": [{"value": v, "label": l} for v, l in LANGUAGES],
        "verification_statuses": [{"value": v, "label": l} for v, l in VERIFICATION_STATUSES],
        "verification_document_types": [{"value": v, "label": l} for v, l in VERIFICATION_DOCUMENT_TYPES],
        "user_roles": [{"value": v, "label": l} for v, l in USER_ROLES],
    }


# ============================================================
# MATCHING AGREEMENT CALCULATION (pure Python, no Django)
# ============================================================

def agreement(pref_key: str, answer_a: Optional[str], answer_b: Optional[str]) -> float:
    """
    Calculate agreement between two answers for a preference.
    Returns 0.0 to 1.0.
    """
    if answer_a is None or answer_b is None:
        return 0.0  # Will be skipped by caller if either is None

    pref = get_preference(pref_key)
    if not pref:
        return 0.0

    if not pref.ordered:
        # Unordered: exact match only
        return 1.0 if answer_a == answer_b else 0.0

    # Ordered: partial credit by distance on the scale
    # Find order indices
    order_a = next((opt.order for opt in pref.options if opt.value == answer_a), None)
    order_b = next((opt.order for opt in pref.options if opt.value == answer_b), None)

    if order_a is None or order_b is None:
        return 0.0

    max_distance = len(pref.options) - 1
    distance = abs(order_a - order_b)

    if max_distance == 0:
        return 1.0

    return 1.0 - (distance / max_distance)


def calculate_match(
    user_a_answers: Dict[str, Optional[str]],
    user_a_dealbreakers: Dict[str, bool],
    user_b_answers: Dict[str, Optional[str]],
    user_b_dealbreakers: Dict[str, bool],
) -> Dict[str, Any]:
    """
    Calculate match percentage and breakdown between two users.

    Args:
        user_a_answers: Dict of preference_key -> answer (or None if skipped)
        user_a_dealbreakers: Dict of preference_key -> True if dealbreaker
        user_b_answers: Same for user B
        user_b_dealbreakers: Same for user B

    Returns:
        {
            "match_percent": int or None,
            "breakdown": [
                {"key": ..., "user_a": ..., "user_b": ..., "agreement": ..., "points": ..., "weight": ...}
            ],
            "compared_count": int,
            "excluded": bool  # True if dealbreaker excluded
        }
    """
    # Check dealbreakers first (hard filters)
    for key in get_preference_keys():
        pref = get_preference(key)
        if not pref.dealbreaker_allowed:
            continue

        # A's dealbreaker against B's answer
        if user_a_dealbreakers.get(key) and user_b_answers.get(key) is not None:
            # For dealbreaker, we need exact match on ordered, or any match on unordered
            if not agreement(key, user_a_answers.get(key), user_b_answers[key]):
                return {
                    "match_percent": 0,
                    "breakdown": [],
                    "compared_count": 0,
                    "excluded": True,
                    "reason": f"Dealbreaker failed: {key}"
                }

        # B's dealbreaker against A's answer
        if user_b_dealbreakers.get(key) and user_a_answers.get(key) is not None:
            if not agreement(key, user_b_answers.get(key), user_a_answers[key]):
                return {
                    "match_percent": 0,
                    "breakdown": [],
                    "compared_count": 0,
                    "excluded": True,
                    "reason": f"Dealbreaker failed: {key}"
                }

    # Calculate weighted agreement
    total_points = 0.0
    max_points = 0.0
    breakdown = []
    compared = 0

    for pref in PREFERENCES:
        key = pref.key
        ans_a = user_a_answers.get(key)
        ans_b = user_b_answers.get(key)

        # Skip if either skipped this preference
        if ans_a is None or ans_b is None:
            breakdown.append({
                "key": key,
                "label": pref.label,
                "user_a": ans_a,
                "user_b": ans_b,
                "agreement": None,
                "points": None,
                "weight": pref.weight,
                "skipped": True,
            })
            continue

        agr = agreement(key, ans_a, ans_b)
        points = pref.weight * agr
        total_points += points
        max_points += pref.weight
        compared += 1

        breakdown.append({
            "key": key,
            "label": pref.label,
            "user_a": ans_a,
            "user_b": ans_b,
            "agreement": round(agr, 3),
            "points": round(points, 2),
            "weight": pref.weight,
            "skipped": False,
        })

    if max_points == 0:
        return {
            "match_percent": None,
            "breakdown": breakdown,
            "compared_count": 0,
            "excluded": False,
        }

    match_percent = round(100 * total_points / max_points)

    return {
        "match_percent": match_percent,
        "breakdown": breakdown,
        "compared_count": compared,
        "excluded": False,
    }
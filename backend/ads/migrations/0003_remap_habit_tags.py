"""
HABIT_TAGS was replaced by the ad form's "My habits" chips (ui/prompts/10-post-ad.md).
Map the two old tags that have a close new one, and drop the rest.
"""
from django.db import migrations

RENAMED = {
    "prays_congregation": "prays_five_daily",
    "early_riser": "early_sleeper",
}
NEW_TAGS = {
    "prays_five_daily",
    "non_smoker",
    "early_sleeper",
    "halal_kitchen",
    "fine_with_pets",
    "no_pets",
    "quran_dhikr_at_home",
    "no_drinker",
    "very_tidy",
}


def remap(apps, schema_editor):
    Ad = apps.get_model("ads", "Ad")
    for ad in Ad.objects.exclude(habit_tags=[]).only("id", "habit_tags"):
        tags = []
        for tag in ad.habit_tags or []:
            tag = RENAMED.get(tag, tag)
            if tag in NEW_TAGS and tag not in tags:
                tags.append(tag)
        if tags != ad.habit_tags:
            ad.habit_tags = tags
            ad.save(update_fields=["habit_tags"])


class Migration(migrations.Migration):

    dependencies = [
        ("ads", "0002_ad_preferred_areas_languages"),
    ]

    operations = [
        migrations.RunPython(remap, migrations.RunPython.noop),
    ]

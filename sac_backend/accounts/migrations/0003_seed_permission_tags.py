from django.db import migrations


DEFAULT_TAGS = [
    ("exec", "Exec", "tier"),
    ("director", "Director", "tier"),
    ("officer", "Officer", "tier"),
    ("member", "Member", "tier"),
    ("finance", "Finance", "team"),
    ("rnd", "R&D", "team"),
    ("projects", "Projects", "team"),
    ("marketing", "Marketing", "team"),
    ("events", "Events", "team"),
    ("secretary", "Secretary", "team"),
]

ROLE_TO_TAG_SLUGS = {
    "member": ("member",),
    "officer_marketing": ("officer", "marketing"),
    "officer_rnd": ("officer", "rnd"),
    "director_secretary": ("director", "secretary"),
    "director_events": ("director", "events"),
    "director_marketing": ("director", "marketing"),
    "director_finance": ("director", "finance"),
    "director_rnd": ("director", "rnd"),
    "exec": ("exec",),
}


def seed_tags_and_backfill(apps, schema_editor):
    PermissionTag = apps.get_model("accounts", "PermissionTag")
    User = apps.get_model("accounts", "User")

    tag_map = {}
    for slug, name, category in DEFAULT_TAGS:
        tag, _ = PermissionTag.objects.get_or_create(
            slug=slug,
            defaults={"name": name, "category": category},
        )
        tag_map[slug] = tag

    for user in User.objects.all():
        slugs = list(ROLE_TO_TAG_SLUGS.get(user.role, ()))
        if user.is_superuser and "exec" not in slugs:
            slugs.append("exec")
        for slug in slugs:
            if slug in tag_map:
                user.tags.add(tag_map[slug])


def reverse_seed(apps, schema_editor):
    PermissionTag = apps.get_model("accounts", "PermissionTag")
    PermissionTag.objects.filter(
        slug__in=[slug for slug, _, _ in DEFAULT_TAGS]
    ).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0002_permissiontag_user_tags"),
    ]

    operations = [
        migrations.RunPython(seed_tags_and_backfill, reverse_code=reverse_seed),
    ]

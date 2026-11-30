from django.contrib.auth.models import AbstractUser
from django.db import models

from core.models import TimeStampedModel
from .managers import UserManager


class Role(models.TextChoices):
    """
    Every "director page" and permission check in the project keys off
    this. Add new roles here as the club structure changes — nowhere
    else needs to change for a new role to exist, just the permission
    checks that should allow it.
    """

    MEMBER = "member", "Member"
    OFFICER_FINANCE = "officer_finance", "Finance Officer"
    OFFICER_MARKETING = "officer_marketing", "Marketing Officer"
    OFFICER_RND = "officer_rnd", "R&D Officer"
    OFFICER_PROJECTS = "officer_projects", "Projects Officer"
    OFFICER_EVENTS = "officer_events", "Events Officer"
    DIRECTOR_SECRETARY = "director_secretary", "Secretary"
    DIRECTOR_EVENTS = "director_events", "Events Director"
    DIRECTOR_MARKETING = "director_marketing", "Marketing Director"
    DIRECTOR_FINANCE = "director_finance", "Finance Director"
    DIRECTOR_RND = "director_rnd", "R&D Director"
    EXEC = "exec", "Exec"
    VICE_PRESIDENT = "vice_president", "Vice President"
    PRESIDENT = "president", "President"


TEAM_TAGS = ("exec", "finance", "rnd", "projects", "marketing", "events", "secretary")
ROLE_TO_TAGS = {
    Role.MEMBER: ("member",),
    Role.OFFICER_FINANCE: ("officer", "finance"),
    Role.OFFICER_MARKETING: ("officer", "marketing"),
    Role.OFFICER_RND: ("officer", "rnd"),
    Role.OFFICER_PROJECTS: ("officer", "projects"),
    Role.OFFICER_EVENTS: ("officer", "events"),
    Role.DIRECTOR_SECRETARY: ("director", "secretary"),
    Role.DIRECTOR_EVENTS: ("director", "events"),
    Role.DIRECTOR_MARKETING: ("director", "marketing"),
    Role.DIRECTOR_FINANCE: ("director", "finance"),
    Role.DIRECTOR_RND: ("director", "rnd"),
    Role.EXEC: ("exec",),
    Role.VICE_PRESIDENT: ("exec",),
    Role.PRESIDENT: ("exec",),
}


class PermissionTag(models.Model):
    """
    Composable permission tags assigned to users in the database.
    A user can hold multiple tags simultaneously (e.g. 'director' + 'rnd',
    or 'officer' + 'finance' + 'projects', or 'exec' for full access).
    """

    class Category(models.TextChoices):
        TIER = "tier", "Access Tier"
        TEAM = "team", "Team"

    slug = models.SlugField(max_length=32, unique=True)
    name = models.CharField(max_length=64)
    category = models.CharField(
        max_length=16, choices=Category.choices, default=Category.TEAM
    )

    class Meta:
        ordering = ["category", "name"]

    def __str__(self):
        return f"{self.name} ({self.slug})"


class User(AbstractUser, TimeStampedModel):
    """
    Custom user model (set as AUTH_USER_MODEL in settings). Extends
    Django's built-in auth user with SAC-specific fields:

    - role: drives which Director Portal tab / permissions a user gets
    - is_approved: new signups start False; Secretary flips this to True
      once they've assigned a role (see SecretaryPage feature + signals.py)
    - profile fields: shown on the Member Page
    """

    role = models.CharField(max_length=32, choices=Role.choices, default=Role.MEMBER)
    tags = models.ManyToManyField(
        PermissionTag,
        blank=True,
        related_name="users",
        help_text="Composable access tier and team permission tags.",
    )
    is_approved = models.BooleanField(
        default=False,
        help_text="Set True by the Secretary once the account is reviewed and a role is assigned.",
    )

    # --- Member profile fields (Member Page) ---
    grade = models.CharField(
        max_length=20,
        blank=True,
        help_text="e.g. Freshman, Sophomore, Junior, Senior, Grad",
    )
    major = models.CharField(max_length=100, blank=True)
    interests = models.TextField(blank=True, help_text="Free text or comma-separated tags")
    favorite_sport = models.CharField(max_length=100, blank=True)
    favorite_team = models.CharField(max_length=100, blank=True)
    bio = models.TextField(blank=True)

    objects = UserManager()

    class Meta:
        # Explicit Meta required here: with two abstract parents
        # (AbstractUser + TimeStampedModel) Django won't reliably
        # merge their Meta classes on its own.
        ordering = ["username"]

    def __str__(self):
        return f"{self.get_full_name() or self.username} ({self.get_role_display()})"

    @property
    def tag_slugs(self) -> set[str]:
        if not self.pk:
            return set()
        return set(self.tags.values_list("slug", flat=True))

    def has_tag(self, slug: str) -> bool:
        return slug in self.tag_slugs

    @property
    def is_exec(self):
        return bool(
            self.is_superuser
            or self.role in (Role.EXEC, Role.PRESIDENT, Role.VICE_PRESIDENT)
            or "exec" in self.tag_slugs
        )

    @property
    def is_director(self):
        return bool(
            self.is_exec
            or self.role.startswith("director_")
            or "director" in self.tag_slugs
        )

    @property
    def is_officer(self):
        return bool(
            self.role.startswith("officer_")
            or "officer" in self.tag_slugs
        )

    def can_access_team(self, team_slug: str) -> bool:
        if self.is_exec:
            return True
        legacy_tags = ROLE_TO_TAGS.get(self.role, ())
        return team_slug in legacy_tags or team_slug in self.tag_slugs

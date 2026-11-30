const ROLE_TO_TEAM = {
  director_secretary: 'secretary',
  director_events: 'events',
  director_marketing: 'marketing',
  director_finance: 'finance',
  director_rnd: 'rnd',
  officer_finance: 'finance',
  officer_marketing: 'marketing',
  officer_rnd: 'rnd',
  officer_projects: 'projects',
  officer_events: 'events',
};

export function getUserTags(user) {
  if (!user || !Array.isArray(user.tags)) return [];
  return user.tags;
}

export function hasTag(user, slug) {
  return getUserTags(user).includes(slug);
}

export function isExec(user) {
  if (!user) return false;
  return Boolean(
    user.is_exec ||
      user.is_superuser ||
      user.role === 'exec' ||
      user.role === 'president' ||
      user.role === 'vice_president' ||
      hasTag(user, 'exec')
  );
}

export function isDirector(user) {
  if (!user) return false;
  return Boolean(
    isExec(user) ||
      user.is_director ||
      String(user.role || '').startsWith('director_') ||
      hasTag(user, 'director')
  );
}

export function isOfficer(user) {
  if (!user) return false;
  return Boolean(
    user.is_officer ||
      String(user.role || '').startsWith('officer_') ||
      hasTag(user, 'officer')
  );
}

export function canAccessTeam(user, teamSlug) {
  if (!user) return false;
  if (isExec(user)) return true;
  if (Array.isArray(user.accessible_teams) && user.accessible_teams.includes(teamSlug)) {
    return true;
  }
  if (hasTag(user, teamSlug)) return true;
  return ROLE_TO_TEAM[user.role] === teamSlug;
}

const { query } = require('../config/db');
const { dedupeSkills, normalizeSkill, getCanonicalSkillName, getSkillCategory } = require('../utils/skills');

function calculateProfileCompleteness(profile, skillsCount = 0, hasResume = false) {
  let score = 0;
  if (profile.phone) score += 8;
  if (profile.location) score += 7;
  if (profile.headline) score += 10;
  if (profile.summary) score += 10;
  if (profile.highest_education || (Array.isArray(profile.education) && profile.education.length > 0)) {
    score += 15;
  }
  if (Array.isArray(profile.work_experience) && profile.work_experience.length > 0) {
    score += 15;
  }
  if (skillsCount >= 3) score += 15;
  else if (skillsCount > 0) score += 8;
  if (Array.isArray(profile.certifications) && profile.certifications.length > 0) {
    score += 5;
  }
  if (profile.linkedin_url || profile.github_url || profile.portfolio_url) {
    score += 5;
  }
  if (hasResume) score += 10;
  return Math.min(100, Math.round(score));
}

async function upsertSkill(client, rawName) {
  const normalized = normalizeSkill(rawName);
  if (!normalized) return null;
  const canonical = getCanonicalSkillName(rawName);
  const category = getSkillCategory(normalized);
  const res = await client.query(
    `INSERT INTO skills (name, normalized_name, category)
     VALUES ($1, $2, $3)
     ON CONFLICT (normalized_name) DO UPDATE SET name = skills.name
     RETURNING id, name, normalized_name, category`,
    [canonical, normalized, category]
  );
  return res.rows[0];
}

async function syncCandidateSkills(client, candidateId, skillList, source = 'manual', replaceExisting = false) {
  const normalizedList = dedupeSkills(skillList);

  if (replaceExisting) {
    await client.query(
      'DELETE FROM candidate_skills WHERE candidate_id = $1 AND source = $2',
      [candidateId, source]
    );
  }

  for (const item of normalizedList) {
    const skill = await upsertSkill(client, item.name);
    if (!skill) continue;
    await client.query(
      `INSERT INTO candidate_skills (candidate_id, skill_id, source)
       VALUES ($1, $2, $3)
       ON CONFLICT (candidate_id, skill_id) DO NOTHING`,
      [candidateId, skill.id, source]
    );
  }
}

async function refreshProfileCompleteness(candidateId) {
  const [profileRes, skillRes, resumeRes] = await Promise.all([
    query('SELECT * FROM candidate_profiles WHERE id = $1', [candidateId]),
    query('SELECT COUNT(*)::int AS count FROM candidate_skills WHERE candidate_id = $1', [candidateId]),
    query('SELECT COUNT(*)::int AS count FROM resumes WHERE candidate_id = $1', [candidateId]),
  ]);

  if (profileRes.rows.length === 0) return 0;
  const completeness = calculateProfileCompleteness(
    profileRes.rows[0],
    skillRes.rows[0].count,
    resumeRes.rows[0].count > 0
  );

  await query(
    'UPDATE candidate_profiles SET profile_completeness = $1 WHERE id = $2',
    [completeness, candidateId]
  );
  return completeness;
}

module.exports = {
  calculateProfileCompleteness,
  upsertSkill,
  syncCandidateSkills,
  refreshProfileCompleteness,
};

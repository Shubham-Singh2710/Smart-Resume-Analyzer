const { query, withTransaction } = require('../config/db');
const { inferDegreeLevel } = require('../utils/education');
const { syncCandidateSkills, refreshProfileCompleteness } = require('../services/profileService');

async function getOrCreateCandidateProfile(userId) {
  let res = await query('SELECT * FROM candidate_profiles WHERE user_id = $1', [userId]);
  if (res.rows.length === 0) {
    res = await query(
      'INSERT INTO candidate_profiles (user_id, profile_completeness) VALUES ($1, 10) RETURNING *',
      [userId]
    );
  }
  return res.rows[0];
}

async function getProfile(req, res, next) {
  try {
    const profile = await getOrCreateCandidateProfile(req.user.id);
    const skillsRes = await query(
      `SELECT s.id, s.name, s.normalized_name, s.category, cs.source, cs.proficiency_level
       FROM candidate_skills cs
       JOIN skills s ON s.id = cs.skill_id
       WHERE cs.candidate_id = $1
       ORDER BY s.category, s.name`,
      [profile.id]
    );

    return res.json({
      success: true,
      data: {
        user: {
          id: req.user.id,
          full_name: req.user.full_name,
          email: req.user.email,
          role: req.user.role,
        },
        profile,
        skills: skillsRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const profile = await getOrCreateCandidateProfile(req.user.id);
    const {
      full_name,
      phone,
      location,
      headline,
      summary,
      highest_education,
      degree_level,
      institution,
      graduation_year,
      years_of_experience,
      linkedin_url,
      github_url,
      portfolio_url,
      education,
      work_experience,
      certifications,
      skills,
    } = req.body;

    const resolvedDegreeLevel =
      degree_level || inferDegreeLevel(highest_education) || profile.degree_level;

    const updated = await withTransaction(async (client) => {
      if (full_name && full_name.trim()) {
        await client.query('UPDATE users SET full_name = $1 WHERE id = $2', [
          full_name.trim(),
          req.user.id,
        ]);
      }

      const pRes = await client.query(
        `UPDATE candidate_profiles SET
          phone = COALESCE($1, phone),
          location = COALESCE($2, location),
          headline = COALESCE($3, headline),
          summary = COALESCE($4, summary),
          highest_education = COALESCE($5, highest_education),
          degree_level = $6,
          institution = COALESCE($7, institution),
          graduation_year = $8,
          years_of_experience = $9,
          linkedin_url = COALESCE($10, linkedin_url),
          github_url = COALESCE($11, github_url),
          portfolio_url = COALESCE($12, portfolio_url),
          education = $13::jsonb,
          work_experience = $14::jsonb,
          certifications = $15::jsonb
         WHERE id = $16
         RETURNING *`,
        [
          phone !== undefined ? phone : null,
          location !== undefined ? location : null,
          headline !== undefined ? headline : null,
          summary !== undefined ? summary : null,
          highest_education !== undefined ? highest_education : null,
          resolvedDegreeLevel || null,
          institution !== undefined ? institution : null,
          graduation_year ? parseInt(graduation_year, 10) : profile.graduation_year,
          years_of_experience !== undefined ? Number(years_of_experience) : profile.years_of_experience,
          linkedin_url !== undefined ? linkedin_url : null,
          github_url !== undefined ? github_url : null,
          portfolio_url !== undefined ? portfolio_url : null,
          JSON.stringify(Array.isArray(education) ? education : profile.education || []),
          JSON.stringify(Array.isArray(work_experience) ? work_experience : profile.work_experience || []),
          JSON.stringify(Array.isArray(certifications) ? certifications : profile.certifications || []),
          profile.id,
        ]
      );

      if (Array.isArray(skills)) {
        await client.query('DELETE FROM candidate_skills WHERE candidate_id = $1', [profile.id]);
        await syncCandidateSkills(client, profile.id, skills, 'manual', false);
      }

      return pRes.rows[0];
    });

    updated.profile_completeness = await refreshProfileCompleteness(profile.id);

    const skillsRes = await query(
      `SELECT s.id, s.name, s.normalized_name, s.category, cs.source, cs.proficiency_level
       FROM candidate_skills cs
       JOIN skills s ON s.id = cs.skill_id
       WHERE cs.candidate_id = $1
       ORDER BY s.category, s.name`,
      [profile.id]
    );

    return res.json({
      success: true,
      message: 'Candidate profile updated successfully.',
      data: {
        profile: updated,
        skills: skillsRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getOrCreateCandidateProfile,
  getProfile,
  updateProfile,
};

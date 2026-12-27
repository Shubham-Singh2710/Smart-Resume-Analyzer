const { query, withClient, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');
const { inferDegreeLevel } = require('../utils/education');
const { syncCandidateSkills, refreshProfileCompleteness } = require('../services/profileService');
const { recalculateMatchesForCandidate } = require('../services/matchingService');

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

const getProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateCandidateProfile(req.user.id);
  const skillsRes = await query(
    `SELECT s.id, s.name, s.normalized_name, s.category, cs.source, cs.proficiency_level
     FROM candidate_skills cs
     JOIN skills s ON s.id = cs.skill_id
     WHERE cs.candidate_id = $1
     ORDER BY s.category, s.name`,
    [profile.id]
  );

  res.json({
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
});

const updateProfile = asyncHandler(async (req, res) => {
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

  const completeness = await refreshProfileCompleteness(profile.id);
  updated.profile_completeness = completeness;

  await recalculateMatchesForCandidate(profile.id);

  const skillsRes = await query(
    `SELECT s.id, s.name, s.normalized_name, s.category, cs.source, cs.proficiency_level
     FROM candidate_skills cs
     JOIN skills s ON s.id = cs.skill_id
     WHERE cs.candidate_id = $1
     ORDER BY s.category, s.name`,
    [profile.id]
  );

  res.json({
    success: true,
    message: 'Candidate profile updated and job matches refreshed.',
    data: {
      profile: updated,
      skills: skillsRes.rows,
    },
  });
});

const getDashboard = asyncHandler(async (req, res) => {
  const profile = await getOrCreateCandidateProfile(req.user.id);

  const {
    resumesRes,
    latestAnalysisRes,
    skillsRes,
    topMatchesRes,
    recentAppsRes,
    savedJobsCountRes,
    notificationsRes,
    appStatsRes,
  } = await withClient(async (client) => {
    const q = (text, params) => client.query(text, params);
    const rRes = await q('SELECT COUNT(*)::int AS count FROM resumes WHERE candidate_id = $1', [profile.id]);
    const laRes = await q(
      `SELECT ra.*, r.original_filename
       FROM resume_analysis ra
       JOIN resumes r ON r.id = ra.resume_id
       WHERE ra.candidate_id = $1
       ORDER BY r.is_primary DESC, ra.updated_at DESC
       LIMIT 1`,
      [profile.id]
    );
    const sRes = await q(
      `SELECT s.name, s.category
       FROM candidate_skills cs
       JOIN skills s ON s.id = cs.skill_id
       WHERE cs.candidate_id = $1`,
      [profile.id]
    );
    const tmRes = await q(
      `SELECT jm.*, j.title, j.company_name, j.location, j.employment_type,
              j.salary_min, j.salary_max, j.salary_currency, j.min_experience, j.max_experience,
              j.status AS job_status,
              EXISTS(SELECT 1 FROM applications a WHERE a.job_id = j.id AND a.candidate_id = $1) AS has_applied,
              EXISTS(SELECT 1 FROM saved_jobs sj WHERE sj.job_id = j.id AND sj.candidate_id = $1) AS is_saved
       FROM job_matches jm
       JOIN jobs j ON j.id = jm.job_id
       WHERE jm.candidate_id = $1 AND j.status = 'published'
       ORDER BY jm.overall_score DESC
       LIMIT 6`,
      [profile.id]
    );
    const raRes = await q(
      `SELECT a.id, a.job_id, a.match_score, a.status, a.created_at, a.updated_at,
              j.title, j.company_name, j.location, j.employment_type
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE a.candidate_id = $1
       ORDER BY a.created_at DESC
       LIMIT 6`,
      [profile.id]
    );
    const sjRes = await q('SELECT COUNT(*)::int AS count FROM saved_jobs WHERE candidate_id = $1', [profile.id]);
    const nRes = await q(
      `SELECT id, type, title, message, link, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 6`,
      [req.user.id]
    );
    const asRes = await q(
      `SELECT status, COUNT(*)::int AS count
       FROM applications
       WHERE candidate_id = $1
       GROUP BY status`,
      [profile.id]
    );
    return {
      resumesRes: rRes,
      latestAnalysisRes: laRes,
      skillsRes: sRes,
      topMatchesRes: tmRes,
      recentAppsRes: raRes,
      savedJobsCountRes: sjRes,
      notificationsRes: nRes,
      appStatsRes: asRes,
    };
  });

  const skillCountsByCategory = {};
  for (const s of skillsRes.rows) {
    skillCountsByCategory[s.category] = (skillCountsByCategory[s.category] || 0) + 1;
  }

  const skillChartData = Object.entries(skillCountsByCategory).map(([category, count]) => ({
    category: category.charAt(0).toUpperCase() + category.slice(1),
    count,
  }));

  const latestAnalysis = latestAnalysisRes.rows[0] || null;
  const totalApplications = appStatsRes.rows.reduce((sum, r) => sum + r.count, 0);

  res.json({
    success: true,
    data: {
      stats: {
        total_resumes: resumesRes.rows[0].count,
        resume_quality_score: latestAnalysis ? latestAnalysis.quality_score : 0,
        profile_completeness: profile.profile_completeness,
        total_skills: skillsRes.rows.length,
        total_applications: totalApplications,
        saved_jobs: savedJobsCountRes.rows[0].count,
        application_status_breakdown: appStatsRes.rows,
      },
      latest_analysis: latestAnalysis,
      skill_chart: skillChartData,
      best_matches: topMatchesRes.rows,
      recent_applications: recentAppsRes.rows,
      recent_notifications: notificationsRes.rows,
    },
  });
});

const getSavedJobs = asyncHandler(async (req, res) => {
  const profile = await getOrCreateCandidateProfile(req.user.id);
  const result = await query(
    `SELECT j.*, jc.name AS category_name, sj.created_at AS saved_at,
            jm.overall_score AS match_score,
            jm.matched_required_skills,
            jm.missing_required_skills,
            EXISTS(SELECT 1 FROM applications a WHERE a.job_id = j.id AND a.candidate_id = $1) AS has_applied,
            COALESCE(
              (SELECT json_agg(s.name ORDER BY s.name)
               FROM job_required_skills jrs JOIN skills s ON s.id = jrs.skill_id
               WHERE jrs.job_id = j.id), '[]'::json
            ) AS required_skills
     FROM saved_jobs sj
     JOIN jobs j ON j.id = sj.job_id
     LEFT JOIN job_categories jc ON jc.id = j.category_id
     LEFT JOIN job_matches jm ON jm.job_id = j.id AND jm.candidate_id = $1
     WHERE sj.candidate_id = $1
     ORDER BY sj.created_at DESC`,
    [profile.id]
  );

  res.json({
    success: true,
    data: result.rows,
  });
});

const toggleSaveJob = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const profile = await getOrCreateCandidateProfile(req.user.id);

  const jobExists = await query('SELECT id FROM jobs WHERE id = $1', [jobId]);
  if (jobExists.rows.length === 0) {
    throw new AppError('Job not found.', 404);
  }

  const existing = await query(
    'SELECT id FROM saved_jobs WHERE candidate_id = $1 AND job_id = $2',
    [profile.id, jobId]
  );

  if (existing.rows.length > 0) {
    await query('DELETE FROM saved_jobs WHERE id = $1', [existing.rows[0].id]);
    return res.json({
      success: true,
      message: 'Job removed from saved list.',
      data: { is_saved: false },
    });
  }

  await query(
    'INSERT INTO saved_jobs (candidate_id, job_id) VALUES ($1, $2)',
    [profile.id, jobId]
  );

  res.status(201).json({
    success: true,
    message: 'Job saved successfully.',
    data: { is_saved: true },
  });
});

module.exports = {
  getOrCreateCandidateProfile,
  getProfile,
  updateProfile,
  getDashboard,
  getSavedJobs,
  toggleSaveJob,
};

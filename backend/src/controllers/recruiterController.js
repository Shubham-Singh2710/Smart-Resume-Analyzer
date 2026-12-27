const { query, withClient } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');

async function getOrCreateRecruiterProfile(userId) {
  let res = await query('SELECT * FROM recruiter_profiles WHERE user_id = $1', [userId]);
  if (res.rows.length === 0) {
    res = await query(
      `INSERT INTO recruiter_profiles (user_id, company_name) VALUES ($1, '') RETURNING *`,
      [userId]
    );
  }
  return res.rows[0];
}

const getProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateRecruiterProfile(req.user.id);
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
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const profile = await getOrCreateRecruiterProfile(req.user.id);
  const {
    full_name,
    company_name,
    company_website,
    company_size,
    industry,
    designation,
    phone,
    location,
    company_description,
  } = req.body;

  if (full_name && full_name.trim()) {
    await query('UPDATE users SET full_name = $1 WHERE id = $2', [
      full_name.trim(),
      req.user.id,
    ]);
  }

  const updatedRes = await query(
    `UPDATE recruiter_profiles SET
      company_name = $1,
      company_website = $2,
      company_size = $3,
      industry = $4,
      designation = $5,
      phone = $6,
      location = $7,
      company_description = $8
     WHERE id = $9
     RETURNING *`,
    [
      company_name.trim(),
      company_website || null,
      company_size || null,
      industry || null,
      designation || null,
      phone || null,
      location || null,
      company_description || null,
      profile.id,
    ]
  );

  res.json({
    success: true,
    message: 'Recruiter profile updated successfully.',
    data: updatedRes.rows[0],
  });
});

const getDashboard = asyncHandler(async (req, res) => {
  const profile = await getOrCreateRecruiterProfile(req.user.id);

  const {
    jobCountsRes,
    appCountsRes,
    matchBucketsRes,
    recentAppsRes,
    jobsSummaryRes,
    notificationsRes,
  } = await withClient(async (client) => {
    const q = (text, params) => client.query(text, params);
    const jcRes = await q(
      `SELECT
         COUNT(*)::int AS total_jobs,
         COUNT(*) FILTER (WHERE status = 'published')::int AS active_jobs,
         COUNT(*) FILTER (WHERE status = 'draft')::int AS draft_jobs,
         COUNT(*) FILTER (WHERE status = 'closed')::int AS closed_jobs
       FROM jobs
       WHERE recruiter_id = $1`,
      [profile.id]
    );
    const acRes = await q(
      `SELECT
         COUNT(*)::int AS total_applicants,
         COUNT(*) FILTER (WHERE a.status = 'shortlisted')::int AS shortlisted_count,
         COUNT(*) FILTER (WHERE a.status = 'interview')::int AS interview_count,
         COUNT(*) FILTER (WHERE a.status = 'hired')::int AS hired_count,
         COUNT(*) FILTER (WHERE a.status = 'rejected')::int AS rejected_count,
         ROUND(COALESCE(AVG(a.match_score), 0), 1) AS avg_match_score
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE j.recruiter_id = $1`,
      [profile.id]
    );
    const mbRes = await q(
      `SELECT
         CASE
           WHEN a.match_score >= 80 THEN '80-100%'
           WHEN a.match_score >= 60 THEN '60-79%'
           WHEN a.match_score >= 40 THEN '40-59%'
           ELSE '0-39%'
         END AS range_label,
         COUNT(*)::int AS count
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       WHERE j.recruiter_id = $1
       GROUP BY range_label`,
      [profile.id]
    );
    const raRes = await q(
      `SELECT a.id, a.job_id, a.match_score, a.status, a.created_at,
              j.title AS job_title,
              u.full_name AS candidate_name, u.email AS candidate_email,
              cp.headline AS candidate_headline, cp.years_of_experience
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN candidate_profiles cp ON cp.id = a.candidate_id
       JOIN users u ON u.id = cp.user_id
       WHERE j.recruiter_id = $1
       ORDER BY a.created_at DESC
       LIMIT 8`,
      [profile.id]
    );
    const jsRes = await q(
      `SELECT j.id, j.title, j.status, j.location, j.employment_type, j.created_at,
              COUNT(a.id)::int AS applicants_count,
              ROUND(COALESCE(AVG(a.match_score), 0), 1) AS avg_match
       FROM jobs j
       LEFT JOIN applications a ON a.job_id = j.id
       WHERE j.recruiter_id = $1
       GROUP BY j.id
       ORDER BY j.created_at DESC
       LIMIT 6`,
      [profile.id]
    );
    const nRes = await q(
      `SELECT id, type, title, message, link, is_read, created_at
       FROM notifications
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 6`,
      [req.user.id]
    );
    return {
      jobCountsRes: jcRes,
      appCountsRes: acRes,
      matchBucketsRes: mbRes,
      recentAppsRes: raRes,
      jobsSummaryRes: jsRes,
      notificationsRes: nRes,
    };
  });

  const bucketOrder = ['80-100%', '60-79%', '40-59%', '0-39%'];
  const bucketMap = Object.fromEntries(matchBucketsRes.rows.map((r) => [r.range_label, r.count]));
  const matchDistribution = bucketOrder.map((range) => ({
    range,
    candidates: bucketMap[range] || 0,
  }));

  res.json({
    success: true,
    data: {
      profile,
      stats: {
        ...jobCountsRes.rows[0],
        ...appCountsRes.rows[0],
      },
      match_distribution: matchDistribution,
      recent_applications: recentAppsRes.rows,
      jobs_summary: jobsSummaryRes.rows,
      recent_notifications: notificationsRes.rows,
    },
  });
});

const getMyJobs = asyncHandler(async (req, res) => {
  const profile = await getOrCreateRecruiterProfile(req.user.id);
  const { status, search } = req.query;

  const conditions = ['j.recruiter_id = $1'];
  const params = [profile.id];

  if (status && ['draft', 'published', 'closed'].includes(status)) {
    params.push(status);
    conditions.push(`j.status = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(j.title ILIKE $${params.length} OR j.location ILIKE $${params.length})`);
  }

  const result = await query(
    `SELECT j.*, jc.name AS category_name,
            COUNT(DISTINCT a.id)::int AS applicants_count,
            COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'shortlisted')::int AS shortlisted_count,
            COALESCE(
              (SELECT json_agg(s.name ORDER BY s.name)
               FROM job_required_skills jrs JOIN skills s ON s.id = jrs.skill_id
               WHERE jrs.job_id = j.id), '[]'::json
            ) AS required_skills,
            COALESCE(
              (SELECT json_agg(s.name ORDER BY s.name)
               FROM job_preferred_skills jps JOIN skills s ON s.id = jps.skill_id
               WHERE jps.job_id = j.id), '[]'::json
            ) AS preferred_skills
     FROM jobs j
     LEFT JOIN job_categories jc ON jc.id = j.category_id
     LEFT JOIN applications a ON a.job_id = j.id
     WHERE ${conditions.join(' AND ')}
     GROUP BY j.id, jc.name
     ORDER BY j.created_at DESC`,
    params
  );

  res.json({
    success: true,
    data: result.rows,
  });
});

const getJobApplicants = asyncHandler(async (req, res) => {
  const profile = await getOrCreateRecruiterProfile(req.user.id);
  const { jobId } = req.params;
  const { status, min_score, search, sort = 'score_desc' } = req.query;

  const ownerCheck = await query(
    'SELECT id, title, company_name FROM jobs WHERE id = $1 AND recruiter_id = $2',
    [jobId, profile.id]
  );
  if (ownerCheck.rows.length === 0) {
    throw new AppError('Job not found or access denied.', 404);
  }

  const conditions = ['a.job_id = $1'];
  const params = [jobId];

  if (status && ['applied', 'under_review', 'shortlisted', 'interview', 'rejected', 'hired'].includes(status)) {
    params.push(status);
    conditions.push(`a.status = $${params.length}`);
  }
  if (min_score !== undefined && min_score !== '') {
    params.push(Number(min_score));
    conditions.push(`a.match_score >= $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length} OR COALESCE(cp.headline, '') ILIKE $${params.length})`);
  }

  let orderBy = 'a.match_score DESC, a.created_at DESC';
  if (sort === 'score_asc') orderBy = 'a.match_score ASC';
  if (sort === 'newest') orderBy = 'a.created_at DESC';

  const result = await query(
    `SELECT a.*,
            u.full_name AS candidate_name, u.email AS candidate_email,
            cp.phone, cp.location, cp.headline, cp.summary, cp.highest_education,
            cp.degree_level, cp.institution, cp.graduation_year, cp.years_of_experience,
            cp.education, cp.work_experience, cp.certifications, cp.profile_completeness,
            cp.linkedin_url, cp.github_url, cp.portfolio_url,
            r.original_filename AS resume_filename, r.extracted_name, r.extracted_email,
            r.extracted_phone, r.extracted_skills, r.extracted_education, r.extracted_experience,
            r.extracted_certifications, r.estimated_experience_years,
            ra.quality_score AS resume_quality_score,
            jm.required_skill_score, jm.preferred_skill_score, jm.education_score, jm.experience_score,
            jm.matched_required_skills, jm.missing_required_skills, jm.matched_preferred_skills,
            jm.recommended_skills, jm.education_compatibility, jm.education_note,
            jm.experience_compatibility, jm.experience_note,
            COALESCE(
              (SELECT json_agg(s.name ORDER BY s.name)
               FROM candidate_skills cs JOIN skills s ON s.id = cs.skill_id
               WHERE cs.candidate_id = cp.id), '[]'::json
            ) AS candidate_skills
     FROM applications a
     JOIN candidate_profiles cp ON cp.id = a.candidate_id
     JOIN users u ON u.id = cp.user_id
     LEFT JOIN resumes r ON r.id = a.resume_id
     LEFT JOIN resume_analysis ra ON ra.resume_id = r.id
     LEFT JOIN job_matches jm ON jm.job_id = a.job_id AND jm.candidate_id = a.candidate_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY ${orderBy}`,
    params
  );

  res.json({
    success: true,
    data: {
      job: ownerCheck.rows[0],
      applicants: result.rows,
    },
  });
});

module.exports = {
  getOrCreateRecruiterProfile,
  getProfile,
  updateProfile,
  getDashboard,
  getMyJobs,
  getJobApplicants,
};

const { query, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');
const { inferDegreeLevel } = require('../utils/education');
const { dedupeSkills } = require('../utils/skills');
const { upsertSkill } = require('../services/profileService');
const {
  upsertJobMatch,
  recalculateMatchesForJob,
  computeMatchScore,
  getCandidateMatchingData,
  getJobMatchingData,
  getMatchingWeights,
} = require('../services/matchingService');
const { createNotification, logActivity } = require('../services/notificationService');
const { getOrCreateRecruiterProfile } = require('./recruiterController');
const { getOrCreateCandidateProfile } = require('./candidateController');

async function notifyMatchingCandidates(jobId, jobTitle, companyName) {
  try {
    const thresholdRes = await query(
      `SELECT setting_value FROM platform_settings WHERE setting_key = 'auto_notify_match_threshold'`
    );
    const threshold = thresholdRes.rows.length > 0 ? Number(thresholdRes.rows[0].setting_value) : 65;

    const matchRes = await query(
      `SELECT jm.overall_score, cp.user_id
       FROM job_matches jm
       JOIN candidate_profiles cp ON cp.id = jm.candidate_id
       JOIN users u ON u.id = cp.user_id
       WHERE jm.job_id = $1 AND jm.overall_score >= $2 AND u.is_active = TRUE
       ORDER BY jm.overall_score DESC
       LIMIT 25`,
      [jobId, threshold]
    );

    for (const row of matchRes.rows) {
      await createNotification({
        userId: row.user_id,
        type: 'job_published',
        title: `Strong match (${Math.round(row.overall_score)}%) for a new role`,
        message: `${companyName} published "${jobTitle}" matching your profile.`,
        link: `/candidate/jobs/${jobId}`,
        metadata: { job_id: jobId, match_score: row.overall_score },
      });
    }
  } catch (err) {
    console.error('Failed to notify matching candidates:', err.message);
  }
}

const listCategories = asyncHandler(async (_req, res) => {
  const result = await query(
    `SELECT jc.*, COUNT(j.id) FILTER (WHERE j.status = 'published')::int AS active_jobs_count
     FROM job_categories jc
     LEFT JOIN jobs j ON j.category_id = jc.id
     WHERE jc.is_active = TRUE
     GROUP BY jc.id
     ORDER BY jc.name ASC`
  );
  res.json({ success: true, data: result.rows });
});

const listJobs = asyncHandler(async (req, res) => {
  const {
    search,
    category_id,
    location,
    employment_type,
    min_experience,
    max_experience,
    skill,
    page = 1,
    limit = 12,
    sort = 'newest',
  } = req.query;

  let candidateProfileId = null;
  if (req.user && req.user.role === 'candidate') {
    const profile = await getOrCreateCandidateProfile(req.user.id);
    candidateProfileId = profile.id;
  }

  const conditions = [`j.status = 'published'`];
  const params = [];

  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(j.title ILIKE $${params.length} OR j.company_name ILIKE $${params.length} OR j.description ILIKE $${params.length})`);
  }
  if (category_id) {
    params.push(category_id);
    conditions.push(`j.category_id = $${params.length}`);
  }
  if (location && location.trim()) {
    params.push(`%${location.trim()}%`);
    conditions.push(`j.location ILIKE $${params.length}`);
  }
  if (employment_type) {
    params.push(employment_type);
    conditions.push(`j.employment_type = $${params.length}`);
  }
  if (min_experience !== undefined && min_experience !== '') {
    params.push(Number(min_experience));
    conditions.push(`j.max_experience >= $${params.length}`);
  }
  if (max_experience !== undefined && max_experience !== '') {
    params.push(Number(max_experience));
    conditions.push(`j.min_experience <= $${params.length}`);
  }
  if (skill && skill.trim()) {
    params.push(`%${skill.trim().toLowerCase()}%`);
    conditions.push(
      `EXISTS (
        SELECT 1 FROM job_required_skills jrs
        JOIN skills s ON s.id = jrs.skill_id
        WHERE jrs.job_id = j.id AND s.normalized_name ILIKE $${params.length}
      )`
    );
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const offset = (pageNum - 1) * limitNum;

  const countRes = await query(
    `SELECT COUNT(*)::int AS total FROM jobs j WHERE ${conditions.join(' AND ')}`,
    params
  );

  let candSelect = `NULL::numeric AS match_score, FALSE AS is_saved, FALSE AS has_applied, '[]'::jsonb AS matched_required_skills, '[]'::jsonb AS missing_required_skills`;
  let candJoin = '';
  const dataParams = [...params];

  if (candidateProfileId) {
    dataParams.push(candidateProfileId);
    const candIdx = dataParams.length;
    candJoin = `LEFT JOIN job_matches jm ON jm.job_id = j.id AND jm.candidate_id = $${candIdx}`;
    candSelect = `
      jm.overall_score AS match_score,
      EXISTS(SELECT 1 FROM saved_jobs sj WHERE sj.job_id = j.id AND sj.candidate_id = $${candIdx}) AS is_saved,
      EXISTS(SELECT 1 FROM applications a WHERE a.job_id = j.id AND a.candidate_id = $${candIdx}) AS has_applied,
      COALESCE(jm.matched_required_skills, '[]'::jsonb) AS matched_required_skills,
      COALESCE(jm.missing_required_skills, '[]'::jsonb) AS missing_required_skills
    `;
  }

  let orderBy = 'j.created_at DESC';
  if (sort === 'match_desc' && candidateProfileId) {
    orderBy = 'jm.overall_score DESC NULLS LAST, j.created_at DESC';
  } else if (sort === 'salary_desc') {
    orderBy = 'j.salary_max DESC NULLS LAST, j.created_at DESC';
  }

  dataParams.push(limitNum, offset);
  const jobsRes = await query(
    `SELECT j.*, jc.name AS category_name,
            ${candSelect},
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
     ${candJoin}
     WHERE ${conditions.join(' AND ')}
     ORDER BY ${orderBy}
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  res.json({
    success: true,
    data: {
      jobs: jobsRes.rows,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: countRes.rows[0].total,
        total_pages: Math.ceil(countRes.rows[0].total / limitNum),
      },
    },
  });
});

const getJobById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const jobRes = await query(
    `SELECT j.*, jc.name AS category_name,
            rp.company_website, rp.company_size, rp.industry, rp.company_description,
            u.full_name AS recruiter_name,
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
     LEFT JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
     LEFT JOIN users u ON u.id = j.posted_by_user_id
     WHERE j.id = $1`,
    [id]
  );

  if (jobRes.rows.length === 0) {
    throw new AppError('Job not found.', 404);
  }

  const job = jobRes.rows[0];
  if (
    job.status !== 'published' &&
    (!req.user || (req.user.role !== 'admin' && job.posted_by_user_id !== req.user.id))
  ) {
    throw new AppError('This job posting is not currently available.', 404);
  }

  await query('UPDATE jobs SET views_count = views_count + 1 WHERE id = $1', [id]);

  let match = null;
  let isSaved = false;
  let application = null;

  if (req.user && req.user.role === 'candidate') {
    const profile = await getOrCreateCandidateProfile(req.user.id);
    match = await upsertJobMatch(id, profile.id);

    const [savedRes, appRes] = await Promise.all([
      query('SELECT id FROM saved_jobs WHERE candidate_id = $1 AND job_id = $2', [profile.id, id]),
      query('SELECT id, status, match_score, created_at FROM applications WHERE candidate_id = $1 AND job_id = $2', [
        profile.id,
        id,
      ]),
    ]);
    isSaved = savedRes.rows.length > 0;
    application = appRes.rows[0] || null;
  }

  res.json({
    success: true,
    data: {
      job,
      match,
      is_saved: isSaved,
      application,
    },
  });
});

const getJobMatch = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const profile = await getOrCreateCandidateProfile(req.user.id);
  const job = await getJobMatchingData(id);
  if (!job) {
    throw new AppError('Job not found.', 404);
  }

  const candidate = await getCandidateMatchingData(profile.id);
  const weights = await getMatchingWeights();
  const detailed = computeMatchScore({ candidate, job, weights });
  const persisted = await upsertJobMatch(id, profile.id);

  res.json({
    success: true,
    data: {
      ...persisted,
      ...detailed,
      weights,
      job_title: job.title,
      company_name: job.company_name,
    },
  });
});

const createJob = asyncHandler(async (req, res) => {
  const profile = await getOrCreateRecruiterProfile(req.user.id);
  const {
    title,
    company_name,
    description,
    category_id,
    required_qualification,
    required_degree_level,
    min_experience,
    max_experience,
    location,
    employment_type,
    salary_min,
    salary_max,
    salary_currency = 'INR',
    application_deadline,
    status = 'draft',
    required_skills = [],
    preferred_skills = [],
  } = req.body;

  const resolvedDegree = required_degree_level || inferDegreeLevel(required_qualification) || 'bachelors';
  const reqSkills = dedupeSkills(required_skills);
  const prefSkills = dedupeSkills(preferred_skills);

  const createdJob = await withTransaction(async (client) => {
    const jobRes = await client.query(
      `INSERT INTO jobs (
        recruiter_id, posted_by_user_id, category_id, title, company_name, description,
        required_qualification, required_degree_level, min_experience, max_experience,
        location, employment_type, salary_min, salary_max, salary_currency,
        application_deadline, status
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
      RETURNING *`,
      [
        profile.id,
        req.user.id,
        category_id || null,
        title.trim(),
        company_name.trim(),
        description.trim(),
        required_qualification.trim(),
        resolvedDegree,
        Number(min_experience),
        Number(max_experience),
        location.trim(),
        employment_type,
        salary_min ? Number(salary_min) : null,
        salary_max ? Number(salary_max) : null,
        salary_currency.toUpperCase(),
        application_deadline || null,
        status,
      ]
    );
    const job = jobRes.rows[0];

    for (const sk of reqSkills) {
      const skillRow = await upsertSkill(client, sk.name);
      if (skillRow) {
        await client.query(
          'INSERT INTO job_required_skills (job_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [job.id, skillRow.id]
        );
      }
    }

    for (const sk of prefSkills) {
      const skillRow = await upsertSkill(client, sk.name);
      if (skillRow) {
        await client.query(
          'INSERT INTO job_preferred_skills (job_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [job.id, skillRow.id]
        );
      }
    }

    return job;
  });

  if (createdJob.status === 'published') {
    await recalculateMatchesForJob(createdJob.id);
    await notifyMatchingCandidates(createdJob.id, createdJob.title, createdJob.company_name);
  }

  await logActivity({
    userId: req.user.id,
    action: 'job_created',
    entityType: 'job',
    entityId: createdJob.id,
    details: { title: createdJob.title, status: createdJob.status },
  });

  res.status(201).json({
    success: true,
    message: createdJob.status === 'published' ? 'Job published successfully.' : 'Job saved as draft.',
    data: {
      ...createdJob,
      required_skills: reqSkills.map((s) => s.name),
      preferred_skills: prefSkills.map((s) => s.name),
    },
  });
});

const updateJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existingRes = await query('SELECT * FROM jobs WHERE id = $1', [id]);
  if (existingRes.rows.length === 0) {
    throw new AppError('Job not found.', 404);
  }
  const existing = existingRes.rows[0];

  if (req.user.role !== 'admin' && existing.posted_by_user_id !== req.user.id) {
    throw new AppError('You do not have permission to edit this job.', 403);
  }

  const {
    title,
    company_name,
    description,
    category_id,
    required_qualification,
    required_degree_level,
    min_experience,
    max_experience,
    location,
    employment_type,
    salary_min,
    salary_max,
    salary_currency,
    application_deadline,
    status,
    required_skills,
    preferred_skills,
  } = req.body;

  const resolvedDegree = required_degree_level || inferDegreeLevel(required_qualification) || existing.required_degree_level;
  const reqSkills = Array.isArray(required_skills) ? dedupeSkills(required_skills) : null;
  const prefSkills = Array.isArray(preferred_skills) ? dedupeSkills(preferred_skills) : null;

  const updated = await withTransaction(async (client) => {
    const jobRes = await client.query(
      `UPDATE jobs SET
        title = $1,
        company_name = $2,
        description = $3,
        category_id = $4,
        required_qualification = $5,
        required_degree_level = $6,
        min_experience = $7,
        max_experience = $8,
        location = $9,
        employment_type = $10,
        salary_min = $11,
        salary_max = $12,
        salary_currency = $13,
        application_deadline = $14,
        status = $15
       WHERE id = $16
       RETURNING *`,
      [
        title.trim(),
        company_name.trim(),
        description.trim(),
        category_id || null,
        required_qualification.trim(),
        resolvedDegree,
        Number(min_experience),
        Number(max_experience),
        location.trim(),
        employment_type,
        salary_min ? Number(salary_min) : null,
        salary_max ? Number(salary_max) : null,
        (salary_currency || existing.salary_currency || 'INR').toUpperCase(),
        application_deadline || null,
        status || existing.status,
        id,
      ]
    );

    if (reqSkills) {
      await client.query('DELETE FROM job_required_skills WHERE job_id = $1', [id]);
      for (const sk of reqSkills) {
        const skillRow = await upsertSkill(client, sk.name);
        if (skillRow) {
          await client.query(
            'INSERT INTO job_required_skills (job_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [id, skillRow.id]
          );
        }
      }
    }

    if (prefSkills) {
      await client.query('DELETE FROM job_preferred_skills WHERE job_id = $1', [id]);
      for (const sk of prefSkills) {
        const skillRow = await upsertSkill(client, sk.name);
        if (skillRow) {
          await client.query(
            'INSERT INTO job_preferred_skills (job_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [id, skillRow.id]
          );
        }
      }
    }

    return jobRes.rows[0];
  });

  if (updated.status === 'published') {
    await recalculateMatchesForJob(id);
    if (existing.status !== 'published') {
      await notifyMatchingCandidates(id, updated.title, updated.company_name);
    }
  }

  await logActivity({
    userId: req.user.id,
    action: 'job_updated',
    entityType: 'job',
    entityId: id,
    details: { title: updated.title, status: updated.status },
  });

  res.json({
    success: true,
    message: 'Job updated successfully.',
    data: updated,
  });
});

const updateJobStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!['draft', 'published', 'closed'].includes(status)) {
    throw new AppError('Invalid job status. Use draft, published, or closed.', 400);
  }

  const existingRes = await query('SELECT * FROM jobs WHERE id = $1', [id]);
  if (existingRes.rows.length === 0) {
    throw new AppError('Job not found.', 404);
  }
  const existing = existingRes.rows[0];
  if (req.user.role !== 'admin' && existing.posted_by_user_id !== req.user.id) {
    throw new AppError('Permission denied.', 403);
  }

  const updatedRes = await query(
    'UPDATE jobs SET status = $1 WHERE id = $2 RETURNING *',
    [status, id]
  );

  if (status === 'published' && existing.status !== 'published') {
    await recalculateMatchesForJob(id);
    await notifyMatchingCandidates(id, existing.title, existing.company_name);
  }

  await logActivity({
    userId: req.user.id,
    action: `job_${status}`,
    entityType: 'job',
    entityId: id,
    details: { title: existing.title },
  });

  res.json({
    success: true,
    message: `Job status changed to ${status}.`,
    data: updatedRes.rows[0],
  });
});

const deleteJob = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existingRes = await query('SELECT * FROM jobs WHERE id = $1', [id]);
  if (existingRes.rows.length === 0) {
    throw new AppError('Job not found.', 404);
  }
  const existing = existingRes.rows[0];
  if (req.user.role !== 'admin' && existing.posted_by_user_id !== req.user.id) {
    throw new AppError('Permission denied.', 403);
  }

  await query('DELETE FROM jobs WHERE id = $1', [id]);

  await logActivity({
    userId: req.user.id,
    action: 'job_deleted',
    entityType: 'job',
    entityId: id,
    details: { title: existing.title },
  });

  res.json({
    success: true,
    message: 'Job deleted successfully.',
  });
});

module.exports = {
  listCategories,
  listJobs,
  getJobById,
  getJobMatch,
  createJob,
  updateJob,
  updateJobStatus,
  deleteJob,
};

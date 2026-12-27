const { query, withClient } = require('../config/db');
const { AppError, asyncHandler, toSlug } = require('../utils/errors');
const { createNotification, logActivity } = require('../services/notificationService');

const getDashboard = asyncHandler(async (_req, res) => {
  const {
    userStatsRes,
    jobStatsRes,
    appStatsRes,
    resumeStatsRes,
    categoryStatsRes,
    recentActivityRes,
    appsByStatusRes,
  } = await withClient(async (client) => {
    const q = (text, params) => client.query(text, params);
    const uRes = await q(
      `SELECT
         COUNT(*)::int AS total_users,
         COUNT(*) FILTER (WHERE role = 'candidate')::int AS total_candidates,
         COUNT(*) FILTER (WHERE role = 'recruiter')::int AS total_recruiters,
         COUNT(*) FILTER (WHERE role = 'admin')::int AS total_admins,
         COUNT(*) FILTER (WHERE is_active = TRUE)::int AS active_users
       FROM users`
    );
    const jRes = await q(
      `SELECT
         COUNT(*)::int AS total_jobs,
         COUNT(*) FILTER (WHERE status = 'published')::int AS active_jobs,
         COUNT(*) FILTER (WHERE status = 'draft')::int AS draft_jobs,
         COUNT(*) FILTER (WHERE status = 'closed')::int AS closed_jobs
       FROM jobs`
    );
    const aRes = await q(
      `SELECT
         COUNT(*)::int AS total_applications,
         COUNT(*) FILTER (WHERE status = 'shortlisted')::int AS shortlisted_applications,
         ROUND(COALESCE(AVG(match_score), 0), 1) AS avg_match_score
       FROM applications`
    );
    const rRes = await q('SELECT COUNT(*)::int AS total_resumes FROM resumes');
    const cRes = await q(
      `SELECT jc.name, COUNT(j.id)::int AS jobs_count
       FROM job_categories jc
       LEFT JOIN jobs j ON j.category_id = jc.id
       GROUP BY jc.id, jc.name
       ORDER BY jobs_count DESC, jc.name ASC
       LIMIT 8`
    );
    const raRes = await q(
      `SELECT al.id, al.action, al.entity_type, al.details, al.created_at,
              u.full_name AS actor_name, u.email AS actor_email, u.role AS actor_role
       FROM activity_logs al
       LEFT JOIN users u ON u.id = al.user_id
       ORDER BY al.created_at DESC
       LIMIT 12`
    );
    const asRes = await q(
      `SELECT status, COUNT(*)::int AS count
       FROM applications
       GROUP BY status`
    );
    return {
      userStatsRes: uRes,
      jobStatsRes: jRes,
      appStatsRes: aRes,
      resumeStatsRes: rRes,
      categoryStatsRes: cRes,
      recentActivityRes: raRes,
      appsByStatusRes: asRes,
    };
  });

  res.json({
    success: true,
    data: {
      stats: {
        ...userStatsRes.rows[0],
        ...jobStatsRes.rows[0],
        ...appStatsRes.rows[0],
        total_resumes: resumeStatsRes.rows[0].total_resumes,
      },
      jobs_by_category: categoryStatsRes.rows,
      applications_by_status: appsByStatusRes.rows,
      recent_activity: recentActivityRes.rows,
    },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const { role, status, search } = req.query;
  const conditions = [];
  const params = [];

  if (role && ['candidate', 'recruiter', 'admin'].includes(role)) {
    params.push(role);
    conditions.push(`u.role = $${params.length}`);
  }
  if (status === 'active') {
    conditions.push('u.is_active = TRUE');
  } else if (status === 'inactive') {
    conditions.push('u.is_active = FALSE');
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT u.id, u.full_name, u.email, u.role, u.is_active, u.last_login_at, u.created_at,
            cp.profile_completeness,
            rp.company_name,
            (SELECT COUNT(*)::int FROM resumes r WHERE r.user_id = u.id) AS resumes_count,
            (SELECT COUNT(*)::int FROM jobs j WHERE j.posted_by_user_id = u.id) AS jobs_count
     FROM users u
     LEFT JOIN candidate_profiles cp ON cp.user_id = u.id
     LEFT JOIN recruiter_profiles rp ON rp.user_id = u.id
     ${where}
     ORDER BY u.created_at DESC`,
    params
  );

  res.json({ success: true, data: result.rows });
});

const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { is_active } = req.body;

  if (id === req.user.id) {
    throw new AppError('Administrators cannot deactivate their own account.', 400);
  }

  if (typeof is_active !== 'boolean') {
    throw new AppError('is_active boolean field is required.', 400);
  }

  const result = await query(
    `UPDATE users SET is_active = $1
     WHERE id = $2
     RETURNING id, full_name, email, role, is_active`,
    [is_active, id]
  );

  if (result.rows.length === 0) {
    throw new AppError('User not found.', 404);
  }

  const targetUser = result.rows[0];
  await createNotification({
    userId: targetUser.id,
    type: 'account_status',
    title: is_active ? 'Account activated' : 'Account deactivated',
    message: is_active
      ? 'Your account has been reactivated by an administrator.'
      : 'Your account has been deactivated by an administrator.',
  });

  await logActivity({
    userId: req.user.id,
    action: is_active ? 'user_activated' : 'user_deactivated',
    entityType: 'user',
    entityId: id,
    details: { target_email: targetUser.email },
  });

  res.json({
    success: true,
    message: `Account ${is_active ? 'activated' : 'deactivated'} successfully.`,
    data: targetUser,
  });
});

const listAllJobs = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const conditions = [];
  const params = [];

  if (status && ['draft', 'published', 'closed'].includes(status)) {
    params.push(status);
    conditions.push(`j.status = $${params.length}`);
  }
  if (search && search.trim()) {
    params.push(`%${search.trim()}%`);
    conditions.push(`(j.title ILIKE $${params.length} OR j.company_name ILIKE $${params.length})`);
  }
  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const result = await query(
    `SELECT j.*, jc.name AS category_name, u.full_name AS recruiter_name, u.email AS recruiter_email,
            COUNT(DISTINCT a.id)::int AS applicants_count
     FROM jobs j
     LEFT JOIN job_categories jc ON jc.id = j.category_id
     JOIN users u ON u.id = j.posted_by_user_id
     LEFT JOIN applications a ON a.job_id = j.id
     ${where}
     GROUP BY j.id, jc.name, u.full_name, u.email
     ORDER BY j.created_at DESC`,
    params
  );

  res.json({ success: true, data: result.rows });
});

const listCategoriesAdmin = asyncHandler(async (_req, res) => {
  const result = await query(
    `SELECT jc.*, COUNT(j.id)::int AS jobs_count
     FROM job_categories jc
     LEFT JOIN jobs j ON j.category_id = jc.id
     GROUP BY jc.id
     ORDER BY jc.name ASC`
  );
  res.json({ success: true, data: result.rows });
});

const createCategory = asyncHandler(async (req, res) => {
  const { name, description, is_active = true } = req.body;
  const slug = toSlug(name);

  const result = await query(
    `INSERT INTO job_categories (name, slug, description, is_active)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [name.trim(), slug, description || null, is_active]
  );

  await logActivity({
    userId: req.user.id,
    action: 'category_created',
    entityType: 'job_category',
    entityId: result.rows[0].id,
    details: { name: result.rows[0].name },
  });

  res.status(201).json({
    success: true,
    message: 'Job category created successfully.',
    data: result.rows[0],
  });
});

const updateCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, is_active } = req.body;
  const slug = toSlug(name);

  const result = await query(
    `UPDATE job_categories SET
      name = $1,
      slug = $2,
      description = $3,
      is_active = COALESCE($4, is_active)
     WHERE id = $5
     RETURNING *`,
    [name.trim(), slug, description || null, is_active, id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Job category not found.', 404);
  }

  res.json({
    success: true,
    message: 'Job category updated.',
    data: result.rows[0],
  });
});

const deleteCategory = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deleted = await query('DELETE FROM job_categories WHERE id = $1 RETURNING id, name', [id]);
  if (deleted.rows.length === 0) {
    throw new AppError('Job category not found.', 404);
  }
  res.json({ success: true, message: 'Job category deleted.' });
});

const getSettings = asyncHandler(async (_req, res) => {
  const result = await query(
    'SELECT setting_key, setting_value, description, updated_at FROM platform_settings ORDER BY setting_key'
  );
  res.json({ success: true, data: result.rows });
});

const updateSettings = asyncHandler(async (req, res) => {
  const { settings } = req.body;
  if (!settings || typeof settings !== 'object') {
    throw new AppError('Settings payload must be an object.', 400);
  }

  if (settings.matching_weights) {
    const w = settings.matching_weights;
    const sum =
      Number(w.required_skills || 0) +
      Number(w.preferred_skills || 0) +
      Number(w.education || 0) +
      Number(w.experience || 0);
    if (sum !== 100) {
      throw new AppError('Matching weights must sum to exactly 100%.', 400);
    }
  }

  const updated = [];
  for (const [key, value] of Object.entries(settings)) {
    const resRow = await query(
      `INSERT INTO platform_settings (setting_key, setting_value, updated_by)
       VALUES ($1, $2::jsonb, $3)
       ON CONFLICT (setting_key) DO UPDATE SET
         setting_value = EXCLUDED.setting_value,
         updated_by = EXCLUDED.updated_by,
         updated_at = NOW()
       RETURNING setting_key, setting_value, description, updated_at`,
      [key, JSON.stringify(value), req.user.id]
    );
    updated.push(resRow.rows[0]);
  }

  await logActivity({
    userId: req.user.id,
    action: 'settings_updated',
    entityType: 'platform_settings',
    details: { keys: Object.keys(settings) },
  });

  res.json({
    success: true,
    message: 'Platform settings updated successfully.',
    data: updated,
  });
});

const getActivityLogs = asyncHandler(async (req, res) => {
  const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 50));
  const result = await query(
    `SELECT al.*, u.full_name AS actor_name, u.email AS actor_email, u.role AS actor_role
     FROM activity_logs al
     LEFT JOIN users u ON u.id = al.user_id
     ORDER BY al.created_at DESC
     LIMIT $1`,
    [limit]
  );
  res.json({ success: true, data: result.rows });
});

module.exports = {
  getDashboard,
  listUsers,
  toggleUserStatus,
  listAllJobs,
  listCategoriesAdmin,
  createCategory,
  updateCategory,
  deleteCategory,
  getSettings,
  updateSettings,
  getActivityLogs,
};

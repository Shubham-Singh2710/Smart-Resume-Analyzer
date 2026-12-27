const { query } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');
const { upsertJobMatch } = require('../services/matchingService');
const { createNotification, logActivity } = require('../services/notificationService');
const { getOrCreateCandidateProfile } = require('./candidateController');

const applyForJob = asyncHandler(async (req, res) => {
  const { job_id, resume_id, cover_letter } = req.body;
  const profile = await getOrCreateCandidateProfile(req.user.id);

  const jobRes = await query(
    `SELECT j.id, j.title, j.company_name, j.status, j.posted_by_user_id, j.application_deadline
     FROM jobs j
     WHERE j.id = $1`,
    [job_id]
  );
  if (jobRes.rows.length === 0) {
    throw new AppError('Job not found.', 404);
  }
  const job = jobRes.rows[0];
  if (job.status !== 'published') {
    throw new AppError('This job is no longer accepting applications.', 400);
  }
  if (job.application_deadline && new Date(job.application_deadline) < new Date(new Date().toDateString())) {
    throw new AppError('The application deadline for this job has passed.', 400);
  }

  const existing = await query(
    'SELECT id FROM applications WHERE job_id = $1 AND candidate_id = $2',
    [job_id, profile.id]
  );
  if (existing.rows.length > 0) {
    throw new AppError('You have already applied for this job.', 409);
  }

  let selectedResumeId = resume_id || null;
  if (selectedResumeId) {
    const rCheck = await query('SELECT id FROM resumes WHERE id = $1 AND candidate_id = $2', [
      selectedResumeId,
      profile.id,
    ]);
    if (rCheck.rows.length === 0) {
      throw new AppError('Selected resume does not belong to your account.', 400);
    }
  } else {
    const primaryRes = await query(
      'SELECT id FROM resumes WHERE candidate_id = $1 ORDER BY is_primary DESC, created_at DESC LIMIT 1',
      [profile.id]
    );
    selectedResumeId = primaryRes.rows[0]?.id || null;
  }

  const match = await upsertJobMatch(job_id, profile.id);
  const matchScore = match ? Number(match.overall_score) : 0;

  const appRes = await query(
    `INSERT INTO applications (job_id, candidate_id, resume_id, match_score, cover_letter, status)
     VALUES ($1, $2, $3, $4, $5, 'applied')
     RETURNING *`,
    [job_id, profile.id, selectedResumeId, matchScore, cover_letter || null]
  );
  const application = appRes.rows[0];

  await createNotification({
    userId: job.posted_by_user_id,
    type: 'application_received',
    title: 'New application received',
    message: `${req.user.full_name} applied for "${job.title}" with a ${Math.round(matchScore)}% match score.`,
    link: `/recruiter/jobs/${job.id}/applicants`,
    metadata: { job_id: job.id, application_id: application.id, match_score: matchScore },
  });

  await logActivity({
    userId: req.user.id,
    action: 'application_submitted',
    entityType: 'application',
    entityId: application.id,
    details: { job_id: job.id, job_title: job.title, match_score: matchScore },
  });

  res.status(201).json({
    success: true,
    message: 'Application submitted successfully.',
    data: application,
  });
});

const getCandidateApplications = asyncHandler(async (req, res) => {
  const profile = await getOrCreateCandidateProfile(req.user.id);
  const { status } = req.query;

  const conditions = ['a.candidate_id = $1'];
  const params = [profile.id];
  if (status && ['applied', 'under_review', 'shortlisted', 'interview', 'rejected', 'hired'].includes(status)) {
    params.push(status);
    conditions.push(`a.status = $${params.length}`);
  }

  const result = await query(
    `SELECT a.*,
            j.title AS job_title, j.company_name, j.location, j.employment_type, j.status AS job_status,
            r.original_filename AS resume_filename,
            jm.matched_required_skills, jm.missing_required_skills
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     LEFT JOIN resumes r ON r.id = a.resume_id
     LEFT JOIN job_matches jm ON jm.job_id = a.job_id AND jm.candidate_id = a.candidate_id
     WHERE ${conditions.join(' AND ')}
     ORDER BY a.created_at DESC`,
    params
  );

  res.json({
    success: true,
    data: result.rows,
  });
});

const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, recruiter_notes } = req.body;

  const existingRes = await query(
    `SELECT a.*, j.title AS job_title, j.company_name, j.posted_by_user_id,
            cp.user_id AS candidate_user_id
     FROM applications a
     JOIN jobs j ON j.id = a.job_id
     JOIN candidate_profiles cp ON cp.id = a.candidate_id
     WHERE a.id = $1`,
    [id]
  );

  if (existingRes.rows.length === 0) {
    throw new AppError('Application not found.', 404);
  }
  const existing = existingRes.rows[0];

  if (req.user.role !== 'admin' && existing.posted_by_user_id !== req.user.id) {
    throw new AppError('You do not have permission to update this application.', 403);
  }

  const updatedRes = await query(
    `UPDATE applications SET
      status = $1,
      recruiter_notes = COALESCE($2, recruiter_notes),
      reviewed_by = $3,
      reviewed_at = NOW()
     WHERE id = $4
     RETURNING *`,
    [status, recruiter_notes !== undefined ? recruiter_notes : null, req.user.id, id]
  );

  const label = status.replace(/_/g, ' ');
  const notifType = status === 'shortlisted' ? 'candidate_shortlisted' : 'application_status_changed';
  const title =
    status === 'shortlisted'
      ? `Shortlisted for ${existing.job_title}`
      : `Application status updated: ${label}`;

  await createNotification({
    userId: existing.candidate_user_id,
    type: notifType,
    title,
    message: `Your application for "${existing.job_title}" at ${existing.company_name} is now "${label}".`,
    link: '/candidate/applications',
    metadata: { application_id: id, job_id: existing.job_id, status },
  });

  await logActivity({
    userId: req.user.id,
    action: 'application_status_updated',
    entityType: 'application',
    entityId: id,
    details: { status, job_title: existing.job_title },
  });

  res.json({
    success: true,
    message: `Application updated to ${label}.`,
    data: updatedRes.rows[0],
  });
});

module.exports = {
  applyForJob,
  getCandidateApplications,
  updateApplicationStatus,
};

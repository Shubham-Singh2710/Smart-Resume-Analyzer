const fs = require('fs');
const path = require('path');
const { query, withTransaction } = require('../config/db');
const { AppError, asyncHandler } = require('../utils/errors');
const { parseResumePdf, analyzeResumeData } = require('../services/resumeParserService');
const { syncCandidateSkills, refreshProfileCompleteness } = require('../services/profileService');
const { recalculateMatchesForCandidate } = require('../services/matchingService');
const { createNotification, logActivity } = require('../services/notificationService');
const { inferDegreeLevel } = require('../utils/education');
const { getOrCreateCandidateProfile } = require('./candidateController');

const uploadAndAnalyze = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please attach a PDF resume file.', 400);
  }

  const profile = await getOrCreateCandidateProfile(req.user.id);
  let parseResult;
  try {
    parseResult = await parseResumePdf(req.file.path);
  } catch (err) {
    if (fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    throw new AppError('Unable to read PDF content. Please upload a valid text-based PDF resume.', 400);
  }

  const { pageCount, parsed, analysis } = parseResult;
  const normalizedSkills = parsed.skills.map((s) => s.name);

  const result = await withTransaction(async (client) => {
    await client.query(
      'UPDATE resumes SET is_primary = FALSE WHERE candidate_id = $1',
      [profile.id]
    );

    const resumeRes = await client.query(
      `INSERT INTO resumes (
        candidate_id, user_id, original_filename, stored_filename, file_path,
        file_size_bytes, mime_type, page_count, extracted_text,
        extracted_name, extracted_email, extracted_phone,
        extracted_education, extracted_experience, extracted_certifications,
        extracted_skills, estimated_experience_years, is_primary
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb,$15::jsonb,$16::jsonb,$17,TRUE
      ) RETURNING *`,
      [
        profile.id,
        req.user.id,
        req.file.originalname,
        req.file.filename,
        req.file.path,
        req.file.size,
        req.file.mimetype,
        pageCount,
        parsed.text,
        parsed.name,
        parsed.email,
        parsed.phone,
        JSON.stringify(parsed.education),
        JSON.stringify(parsed.experience),
        JSON.stringify(parsed.certifications),
        JSON.stringify(normalizedSkills),
        parsed.estimatedExperienceYears,
      ]
    );
    const resume = resumeRes.rows[0];

    const analysisRes = await client.query(
      `INSERT INTO resume_analysis (
        resume_id, candidate_id, total_skills_identified, technical_skills_count,
        soft_skills_count, education_detected, experience_detected,
        certifications_detected, estimated_experience_years, technical_skill_coverage,
        profile_completeness, quality_score, word_count, missing_sections,
        suggested_improvements, skill_breakdown
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14::jsonb,$15::jsonb,$16::jsonb
      ) RETURNING *`,
      [
        resume.id,
        profile.id,
        analysis.total_skills_identified,
        analysis.technical_skills_count,
        analysis.soft_skills_count,
        analysis.education_detected,
        analysis.experience_detected,
        analysis.certifications_detected,
        analysis.estimated_experience_years,
        analysis.technical_skill_coverage,
        analysis.profile_completeness,
        analysis.quality_score,
        analysis.word_count,
        JSON.stringify(analysis.missing_sections),
        JSON.stringify(analysis.suggested_improvements),
        JSON.stringify(analysis.skill_breakdown),
      ]
    );

    if (normalizedSkills.length > 0) {
      await syncCandidateSkills(client, profile.id, normalizedSkills, 'resume', true);
    }

    const firstEdu = parsed.education[0];
    await client.query(
      `UPDATE candidate_profiles SET
        phone = COALESCE(NULLIF(phone, ''), $1),
        highest_education = COALESCE(NULLIF(highest_education, ''), $2),
        degree_level = COALESCE(degree_level, $3),
        institution = COALESCE(NULLIF(institution, ''), $4),
        years_of_experience = CASE WHEN years_of_experience = 0 AND $5 > 0 THEN $5 ELSE years_of_experience END,
        education = CASE WHEN jsonb_array_length(education) = 0 THEN $6::jsonb ELSE education END,
        work_experience = CASE WHEN jsonb_array_length(work_experience) = 0 THEN $7::jsonb ELSE work_experience END,
        certifications = CASE WHEN jsonb_array_length(certifications) = 0 THEN $8::jsonb ELSE certifications END
       WHERE id = $9`,
      [
        parsed.phone || null,
        firstEdu?.degree || null,
        firstEdu?.degree_level || inferDegreeLevel(firstEdu?.degree) || null,
        firstEdu?.institution || null,
        parsed.estimatedExperienceYears || 0,
        JSON.stringify(parsed.education),
        JSON.stringify(parsed.experience),
        JSON.stringify(parsed.certifications),
        profile.id,
      ]
    );

    return { resume, analysis: analysisRes.rows[0] };
  });

  await refreshProfileCompleteness(profile.id);
  const matches = await recalculateMatchesForCandidate(profile.id);

  await createNotification({
    userId: req.user.id,
    type: 'resume_analyzed',
    title: 'Resume analyzed successfully',
    message: `Identified ${analysis.total_skills_identified} skills with a quality score of ${analysis.quality_score}/100 across ${matches.length} published jobs.`,
    link: '/candidate/resumes',
  });

  await logActivity({
    userId: req.user.id,
    action: 'resume_uploaded',
    entityType: 'resume',
    entityId: result.resume.id,
    details: { filename: req.file.originalname, quality_score: analysis.quality_score },
  });

  res.status(201).json({
    success: true,
    message: 'Resume uploaded, parsed, and analyzed successfully.',
    data: {
      resume: { ...result.resume, file_path: undefined },
      analysis: result.analysis,
      matches_updated: matches.length,
    },
  });
});

const listResumes = asyncHandler(async (req, res) => {
  const profile = await getOrCreateCandidateProfile(req.user.id);
  const result = await query(
    `SELECT r.id, r.candidate_id, r.original_filename, r.file_size_bytes, r.mime_type,
            r.page_count, r.extracted_name, r.extracted_email, r.extracted_phone,
            r.extracted_education, r.extracted_experience, r.extracted_certifications,
            r.extracted_skills, r.estimated_experience_years, r.is_primary,
            r.created_at, r.updated_at,
            ra.total_skills_identified, ra.technical_skills_count, ra.soft_skills_count,
            ra.education_detected, ra.experience_detected, ra.certifications_detected,
            ra.technical_skill_coverage, ra.profile_completeness, ra.quality_score,
            ra.word_count, ra.missing_sections, ra.suggested_improvements, ra.skill_breakdown
     FROM resumes r
     LEFT JOIN resume_analysis ra ON ra.resume_id = r.id
     WHERE r.candidate_id = $1
     ORDER BY r.is_primary DESC, r.created_at DESC`,
    [profile.id]
  );

  res.json({
    success: true,
    data: result.rows,
  });
});

const getResumeById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await query(
    `SELECT r.id, r.candidate_id, r.user_id, r.original_filename, r.file_size_bytes, r.mime_type,
            r.page_count, r.extracted_text, r.extracted_name, r.extracted_email, r.extracted_phone,
            r.extracted_education, r.extracted_experience, r.extracted_certifications,
            r.extracted_skills, r.estimated_experience_years, r.is_primary,
            r.created_at, r.updated_at,
            ra.total_skills_identified, ra.technical_skills_count, ra.soft_skills_count,
            ra.education_detected, ra.experience_detected, ra.certifications_detected,
            ra.technical_skill_coverage, ra.profile_completeness, ra.quality_score,
            ra.word_count, ra.missing_sections, ra.suggested_improvements, ra.skill_breakdown
     FROM resumes r
     LEFT JOIN resume_analysis ra ON ra.resume_id = r.id
     WHERE r.id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Resume not found.', 404);
  }

  const resume = result.rows[0];
  if (req.user.role === 'candidate' && resume.user_id !== req.user.id) {
    throw new AppError('You do not have permission to view this resume.', 403);
  }
  if (req.user.role === 'recruiter') {
    const appCheck = await query(
      `SELECT 1
       FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
       WHERE a.candidate_id = $1 AND rp.user_id = $2
       LIMIT 1`,
      [resume.candidate_id, req.user.id]
    );
    if (appCheck.rows.length === 0) {
      throw new AppError('You can only view resumes of candidates who applied to your jobs.', 403);
    }
  }

  res.json({
    success: true,
    data: resume,
  });
});

const updateResumeDetails = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existingRes = await query('SELECT * FROM resumes WHERE id = $1 AND user_id = $2', [
    id,
    req.user.id,
  ]);
  if (existingRes.rows.length === 0) {
    throw new AppError('Resume not found.', 404);
  }
  const existing = existingRes.rows[0];

  const updatedName = req.body.extracted_name !== undefined ? req.body.extracted_name : existing.extracted_name;
  const updatedEmail = req.body.extracted_email !== undefined ? req.body.extracted_email : existing.extracted_email;
  const updatedPhone = req.body.extracted_phone !== undefined ? req.body.extracted_phone : existing.extracted_phone;
  const updatedEducation = Array.isArray(req.body.extracted_education)
    ? req.body.extracted_education
    : existing.extracted_education;
  const updatedExperience = Array.isArray(req.body.extracted_experience)
    ? req.body.extracted_experience
    : existing.extracted_experience;
  const updatedCertifications = Array.isArray(req.body.extracted_certifications)
    ? req.body.extracted_certifications
    : existing.extracted_certifications;
  const updatedSkills = Array.isArray(req.body.extracted_skills)
    ? req.body.extracted_skills
    : existing.extracted_skills;
  const updatedExpYears =
    req.body.estimated_experience_years !== undefined
      ? Number(req.body.estimated_experience_years)
      : Number(existing.estimated_experience_years || 0);

  const analysis = analyzeResumeData({
    text: existing.extracted_text || '',
    name: updatedName,
    email: updatedEmail,
    phone: updatedPhone,
    skills: updatedSkills,
    education: updatedEducation,
    experience: updatedExperience,
    certifications: updatedCertifications,
    estimatedExperienceYears: updatedExpYears,
    hasSummary: /summary|objective/i.test(existing.extracted_text || ''),
    hasProjects: /projects?/i.test(existing.extracted_text || ''),
  });

  const saved = await withTransaction(async (client) => {
    const rRes = await client.query(
      `UPDATE resumes SET
        extracted_name = $1,
        extracted_email = $2,
        extracted_phone = $3,
        extracted_education = $4::jsonb,
        extracted_experience = $5::jsonb,
        extracted_certifications = $6::jsonb,
        extracted_skills = $7::jsonb,
        estimated_experience_years = $8
       WHERE id = $9
       RETURNING id, candidate_id, original_filename, file_size_bytes, page_count,
                 extracted_name, extracted_email, extracted_phone, extracted_education,
                 extracted_experience, extracted_certifications, extracted_skills,
                 estimated_experience_years, is_primary, created_at, updated_at`,
      [
        updatedName,
        updatedEmail,
        updatedPhone,
        JSON.stringify(updatedEducation),
        JSON.stringify(updatedExperience),
        JSON.stringify(updatedCertifications),
        JSON.stringify(updatedSkills),
        updatedExpYears,
        id,
      ]
    );

    const aRes = await client.query(
      `UPDATE resume_analysis SET
        total_skills_identified = $1,
        technical_skills_count = $2,
        soft_skills_count = $3,
        education_detected = $4,
        experience_detected = $5,
        certifications_detected = $6,
        estimated_experience_years = $7,
        technical_skill_coverage = $8,
        profile_completeness = $9,
        quality_score = $10,
        missing_sections = $11::jsonb,
        suggested_improvements = $12::jsonb,
        skill_breakdown = $13::jsonb
       WHERE resume_id = $14
       RETURNING *`,
      [
        analysis.total_skills_identified,
        analysis.technical_skills_count,
        analysis.soft_skills_count,
        analysis.education_detected,
        analysis.experience_detected,
        analysis.certifications_detected,
        analysis.estimated_experience_years,
        analysis.technical_skill_coverage,
        analysis.profile_completeness,
        analysis.quality_score,
        JSON.stringify(analysis.missing_sections),
        JSON.stringify(analysis.suggested_improvements),
        JSON.stringify(analysis.skill_breakdown),
        id,
      ]
    );

    if (existing.is_primary) {
      await syncCandidateSkills(client, existing.candidate_id, updatedSkills, 'resume', true);
    }

    return { resume: rRes.rows[0], analysis: aRes.rows[0] };
  });

  await refreshProfileCompleteness(existing.candidate_id);
  await recalculateMatchesForCandidate(existing.candidate_id);

  res.json({
    success: true,
    message: 'Extracted resume details updated and analysis recalculated.',
    data: saved,
  });
});

const setPrimaryResume = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await query('SELECT * FROM resumes WHERE id = $1 AND user_id = $2', [
    id,
    req.user.id,
  ]);
  if (existing.rows.length === 0) {
    throw new AppError('Resume not found.', 404);
  }

  const resume = existing.rows[0];
  await withTransaction(async (client) => {
    await client.query('UPDATE resumes SET is_primary = FALSE WHERE candidate_id = $1', [
      resume.candidate_id,
    ]);
    await client.query('UPDATE resumes SET is_primary = TRUE WHERE id = $1', [id]);
    await syncCandidateSkills(client, resume.candidate_id, resume.extracted_skills || [], 'resume', true);
  });

  await recalculateMatchesForCandidate(resume.candidate_id);

  res.json({
    success: true,
    message: 'Primary resume updated.',
  });
});

const deleteResume = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const existing = await query('SELECT * FROM resumes WHERE id = $1 AND user_id = $2', [
    id,
    req.user.id,
  ]);
  if (existing.rows.length === 0) {
    throw new AppError('Resume not found.', 404);
  }
  const resume = existing.rows[0];

  await query('DELETE FROM resumes WHERE id = $1', [id]);

  if (resume.file_path && fs.existsSync(resume.file_path)) {
    fs.unlinkSync(resume.file_path);
  }

  if (resume.is_primary) {
    const nextRes = await query(
      'SELECT id FROM resumes WHERE candidate_id = $1 ORDER BY created_at DESC LIMIT 1',
      [resume.candidate_id]
    );
    if (nextRes.rows.length > 0) {
      await query('UPDATE resumes SET is_primary = TRUE WHERE id = $1', [nextRes.rows[0].id]);
    }
  }

  await refreshProfileCompleteness(resume.candidate_id);
  await recalculateMatchesForCandidate(resume.candidate_id);

  res.json({
    success: true,
    message: 'Resume deleted successfully.',
  });
});

const downloadResume = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const result = await query('SELECT * FROM resumes WHERE id = $1', [id]);
  if (result.rows.length === 0) {
    throw new AppError('Resume not found.', 404);
  }

  const resume = result.rows[0];
  if (req.user.role === 'candidate' && resume.user_id !== req.user.id) {
    throw new AppError('Permission denied.', 403);
  }
  if (req.user.role === 'recruiter') {
    const appCheck = await query(
      `SELECT 1 FROM applications a
       JOIN jobs j ON j.id = a.job_id
       JOIN recruiter_profiles rp ON rp.id = j.recruiter_id
       WHERE a.candidate_id = $1 AND rp.user_id = $2
       LIMIT 1`,
      [resume.candidate_id, req.user.id]
    );
    if (appCheck.rows.length === 0) {
      throw new AppError('Permission denied.', 403);
    }
  }

  if (!fs.existsSync(resume.file_path)) {
    throw new AppError('Resume file is no longer available on disk.', 404);
  }

  res.download(resume.file_path, path.basename(resume.original_filename));
});

module.exports = {
  uploadAndAnalyze,
  listResumes,
  getResumeById,
  updateResumeDetails,
  setPrimaryResume,
  deleteResume,
  downloadResume,
};

const { query } = require('../config/db');
const { normalizeSkill, getCanonicalSkillName, dedupeSkills } = require('../utils/skills');
const { getDegreeRank, inferDegreeLevel, getDegreeLabel } = require('../utils/education');

const DEFAULT_WEIGHTS = {
  required_skills: 60,
  preferred_skills: 15,
  education: 15,
  experience: 10,
};

function computeMatchScore({ candidate, job, weights = DEFAULT_WEIGHTS }) {
  const candidateSkillsRaw = candidate.skills || [];
  const candidateSkillMap = new Map();
  for (const s of candidateSkillsRaw) {
    const label = typeof s === 'string' ? s : s.name;
    const norm = normalizeSkill(typeof s === 'object' && s.normalized_name ? s.normalized_name : label);
    if (norm && !candidateSkillMap.has(norm)) {
      candidateSkillMap.set(norm, getCanonicalSkillName(label));
    }
  }

  const requiredSkills = dedupeSkills(job.required_skills || []);
  const preferredSkills = dedupeSkills(job.preferred_skills || []);

  const matchedRequired = [];
  const missingRequired = [];
  for (const reqSkill of requiredSkills) {
    if (candidateSkillMap.has(reqSkill.normalized_name)) {
      matchedRequired.push(reqSkill.name);
    } else {
      missingRequired.push(reqSkill.name);
    }
  }

  const matchedPreferred = [];
  const missingPreferred = [];
  for (const prefSkill of preferredSkills) {
    if (candidateSkillMap.has(prefSkill.normalized_name)) {
      matchedPreferred.push(prefSkill.name);
    } else {
      missingPreferred.push(prefSkill.name);
    }
  }

  const reqWeight = Number(weights.required_skills ?? 60);
  const prefWeight = Number(weights.preferred_skills ?? 15);
  const eduWeight = Number(weights.education ?? 15);
  const expWeight = Number(weights.experience ?? 10);

  const requiredSkillScore =
    requiredSkills.length === 0
      ? reqWeight
      : (matchedRequired.length / requiredSkills.length) * reqWeight;

  const preferredSkillScore =
    preferredSkills.length === 0
      ? prefWeight
      : (matchedPreferred.length / preferredSkills.length) * prefWeight;

  // Education scoring (15% max)
  const requiredLevel =
    job.required_degree_level || inferDegreeLevel(job.required_qualification) || 'bachelors';
  const reqRank = getDegreeRank(requiredLevel);

  let candRank = getDegreeRank(candidate.degree_level);
  if (!candRank && candidate.highest_education) {
    candRank = getDegreeRank(inferDegreeLevel(candidate.highest_education));
  }
  if (!candRank && Array.isArray(candidate.education)) {
    for (const edu of candidate.education) {
      const r = getDegreeRank(edu.degree_level || inferDegreeLevel(edu.degree || edu.institution));
      if (r > candRank) candRank = r;
    }
  }

  let educationScore = 0;
  let educationCompatibility = 'not_specified';
  let educationNote = 'Candidate education details have not been provided.';

  if (reqRank === 0) {
    educationScore = eduWeight;
    educationCompatibility = 'compatible';
    educationNote = 'No strict degree requirement specified.';
  } else if (candRank === 0) {
    educationScore = eduWeight * 0.25;
    educationCompatibility = 'missing';
    educationNote = `Add education details to verify eligibility for ${getDegreeLabel(requiredLevel)}.`;
  } else if (candRank >= reqRank) {
    educationScore = eduWeight;
    educationCompatibility = candRank > reqRank ? 'exceeds' : 'meets';
    educationNote =
      candRank > reqRank
        ? `Exceeds required qualification (${job.required_qualification || getDegreeLabel(requiredLevel)}).`
        : `Meets required qualification (${job.required_qualification || getDegreeLabel(requiredLevel)}).`;
  } else if (candRank === reqRank - 1) {
    educationScore = eduWeight * 0.55;
    educationCompatibility = 'partial';
    educationNote = `Below required qualification (${job.required_qualification || getDegreeLabel(requiredLevel)}), partially compatible.`;
  } else {
    educationScore = eduWeight * 0.2;
    educationCompatibility = 'below';
    educationNote = `Does not meet required qualification (${job.required_qualification || getDegreeLabel(requiredLevel)}).`;
  }

  // Experience scoring (10% max)
  const minExp = Number(job.min_experience ?? 0);
  const maxExp = Number(job.max_experience ?? Math.max(minExp, 5));
  const candExp = Number(candidate.years_of_experience ?? candidate.estimated_experience_years ?? 0);

  let experienceScore = 0;
  let experienceCompatibility = 'unknown';
  let experienceNote = '';

  if (candExp >= minExp && candExp <= maxExp) {
    experienceScore = expWeight;
    experienceCompatibility = 'meets';
    experienceNote = `${candExp} yrs experience falls within the ${minExp}–${maxExp} yrs range.`;
  } else if (candExp > maxExp) {
    experienceScore = expWeight * 0.9;
    experienceCompatibility = 'exceeds';
    experienceNote = `${candExp} yrs experience exceeds the target ${minExp}–${maxExp} yrs range.`;
  } else if (minExp > 0) {
    const ratio = Math.max(0, candExp / minExp);
    experienceScore = expWeight * Math.max(0.15, ratio * 0.85);
    experienceCompatibility = ratio >= 0.6 ? 'partial' : 'below';
    experienceNote = `${candExp} yrs experience is below the minimum ${minExp} yrs requirement.`;
  } else {
    experienceScore = expWeight;
    experienceCompatibility = 'meets';
    experienceNote = 'Entry-level role with no minimum experience required.';
  }

  const recommendedSkills = [...missingRequired, ...missingPreferred].slice(0, 10);

  const round2 = (n) => Math.round(n * 100) / 100;
  const reqFinal = round2(Math.min(reqWeight, requiredSkillScore));
  const prefFinal = round2(Math.min(prefWeight, preferredSkillScore));
  const eduFinal = round2(Math.min(eduWeight, educationScore));
  const expFinal = round2(Math.min(expWeight, experienceScore));
  const overallScore = round2(Math.min(100, reqFinal + prefFinal + eduFinal + expFinal));

  return {
    overall_score: overallScore,
    required_skill_score: reqFinal,
    preferred_skill_score: prefFinal,
    education_score: eduFinal,
    experience_score: expFinal,
    matched_required_skills: matchedRequired,
    missing_required_skills: missingRequired,
    matched_preferred_skills: matchedPreferred,
    missing_preferred_skills: missingPreferred,
    recommended_skills: recommendedSkills,
    education_compatibility: educationCompatibility,
    education_note: educationNote,
    experience_compatibility: experienceCompatibility,
    experience_note: experienceNote,
  };
}

async function getMatchingWeights() {
  try {
    const res = await query(
      `SELECT setting_value FROM platform_settings WHERE setting_key = 'matching_weights'`
    );
    if (res.rows.length > 0 && res.rows[0].setting_value) {
      const val = res.rows[0].setting_value;
      const total =
        Number(val.required_skills || 0) +
        Number(val.preferred_skills || 0) +
        Number(val.education || 0) +
        Number(val.experience || 0);
      if (total === 100) return val;
    }
  } catch {
    // Fallback to defaults if setting table unavailable during startup
  }
  return DEFAULT_WEIGHTS;
}

async function getCandidateMatchingData(candidateId) {
  const profileRes = await query(
    `SELECT cp.*, r.id AS primary_resume_id, r.estimated_experience_years AS resume_exp_years,
            r.extracted_education AS resume_education
     FROM candidate_profiles cp
     LEFT JOIN LATERAL (
       SELECT id, estimated_experience_years, extracted_education
       FROM resumes
       WHERE candidate_id = cp.id
       ORDER BY is_primary DESC, created_at DESC
       LIMIT 1
     ) r ON TRUE
     WHERE cp.id = $1`,
    [candidateId]
  );

  if (profileRes.rows.length === 0) return null;
  const profile = profileRes.rows[0];

  const skillsRes = await query(
    `SELECT s.name, s.normalized_name, s.category
     FROM candidate_skills cs
     JOIN skills s ON s.id = cs.skill_id
     WHERE cs.candidate_id = $1`,
    [candidateId]
  );

  const education =
    Array.isArray(profile.education) && profile.education.length > 0
      ? profile.education
      : Array.isArray(profile.resume_education)
      ? profile.resume_education
      : [];

  return {
    id: profile.id,
    primary_resume_id: profile.primary_resume_id,
    highest_education: profile.highest_education,
    degree_level: profile.degree_level,
    education,
    years_of_experience:
      Number(profile.years_of_experience) > 0
        ? Number(profile.years_of_experience)
        : Number(profile.resume_exp_years || 0),
    skills: skillsRes.rows,
  };
}

async function getJobMatchingData(jobId) {
  const jobRes = await query('SELECT * FROM jobs WHERE id = $1', [jobId]);
  if (jobRes.rows.length === 0) return null;
  const job = jobRes.rows[0];

  const [reqRes, prefRes] = await Promise.all([
    query(
      `SELECT s.name, s.normalized_name, s.category
       FROM job_required_skills jrs
       JOIN skills s ON s.id = jrs.skill_id
       WHERE jrs.job_id = $1`,
      [jobId]
    ),
    query(
      `SELECT s.name, s.normalized_name, s.category
       FROM job_preferred_skills jps
       JOIN skills s ON s.id = jps.skill_id
       WHERE jps.job_id = $1`,
      [jobId]
    ),
  ]);

  return {
    ...job,
    required_skills: reqRes.rows,
    preferred_skills: prefRes.rows,
  };
}

async function upsertJobMatch(jobId, candidateId) {
  const [candidate, job, weights] = await Promise.all([
    getCandidateMatchingData(candidateId),
    getJobMatchingData(jobId),
    getMatchingWeights(),
  ]);

  if (!candidate || !job) return null;

  const score = computeMatchScore({ candidate, job, weights });

  const res = await query(
    `INSERT INTO job_matches (
      job_id, candidate_id, resume_id, overall_score, required_skill_score,
      preferred_skill_score, education_score, experience_score,
      matched_required_skills, missing_required_skills, matched_preferred_skills,
      recommended_skills, education_compatibility, education_note,
      experience_compatibility, experience_note
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10::jsonb,$11::jsonb,$12::jsonb,$13,$14,$15,$16
    )
    ON CONFLICT (job_id, candidate_id) DO UPDATE SET
      resume_id = EXCLUDED.resume_id,
      overall_score = EXCLUDED.overall_score,
      required_skill_score = EXCLUDED.required_skill_score,
      preferred_skill_score = EXCLUDED.preferred_skill_score,
      education_score = EXCLUDED.education_score,
      experience_score = EXCLUDED.experience_score,
      matched_required_skills = EXCLUDED.matched_required_skills,
      missing_required_skills = EXCLUDED.missing_required_skills,
      matched_preferred_skills = EXCLUDED.matched_preferred_skills,
      recommended_skills = EXCLUDED.recommended_skills,
      education_compatibility = EXCLUDED.education_compatibility,
      education_note = EXCLUDED.education_note,
      experience_compatibility = EXCLUDED.experience_compatibility,
      experience_note = EXCLUDED.experience_note,
      updated_at = NOW()
    RETURNING *`,
    [
      jobId,
      candidateId,
      candidate.primary_resume_id,
      score.overall_score,
      score.required_skill_score,
      score.preferred_skill_score,
      score.education_score,
      score.experience_score,
      JSON.stringify(score.matched_required_skills),
      JSON.stringify(score.missing_required_skills),
      JSON.stringify(score.matched_preferred_skills),
      JSON.stringify(score.recommended_skills),
      score.education_compatibility,
      score.education_note,
      score.experience_compatibility,
      score.experience_note,
    ]
  );

  return {
    ...res.rows[0],
    missing_preferred_skills: score.missing_preferred_skills,
  };
}

async function recalculateMatchesForCandidate(candidateId) {
  const jobsRes = await query(`SELECT id FROM jobs WHERE status = 'published'`);
  const results = [];
  for (const row of jobsRes.rows) {
    const match = await upsertJobMatch(row.id, candidateId);
    if (match) results.push(match);
  }
  return results;
}

async function recalculateMatchesForJob(jobId) {
  const candRes = await query(`SELECT id FROM candidate_profiles`);
  const results = [];
  for (const row of candRes.rows) {
    const match = await upsertJobMatch(jobId, row.id);
    if (match) results.push(match);
  }
  return results;
}

module.exports = {
  DEFAULT_WEIGHTS,
  computeMatchScore,
  getMatchingWeights,
  getCandidateMatchingData,
  getJobMatchingData,
  upsertJobMatch,
  recalculateMatchesForCandidate,
  recalculateMatchesForJob,
};

const fs = require('fs');
const pdfParse = require('pdf-parse');
const { SKILL_CATALOG, SKILL_ALIASES, normalizeSkill, getCanonicalSkillName, getSkillCategory, dedupeSkills } = require('../utils/skills');
const { inferDegreeLevel } = require('../utils/education');

const SECTION_HEADERS = {
  summary: /^(professional\s+summary|summary|objective|career\s+objective|profile|about\s+me)$/i,
  skills: /^(technical\s+skills|skills|core\s+competencies|key\s+skills|technologies|skills\s*&\s*technologies|tech\s+stack)$/i,
  experience: /^(work\s+experience|experience|employment\s+history|professional\s+experience|internships?|career\s+history)$/i,
  education: /^(education|academic\s+background|academics|qualifications?|educational\s+qualifications?)$/i,
  certifications: /^(certifications?|certificates?|licenses?\s*&\s*certifications?|courses?\s*&\s*certifications?)$/i,
  projects: /^(projects?|academic\s+projects?|personal\s+projects?|key\s+projects?)$/i,
  achievements: /^(achievements?|awards?|honors?|accomplishments?)$/i,
};

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitIntoSections(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const sections = { header: [] };
  let current = 'header';

  for (const line of lines) {
    const cleanedHeading = line.replace(/[:\-–—_]+$/g, '').trim();
    let matchedSection = null;
    if (cleanedHeading.length <= 45) {
      for (const [key, regex] of Object.entries(SECTION_HEADERS)) {
        if (regex.test(cleanedHeading)) {
          matchedSection = key;
          break;
        }
      }
    }

    if (matchedSection) {
      current = matchedSection;
      if (!sections[current]) sections[current] = [];
      continue;
    }

    if (!sections[current]) sections[current] = [];
    sections[current].push(line);
  }

  return { sections, lines };
}

function extractEmail(text) {
  const match = String(text || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  return match ? match[0].toLowerCase() : null;
}

function extractPhone(text) {
  const match = String(text || '').match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/);
  if (!match) return null;
  const digits = match[0].replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  return match[0].trim();
}

function extractName(headerLines, email) {
  for (const line of headerLines.slice(0, 5)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (/@|http|www\.|\d{5,}|linkedin|github|resume|curriculum/i.test(trimmed)) continue;
    if (/^(contact|email|phone|address|mobile)/i.test(trimmed)) continue;
    const words = trimmed.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && /^[A-Za-z][A-Za-z.\s'-]+$/.test(trimmed)) {
      return trimmed;
    }
  }
  if (email) {
    const prefix = email.split('@')[0];
    if (/^[a-zA-Z]+[._-][a-zA-Z]+$/.test(prefix)) {
      return prefix
        .split(/[._-]/)
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())
        .join(' ');
    }
  }
  return null;
}

function extractSkills(fullText, skillsLines = []) {
  const found = [];
  const searchTargets = [
    ...SKILL_CATALOG.map((item) => item.name),
    ...Object.keys(SKILL_ALIASES),
  ];

  const textLower = String(fullText || '').toLowerCase();

  for (const term of searchTargets) {
    const normalizedTerm = term.toLowerCase();
    const escaped = escapeRegExp(normalizedTerm);
    const pattern = /^[a-z0-9]/.test(normalizedTerm) && /[a-z0-9]$/.test(normalizedTerm)
      ? new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, 'i')
      : new RegExp(`(?:^|[\\s,;()•|/])${escaped}(?=$|[\\s,;()•|/])`, 'i');

    // Avoid matching single-letter aliases aggressively outside an explicit skills section.
    if (normalizedTerm.length === 1 && !['c', 'r'].includes(normalizedTerm)) continue;
    if (['c', 'r'].includes(normalizedTerm)) {
      const skillsBlock = skillsLines.join(' ');
      if (skillsBlock && new RegExp(`(?:^|[\\s,;()•|/])${escaped}(?=$|[\\s,;()•|/])`).test(skillsBlock)) {
        found.push(term);
      }
      continue;
    }

    if (['node', 'express', 'vue', 'pg', 'ai', 'ml', 'dl'].includes(normalizedTerm)) {
      const skillsBlock = skillsLines.join(' ').toLowerCase();
      if (skillsBlock && pattern.test(skillsBlock)) {
        found.push(term);
      }
      continue;
    }

    if (pattern.test(textLower)) {
      found.push(term);
    }
  }

  return dedupeSkills(found);
}

function extractEducation(educationLines = []) {
  if (educationLines.length === 0) return [];
  const entries = [];
  const degreePattern = /\b(ph\.?\s?d|doctorate|m\.?\s?tech|m\.?\s?e\.?\b|m\.?\s?sc|mca|mba|b\.?\s?tech|b\.?\s?e\.?\b|b\.?\s?sc|bca|bba|b\.?\s?com|diploma|high school|12th|hsc|10th|ssc|bachelor|master)\b/i;
  const yearPattern = /\b(19|20)\d{2}\b/g;

  let current = null;
  for (const line of educationLines) {
    const years = line.match(yearPattern);
    const hasDegree = degreePattern.test(line);

    if (hasDegree) {
      if (current) entries.push(current);
      current = {
        degree: line.replace(/\s+/g, ' ').trim(),
        institution: '',
        year: years ? years[years.length - 1] : '',
        degree_level: inferDegreeLevel(line),
      };
    } else if (current) {
      if (!current.institution && line.length > 3) {
        current.institution = line.trim();
      }
      if (!current.year && years) {
        current.year = years[years.length - 1];
      }
    } else if (years || /university|college|institute|school/i.test(line)) {
      entries.push({
        degree: '',
        institution: line.trim(),
        year: years ? years[years.length - 1] : '',
        degree_level: inferDegreeLevel(line),
      });
    }
  }
  if (current) entries.push(current);
  return entries.slice(0, 8);
}

function extractExperience(experienceLines = []) {
  if (experienceLines.length === 0) return [];
  const entries = [];
  const dateRangePattern = /((?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)?\s*(?:19|20)\d{2}\s*[-–—to]+\s*(?:present|current|now|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)?\s*(?:19|20)\d{2}))/i;
  const roleKeywordPattern = /\b(engineer|developer|intern|analyst|manager|lead|architect|designer|consultant|administrator|specialist|scientist|tester|qa|associate|executive)\b/i;

  let current = null;
  for (const line of experienceLines) {
    const dateMatch = line.match(dateRangePattern);
    const isBullet = /^[•\-*▪◦]/.test(line);

    const remainder = dateMatch ? line.replace(dateRangePattern, '').replace(/[|,–—-]+/g, ' ').trim() : line.trim();
    const isStandaloneDate = Boolean(dateMatch) && remainder.length < 3;

    if (isStandaloneDate && current && !current.duration) {
      current.duration = dateMatch[1].trim();
      continue;
    }

    if (!isBullet && (dateMatch || (roleKeywordPattern.test(line) && line.length < 110))) {
      if (current && (current.title || current.description)) {
        entries.push({
          ...current,
          description: current.description.trim(),
        });
      }
      current = {
        title: dateMatch ? remainder || line.trim() : line.trim(),
        company: '',
        duration: dateMatch ? dateMatch[1].trim() : '',
        description: '',
      };
    } else if (current) {
      if (!current.company && !isBullet && line.length < 90 && !current.description) {
        current.company = line.trim();
      } else {
        current.description += `${line.replace(/^[•\-*▪◦]\s*/, '')} `;
      }
    }
  }
  if (current && (current.title || current.description)) {
    entries.push({
      ...current,
      description: current.description.trim(),
    });
  }
  return entries.slice(0, 10);
}

function extractCertifications(certLines = []) {
  return certLines
    .map((line) => line.replace(/^[•\-*▪◦]\s*/, '').trim())
    .filter((line) => line.length >= 4 && line.length <= 160)
    .slice(0, 12);
}

function estimateExperienceYears(fullText, experienceEntries = []) {
  const explicitMatches = [...String(fullText || '').matchAll(/(\d+(?:\.\d+)?)\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:experience|exp)/gi)];
  if (explicitMatches.length > 0) {
    const values = explicitMatches.map((m) => parseFloat(m[1])).filter((n) => n >= 0 && n <= 45);
    if (values.length > 0) {
      return Math.round(Math.max(...values) * 10) / 10;
    }
  }

  let totalMonths = 0;
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const monthMap = {
    jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
    jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12,
  };

  for (const entry of experienceEntries) {
    const duration = entry.duration || '';
    const match = duration.match(/(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\s*)?((?:19|20)\d{2})\s*[-–—to]+\s*(present|current|now|(?:(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\s*)?((?:19|20)\d{2}))/i);
    if (!match) continue;

    const startMonth = match[1] ? monthMap[match[1].toLowerCase()] : 1;
    const startYear = parseInt(match[2], 10);
    let endMonth = currentMonth;
    let endYear = currentYear;

    if (!/present|current|now/i.test(match[3])) {
      endMonth = match[4] ? monthMap[match[4].toLowerCase()] : 12;
      endYear = parseInt(match[5], 10);
    }

    const diff = (endYear - startYear) * 12 + (endMonth - startMonth);
    if (diff > 0 && diff <= 540) {
      totalMonths += diff;
    }
  }

  return Math.round((totalMonths / 12) * 10) / 10;
}

function analyzeResumeData(parsed) {
  const skills = dedupeSkills(parsed.skills || []);
  const technicalSkills = skills.filter((s) => s.category !== 'soft');
  const softSkills = skills.filter((s) => s.category === 'soft');

  const skillBreakdown = {};
  for (const skill of skills) {
    skillBreakdown[skill.category] = (skillBreakdown[skill.category] || 0) + 1;
  }

  const educationDetected = Array.isArray(parsed.education) && parsed.education.length > 0;
  const experienceDetected = Array.isArray(parsed.experience) && parsed.experience.length > 0;
  const certificationsDetected = Array.isArray(parsed.certifications) && parsed.certifications.length > 0;
  const projectsDetected = Boolean(parsed.hasProjects);
  const summaryDetected = Boolean(parsed.hasSummary);
  const contactDetected = Boolean(parsed.email && parsed.phone);

  const wordCount = String(parsed.text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

  const missingSections = [];
  const suggestedImprovements = [];

  if (!parsed.name) missingSections.push('Full Name');
  if (!parsed.email) {
    missingSections.push('Email Address');
    suggestedImprovements.push('Add a professional email address in your resume header.');
  }
  if (!parsed.phone) {
    missingSections.push('Phone Number');
    suggestedImprovements.push('Include a reachable contact phone number.');
  }
  if (!summaryDetected) {
    missingSections.push('Professional Summary');
    suggestedImprovements.push('Add a concise 2-3 sentence summary highlighting your strengths and target role.');
  }
  if (technicalSkills.length < 5) {
    suggestedImprovements.push('List at least 5-8 relevant technical skills clearly under a dedicated Skills section.');
  }
  if (!educationDetected) {
    missingSections.push('Education');
    suggestedImprovements.push('Include your degree, institution name, and graduation year.');
  }
  if (!experienceDetected) {
    missingSections.push('Work Experience / Internships');
    suggestedImprovements.push('Add internships, freelance work, or academic experience with measurable outcomes.');
  }
  if (!certificationsDetected) {
    missingSections.push('Certifications');
    suggestedImprovements.push('Consider adding relevant certifications or completed technical courses.');
  }
  if (!projectsDetected) {
    missingSections.push('Projects');
    suggestedImprovements.push('Include 2-3 key projects describing the stack used and the problem solved.');
  }
  if (wordCount > 0 && wordCount < 150) {
    suggestedImprovements.push('Your resume text is brief; expand project descriptions and responsibilities with concrete metrics.');
  }

  // Technical skill coverage based on breadth across recognized technical categories (languages, frontend, backend, database, devops, data, testing)
  const coreCategories = new Set(['language', 'frontend', 'backend', 'database', 'devops', 'data', 'testing', 'fundamentals']);
  const coveredCategories = new Set(
    technicalSkills.map((s) => s.category).filter((c) => coreCategories.has(c))
  );
  const countComponent = Math.min(technicalSkills.length / 10, 1) * 65;
  const breadthComponent = Math.min(coveredCategories.size / 4, 1) * 35;
  const technicalSkillCoverage = Math.round(Math.min(100, countComponent + breadthComponent));

  // Profile completeness weighted out of 100
  let completeness = 0;
  if (parsed.name) completeness += 10;
  if (parsed.email) completeness += 10;
  if (parsed.phone) completeness += 5;
  if (summaryDetected) completeness += 10;
  if (technicalSkills.length > 0) completeness += 20;
  if (educationDetected) completeness += 15;
  if (experienceDetected) completeness += 15;
  if (certificationsDetected) completeness += 5;
  if (projectsDetected) completeness += 10;
  const profileCompleteness = Math.min(100, Math.round(completeness));

  const contactScore = contactDetected ? 10 : parsed.email || parsed.phone ? 5 : 0;
  const lengthScore = wordCount >= 220 ? 15 : wordCount >= 120 ? 10 : wordCount > 0 ? 5 : 0;
  const qualityScore = Math.round(
    Math.min(
      100,
      technicalSkillCoverage * 0.4 +
        profileCompleteness * 0.35 +
        contactScore +
        lengthScore
    )
  );

  return {
    total_skills_identified: skills.length,
    technical_skills_count: technicalSkills.length,
    soft_skills_count: softSkills.length,
    education_detected: educationDetected,
    experience_detected: experienceDetected,
    certifications_detected: certificationsDetected,
    estimated_experience_years: parsed.estimatedExperienceYears || 0,
    technical_skill_coverage: technicalSkillCoverage,
    profile_completeness: profileCompleteness,
    quality_score: qualityScore,
    word_count: wordCount,
    missing_sections: missingSections,
    suggested_improvements: suggestedImprovements,
    skill_breakdown: skillBreakdown,
  };
}

function parseResumeText(text) {
  const { sections } = splitIntoSections(text);
  const email = extractEmail(text);
  const phone = extractPhone(text);
  const name = extractName(sections.header || [], email);
  const skills = extractSkills(text, sections.skills || []);
  const education = extractEducation(sections.education || []);
  const experience = extractExperience(sections.experience || []);
  const certifications = extractCertifications(sections.certifications || []);
  const estimatedExperienceYears = estimateExperienceYears(text, experience);

  const parsed = {
    text: String(text || '').trim(),
    name,
    email,
    phone,
    skills,
    education,
    experience,
    certifications,
    estimatedExperienceYears,
    hasSummary: Boolean(sections.summary && sections.summary.length > 0),
    hasProjects: Boolean(sections.projects && sections.projects.length > 0),
  };

  const analysis = analyzeResumeData(parsed);
  return { parsed, analysis };
}

async function parseResumePdf(filePath) {
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  const { parsed, analysis } = parseResumeText(data.text || '');
  return {
    pageCount: data.numpages || 1,
    parsed,
    analysis,
  };
}

module.exports = {
  parseResumePdf,
  parseResumeText,
  analyzeResumeData,
  extractSkills,
  extractEmail,
  extractPhone,
};

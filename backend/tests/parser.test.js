const test = require('node:test');
const assert = require('node:assert/strict');
const { parseResumeText } = require('../src/services/resumeParserService');

test('extracts contact info, skills, education, experience, and certifications accurately', () => {
  const sampleText = `
Rohan Mishra
rohan.mishra@example.com | +91 9876543210 | Lucknow, India

SUMMARY
Computer Science graduate skilled in building scalable full-stack web applications.

TECHNICAL SKILLS
JavaScript, React.js, NodeJS, Express.js, PostgreSQL, HTML5, CSS3, Tailwind CSS, Git, Docker

WORK EXPERIENCE
Software Engineering Intern
WebCraft Labs
Jan 2024 - Jun 2025
- Built REST APIs with Express.js and PostgreSQL.
- Developed responsive dashboards using React and Tailwind CSS.

EDUCATION
B.Tech in Computer Science & Engineering
SRIMT Lucknow
2025

PROJECTS
Smart Resume Analyzer and Job Matching Platform

CERTIFICATIONS
- AWS Cloud Practitioner
- Meta Front-End Developer Certificate
`;

  const { parsed, analysis } = parseResumeText(sampleText);

  assert.equal(parsed.name, 'Rohan Mishra');
  assert.equal(parsed.email, 'rohan.mishra@example.com');
  assert.ok(parsed.phone && parsed.phone.includes('9876543210'));

  const skillNames = parsed.skills.map((s) => s.normalized_name);
  assert.ok(skillNames.includes('javascript'));
  assert.ok(skillNames.includes('react'));
  assert.ok(skillNames.includes('node.js'));
  assert.ok(skillNames.includes('postgresql'));
  assert.ok(skillNames.includes('docker'));

  assert.equal(parsed.education.length, 1);
  assert.equal(parsed.experience.length, 1);
  assert.equal(parsed.certifications.length, 2);
  assert.ok(parsed.estimatedExperienceYears >= 1);

  assert.equal(analysis.education_detected, true);
  assert.equal(analysis.experience_detected, true);
  assert.equal(analysis.certifications_detected, true);
  assert.ok(analysis.quality_score >= 70);
  assert.equal(analysis.missing_sections.length, 0);
});

test('never fabricates information missing from resume text', () => {
  const sparseText = `
Minimal Notes
Skills: Python, SQL
`;
  const { parsed, analysis } = parseResumeText(sparseText);

  assert.equal(parsed.email, null);
  assert.equal(parsed.phone, null);
  assert.equal(parsed.education.length, 0);
  assert.equal(parsed.experience.length, 0);
  assert.equal(parsed.certifications.length, 0);
  assert.ok(analysis.missing_sections.includes('Email Address'));
  assert.ok(analysis.missing_sections.includes('Education'));
  assert.ok(analysis.missing_sections.includes('Work Experience / Internships'));
  assert.ok(analysis.suggested_improvements.length >= 3);
});

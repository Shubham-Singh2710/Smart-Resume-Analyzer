const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeSkill, dedupeSkills } = require('../src/utils/skills');
const { computeMatchScore } = require('../src/services/matchingService');

test('normalizes equivalent technical skill aliases', () => {
  assert.equal(normalizeSkill('JavaScript'), 'javascript');
  assert.equal(normalizeSkill('JS'), 'javascript');
  assert.equal(normalizeSkill('React.js'), 'react');
  assert.equal(normalizeSkill('ReactJS'), 'react');
  assert.equal(normalizeSkill('NodeJS'), 'node.js');
  assert.equal(normalizeSkill('postgres'), 'postgresql');
  assert.equal(normalizeSkill('TailwindCSS'), 'tailwind css');
});

test('deduplicates skills across case and alias differences', () => {
  const deduped = dedupeSkills(['JavaScript', 'js', 'REACT.JS', 'React', 'Postgres', 'PostgreSQL']);
  assert.equal(deduped.length, 3);
  assert.deepEqual(
    deduped.map((s) => s.normalized_name),
    ['javascript', 'react', 'postgresql']
  );
});

test('computes perfect 100 weighted match score when all criteria are satisfied', () => {
  const score = computeMatchScore({
    candidate: {
      skills: ['js', 'ReactJS', 'Node.js', 'postgres', 'Docker', 'TypeScript'],
      degree_level: 'bachelors',
      years_of_experience: 2,
    },
    job: {
      required_skills: ['JavaScript', 'React', 'Node.js', 'PostgreSQL'],
      preferred_skills: ['Docker', 'TypeScript'],
      required_degree_level: 'bachelors',
      required_qualification: 'B.Tech in CS',
      min_experience: 1,
      max_experience: 3,
    },
  });

  assert.equal(score.required_skill_score, 60);
  assert.equal(score.preferred_skill_score, 15);
  assert.equal(score.education_score, 15);
  assert.equal(score.experience_score, 10);
  assert.equal(score.overall_score, 100);
  assert.equal(score.missing_required_skills.length, 0);
  assert.equal(score.education_compatibility, 'meets');
  assert.equal(score.experience_compatibility, 'meets');
});

test('calculates partial weighted score and reports missing and recommended skills accurately', () => {
  const score = computeMatchScore({
    candidate: {
      skills: ['JavaScript', 'React'],
      degree_level: 'diploma',
      years_of_experience: 0.5,
    },
    job: {
      required_skills: ['JavaScript', 'React', 'Node.js', 'PostgreSQL'],
      preferred_skills: ['Docker', 'Redis'],
      required_degree_level: 'bachelors',
      required_qualification: 'B.Tech in CS',
      min_experience: 2,
      max_experience: 4,
    },
  });

  // 2 of 4 required = 30 / 60
  assert.equal(score.required_skill_score, 30);
  // 0 of 2 preferred = 0 / 15
  assert.equal(score.preferred_skill_score, 0);
  // diploma is one rank below bachelors => 15 * 0.55 = 8.25
  assert.equal(score.education_score, 8.25);
  assert.equal(score.education_compatibility, 'partial');
  assert.deepEqual(score.matched_required_skills, ['JavaScript', 'React']);
  assert.deepEqual(score.missing_required_skills, ['Node.js', 'PostgreSQL']);
  assert.deepEqual(score.recommended_skills, ['Node.js', 'PostgreSQL', 'Docker', 'Redis']);
  assert.ok(score.overall_score > 38 && score.overall_score < 45);
});

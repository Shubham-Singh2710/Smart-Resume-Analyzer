const DEGREE_RANKS = {
  high_school: 1,
  diploma: 2,
  associates: 2,
  bachelors: 3,
  masters: 4,
  phd: 5,
};

const DEGREE_LABELS = {
  high_school: 'High School / 12th',
  diploma: 'Diploma',
  associates: 'Associate Degree',
  bachelors: "Bachelor's Degree (B.Tech / B.E. / B.Sc. / BCA)",
  masters: "Master's Degree (M.Tech / MCA / M.Sc. / MBA)",
  phd: 'Doctorate (Ph.D.)',
};

function inferDegreeLevel(text) {
  const s = String(text || '').toLowerCase();
  if (!s.trim()) return null;
  if (/\b(ph\.?\s?d|doctorate|doctoral)\b/.test(s)) return 'phd';
  if (/\b(m\.?\s?tech|m\.?\s?e\.?\b|m\.?\s?sc|mca|mba|m\.?\s?s\.?\b|master'?s|post\s?graduate)\b/.test(s)) {
    return 'masters';
  }
  if (/\b(b\.?\s?tech|b\.?\s?e\.?\b|b\.?\s?sc|bca|bba|b\.?\s?com|b\.?\s?s\.?\b|bachelor'?s|undergraduate)\b/.test(s)) {
    return 'bachelors';
  }
  if (/\b(associate'?s?)\b/.test(s)) return 'associates';
  if (/\b(diploma|polytechnic)\b/.test(s)) return 'diploma';
  if (/\b(high school|12th|hsc|intermediate|senior secondary|10th|ssc)\b/.test(s)) return 'high_school';
  return null;
}

function getDegreeRank(level) {
  if (!level) return 0;
  const normalized = String(level).toLowerCase();
  if (DEGREE_RANKS[normalized]) return DEGREE_RANKS[normalized];
  const inferred = inferDegreeLevel(normalized);
  return inferred ? DEGREE_RANKS[inferred] : 0;
}

function getDegreeLabel(level) {
  return DEGREE_LABELS[level] || level || 'Not specified';
}

module.exports = {
  DEGREE_RANKS,
  DEGREE_LABELS,
  inferDegreeLevel,
  getDegreeRank,
  getDegreeLabel,
};

const SKILL_ALIASES = {
  js: 'javascript',
  'javascript (es6+)': 'javascript',
  'es6': 'javascript',
  'vanilla javascript': 'javascript',
  ts: 'typescript',
  reactjs: 'react',
  'react.js': 'react',
  'react js': 'react',
  nextjs: 'next.js',
  'next js': 'next.js',
  vuejs: 'vue.js',
  'vue js': 'vue.js',
  vue: 'vue.js',
  angularjs: 'angular',
  'angular.js': 'angular',
  nodejs: 'node.js',
  'node js': 'node.js',
  node: 'node.js',
  expressjs: 'express.js',
  'express js': 'express.js',
  express: 'express.js',
  nestjs: 'nest.js',
  'nest js': 'nest.js',
  postgres: 'postgresql',
  psql: 'postgresql',
  'pg': 'postgresql',
  mongo: 'mongodb',
  mongoose: 'mongodb',
  mysql: 'mysql',
  mssql: 'sql server',
  'ms sql': 'sql server',
  'tailwind': 'tailwind css',
  tailwindcss: 'tailwind css',
  html5: 'html',
  css3: 'css',
  sass: 'scss',
  py: 'python',
  python3: 'python',
  sklearn: 'scikit-learn',
  'scikit learn': 'scikit-learn',
  tf: 'tensorflow',
  k8s: 'kubernetes',
  gcp: 'google cloud platform',
  'google cloud': 'google cloud platform',
  'amazon web services': 'aws',
  'microsoft azure': 'azure',
  github: 'git',
  gitlab: 'git',
  'rest apis': 'rest api',
  restful: 'rest api',
  'restful api': 'rest api',
  'restful apis': 'rest api',
  socketio: 'socket.io',
  'socket io': 'socket.io',
  websocket: 'websockets',
  'c plus plus': 'c++',
  cpp: 'c++',
  csharp: 'c#',
  'c sharp': 'c#',
  dotnet: '.net',
  '.net core': '.net',
  'powerbi': 'power bi',
  'ms excel': 'excel',
  'microsoft excel': 'excel',
  'data analytics': 'data analysis',
  ml: 'machine learning',
  ai: 'artificial intelligence',
  dl: 'deep learning',
  nlp: 'natural language processing',
  'ci/cd': 'ci/cd',
  cicd: 'ci/cd',
  'react native': 'react native',
  'ui ux': 'ui/ux',
  'ux/ui': 'ui/ux',
  'spring': 'spring boot',
  'springboot': 'spring boot',
  'dsa': 'data structures & algorithms',
  'data structures': 'data structures & algorithms',
  'oop': 'object-oriented programming',
  'oops': 'object-oriented programming',
};

const SKILL_CATALOG = [
  { name: 'JavaScript', category: 'language' },
  { name: 'TypeScript', category: 'language' },
  { name: 'Python', category: 'language' },
  { name: 'Java', category: 'language' },
  { name: 'C', category: 'language' },
  { name: 'C++', category: 'language' },
  { name: 'C#', category: 'language' },
  { name: 'Go', category: 'language' },
  { name: 'Rust', category: 'language' },
  { name: 'PHP', category: 'language' },
  { name: 'Ruby', category: 'language' },
  { name: 'Kotlin', category: 'language' },
  { name: 'Swift', category: 'language' },
  { name: 'SQL', category: 'language' },
  { name: 'R', category: 'language' },
  { name: 'Bash', category: 'language' },

  { name: 'HTML', category: 'frontend' },
  { name: 'CSS', category: 'frontend' },
  { name: 'SCSS', category: 'frontend' },
  { name: 'Tailwind CSS', category: 'frontend' },
  { name: 'Bootstrap', category: 'frontend' },
  { name: 'React', category: 'frontend' },
  { name: 'Next.js', category: 'frontend' },
  { name: 'Vue.js', category: 'frontend' },
  { name: 'Angular', category: 'frontend' },
  { name: 'Redux', category: 'frontend' },
  { name: 'Vite', category: 'frontend' },
  { name: 'Webpack', category: 'frontend' },
  { name: 'Flutter', category: 'frontend' },
  { name: 'React Native', category: 'frontend' },
  { name: 'Figma', category: 'frontend' },
  { name: 'UI/UX', category: 'frontend' },

  { name: 'Node.js', category: 'backend' },
  { name: 'Express.js', category: 'backend' },
  { name: 'Nest.js', category: 'backend' },
  { name: 'Django', category: 'backend' },
  { name: 'Flask', category: 'backend' },
  { name: 'FastAPI', category: 'backend' },
  { name: 'Spring Boot', category: 'backend' },
  { name: '.NET', category: 'backend' },
  { name: 'Laravel', category: 'backend' },
  { name: 'GraphQL', category: 'backend' },
  { name: 'REST API', category: 'backend' },
  { name: 'Socket.IO', category: 'backend' },
  { name: 'WebSockets', category: 'backend' },
  { name: 'Microservices', category: 'backend' },
  { name: 'JWT', category: 'backend' },
  { name: 'OAuth', category: 'backend' },

  { name: 'PostgreSQL', category: 'database' },
  { name: 'MySQL', category: 'database' },
  { name: 'MongoDB', category: 'database' },
  { name: 'Redis', category: 'database' },
  { name: 'SQLite', category: 'database' },
  { name: 'Oracle', category: 'database' },
  { name: 'SQL Server', category: 'database' },
  { name: 'Firebase', category: 'database' },
  { name: 'Supabase', category: 'database' },
  { name: 'Elasticsearch', category: 'database' },
  { name: 'Prisma', category: 'database' },

  { name: 'Git', category: 'devops' },
  { name: 'Docker', category: 'devops' },
  { name: 'Kubernetes', category: 'devops' },
  { name: 'AWS', category: 'devops' },
  { name: 'Azure', category: 'devops' },
  { name: 'Google Cloud Platform', category: 'devops' },
  { name: 'Linux', category: 'devops' },
  { name: 'Nginx', category: 'devops' },
  { name: 'CI/CD', category: 'devops' },
  { name: 'Jenkins', category: 'devops' },
  { name: 'GitHub Actions', category: 'devops' },
  { name: 'Terraform', category: 'devops' },
  { name: 'Postman', category: 'devops' },
  { name: 'Vercel', category: 'devops' },
  { name: 'Render', category: 'devops' },

  { name: 'Machine Learning', category: 'data' },
  { name: 'Deep Learning', category: 'data' },
  { name: 'Artificial Intelligence', category: 'data' },
  { name: 'Natural Language Processing', category: 'data' },
  { name: 'Data Analysis', category: 'data' },
  { name: 'Pandas', category: 'data' },
  { name: 'NumPy', category: 'data' },
  { name: 'Scikit-learn', category: 'data' },
  { name: 'TensorFlow', category: 'data' },
  { name: 'PyTorch', category: 'data' },
  { name: 'Power BI', category: 'data' },
  { name: 'Tableau', category: 'data' },
  { name: 'Excel', category: 'data' },
  { name: 'Statistics', category: 'data' },

  { name: 'Jest', category: 'testing' },
  { name: 'Cypress', category: 'testing' },
  { name: 'Playwright', category: 'testing' },
  { name: 'Selenium', category: 'testing' },
  { name: 'JUnit', category: 'testing' },
  { name: 'PyTest', category: 'testing' },
  { name: 'Unit Testing', category: 'testing' },

  { name: 'Data Structures & Algorithms', category: 'fundamentals' },
  { name: 'Object-Oriented Programming', category: 'fundamentals' },
  { name: 'System Design', category: 'fundamentals' },
  { name: 'Agile', category: 'fundamentals' },
  { name: 'Scrum', category: 'fundamentals' },
  { name: 'Cybersecurity', category: 'fundamentals' },

  { name: 'Communication', category: 'soft' },
  { name: 'Leadership', category: 'soft' },
  { name: 'Problem Solving', category: 'soft' },
  { name: 'Teamwork', category: 'soft' },
  { name: 'Time Management', category: 'soft' },
  { name: 'Critical Thinking', category: 'soft' },
  { name: 'Project Management', category: 'soft' },
  { name: 'Adaptability', category: 'soft' },
];

const DISPLAY_NAME_BY_NORMALIZED = new Map();
const CATEGORY_BY_NORMALIZED = new Map();

for (const item of SKILL_CATALOG) {
  const key = rawNormalize(item.name);
  DISPLAY_NAME_BY_NORMALIZED.set(key, item.name);
  CATEGORY_BY_NORMALIZED.set(key, item.category);
}

function rawNormalize(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeSkill(value) {
  const cleaned = rawNormalize(value).replace(/[,;()]+$/g, '').replace(/^[,;(]+/g, '');
  if (!cleaned) return '';
  if (SKILL_ALIASES[cleaned]) return SKILL_ALIASES[cleaned];
  const compact = cleaned.replace(/[._\-\s]+/g, '');
  for (const [alias, target] of Object.entries(SKILL_ALIASES)) {
    if (alias.replace(/[._\-\s]+/g, '') === compact) {
      return target;
    }
  }
  return cleaned;
}

function getCanonicalSkillName(value) {
  const normalized = normalizeSkill(value);
  if (!normalized) return '';
  if (DISPLAY_NAME_BY_NORMALIZED.has(normalized)) {
    return DISPLAY_NAME_BY_NORMALIZED.get(normalized);
  }
  return String(value).trim().replace(/\s+/g, ' ');
}

function getSkillCategory(value) {
  const normalized = normalizeSkill(value);
  return CATEGORY_BY_NORMALIZED.get(normalized) || 'technical';
}

function isSoftSkill(value) {
  return getSkillCategory(value) === 'soft';
}

function dedupeSkills(list = []) {
  const seen = new Map();
  for (const raw of list) {
    const label = typeof raw === 'string' ? raw : raw?.name;
    const normalized = normalizeSkill(label);
    if (!normalized || seen.has(normalized)) continue;
    seen.set(normalized, {
      name: getCanonicalSkillName(label),
      normalized_name: normalized,
      category: getSkillCategory(normalized),
    });
  }
  return Array.from(seen.values());
}

module.exports = {
  SKILL_ALIASES,
  SKILL_CATALOG,
  normalizeSkill,
  getCanonicalSkillName,
  getSkillCategory,
  isSoftSkill,
  dedupeSkills,
};

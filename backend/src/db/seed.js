const bcrypt = require('bcryptjs');
const { pool, withTransaction } = require('../config/db');
const { SKILL_CATALOG, normalizeSkill } = require('../utils/skills');

async function seed() {
  const adminName = process.env.ADMIN_SEED_NAME || 'Shubham Singh';
  const adminEmail = (process.env.ADMIN_SEED_EMAIL || 'admin@srimt.edu.in').toLowerCase();
  const adminPassword = process.env.ADMIN_SEED_PASSWORD || 'ChangeMe@Admin2026';

  await withTransaction(async (client) => {
    const adminHash = await bcrypt.hash(adminPassword, 10);
    await client.query(
      `INSERT INTO users (full_name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'admin', TRUE)
       ON CONFLICT (email) DO NOTHING`,
      [adminName, adminEmail, adminHash]
    );

    const categories = [
      ['Software Engineering', 'software-engineering', 'Full-stack, backend, frontend, and systems engineering roles'],
      ['Data Science & Analytics', 'data-science-analytics', 'Data analysis, machine learning, AI, and BI roles'],
      ['Cloud & DevOps', 'cloud-devops', 'Cloud architecture, SRE, CI/CD, and infrastructure roles'],
      ['Product & Design', 'product-design', 'Product management, UI/UX design, and research roles'],
      ['Cybersecurity', 'cybersecurity', 'Security engineering, SOC, penetration testing, and compliance'],
      ['Quality Assurance', 'quality-assurance', 'Manual testing, automation QA, and performance engineering'],
      ['Mobile Development', 'mobile-development', 'Android, iOS, React Native, and Flutter development'],
    ];

    const catValues = [];
    const catPlaceholders = categories.map(([name, slug, description], idx) => {
      catValues.push(name, slug, description);
      const b = idx * 3;
      return `($${b + 1}, $${b + 2}, $${b + 3})`;
    });
    await client.query(
      `INSERT INTO job_categories (name, slug, description)
       VALUES ${catPlaceholders.join(', ')}
       ON CONFLICT (slug) DO NOTHING`,
      catValues
    );

    const skillValues = [];
    const skillPlaceholders = SKILL_CATALOG.map((entry, idx) => {
      skillValues.push(entry.name, normalizeSkill(entry.name), entry.category);
      const b = idx * 3;
      return `($${b + 1}, $${b + 2}, $${b + 3})`;
    });
    await client.query(
      `INSERT INTO skills (name, normalized_name, category)
       VALUES ${skillPlaceholders.join(', ')}
       ON CONFLICT (normalized_name) DO NOTHING`,
      skillValues
    );

    const recruiterPassword = await bcrypt.hash('Recruiter@123', 10);
    const recruiterRes = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'recruiter', TRUE)
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id`,
      ['Ananya Verma', 'recruiter@techcorp.example.com', recruiterPassword]
    );
    const recruiterUserId = recruiterRes.rows[0].id;

    const recProfileRes = await client.query(
      `INSERT INTO recruiter_profiles (user_id, company_name, company_website, company_size, industry, designation, phone, location, company_description)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (user_id) DO UPDATE SET company_name = EXCLUDED.company_name
       RETURNING id`,
      [
        recruiterUserId,
        'Northstar Cloud Technologies',
        'https://northstarcloud.example.com',
        '201-500',
        'Information Technology',
        'Senior Talent Acquisition Lead',
        '+91 9876543210',
        'Bengaluru, India',
        'Building enterprise SaaS workflows, developer infrastructure, and analytics products.',
      ]
    );
    const recruiterId = recProfileRes.rows[0].id;

    const catRes = await client.query('SELECT id, slug FROM job_categories');
    const catMap = Object.fromEntries(catRes.rows.map((r) => [r.slug, r.id]));

    const seedJobs = [
      {
        title: 'Full Stack Developer (React & Node.js)',
        company_name: 'Northstar Cloud Technologies',
        category_id: catMap['software-engineering'],
        description:
          'Design, build, and maintain scalable web applications using React, Node.js, Express, and PostgreSQL. Collaborate with product designers and backend engineers to ship reliable REST APIs and real-time experiences.',
        required_qualification: 'B.Tech / B.E. in Computer Science or related field',
        required_degree_level: 'bachelors',
        min_experience: 1,
        max_experience: 4,
        location: 'Bengaluru, India (Hybrid)',
        employment_type: 'full-time',
        salary_min: 700000,
        salary_max: 1400000,
        status: 'published',
        required_skills: ['JavaScript', 'React', 'Node.js', 'Express.js', 'PostgreSQL', 'REST API'],
        preferred_skills: ['TypeScript', 'Docker', 'Tailwind CSS', 'Socket.IO', 'Git'],
      },
      {
        title: 'Backend Software Engineer',
        company_name: 'Northstar Cloud Technologies',
        category_id: catMap['software-engineering'],
        description:
          'Own core API services, database schema optimization, authentication flows, and asynchronous job queues. Strong SQL fundamentals and Node.js or Python backend experience required.',
        required_qualification: 'B.Tech / MCA in Computer Science',
        required_degree_level: 'bachelors',
        min_experience: 2,
        max_experience: 5,
        location: 'Noida, India',
        employment_type: 'full-time',
        salary_min: 900000,
        salary_max: 1600000,
        status: 'published',
        required_skills: ['Node.js', 'PostgreSQL', 'SQL', 'REST API', 'Git', 'Docker'],
        preferred_skills: ['Redis', 'AWS', 'Kubernetes', 'TypeScript', 'GraphQL'],
      },
      {
        title: 'Data Analyst Intern',
        company_name: 'Northstar Cloud Technologies',
        category_id: catMap['data-science-analytics'],
        description:
          'Support the analytics team with SQL querying, Python data cleaning, dashboard reporting, and statistical analysis for customer adoption and hiring funnel metrics.',
        required_qualification: 'Pursuing B.Tech / B.Sc. / MCA in CS, Statistics, or IT',
        required_degree_level: 'bachelors',
        min_experience: 0,
        max_experience: 1,
        location: 'Remote',
        employment_type: 'internship',
        salary_min: 180000,
        salary_max: 300000,
        status: 'published',
        required_skills: ['Python', 'SQL', 'Excel', 'Data Analysis'],
        preferred_skills: ['Pandas', 'Power BI', 'Tableau', 'PostgreSQL'],
      },
      {
        title: 'Frontend Engineer (React)',
        company_name: 'Northstar Cloud Technologies',
        category_id: catMap['product-design'],
        description:
          'Build accessible, fast, responsive dashboards and enterprise workflows using React, Vite, and Tailwind CSS. Experience consuming REST APIs and charting libraries is a strong plus.',
        required_qualification: 'Bachelor degree in CS or equivalent experience',
        required_degree_level: 'bachelors',
        min_experience: 1,
        max_experience: 3,
        location: 'Lucknow, India (Hybrid)',
        employment_type: 'full-time',
        salary_min: 550000,
        salary_max: 1100000,
        status: 'published',
        required_skills: ['React', 'JavaScript', 'HTML', 'CSS', 'Tailwind CSS'],
        preferred_skills: ['TypeScript', 'Vite', 'Redux', 'Figma', 'Jest'],
      },
    ];

    for (const job of seedJobs) {
      const existing = await client.query(
        'SELECT id FROM jobs WHERE title = $1 AND recruiter_id = $2',
        [job.title, recruiterId]
      );
      if (existing.rows.length > 0) continue;

      const jobRes = await client.query(
        `INSERT INTO jobs (
          recruiter_id, posted_by_user_id, category_id, title, company_name, description,
          required_qualification, required_degree_level, min_experience, max_experience,
          location, employment_type, salary_min, salary_max, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
        RETURNING id`,
        [
          recruiterId,
          recruiterUserId,
          job.category_id,
          job.title,
          job.company_name,
          job.description,
          job.required_qualification,
          job.required_degree_level,
          job.min_experience,
          job.max_experience,
          job.location,
          job.employment_type,
          job.salary_min,
          job.salary_max,
          job.status,
        ]
      );
      const jobId = jobRes.rows[0].id;

      for (const skillName of job.required_skills) {
        const norm = normalizeSkill(skillName);
        const sRes = await client.query(
          `INSERT INTO skills (name, normalized_name, category)
           VALUES ($1, $2, 'technical')
           ON CONFLICT (normalized_name) DO UPDATE SET name = skills.name
           RETURNING id`,
          [skillName, norm]
        );
        await client.query(
          `INSERT INTO job_required_skills (job_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [jobId, sRes.rows[0].id]
        );
      }

      for (const skillName of job.preferred_skills) {
        const norm = normalizeSkill(skillName);
        const sRes = await client.query(
          `INSERT INTO skills (name, normalized_name, category)
           VALUES ($1, $2, 'technical')
           ON CONFLICT (normalized_name) DO UPDATE SET name = skills.name
           RETURNING id`,
          [skillName, norm]
        );
        await client.query(
          `INSERT INTO job_preferred_skills (job_id, skill_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
          [jobId, sRes.rows[0].id]
        );
      }
    }

    const candidatePassword = await bcrypt.hash('Candidate@123', 10);
    const candRes = await client.query(
      `INSERT INTO users (full_name, email, password_hash, role, is_active)
       VALUES ($1, $2, $3, 'candidate', TRUE)
       ON CONFLICT (email) DO UPDATE SET full_name = EXCLUDED.full_name
       RETURNING id`,
      ['Rohan Mishra', 'candidate@srimt.example.com', candidatePassword]
    );
    const candUserId = candRes.rows[0].id;

    const candProfileRes = await client.query(
      `INSERT INTO candidate_profiles (
        user_id, phone, location, headline, summary, highest_education, degree_level,
        institution, graduation_year, years_of_experience, education, work_experience,
        certifications, profile_completeness
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12::jsonb,$13::jsonb,$14)
      ON CONFLICT (user_id) DO UPDATE SET headline = EXCLUDED.headline
      RETURNING id`,
      [
        candUserId,
        '+91 9123456780',
        'Lucknow, India',
        'Full Stack Developer | React, Node.js, PostgreSQL',
        'Computer Science graduate with hands-on project experience building RESTful web applications with React, Express.js, and PostgreSQL.',
        'B.Tech in Computer Science & Engineering',
        'bachelors',
        'SRIMT Lucknow',
        2025,
        1.5,
        JSON.stringify([
          {
            degree: 'B.Tech in Computer Science & Engineering',
            institution: 'SRIMT Lucknow',
            year: '2025',
          },
        ]),
        JSON.stringify([
          {
            title: 'Software Engineering Intern',
            company: 'WebCraft Labs',
            duration: 'Jan 2024 - Jun 2025',
            description: 'Built React dashboards and Node.js REST APIs backed by PostgreSQL.',
          },
        ]),
        JSON.stringify(['AWS Cloud Practitioner', 'Meta Front-End Developer']),
        92,
      ]
    );
    const candProfileId = candProfileRes.rows[0].id;

    for (const skillName of ['JavaScript', 'React', 'Node.js', 'Express.js', 'PostgreSQL', 'SQL', 'HTML', 'CSS', 'Tailwind CSS', 'Git', 'Docker', 'REST API']) {
      const norm = normalizeSkill(skillName);
      const sRes = await client.query(
        `INSERT INTO skills (name, normalized_name, category)
         VALUES ($1, $2, 'technical')
         ON CONFLICT (normalized_name) DO UPDATE SET name = skills.name
         RETURNING id`,
        [skillName, norm]
      );
      await client.query(
        `INSERT INTO candidate_skills (candidate_id, skill_id, source)
         VALUES ($1, $2, 'manual')
         ON CONFLICT (candidate_id, skill_id) DO NOTHING`,
        [candProfileId, sRes.rows[0].id]
      );
    }
  });

  console.log('Seed completed successfully.');
  console.log(`Admin login:     ${adminEmail} / ${adminPassword}`);
  console.log('Recruiter login: recruiter@techcorp.example.com / Recruiter@123');
  console.log('Candidate login: candidate@srimt.example.com / Candidate@123');
}

if (require.main === module) {
  seed()
    .then(() => pool.end())
    .catch((err) => {
      console.error('Seed failed:', err);
      pool.end().finally(() => process.exit(1));
    });
}

module.exports = { seed };

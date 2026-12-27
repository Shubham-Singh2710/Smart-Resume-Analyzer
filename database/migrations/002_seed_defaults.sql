-- Migration 002: Seed default job categories, platform settings, and baseline skill taxonomy

INSERT INTO job_categories (name, slug, description) VALUES
  ('Software Engineering', 'software-engineering', 'Full-stack, backend, frontend, and systems engineering roles'),
  ('Data Science & Analytics', 'data-science-analytics', 'Data analysis, machine learning, AI, and BI roles'),
  ('Cloud & DevOps', 'cloud-devops', 'Cloud architecture, SRE, CI/CD, and infrastructure roles'),
  ('Product & Design', 'product-design', 'Product management, UI/UX design, and research roles'),
  ('Cybersecurity', 'cybersecurity', 'Security engineering, SOC, penetration testing, and compliance'),
  ('Quality Assurance', 'quality-assurance', 'Manual testing, automation QA, and performance engineering'),
  ('Mobile Development', 'mobile-development', 'Android, iOS, React Native, and Flutter development')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO platform_settings (setting_key, setting_value, description) VALUES
  ('platform_name', '"SkillMatch Pro"'::jsonb, 'Display name of the platform'),
  ('max_resume_size_mb', '5'::jsonb, 'Maximum allowed PDF resume size in MB'),
  ('matching_weights', '{"required_skills": 60, "preferred_skills": 15, "education": 15, "experience": 10}'::jsonb, 'Weighted scoring percentages for resume-to-job matching'),
  ('allow_candidate_registration', 'true'::jsonb, 'Enable or disable public candidate sign-ups'),
  ('allow_recruiter_registration', 'true'::jsonb, 'Enable or disable public recruiter sign-ups'),
  ('auto_notify_match_threshold', '65'::jsonb, 'Minimum match score to notify candidates about newly published jobs')
ON CONFLICT (setting_key) DO NOTHING;

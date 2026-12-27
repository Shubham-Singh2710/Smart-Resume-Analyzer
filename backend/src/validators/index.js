const { body, query, param } = require('express-validator');

const registerValidator = [
  body('full_name')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Full name must be between 2 and 120 characters.'),
  body('email')
    .trim()
    .isEmail()
    .withMessage('Please provide a valid email address.')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be at least 8 characters long.')
    .matches(/^(?=.*[A-Za-z])(?=.*\d)/)
    .withMessage('Password must contain at least one letter and one number.'),
  body('role')
    .optional()
    .isIn(['candidate', 'recruiter'])
    .withMessage('Public registration is only allowed for candidate or recruiter accounts.'),
  body('company_name')
    .if(body('role').equals('recruiter'))
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage('Company name cannot exceed 200 characters.'),
];

const loginValidator = [
  body('email').trim().isEmail().withMessage('Please provide a valid email address.').normalizeEmail(),
  body('password').notEmpty().withMessage('Password is required.'),
];

const candidateProfileValidator = [
  body('full_name').optional().trim().isLength({ min: 2, max: 120 }),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 40 }),
  body('location').optional({ values: 'falsy' }).trim().isLength({ max: 150 }),
  body('headline').optional({ values: 'falsy' }).trim().isLength({ max: 200 }),
  body('summary').optional({ values: 'falsy' }).trim().isLength({ max: 3000 }),
  body('highest_education').optional({ values: 'falsy' }).trim().isLength({ max: 150 }),
  body('degree_level')
    .optional({ values: 'falsy' })
    .isIn(['high_school', 'diploma', 'associates', 'bachelors', 'masters', 'phd']),
  body('institution').optional({ values: 'falsy' }).trim().isLength({ max: 200 }),
  body('graduation_year').optional({ values: 'falsy' }).isInt({ min: 1950, max: 2040 }),
  body('years_of_experience').optional().isFloat({ min: 0, max: 60 }),
  body('linkedin_url').optional({ values: 'falsy' }).isURL().withMessage('Enter a valid LinkedIn URL.'),
  body('github_url').optional({ values: 'falsy' }).isURL().withMessage('Enter a valid GitHub URL.'),
  body('portfolio_url').optional({ values: 'falsy' }).isURL().withMessage('Enter a valid portfolio URL.'),
  body('education').optional().isArray(),
  body('work_experience').optional().isArray(),
  body('certifications').optional().isArray(),
  body('skills').optional().isArray(),
];

const recruiterProfileValidator = [
  body('full_name').optional().trim().isLength({ min: 2, max: 120 }),
  body('company_name').trim().isLength({ min: 2, max: 200 }).withMessage('Company name is required.'),
  body('company_website').optional({ values: 'falsy' }).isURL().withMessage('Enter a valid company website URL.'),
  body('company_size').optional({ values: 'falsy' }).trim().isLength({ max: 80 }),
  body('industry').optional({ values: 'falsy' }).trim().isLength({ max: 120 }),
  body('designation').optional({ values: 'falsy' }).trim().isLength({ max: 120 }),
  body('phone').optional({ values: 'falsy' }).trim().isLength({ max: 40 }),
  body('location').optional({ values: 'falsy' }).trim().isLength({ max: 150 }),
  body('company_description').optional({ values: 'falsy' }).trim().isLength({ max: 3000 }),
];

const jobValidator = [
  body('title').trim().isLength({ min: 3, max: 200 }).withMessage('Job title must be between 3 and 200 characters.'),
  body('company_name').trim().isLength({ min: 2, max: 200 }).withMessage('Company name is required.'),
  body('description').trim().isLength({ min: 20, max: 10000 }).withMessage('Job description must be at least 20 characters.'),
  body('category_id').optional({ values: 'falsy' }).isUUID().withMessage('Invalid job category ID.'),
  body('required_qualification').trim().isLength({ min: 2, max: 150 }).withMessage('Required qualification is required.'),
  body('required_degree_level')
    .optional()
    .isIn(['high_school', 'diploma', 'associates', 'bachelors', 'masters', 'phd']),
  body('min_experience').isFloat({ min: 0, max: 50 }).withMessage('Minimum experience must be 0 or greater.'),
  body('max_experience')
    .isFloat({ min: 0, max: 50 })
    .custom((value, { req }) => Number(value) >= Number(req.body.min_experience))
    .withMessage('Maximum experience must be greater than or equal to minimum experience.'),
  body('location').trim().isLength({ min: 2, max: 150 }).withMessage('Location is required.'),
  body('employment_type')
    .isIn(['full-time', 'part-time', 'internship', 'contract', 'remote'])
    .withMessage('Invalid employment type.'),
  body('salary_min').optional({ values: 'falsy' }).isFloat({ min: 0 }),
  body('salary_max')
    .optional({ values: 'falsy' })
    .isFloat({ min: 0 })
    .custom((value, { req }) => {
      if (!req.body.salary_min) return true;
      return Number(value) >= Number(req.body.salary_min);
    })
    .withMessage('Maximum salary must be greater than or equal to minimum salary.'),
  body('salary_currency').optional().trim().isLength({ min: 3, max: 10 }),
  body('application_deadline').optional({ values: 'falsy' }).isISO8601().withMessage('Enter a valid deadline date.'),
  body('status').optional().isIn(['draft', 'published', 'closed']),
  body('required_skills').isArray({ min: 1 }).withMessage('Add at least one required skill.'),
  body('preferred_skills').optional().isArray(),
];

const applicationCreateValidator = [
  body('job_id').isUUID().withMessage('Valid job ID is required.'),
  body('resume_id').optional({ values: 'falsy' }).isUUID().withMessage('Valid resume ID is required.'),
  body('cover_letter').optional({ values: 'falsy' }).trim().isLength({ max: 3000 }),
];

const applicationStatusValidator = [
  param('id').isUUID().withMessage('Invalid application ID.'),
  body('status')
    .isIn(['applied', 'under_review', 'shortlisted', 'interview', 'rejected', 'hired'])
    .withMessage('Invalid application status.'),
  body('recruiter_notes').optional({ values: 'falsy' }).trim().isLength({ max: 2000 }),
];

const categoryValidator = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Category name must be between 2 and 120 characters.'),
  body('description').optional({ values: 'falsy' }).trim().isLength({ max: 500 }),
  body('is_active').optional().isBoolean(),
];

const resumeUpdateValidator = [
  param('id').isUUID().withMessage('Invalid resume ID.'),
  body('extracted_name').optional({ values: 'falsy' }).trim().isLength({ max: 150 }),
  body('extracted_email').optional({ values: 'falsy' }).isEmail().withMessage('Enter a valid email address.'),
  body('extracted_phone').optional({ values: 'falsy' }).trim().isLength({ max: 40 }),
  body('extracted_education').optional().isArray(),
  body('extracted_experience').optional().isArray(),
  body('extracted_certifications').optional().isArray(),
  body('extracted_skills').optional().isArray(),
  body('estimated_experience_years').optional().isFloat({ min: 0, max: 60 }),
];

const uuidParamValidator = (name = 'id') => [
  param(name).isUUID().withMessage(`Invalid ${name}.`),
];

const paginationValidator = [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
];

module.exports = {
  registerValidator,
  loginValidator,
  candidateProfileValidator,
  recruiterProfileValidator,
  jobValidator,
  applicationCreateValidator,
  applicationStatusValidator,
  categoryValidator,
  resumeUpdateValidator,
  uuidParamValidator,
  paginationValidator,
};

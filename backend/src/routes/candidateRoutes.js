const express = require('express');
const { body } = require('express-validator');
const candidateController = require('../controllers/candidateController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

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

router.use(authenticate, authorize('candidate'));

router.get('/profile', candidateController.getProfile);
router.put('/profile', candidateProfileValidator, handleValidation, candidateController.updateProfile);

module.exports = router;

const express = require('express');
const { body } = require('express-validator');
const recruiterController = require('../controllers/recruiterController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');

const router = express.Router();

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

router.use(authenticate, authorize('recruiter'));

router.get('/profile', recruiterController.getProfile);
router.put('/profile', recruiterProfileValidator, handleValidation, recruiterController.updateProfile);

module.exports = router;

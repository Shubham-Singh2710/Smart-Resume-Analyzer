const express = require('express');
const applicationController = require('../controllers/applicationController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { applicationCreateValidator, applicationStatusValidator } = require('../validators');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorize('candidate'),
  applicationCreateValidator,
  handleValidation,
  applicationController.applyForJob
);
router.get('/my', authorize('candidate'), applicationController.getCandidateApplications);
router.patch(
  '/:id/status',
  authorize('recruiter', 'admin'),
  applicationStatusValidator,
  handleValidation,
  applicationController.updateApplicationStatus
);

module.exports = router;

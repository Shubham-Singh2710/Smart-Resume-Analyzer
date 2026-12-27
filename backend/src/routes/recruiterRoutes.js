const express = require('express');
const recruiterController = require('../controllers/recruiterController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { recruiterProfileValidator, uuidParamValidator } = require('../validators');

const router = express.Router();

router.use(authenticate, authorize('recruiter'));

router.get('/dashboard', recruiterController.getDashboard);
router.get('/profile', recruiterController.getProfile);
router.put('/profile', recruiterProfileValidator, handleValidation, recruiterController.updateProfile);
router.get('/jobs', recruiterController.getMyJobs);
router.get('/jobs/:jobId/applicants', uuidParamValidator('jobId'), handleValidation, recruiterController.getJobApplicants);

module.exports = router;

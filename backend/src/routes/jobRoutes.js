const express = require('express');
const jobController = require('../controllers/jobController');
const { authenticate, optionalAuthenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { jobValidator, uuidParamValidator, paginationValidator } = require('../validators');

const router = express.Router();

router.get('/categories', jobController.listCategories);
router.get('/', optionalAuthenticate, paginationValidator, handleValidation, jobController.listJobs);
router.get('/:id', optionalAuthenticate, uuidParamValidator('id'), handleValidation, jobController.getJobById);
router.get(
  '/:id/match',
  authenticate,
  authorize('candidate'),
  uuidParamValidator('id'),
  handleValidation,
  jobController.getJobMatch
);

router.post('/', authenticate, authorize('recruiter'), jobValidator, handleValidation, jobController.createJob);
router.put(
  '/:id',
  authenticate,
  authorize('recruiter', 'admin'),
  uuidParamValidator('id'),
  jobValidator,
  handleValidation,
  jobController.updateJob
);
router.patch(
  '/:id/status',
  authenticate,
  authorize('recruiter', 'admin'),
  uuidParamValidator('id'),
  handleValidation,
  jobController.updateJobStatus
);
router.delete(
  '/:id',
  authenticate,
  authorize('recruiter', 'admin'),
  uuidParamValidator('id'),
  handleValidation,
  jobController.deleteJob
);

module.exports = router;

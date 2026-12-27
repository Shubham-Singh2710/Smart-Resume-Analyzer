const express = require('express');
const candidateController = require('../controllers/candidateController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { candidateProfileValidator, uuidParamValidator } = require('../validators');

const router = express.Router();

router.use(authenticate, authorize('candidate'));

router.get('/dashboard', candidateController.getDashboard);
router.get('/profile', candidateController.getProfile);
router.put('/profile', candidateProfileValidator, handleValidation, candidateController.updateProfile);
router.get('/saved-jobs', candidateController.getSavedJobs);
router.post('/saved-jobs/:jobId', uuidParamValidator('jobId'), handleValidation, candidateController.toggleSaveJob);

module.exports = router;

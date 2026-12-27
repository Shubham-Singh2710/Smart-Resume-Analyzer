const express = require('express');
const resumeController = require('../controllers/resumeController');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadResume, verifyPdfSignature } = require('../middleware/upload');
const { handleValidation } = require('../middleware/validate');
const { resumeUpdateValidator, uuidParamValidator } = require('../validators');

const router = express.Router();

router.use(authenticate);

router.post(
  '/upload',
  authorize('candidate'),
  uploadResume.single('resume'),
  verifyPdfSignature,
  resumeController.uploadAndAnalyze
);
router.get('/', authorize('candidate'), resumeController.listResumes);
router.get('/:id', uuidParamValidator('id'), handleValidation, resumeController.getResumeById);
router.get('/:id/download', uuidParamValidator('id'), handleValidation, resumeController.downloadResume);
router.put(
  '/:id',
  authorize('candidate'),
  resumeUpdateValidator,
  handleValidation,
  resumeController.updateResumeDetails
);
router.patch(
  '/:id/primary',
  authorize('candidate'),
  uuidParamValidator('id'),
  handleValidation,
  resumeController.setPrimaryResume
);
router.delete(
  '/:id',
  authorize('candidate'),
  uuidParamValidator('id'),
  handleValidation,
  resumeController.deleteResume
);

module.exports = router;

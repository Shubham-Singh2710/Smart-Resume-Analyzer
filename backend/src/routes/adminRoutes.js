const express = require('express');
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { categoryValidator, uuidParamValidator } = require('../validators');

const router = express.Router();

router.use(authenticate, authorize('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.listUsers);
router.patch('/users/:id/status', uuidParamValidator('id'), handleValidation, adminController.toggleUserStatus);
router.get('/jobs', adminController.listAllJobs);

router.get('/categories', adminController.listCategoriesAdmin);
router.post('/categories', categoryValidator, handleValidation, adminController.createCategory);
router.put(
  '/categories/:id',
  uuidParamValidator('id'),
  categoryValidator,
  handleValidation,
  adminController.updateCategory
);
router.delete('/categories/:id', uuidParamValidator('id'), handleValidation, adminController.deleteCategory);

router.get('/settings', adminController.getSettings);
router.put('/settings', adminController.updateSettings);
router.get('/activity-logs', adminController.getActivityLogs);

module.exports = router;

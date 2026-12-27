const express = require('express');
const notificationController = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { uuidParamValidator } = require('../validators');

const router = express.Router();

router.use(authenticate);

router.get('/', notificationController.listNotifications);
router.patch('/read-all', notificationController.markAllAsRead);
router.patch('/:id/read', uuidParamValidator('id'), handleValidation, notificationController.markAsRead);
router.delete('/:id', uuidParamValidator('id'), handleValidation, notificationController.deleteNotification);

module.exports = router;

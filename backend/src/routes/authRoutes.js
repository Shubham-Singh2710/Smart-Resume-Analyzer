const express = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { registerValidator, loginValidator } = require('../validators');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many authentication attempts. Please try again later.' },
});

router.post('/register', authLimiter, registerValidator, handleValidation, authController.register);
router.post('/login', authLimiter, loginValidator, handleValidation, authController.login);
router.get('/me', authenticate, authController.me);

module.exports = router;

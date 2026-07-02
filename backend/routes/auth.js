const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const ctrl = require('../controllers/authController');

router.post('/login', asyncHandler(ctrl.login));
router.post('/forgot-password', asyncHandler(ctrl.forgotPassword));
router.get('/me', authenticate, asyncHandler(ctrl.me));
router.post('/change-password', authenticate, asyncHandler(ctrl.changePassword));
router.put('/profile', authenticate, asyncHandler(ctrl.updateProfile));

module.exports = router;

const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const ctrl = require('../controllers/dashboardController');

router.use(authenticate);
router.get('/stats', asyncHandler(ctrl.stats));
router.get('/attendance-trend', asyncHandler(ctrl.attendanceTrend));
router.get('/task-completion', asyncHandler(ctrl.taskCompletionByRole));

module.exports = router;

const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const ctrl = require('../controllers/attendanceController');

router.use(authenticate);
router.post('/checkin', asyncHandler(ctrl.checkin));
router.get('/today', asyncHandler(ctrl.today));
router.get('/my-history', asyncHandler(ctrl.myHistory));
router.get('/statistics', asyncHandler(ctrl.statistics));
router.get('/all', authorize('manager', 'admin'), asyncHandler(ctrl.allAttendance));
router.get('/settings', asyncHandler(ctrl.getSettings));
router.put('/settings', authorize('manager', 'admin'), asyncHandler(ctrl.updateSettings));

module.exports = router;

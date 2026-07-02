const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const ctrl = require('../controllers/complaintController');

router.use(authenticate);
router.post('/', asyncHandler(ctrl.create));
router.get('/my', asyncHandler(ctrl.myComplaints));
router.get('/all', authorize('admin'), asyncHandler(ctrl.allComplaints));
router.get('/pending', authorize('admin'), asyncHandler(ctrl.pendingComplaints));
router.put('/:id/reply', authorize('admin'), asyncHandler(ctrl.reply));

module.exports = router;

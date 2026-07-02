const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const ctrl = require('../controllers/leaveController');

router.use(authenticate);
router.post('/', asyncHandler(ctrl.create));
router.get('/my', asyncHandler(ctrl.myLeaves));
router.get('/pending', authorize('manager', 'admin'), asyncHandler(ctrl.pendingList));
router.get('/all', authorize('manager', 'admin'), asyncHandler(ctrl.allLeaves));
router.get('/stats', authorize('manager', 'admin'), asyncHandler(ctrl.leaveStats));
router.put('/:id/approve', authorize('manager', 'admin'), asyncHandler(ctrl.approve));

module.exports = router;

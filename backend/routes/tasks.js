const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const ctrl = require('../controllers/taskController');

router.use(authenticate);
router.get('/my', asyncHandler(ctrl.myTasks));
router.get('/all', authorize('manager', 'admin'), asyncHandler(ctrl.allTasks));
router.post('/', authorize('manager', 'admin'), asyncHandler(ctrl.createTask));
router.put('/:id/progress', asyncHandler(ctrl.updateProgress));
router.put('/:id/review', authorize('manager'), asyncHandler(ctrl.reviewTask));
router.delete('/:id', authorize('manager', 'admin'), asyncHandler(ctrl.deleteTask));
router.get('/stats', authorize('manager', 'admin'), asyncHandler(ctrl.taskStats));

module.exports = router;

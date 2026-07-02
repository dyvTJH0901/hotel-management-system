const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const ctrl = require('../controllers/userController');

router.use(authenticate);
router.get('/', asyncHandler(ctrl.list));
router.get('/:id', asyncHandler(ctrl.detail));
router.post('/', authorize('admin'), asyncHandler(ctrl.create));
router.put('/:id', authorize('admin'), asyncHandler(ctrl.update));
router.put('/:id/reset-password', authorize('admin'), asyncHandler(ctrl.resetPassword));
router.delete('/:id', authorize('admin'), asyncHandler(ctrl.deleteUser));

module.exports = router;

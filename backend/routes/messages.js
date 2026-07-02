const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const ctrl = require('../controllers/messageController');

router.use(authenticate);
router.get('/inbox', asyncHandler(ctrl.inbox));
router.get('/outbox', asyncHandler(ctrl.outbox));
router.post('/', asyncHandler(ctrl.send));
router.put('/:id/read', asyncHandler(ctrl.read));
router.get('/unread-count', asyncHandler(ctrl.unreadCount));
router.delete('/inbox/all', asyncHandler(ctrl.clearInbox));
router.delete('/:id', asyncHandler(ctrl.deleteMessage));
router.get('/conversation', asyncHandler(ctrl.conversation));

module.exports = router;

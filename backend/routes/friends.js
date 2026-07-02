const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const asyncHandler = require('../middleware/asyncHandler');
const ctrl = require('../controllers/friendController');

router.use(authenticate);
router.get('/search', asyncHandler(ctrl.searchUser));
router.post('/request', asyncHandler(ctrl.sendRequest));
router.get('/requests', asyncHandler(ctrl.myRequests));
router.put('/requests/:id', asyncHandler(ctrl.handleRequest));
router.get('/my', asyncHandler(ctrl.myFriends));
router.get('/chat', asyncHandler(ctrl.chatHistory));
router.post('/chat', asyncHandler(ctrl.sendMessage));
router.delete('/chat/:id', asyncHandler(ctrl.recallMessage));

module.exports = router;

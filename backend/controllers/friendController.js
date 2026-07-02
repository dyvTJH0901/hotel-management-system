const { get, run, all } = require('../config/database');

exports.searchUser = async (req, res) => {
  const { employee_no } = req.query;
  if (!employee_no) {
    return res.status(400).json({ code: 400, message: '请输入员工号' });
  }
  const user = await get('SELECT id, username, real_name, role, department, position, avatar, employee_no FROM users WHERE employee_no = ?', [employee_no]);
  if (!user) {
    return res.status(404).json({ code: 404, message: '未找到该员工' });
  }
  if (user.id === req.user.id) {
    return res.status(400).json({ code: 400, message: '不能添加自己为好友' });
  }
  res.json({ code: 200, data: user });
};

exports.sendRequest = async (req, res) => {
  const { to_id, message } = req.body;
  if (!to_id) {
    return res.status(400).json({ code: 400, message: '请选择要添加的好友' });
  }
  const existing = await get('SELECT * FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)', [req.user.id, to_id, to_id, req.user.id]);
  if (existing) {
    return res.status(400).json({ code: 400, message: '该用户已是您的好友' });
  }
  const pending = await get('SELECT * FROM friend_requests WHERE from_id = ? AND to_id = ? AND status = "pending"', [req.user.id, to_id]);
  if (pending) {
    return res.status(400).json({ code: 400, message: '好友申请已发送，等待对方确认' });
  }
  await run('INSERT INTO friend_requests (from_id, to_id, message) VALUES (?, ?, ?)', [req.user.id, to_id, message || '']);
  res.json({ code: 200, message: '好友申请已发送' });
};

exports.myRequests = async (req, res) => {
  const list = await all(`
    SELECT fr.*, u.real_name as from_name, u.avatar as from_avatar, u.employee_no as from_employee_no
    FROM friend_requests fr
    JOIN users u ON fr.from_id = u.id
    WHERE fr.to_id = ? AND fr.status = 'pending'
    ORDER BY fr.created_at DESC
  `, [req.user.id]);
  res.json({ code: 200, data: list });
};

exports.handleRequest = async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ code: 400, message: '操作无效' });
  }
  const request = await get('SELECT * FROM friend_requests WHERE id = ? AND to_id = ?', [id, req.user.id]);
  if (!request) {
    return res.status(404).json({ code: 404, message: '申请不存在' });
  }
  await run('UPDATE friend_requests SET status = ? WHERE id = ?', [status, id]);
  if (status === 'approved') {
    await run('INSERT INTO friends (user_id, friend_id) VALUES (?, ?)', [request.from_id, request.to_id]);
  }
  res.json({ code: 200, message: status === 'approved' ? '已同意好友申请' : '已拒绝好友申请' });
};

exports.myFriends = async (req, res) => {
  const list = await all(`
    SELECT u.id, u.real_name, u.avatar, u.employee_no, u.role, u.department
    FROM friends f
    JOIN users u ON (CASE WHEN f.user_id = ? THEN f.friend_id ELSE f.user_id END) = u.id
    WHERE f.user_id = ? OR f.friend_id = ?
  `, [req.user.id, req.user.id, req.user.id]);
  res.json({ code: 200, data: list });
};

exports.chatHistory = async (req, res) => {
  const { friend_id } = req.query;
  const list = await all(`
    SELECT m.*, s.real_name as sender_name,
      qm.content as quote_content, qs.real_name as quote_sender_name
    FROM messages m
    JOIN users s ON m.sender_id = s.id
    LEFT JOIN messages qm ON m.parent_id = qm.id
    LEFT JOIN users qs ON qm.sender_id = qs.id
    WHERE ((m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?))
      AND m.type = 'chat'
    ORDER BY m.created_at ASC
  `, [req.user.id, friend_id, friend_id, req.user.id]);
  // 处理撤回消息的显示内容
  const data = list.map(msg => {
    if (msg.is_deleted) {
      return { ...msg, content: msg.sender_id === req.user.id ? '你撤回了一条消息' : '对方撤回了一条消息' };
    }
    return msg;
  });
  res.json({ code: 200, data });
};

exports.sendMessage = async (req, res) => {
  const { receiver_id, content, quote_message_id } = req.body;
  if (!receiver_id || !content) {
    return res.status(400).json({ code: 400, message: '接收人和内容必填' });
  }
  const friend = await get('SELECT * FROM friends WHERE (user_id = ? AND friend_id = ?) OR (user_id = ? AND friend_id = ?)', [req.user.id, receiver_id, receiver_id, req.user.id]);
  if (!friend) {
    return res.status(400).json({ code: 400, message: '对方不是您的好友' });
  }
  let parentId = null;
  if (quote_message_id) {
    const quoted = await get('SELECT * FROM messages WHERE id = ? AND type = ? AND is_deleted = 0', [quote_message_id, 'chat']);
    if (quoted) {
      parentId = quote_message_id;
    }
  }
  const result = await run('INSERT INTO messages (sender_id, receiver_id, title, content, type, parent_id) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, receiver_id, '好友消息', content, 'chat', parentId]);
  const msg = await get(`
    SELECT m.*, s.real_name as sender_name,
      qm.content as quote_content, qs.real_name as quote_sender_name
    FROM messages m
    JOIN users s ON m.sender_id = s.id
    LEFT JOIN messages qm ON m.parent_id = qm.id
    LEFT JOIN users qs ON qm.sender_id = qs.id
    WHERE m.id = ?
  `, [result.lastID]);
  res.json({ code: 200, message: '发送成功', data: msg });
};

exports.recallMessage = async (req, res) => {
  const { id } = req.params;
  const msg = await get('SELECT * FROM messages WHERE id = ? AND type = ?', [id, 'chat']);
  if (!msg) {
    return res.status(404).json({ code: 404, message: '消息不存在' });
  }
  if (msg.sender_id !== req.user.id) {
    return res.status(403).json({ code: 403, message: '只能撤回自己发送的消息' });
  }
  if (msg.is_deleted) {
    return res.status(400).json({ code: 400, message: '该消息已撤回' });
  }
  // 检查是否在2分钟内
  const msgTime = new Date(msg.created_at + 'Z').getTime();
  const now = Date.now();
  if (now - msgTime > 2 * 60 * 1000) {
    return res.status(400).json({ code: 400, message: '消息发送超过2分钟，无法撤回' });
  }
  await run('UPDATE messages SET is_deleted = 1 WHERE id = ?', [id]);
  res.json({ code: 200, message: '撤回成功' });
};

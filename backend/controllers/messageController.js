const { get, run, all } = require('../config/database');

exports.inbox = async (req, res) => {
  const list = await all(`
    SELECT m.*, u.real_name as sender_name, u.role as sender_role, u.avatar as sender_avatar
    FROM messages m
    LEFT JOIN users u ON m.sender_id = u.id
    WHERE m.receiver_id = ?
    ORDER BY m.created_at DESC
  `, [req.user.id]);
  res.json({ code: 200, data: list });
};

exports.outbox = async (req, res) => {
  const list = await all(`
    SELECT m.*, u.real_name as receiver_name, u.role as receiver_role, u.avatar as receiver_avatar
    FROM messages m
    LEFT JOIN users u ON m.receiver_id = u.id
    WHERE m.sender_id = ?
    ORDER BY m.created_at DESC
  `, [req.user.id]);
  res.json({ code: 200, data: list });
};

exports.send = async (req, res) => {
  const { receiver_id, title, content, type, parent_id } = req.body;
  if (!receiver_id || !title || !content) {
    return res.status(400).json({ code: 400, message: '接收人、标题、内容必填' });
  }
  const result = await run(`
    INSERT INTO messages (sender_id, receiver_id, title, content, type, parent_id)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [req.user.id, receiver_id, title, content, type || 'feedback', parent_id || null]);
  res.json({ code: 200, message: '发送成功', data: { id: result.lastID } });
};

exports.read = async (req, res) => {
  await run('UPDATE messages SET is_read = 1 WHERE id = ? AND receiver_id = ?', [req.params.id, req.user.id]);
  res.json({ code: 200, message: '已标记已读' });
};

exports.unreadCount = async (req, res) => {
  const row = await get('SELECT COUNT(*) as count FROM messages WHERE receiver_id = ? AND is_read = 0', [req.user.id]);
  res.json({ code: 200, data: { count: row.count } });
};

exports.deleteMessage = async (req, res) => {
  const msg = await get('SELECT * FROM messages WHERE id = ?', [req.params.id]);
  if (!msg) {
    return res.status(404).json({ code: 404, message: '消息不存在' });
  }
  if (msg.receiver_id !== req.user.id) {
    return res.status(403).json({ code: 403, message: '只能删除自己收到的消息' });
  }
  await run('DELETE FROM messages WHERE id = ?', [req.params.id]);
  res.json({ code: 200, message: '删除成功' });
};

exports.clearInbox = async (req, res) => {
  await run('DELETE FROM messages WHERE receiver_id = ?', [req.user.id]);
  res.json({ code: 200, message: '已清空收件箱' });
};

exports.conversation = async (req, res) => {
  const { with_id } = req.query;
  const me = req.user.id;
  const list = await all(`
    SELECT m.*, su.real_name as sender_name, ru.real_name as receiver_name
    FROM messages m
    LEFT JOIN users su ON m.sender_id = su.id
    LEFT JOIN users ru ON m.receiver_id = ru.id
    WHERE (m.sender_id = ? AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = ?)
    ORDER BY m.created_at ASC
  `, [me, with_id, with_id, me]);
  res.json({ code: 200, data: list });
};

const { get, run, all } = require('../config/database');

exports.list = async (req, res) => {
  const list = await all(`
    SELECT a.*, u.real_name as publisher_name
    FROM announcements a
    LEFT JOIN users u ON a.publisher_id = u.id
    ORDER BY a.is_important DESC, a.created_at DESC
    LIMIT 20
  `);
  res.json({ code: 200, data: list });
};

exports.detail = async (req, res) => {
  const row = await get(`
    SELECT a.*, u.real_name as publisher_name
    FROM announcements a
    LEFT JOIN users u ON a.publisher_id = u.id
    WHERE a.id = ?
  `, [req.params.id]);
  if (!row) return res.status(404).json({ code: 404, message: '公告不存在' });
  res.json({ code: 200, data: row });
};

exports.create = async (req, res) => {
  const { title, content, is_important } = req.body;
  if (!title || !content) {
    return res.status(400).json({ code: 400, message: '标题和内容必填' });
  }
  const result = await run(`
    INSERT INTO announcements (title, content, publisher_id, is_important)
    VALUES (?, ?, ?, ?)
  `, [title, content, req.user.id, is_important ? 1 : 0]);

  // 给所有用户发送通知消息
  try {
    const users = await all('SELECT id FROM users');
    const summary = String(content).substring(0, 100) + (String(content).length > 100 ? '...' : '');
    for (const u of users) {
      await run(`INSERT INTO messages (sender_id, receiver_id, title, content, type)
        VALUES (?, ?, ?, ?, ?)`,
        [req.user.id, u.id, '新公告：' + title, summary, 'announcement']);
    }
  } catch (e) {
    console.error('发送公告通知消息失败:', e.message);
  }

  res.json({ code: 200, message: '公告发布成功', data: { id: result.lastID } });
};

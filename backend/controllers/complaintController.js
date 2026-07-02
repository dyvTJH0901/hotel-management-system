const { run, all } = require('../config/database');

exports.create = async (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).json({ code: 400, message: '标题与内容必填' });
  }
  const result = await run('INSERT INTO complaints (employee_id, title, content) VALUES (?, ?, ?)', [req.user.id, title, content]);
  res.json({ code: 200, message: '投诉已提交', data: { id: result.lastID } });
};

exports.myComplaints = async (req, res) => {
  const list = await all('SELECT * FROM complaints WHERE employee_id = ? ORDER BY created_at DESC', [req.user.id]);
  res.json({ code: 200, data: list });
};

exports.allComplaints = async (req, res) => {
  const list = await all(`
    SELECT c.*, u.real_name as employee_name, u.department, a.real_name as admin_name
    FROM complaints c
    JOIN users u ON c.employee_id = u.id
    LEFT JOIN users a ON c.admin_id = a.id
    ORDER BY c.created_at DESC
  `);
  res.json({ code: 200, data: list });
};

exports.pendingComplaints = async (req, res) => {
  const list = await all(`
    SELECT c.*, u.real_name as employee_name, u.department
    FROM complaints c
    JOIN users u ON c.employee_id = u.id
    WHERE c.status = 'pending'
    ORDER BY c.created_at DESC
  `);
  res.json({ code: 200, data: list });
};

exports.reply = async (req, res) => {
  const { id } = req.params;
  const { reply } = req.body;
  await run('UPDATE complaints SET admin_reply = ?, admin_id = ?, status = ? WHERE id = ?',
    [reply || '', req.user.id, 'resolved', id]);
  res.json({ code: 200, message: '投诉已处理' });
};

const bcrypt = require('bcryptjs');
const { get, run, all } = require('../config/database');

exports.list = async (req, res) => {
  const { role, department } = req.query;
  let sql = 'SELECT id, username, real_name, role, phone, avatar, department, position, email, employee_no, status, status_reason, created_at FROM users WHERE 1=1';
  const params = [];
  if (role) { sql += ' AND role = ?'; params.push(role); }
  if (department) { sql += ' AND department = ?'; params.push(department); }
  if (req.user.role === 'manager') {
    sql += ' AND role = ?';
    params.push('employee');
  }
  sql += ' ORDER BY role, created_at DESC';
  const list = await all(sql, params);
  res.json({ code: 200, data: list });
};

exports.detail = async (req, res) => {
  const user = await get('SELECT id, username, real_name, role, phone, avatar, department, position, email, employee_no, status, status_reason, created_at FROM users WHERE id = ?', [req.params.id]);
  if (!user) return res.status(404).json({ code: 404, message: '用户不存在' });
  res.json({ code: 200, data: user });
};

const rolePrefix = { admin: 'Ad', manager: 'Mi', employee: 'Em' };

async function generateEmployeeNo(role) {
  const prefix = rolePrefix[role] || 'Em';
  const row = await get("SELECT MAX(CAST(SUBSTR(employee_no, 3) AS INTEGER)) as max_num FROM users WHERE role = ? AND employee_no LIKE ?", [role, prefix + '%']);
  const next = (row && row.max_num ? row.max_num : 1000) + 1;
  return prefix + next;
}

exports.create = async (req, res) => {
  const { username, real_name, role, phone, department, position, email } = req.body;
  if (!username || !real_name || !role) {
    return res.status(400).json({ code: 400, message: '用户名、姓名、角色必填' });
  }
  const password = bcrypt.hashSync('123456', 10);
  const employee_no = await generateEmployeeNo(role);
  try {
    const result = await run(`
      INSERT INTO users (username, password, real_name, role, phone, department, position, email, employee_no)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [username, password, real_name, role, phone || '', department || '', position || '', email || '', employee_no]);
    res.json({ code: 200, message: '用户创建成功，默认密码 123456', data: { id: result.lastID } });
  } catch (e) {
    res.status(400).json({ code: 400, message: '用户名已存在' });
  }
};

exports.update = async (req, res) => {
  const { real_name, phone, department, position, email, status, status_reason, employee_no } = req.body;
  const clean = (v) => v === undefined ? null : v;
  const eno = (employee_no !== undefined && employee_no !== '') ? employee_no : null;
  if (eno) {
    const existing = await get('SELECT id FROM users WHERE employee_no = ? AND id != ?', [eno, req.params.id]);
    if (existing) return res.status(400).json({ code: 400, message: '员工号已存在' });
  }
  await run(`
    UPDATE users SET real_name = COALESCE(?, real_name), phone = COALESCE(?, phone),
    department = COALESCE(?, department), position = COALESCE(?, position),
    email = COALESCE(?, email), status = COALESCE(?, status), status_reason = COALESCE(?, status_reason),
    employee_no = COALESCE(?, employee_no)
    WHERE id = ?
  `, [clean(real_name), clean(phone), clean(department), clean(position), clean(email), clean(status), clean(status_reason), clean(eno), req.params.id]);
  res.json({ code: 200, message: '用户信息已更新' });
};

exports.resetPassword = async (req, res) => {
  const password = bcrypt.hashSync('123456', 10);
  await run('UPDATE users SET password = ? WHERE id = ?', [password, req.params.id]);
  res.json({ code: 200, message: '密码已重置为 123456' });
};

exports.deleteUser = async (req, res) => {
  const userId = req.params.id;
  await run('DELETE FROM attendance WHERE user_id = ?', [userId]);
  await run('DELETE FROM tasks WHERE assignee_id = ? OR creator_id = ?', [userId, userId]);
  await run('DELETE FROM messages WHERE sender_id = ? OR receiver_id = ?', [userId, userId]);
  await run('DELETE FROM leaves WHERE employee_id = ?', [userId]);
  await run('DELETE FROM complaints WHERE employee_id = ?', [userId]);
  await run('DELETE FROM friends WHERE user_id = ? OR friend_id = ?', [userId, userId]);
  await run('DELETE FROM friend_requests WHERE from_id = ? OR to_id = ?', [userId, userId]);
  await run('DELETE FROM users WHERE id = ?', [userId]);
  res.json({ code: 200, message: '用户已删除' });
};

const bcrypt = require('bcryptjs');
const { get, run } = require('../config/database');
const { signToken } = require('../middleware/auth');

exports.login = async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ code: 400, message: '用户名和密码必填' });
  }
  const user = await get('SELECT * FROM users WHERE username = ?', [username]);
  if (!user) {
    return res.status(401).json({ code: 401, message: '用户不存在' });
  }
  if (user.status === 0) {
    return res.status(401).json({ code: 401, message: '账户已被禁用' });
  }
  if (!bcrypt.compareSync(password, user.password)) {
    return res.status(401).json({ code: 401, message: '密码错误' });
  }
  const token = signToken({ id: user.id, username: user.username, role: user.role });
  const { password: _, ...userInfo } = user;
  res.json({ code: 200, message: '登录成功', data: { token, user: userInfo } });
};

exports.forgotPassword = async (req, res) => {
  const { username, phone } = req.body;
  if (!username || !phone) {
    return res.status(400).json({ code: 400, message: '用户名和手机号必填' });
  }
  const user = await get('SELECT * FROM users WHERE username = ?', [username]);
  if (!user) {
    return res.status(400).json({ code: 400, message: '用户不存在' });
  }
  if (user.phone !== phone) {
    return res.status(400).json({ code: 400, message: '手机号不匹配' });
  }
  const hashed = bcrypt.hashSync('123456', 10);
  await run('UPDATE users SET password = ? WHERE id = ?', [hashed, user.id]);
  res.json({ code: 200, message: '密码已重置为 123456，请登录后及时修改' });
};

exports.me = async (req, res) => {
  const user = await get('SELECT id, username, real_name, role, phone, avatar, department, position, email, employee_no, status, status_reason, bg_color, created_at FROM users WHERE id = ?', [req.user.id]);
  if (!user) {
    return res.status(401).json({ code: 401, message: '用户不存在' });
  }
  res.json({ code: 200, data: user });
};

exports.changePassword = async (req, res) => {
  const { oldPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ code: 400, message: '新密码长度不能少于6位' });
  }
  const user = await get('SELECT * FROM users WHERE id = ?', [req.user.id]);
  if (!user) {
    return res.status(401).json({ code: 401, message: '用户不存在' });
  }
  if (!bcrypt.compareSync(oldPassword, user.password)) {
    return res.status(400).json({ code: 400, message: '旧密码错误' });
  }
  const hashed = bcrypt.hashSync(newPassword, 10);
  await run('UPDATE users SET password = ? WHERE id = ?', [hashed, req.user.id]);
  res.json({ code: 200, message: '密码修改成功' });
};

exports.updateProfile = async (req, res) => {
  const { real_name, phone, email, avatar, department, position, bg_color } = req.body;
  const clean = (v) => v === undefined ? null : v;
  await run('UPDATE users SET real_name = COALESCE(?, real_name), phone = COALESCE(?, phone), email = COALESCE(?, email), avatar = COALESCE(?, avatar), department = COALESCE(?, department), position = COALESCE(?, position), bg_color = COALESCE(?, bg_color) WHERE id = ?',
    [clean(real_name), clean(phone), clean(email), clean(avatar), clean(department), clean(position), clean(bg_color), req.user.id]);
  res.json({ code: 200, message: '资料更新成功' });
};

const { get, all } = require('../config/database');

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

exports.stats = async (req, res) => {
  const user = req.user;
  const today = todayStr();
  let result = {};

  if (user.role === 'admin') {
    const empCount = await get("SELECT COUNT(*) as c FROM users WHERE role = 'employee'");
    const mgrCount = await get("SELECT COUNT(*) as c FROM users WHERE role = 'manager'");
    const totalUsers = await get("SELECT COUNT(*) as c FROM users");
    const pendingLeaves = await get("SELECT COUNT(*) as c FROM leaves WHERE status = 'pending'");
    const pendingComplaints = await get("SELECT COUNT(*) as c FROM complaints WHERE status = 'pending'");
    const tasks = await get("SELECT COUNT(*) as total, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed FROM tasks");
    result = { empCount: empCount.c, mgrCount: mgrCount.c, totalUsers: totalUsers.c, pendingLeaves: pendingLeaves.c, pendingComplaints: pendingComplaints.c, ...tasks };
  } else if (user.role === 'manager') {
    const empCount = await get("SELECT COUNT(*) as c FROM users WHERE role = 'employee'");
    const pendingLeaves = await get("SELECT COUNT(*) as c FROM leaves WHERE status = 'pending' AND employee_id IN (SELECT id FROM users WHERE department = (SELECT department FROM users WHERE id = ?))", [user.id]);
    const myDept = await get('SELECT department FROM users WHERE id = ?', [user.id]);
    const tasks = await get("SELECT COUNT(*) as total, SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed FROM tasks t LEFT JOIN users u ON t.assignee_id = u.id WHERE u.role = ? OR t.creator_id = ?", ['employee', user.id]);
    const unread = await get('SELECT COUNT(*) as c FROM messages WHERE receiver_id = ? AND is_read = 0', [user.id]);
    result = { empCount: empCount.c, pendingLeaves: pendingLeaves.c, myDept: myDept.department, unread: unread.c, ...tasks };
  } else {
    const todayAttendance = await get('SELECT morning_time, noon_time, evening_time FROM attendance WHERE user_id = ? AND date = ?', [user.id, today]);
    const tasks = await get("SELECT COUNT(*) as total, SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed FROM tasks WHERE assignee_id = ?", [user.id]);
    const unread = await get('SELECT COUNT(*) as c FROM messages WHERE receiver_id = ? AND is_read = 0', [user.id]);
    const leaves = await get("SELECT COUNT(*) as c FROM leaves WHERE employee_id = ? AND status = 'approved'", [user.id]);
    result = { todayAttendance: todayAttendance || {}, ...tasks, unread: unread.c, approvedLeaves: leaves.c };
  }
  res.json({ code: 200, data: result });
};

exports.attendanceTrend = async (req, res) => {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
  }
  const data = [];
  for (const date of days) {
    const row = await get("SELECT COUNT(*) as c FROM attendance WHERE date = ? AND (morning_time IS NOT NULL OR noon_time IS NOT NULL OR evening_time IS NOT NULL)", [date]);
    const total = await get("SELECT COUNT(*) as c FROM users WHERE role IN ('employee','manager')");
    data.push({ date, rate: total.c ? Math.round((row.c / total.c) * 100) : 0 });
  }
  res.json({ code: 200, data });
};

exports.taskCompletionByRole = async (req, res) => {
  const rows = await all(`
    SELECT u.department, ROUND(AVG(t.progress), 0) as avg_progress, COUNT(*) as total
    FROM tasks t LEFT JOIN users u ON t.assignee_id = u.id
    WHERE u.department IS NOT NULL
    GROUP BY u.department
  `);
  res.json({ code: 200, data: rows });
};

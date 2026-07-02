const { get, run, all } = require('../config/database');

exports.create = async (req, res) => {
  const { start_date, end_date, leave_type, reason } = req.body;
  if (!start_date || !end_date || !reason) {
    return res.status(400).json({ code: 400, message: '开始日期、结束日期、原因必填' });
  }
  if (start_date > end_date) {
    return res.status(400).json({ code: 400, message: '开始日期不能晚于结束日期' });
  }
  const result = await run(`
    INSERT INTO leaves (employee_id, start_date, end_date, leave_type, reason)
    VALUES (?, ?, ?, ?, ?)
  `, [req.user.id, start_date, end_date, leave_type || 'personal', reason]);
  res.json({ code: 200, message: '请假申请已提交', data: { id: result.lastID } });
};

exports.myLeaves = async (req, res) => {
  const list = await all(`
    SELECT l.*, m1.real_name as manager1_name, m2.real_name as manager2_name
    FROM leaves l
    LEFT JOIN users m1 ON l.manager1_id = m1.id
    LEFT JOIN users m2 ON l.manager2_id = m2.id
    WHERE l.employee_id = ?
    ORDER BY l.created_at DESC
  `, [req.user.id]);
  res.json({ code: 200, data: list });
};

exports.pendingList = async (req, res) => {
  let sql = `
    SELECT l.*, u.real_name as employee_name, u.department, u.role as employee_role
    FROM leaves l
    JOIN users u ON l.employee_id = u.id
    WHERE l.status = 'pending'
  `;
  const params = [];
  // 经理不再按部门过滤，显示所有待审批记录以同步两个经理端信息
  if (req.user.role === 'admin') {
    sql += ` AND (
      (u.role = 'manager' AND (l.manager1_id IS NULL OR l.manager1_id = ?))
      OR (u.role = 'employee' AND l.manager1_status = 'approved' AND l.manager2_id IS NULL)
    )`;
    params.push(req.user.id);
  }
  sql += ` ORDER BY l.created_at DESC`;
  const list = await all(sql, params);
  res.json({ code: 200, data: list });
};

exports.allLeaves = async (req, res) => {
  let sql = `
    SELECT l.*, u.real_name as employee_name, u.department, u.role as employee_role,
           m1.real_name as manager1_name, m2.real_name as manager2_name
    FROM leaves l
    JOIN users u ON l.employee_id = u.id
    LEFT JOIN users m1 ON l.manager1_id = m1.id
    LEFT JOIN users m2 ON l.manager2_id = m2.id
    WHERE 1=1
  `;
  const params = [];
  // 经理不再按部门过滤，显示所有记录以同步两个经理端信息
  // 权限控制由前端 canApprove 和后端 approve 方法负责
  sql += ' ORDER BY l.created_at DESC';
  const list = await all(sql, params);
  res.json({ code: 200, data: list });
};

exports.approve = async (req, res) => {
  const { id } = req.params;
  const { status, reply } = req.body;
  const leave = await get('SELECT * FROM leaves WHERE id = ?', [id]);
  if (!leave) {
    return res.status(404).json({ code: 404, message: '请假记录不存在' });
  }

  if (leave.status !== 'pending') {
    return res.status(400).json({ code: 400, message: '该请假已审批完毕' });
  }

  // 获取申请人与审批人信息，校验角色权限
  const employee = await get('SELECT role, department FROM users WHERE id = ?', [leave.employee_id]);
  if (!employee) {
    return res.status(404).json({ code: 404, message: '申请人不存在' });
  }

  const approver = await get('SELECT role, department FROM users WHERE id = ?', [req.user.id]);
  if (!approver) {
    return res.status(404).json({ code: 404, message: '审批人信息不存在' });
  }

  // 判断当前用户是作为 manager1 还是 manager2
  let asManager1 = false;
  let asManager2 = false;

  if (req.user.role === 'manager') {
    if (employee.role !== 'employee') {
      return res.status(403).json({ code: 403, message: '经理只能审批员工请假' });
    }
    if (employee.department === approver.department) {
      // 同部门经理：可作为 manager1（若未审批）或 manager2（若另一经理已批）
      if (!leave.manager1_id) {
        asManager1 = true;
      } else if (leave.manager1_id !== req.user.id && leave.manager1_status === 'approved' && !leave.manager2_id) {
        asManager2 = true;
      } else if (leave.manager1_id === req.user.id && leave.manager1_status !== 'pending') {
        return res.status(400).json({ code: 400, message: '您已审批过该请假' });
      } else {
        return res.status(403).json({ code: 403, message: '您无权审批该请假' });
      }
    } else {
      // 不同部门经理：只能作为 manager2（交叉审批）
      if (leave.manager1_status === 'approved' && !leave.manager2_id && leave.manager1_id !== req.user.id) {
        asManager2 = true;
      } else {
        return res.status(403).json({ code: 403, message: '您无权审批该请假' });
      }
    }
  } else if (req.user.role === 'admin') {
    if (employee.role === 'manager') {
      // 经理请假：admin 作为 manager1，一级终审
      if (!leave.manager1_id) {
        asManager1 = true;
      } else if (leave.manager1_id === req.user.id && leave.manager1_status !== 'pending') {
        return res.status(400).json({ code: 400, message: '您已审批过该请假' });
      } else {
        return res.status(403).json({ code: 403, message: '您无权审批该请假' });
      }
    } else {
      // 员工请假：admin 可作 manager1（无部门经理时）或 manager2
      if (!leave.manager1_id) {
        asManager1 = true;
      } else if (leave.manager1_status === 'approved' && !leave.manager2_id) {
        asManager2 = true;
      } else if (leave.manager1_id === req.user.id && leave.manager1_status !== 'pending') {
        return res.status(400).json({ code: 400, message: '您已审批过该请假' });
      } else {
        return res.status(403).json({ code: 403, message: '该请假暂不需要您审批' });
      }
    }
  }

  if (asManager1) {
    let finalStatus = status;
    // 经理审批员工请假：需等待 manager2 终审；管理员审批：直接终审
    if (req.user.role !== 'admin' && status === 'approved') {
      finalStatus = 'pending';
    }
    await run('UPDATE leaves SET manager1_id = ?, manager1_status = ?, manager1_reply = ?, status = ? WHERE id = ?',
      [req.user.id, status, reply || '', finalStatus, id]);
  } else if (asManager2) {
    await run('UPDATE leaves SET manager2_id = ?, manager2_status = ?, manager2_reply = ?, status = ? WHERE id = ?',
      [req.user.id, status, reply || '', status, id]);
  }

  res.json({ code: 200, message: '审批完成' });
};

exports.leaveStats = async (req, res) => {
  const d = new Date();
  const today = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const row = await get("SELECT COUNT(*) as count FROM leaves WHERE status = 'pending'");
  const todayRow = await get("SELECT COUNT(*) as count FROM leaves WHERE start_date <= ? AND end_date >= ? AND status = 'approved'", [today, today]);
  res.json({ code: 200, data: { pending: row.count, onLeaveToday: todayRow.count } });
};

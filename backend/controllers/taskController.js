const { get, run, all } = require('../config/database');

exports.myTasks = async (req, res) => {
  const tasks = await all(`
    SELECT t.*, u.real_name as creator_name
    FROM tasks t
    LEFT JOIN users u ON t.creator_id = u.id
    WHERE t.assignee_id = ?
    ORDER BY
      CASE t.status WHEN 'in_progress' THEN 1 WHEN 'pending' THEN 2 WHEN 'completed' THEN 3 END,
      t.created_at DESC
  `, [req.user.id]);
  res.json({ code: 200, data: tasks });
};

exports.allTasks = async (req, res) => {
  let sql = `
    SELECT t.*, u1.real_name as assignee_name, u1.role as assignee_role, u1.department,
           u2.real_name as creator_name
    FROM tasks t
    LEFT JOIN users u1 ON t.assignee_id = u1.id
    LEFT JOIN users u2 ON t.creator_id = u2.id
    WHERE 1=1
  `;
  const params = [];
  if (req.user.role === 'manager') {
    sql += ' AND (u1.role = ? OR t.creator_id = ?)';
    params.push('employee', req.user.id);
  }
  sql += ' ORDER BY t.created_at DESC';
  const tasks = await all(sql, params);
  res.json({ code: 200, data: tasks });
};

exports.createTask = async (req, res) => {
  const { title, description, assignee_id, priority, due_date } = req.body;
  if (!title || !assignee_id) {
    return res.status(400).json({ code: 400, message: '标题与受派人必填' });
  }
  const result = await run(`
    INSERT INTO tasks (title, description, assignee_id, creator_id, priority, due_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `, [title, description || '', assignee_id, req.user.id, priority || 'normal', due_date || null]);
  res.json({ code: 200, message: '任务创建成功', data: { id: result.lastID } });
};

exports.updateProgress = async (req, res) => {
  const { id } = req.params;
  const { progress, media, status: newStatus } = req.body;
  const task = await get('SELECT * FROM tasks WHERE id = ? AND assignee_id = ?', [id, req.user.id]);
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在或无权限' });

  const clean = (v) => v === undefined ? null : v;
  let status = task.status;
  let completedAt = task.completed_at;
  let p = task.progress;
  let m = task.media;

  if (media !== undefined) {
    m = typeof media === 'string' ? media : JSON.stringify(media);
  }

  if (newStatus === 'completed') {
    let mediaArr = [];
    try {
      mediaArr = m ? (typeof m === 'string' ? JSON.parse(m) : m) : [];
    } catch (e) {
      return res.status(400).json({ code: 400, message: '材料格式错误' });
    }
    if (!Array.isArray(mediaArr) || mediaArr.length === 0) {
      return res.status(400).json({ code: 400, message: '需要上传图片或视频才能标记完成' });
    }
    status = 'completed';
    p = 100;
    completedAt = new Date().toISOString();
  } else if (progress !== undefined) {
    const parsed = parseInt(progress);
    if (isNaN(parsed)) {
      return res.status(400).json({ code: 400, message: '进度必须是 0-100 的数字' });
    }
    p = Math.max(0, Math.min(100, parsed));
    status = p === 100 ? 'completed' : (p > 0 ? 'in_progress' : 'pending');
    completedAt = p === 100 ? new Date().toISOString() : null;
  }

  await run('UPDATE tasks SET progress = ?, status = ?, completed_at = ?, media = COALESCE(?, media), review_status = CASE WHEN ? = \'completed\' AND review_status = \'rejected\' THEN \'pending\' ELSE review_status END WHERE id = ?',
    [p, status, completedAt, clean(m), status, id]);
  res.json({ code: 200, message: status === 'completed' ? '任务已完成' : '进度更新成功' });
};

exports.deleteTask = async (req, res) => {
  const result = await run('DELETE FROM tasks WHERE id = ? AND creator_id = ?', [req.params.id, req.user.id]);
  if (result.changes === 0) {
    return res.status(404).json({ code: 404, message: '任务不存在或无权限删除' });
  }
  res.json({ code: 200, message: '任务已删除' });
};

exports.reviewTask = async (req, res) => {
  const { id } = req.params;
  const { review_status, manager_review } = req.body;
  if (!['approved', 'rejected'].includes(review_status)) {
    return res.status(400).json({ code: 400, message: '审核状态必须是 approved 或 rejected' });
  }
  const task = await get('SELECT * FROM tasks WHERE id = ?', [id]);
  if (!task) return res.status(404).json({ code: 404, message: '任务不存在' });
  if (task.status !== 'completed') {
    return res.status(400).json({ code: 400, message: '只能审核已完成的任务' });
  }
  if (task.review_status === 'approved') {
    return res.status(400).json({ code: 400, message: '该任务已审核通过，无法重复审核' });
  }
  let newStatus = task.status;
  if (review_status === 'rejected') {
    newStatus = 'in_progress';
  }
  await run('UPDATE tasks SET review_status = ?, manager_review = ?, status = ? WHERE id = ?',
    [review_status, manager_review || '', newStatus, id]);
  res.json({ code: 200, message: review_status === 'approved' ? '审核通过' : '已驳回，请重新完成' });
};

exports.taskStats = async (req, res) => {
  let baseWhere = '';
  const params = [];
  if (req.user.role === 'manager') {
    baseWhere = 'WHERE u.role = ? OR t.creator_id = ?';
    params.push('employee', req.user.id);
  }
  const sql = `
    SELECT
      COUNT(*) as total,
      SUM(CASE WHEN t.status = 'completed' THEN 1 ELSE 0 END) as completed,
      SUM(CASE WHEN t.status = 'in_progress' THEN 1 ELSE 0 END) as in_progress,
      SUM(CASE WHEN t.status = 'pending' THEN 1 ELSE 0 END) as pending,
      AVG(t.progress) as avg_progress
    FROM tasks t LEFT JOIN users u ON t.assignee_id = u.id ${baseWhere}
  `;
  const stats = await get(sql, params);

  const byDept = await all(`
    SELECT u.department, COUNT(*) as count, AVG(t.progress) as avg_progress
    FROM tasks t LEFT JOIN users u ON t.assignee_id = u.id
    ${baseWhere}
    GROUP BY u.department
  `, params);

  res.json({ code: 200, data: { ...stats, avg_progress: Math.round(stats.avg_progress || 0), byDept } });
};

const { get, run, all } = require('../config/database');

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function timeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
}

function toMinutes(t) {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

function subtractHour(t) {
  const [h, m] = t.split(':').map(Number);
  const nh = h - 1;
  return `${String(nh).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
}

async function getSettingsForRole(role) {
  const row = await get('SELECT * FROM attendance_settings WHERE target_role = ?', [role]);
  if (!row) {
    return {
      morning_start: '06:00', morning_end: '10:00',
      noon_start: '11:00', noon_end: '14:00',
      evening_start: '17:00', evening_end: '21:00',
      checkin_method: 'normal',
      checkin_password: '1234'
    };
  }
  return row;
}

function buildRanges(settings) {
  return {
    morning: { start: settings.morning_start, end: settings.morning_end },
    noon: { start: settings.noon_start, end: settings.noon_end },
    evening: { start: settings.evening_start, end: settings.evening_end }
  };
}

function buildWindows(settings) {
  return {
    morning: { open: subtractHour(settings.morning_start), end: settings.morning_end },
    noon: { open: subtractHour(settings.noon_start), end: settings.noon_end },
    evening: { open: subtractHour(settings.evening_start), end: settings.evening_end }
  };
}

function getWindowState(time, period, windows) {
  const mins = toMinutes(time);
  const openMins = toMinutes(windows[period].open);
  const endMins = toMinutes(windows[period].end);
  if (mins < openMins) return 'not_started';
  if (mins > endMins) return 'closed';
  return 'open';
}

function getPeriodStatus(time, period, ranges) {
  if (!time) return 'absent';
  const mins = toMinutes(time);
  const endMins = toMinutes(ranges[period].end);
  if (mins <= endMins) return 'normal';
  return 'late';
}

async function getTodayLeave(userId, date) {
  const row = await get(`
    SELECT id FROM leaves
    WHERE employee_id = ? AND status = 'approved'
      AND start_date <= ? AND end_date >= ?
    LIMIT 1
  `, [userId, date, date]);
  return !!row;
}

async function attachStatus(record, hasLeave, userRole) {
  if (!record) return record;
  const settings = await getSettingsForRole(userRole || 'employee');
  const ranges = buildRanges(settings);
  const windows = buildWindows(settings);
  const now = timeStr();
  const today = todayStr();
  const isToday = record.date === today;
  const isFuture = record.date > today;
  const periods = ['morning', 'noon', 'evening'];

  for (const period of periods) {
    const time = record[`${period}_time`];
    let windowState;
    if (isFuture) {
      windowState = 'not_started';
    } else if (isToday) {
      windowState = getWindowState(now, period, windows);
    } else {
      windowState = 'closed';
    }
    record[`${period}_window`] = windowState;
    if (hasLeave) {
      // 有审批通过的请假：该时段未打卡则显示请假，已打卡仍显示打卡状态
      if (time) {
        record[`${period}_status`] = getPeriodStatus(time, period, ranges);
      } else {
        record[`${period}_status`] = 'on_leave';
      }
    } else if (time) {
      record[`${period}_status`] = getPeriodStatus(time, period, ranges);
    } else {
      if (windowState === 'not_started') {
        record[`${period}_status`] = 'not_started';
      } else {
        record[`${period}_status`] = 'absent';
      }
    }
  }

  const statuses = [record.morning_status, record.noon_status, record.evening_status];
  if (hasLeave) record.status = 'on_leave';
  else if (statuses.includes('absent')) record.status = 'absent';
  else if (statuses.includes('late')) record.status = 'late';
  else if (statuses.includes('not_started')) record.status = 'not_started';
  else record.status = 'normal';
  const { checkin_password, ...publicSettings } = settings;
  record.settings = publicSettings;
  return record;
}

exports.checkin = async (req, res) => {
  const { period, password } = req.body;
  if (!['morning', 'noon', 'evening'].includes(period)) {
    return res.status(400).json({ code: 400, message: '时段参数错误' });
  }
  const settings = await getSettingsForRole(req.user.role);
  if (settings.checkin_method === 'password') {
    const expected = settings.checkin_password || '1234';
    if (!password || String(password) !== String(expected)) {
      return res.status(400).json({ code: 400, message: '打卡密码错误' });
    }
  }
  const windows = buildWindows(settings);
  const now = timeStr();
  const windowState = getWindowState(now, period, windows);
  if (windowState === 'not_started') {
    return res.status(400).json({ code: 400, message: '打卡尚未开始' });
  }
  if (windowState === 'closed') {
    return res.status(400).json({ code: 400, message: '打卡已结束' });
  }

  const date = todayStr();
  const time = now;
  const userId = req.user.id;

  let record = await get('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, date]);
  if (!record) {
    await run('INSERT OR IGNORE INTO attendance (user_id, date) VALUES (?, ?)', [userId, date]);
    record = await get('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [userId, date]);
  }
  const column = `${period}_time`;
  if (record[column]) {
    return res.status(400).json({ code: 400, message: `${period === 'morning' ? '早班' : period === 'noon' ? '中班' : '晚班'}已打卡` });
  }
  await run(`UPDATE attendance SET ${column} = ? WHERE id = ?`, [time, record.id]);

  record = await get('SELECT * FROM attendance WHERE id = ?', [record.id]);
  const hasLeave = await getTodayLeave(userId, date);
  const updated = await attachStatus(record, hasLeave, req.user.role);
  await run('UPDATE attendance SET status = ? WHERE id = ?', [updated.status, record.id]);

  res.json({ code: 200, message: '打卡成功', data: { time, period, status: updated[`${period}_status`] } });
};

exports.today = async (req, res) => {
  const date = todayStr();
  const record = await get('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [req.user.id, date]);
  const hasLeave = await getTodayLeave(req.user.id, date);
  const empty = { date, morning_time: null, noon_time: null, evening_time: null, morning_status: 'not_started', noon_status: 'not_started', evening_status: 'not_started', status: 'not_started' };
  res.json({ code: 200, data: await attachStatus(record || empty, hasLeave, req.user.role) });
};

exports.myHistory = async (req, res) => {
  const records = await all('SELECT * FROM attendance WHERE user_id = ? ORDER BY date DESC LIMIT 30', [req.user.id]);
  const result = [];
  for (const r of records) {
    const hasLeave = await getTodayLeave(req.user.id, r.date);
    result.push(await attachStatus(r, hasLeave, req.user.role));
  }
  res.json({ code: 200, data: result });
};

exports.allAttendance = async (req, res) => {
  const { date, role } = req.query;
  let userSql = 'SELECT id, real_name, username, role, department, position FROM users WHERE 1=1';
  const userParams = [];
  if (req.user.role === 'manager') {
    userSql += ' AND role = ?';
    userParams.push('employee');
  } else if (req.user.role === 'admin') {
    userSql += ' AND role IN (?, ?)';
    userParams.push('employee', 'manager');
  }
  if (role) {
    userSql += ' AND role = ?';
    userParams.push(role);
  }
  userSql += ' ORDER BY role, department, id';
  const users = await all(userSql, userParams);

  const result = [];
  const targetDate = date || todayStr();
  for (const user of users) {
    const attendance = date ? await get('SELECT * FROM attendance WHERE user_id = ? AND date = ?', [user.id, date]) : null;
    const record = attendance ? { ...user, ...attendance } : { ...user, date: targetDate, morning_time: null, noon_time: null, evening_time: null, status: null };
    const hasLeave = await getTodayLeave(user.id, targetDate);
    result.push(await attachStatus(record, hasLeave, user.role));
  }
  res.json({ code: 200, data: result });
};

exports.statistics = async (req, res) => {
  const date = todayStr();
  const total = await get("SELECT COUNT(*) as c FROM users WHERE role IN ('employee','manager')");
  const checkedIn = await get(`SELECT COUNT(DISTINCT user_id) as c FROM attendance WHERE date = ? AND morning_time IS NOT NULL`, [date]);
  res.json({ code: 200, data: { total: total.c, checkedIn: checkedIn.c, rate: total.c ? Math.round((checkedIn.c / total.c) * 100) : 0 } });
};

exports.getSettings = async (req, res) => {
  const { role } = req.query;
  const targetRole = role || 'employee';
  if (req.user.role === 'manager' && targetRole !== 'employee') {
    return res.status(403).json({ code: 403, message: '经理只能查看员工打卡设置' });
  }
  const settings = await getSettingsForRole(targetRole);
  res.json({ code: 200, data: settings });
};

exports.updateSettings = async (req, res) => {
  const { role, morning_start, morning_end, noon_start, noon_end, evening_start, evening_end, checkin_method, checkin_password } = req.body;
  const targetRole = role || 'employee';
  if (req.user.role === 'manager' && targetRole !== 'employee') {
    return res.status(403).json({ code: 403, message: '经理只能设置员工打卡方式' });
  }
  if (req.user.role === 'employee') {
    return res.status(403).json({ code: 403, message: '无权限' });
  }
  const clean = (v) => v === undefined ? null : v;

  const existing = await get('SELECT id FROM attendance_settings WHERE target_role = ?', [targetRole]);
  if (existing) {
    await run(`
      UPDATE attendance_settings SET
        morning_start = COALESCE(?, morning_start),
        morning_end = COALESCE(?, morning_end),
        noon_start = COALESCE(?, noon_start),
        noon_end = COALESCE(?, noon_end),
        evening_start = COALESCE(?, evening_start),
        evening_end = COALESCE(?, evening_end),
        checkin_method = COALESCE(?, checkin_method),
        checkin_password = COALESCE(?, checkin_password),
        updated_at = datetime('now','localtime')
      WHERE target_role = ?
    `, [clean(morning_start), clean(morning_end), clean(noon_start), clean(noon_end), clean(evening_start), clean(evening_end), clean(checkin_method), clean(checkin_password), targetRole]);
  } else {
    await run(`
      INSERT INTO attendance_settings (target_role, morning_start, morning_end, noon_start, noon_end, evening_start, evening_end, checkin_method, checkin_password)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [targetRole, morning_start || '06:00', morning_end || '10:00', noon_start || '11:00', noon_end || '14:00', evening_start || '17:00', evening_end || '21:00', checkin_method || 'normal', checkin_password || '1234']);
  }
  res.json({ code: 200, message: '打卡设置已更新' });
};

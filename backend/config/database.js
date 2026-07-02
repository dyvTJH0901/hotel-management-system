const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, '..', 'database.sqlite');

let db;
let SQL;

function saveDb() {
  try {
    const data = db.export();
    fs.writeFileSync(dbPath, Buffer.from(data));
  } catch (err) {
    console.error('保存数据库失败:', err.message);
  }
}

function run(sql, params = []) {
  try {
    db.run(sql, params);
  } catch (err) {
    console.error('SQL run error:', sql, err.message);
    throw err;
  }
  let lastID = 0;
  let changes = 0;
  try {
    const stmt = db.prepare("SELECT last_insert_rowid() as id, changes() as ch");
    stmt.step();
    const row = stmt.getAsObject();
    lastID = row.id;
    changes = row.ch;
    stmt.free();
  } catch (e) {}
  saveDb();
  return { lastID, changes };
}

function get(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const result = stmt.step() ? stmt.getAsObject() : undefined;
  stmt.free();
  return result;
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject());
  }
  stmt.free();
  return results;
}

function ensureColumn(table, column, def) {
  const cols = all(`PRAGMA table_info(${table})`);
  if (!cols.find(c => c.name === column)) {
    try {
      db.run(`ALTER TABLE ${table} ADD COLUMN ${column} ${def}`);
      console.log(`✅ 已添加列 ${table}.${column}`);
    } catch (e) {
      console.error(`❌ 添加列 ${table}.${column} 失败:`, e.message);
    }
  }
}

async function initTables() {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      real_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('employee','manager','admin')),
      phone TEXT,
      avatar TEXT,
      department TEXT,
      position TEXT,
      email TEXT,
      employee_no TEXT UNIQUE,
      status INTEGER DEFAULT 1,
      status_reason TEXT,
      bg_color TEXT DEFAULT '#f0f5ff',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
  ensureColumn('users', 'employee_no', 'TEXT');
  ensureColumn('users', 'status', 'INTEGER DEFAULT 1');
  ensureColumn('users', 'status_reason', 'TEXT');
  ensureColumn('users', 'bg_color', "TEXT DEFAULT '#f0f5ff'");
  try { db.run('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_employee_no ON users(employee_no)'); } catch (e) {}

  db.run(`
    CREATE TABLE IF NOT EXISTS attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      date TEXT NOT NULL,
      morning_time TEXT,
      noon_time TEXT,
      evening_time TEXT,
      status TEXT DEFAULT 'normal',
      UNIQUE(user_id, date)
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS tasks (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      description TEXT,
      assignee_id INTEGER NOT NULL,
      creator_id INTEGER NOT NULL,
      status TEXT DEFAULT 'pending',
      priority TEXT DEFAULT 'normal',
      due_date TEXT,
      progress INTEGER DEFAULT 0,
      completed_at TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
  ensureColumn('tasks', 'media', 'TEXT');
  ensureColumn('tasks', 'review_status', "TEXT DEFAULT 'pending'");
  ensureColumn('tasks', 'manager_review', 'TEXT');

  db.run(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender_id INTEGER NOT NULL,
      receiver_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      type TEXT DEFAULT 'feedback',
      is_read INTEGER DEFAULT 0,
      parent_id INTEGER,
      is_deleted INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
  ensureColumn('messages', 'is_deleted', 'INTEGER DEFAULT 0');
  db.run(`
    CREATE TABLE IF NOT EXISTS leaves (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      leave_type TEXT DEFAULT 'personal',
      reason TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      manager_id INTEGER,
      manager_reply TEXT,
      manager1_id INTEGER,
      manager1_status TEXT DEFAULT 'pending',
      manager1_reply TEXT,
      manager2_id INTEGER,
      manager2_status TEXT DEFAULT 'pending',
      manager2_reply TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
  ensureColumn('leaves', 'manager1_id', 'INTEGER');
  ensureColumn('leaves', 'manager1_status', "TEXT DEFAULT 'pending'");
  ensureColumn('leaves', 'manager1_reply', 'TEXT');
  ensureColumn('leaves', 'manager2_id', 'INTEGER');
  ensureColumn('leaves', 'manager2_status', "TEXT DEFAULT 'pending'");
  ensureColumn('leaves', 'manager2_reply', 'TEXT');

  // 为旧数据补全 employee_no（按角色区分前缀）
  try {
    const rolePrefix = { admin: 'Ad', manager: 'Mi', employee: 'Em' };
    const usersWithoutNo = all("SELECT id, role FROM users WHERE employee_no IS NULL OR employee_no = ''");
    const counters = { admin: 1001, manager: 1001, employee: 1001 };
    for (const u of usersWithoutNo) {
      const prefix = rolePrefix[u.role] || 'Em';
      const eno = prefix + counters[u.role]++;
      run("UPDATE users SET employee_no = ? WHERE id = ?", [eno, u.id]);
    }
  } catch (e) {
    console.error('补全 employee_no 失败:', e.message);
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS complaints (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employee_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      status TEXT DEFAULT 'pending',
      admin_id INTEGER,
      admin_reply TEXT,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS friend_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_id INTEGER NOT NULL,
      to_id INTEGER NOT NULL,
      message TEXT,
      status TEXT DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS friends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      friend_id INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS announcements (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      publisher_id INTEGER NOT NULL,
      is_important INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
  db.run(`
    CREATE TABLE IF NOT EXISTS attendance_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      target_role TEXT NOT NULL UNIQUE,
      morning_start TEXT DEFAULT '06:00',
      morning_end TEXT DEFAULT '10:00',
      noon_start TEXT DEFAULT '11:00',
      noon_end TEXT DEFAULT '14:00',
      evening_start TEXT DEFAULT '17:00',
      evening_end TEXT DEFAULT '21:00',
      updated_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `);
  ensureColumn('attendance_settings', 'checkin_method', "TEXT DEFAULT 'normal'");
  ensureColumn('attendance_settings', 'checkin_password', "TEXT DEFAULT '1234'");
  saveDb();
}

async function seedData() {
  const row = get('SELECT COUNT(*) as c FROM users');
  if (row.c > 0) return;

  const password = bcrypt.hashSync('123456', 10);

  const rolePrefix = { admin: 'Ad', manager: 'Mi', employee: 'Em' };
  const empNoCounters = { admin: 1001, manager: 1001, employee: 1001 };
  const insertUser = (u, p, r, n, ph, d, pos, em) => {
    const prefix = rolePrefix[r] || 'Em';
    const eno = prefix + empNoCounters[r]++;
    run('INSERT INTO users (username, password, real_name, role, phone, department, position, email, employee_no) VALUES (?,?,?,?,?,?,?,?,?)',
      [u, p, n, r, ph, d, pos, em, eno]);
  };

  insertUser('admin', password, 'admin', '系统管理员', '13800000001', '管理部', '总经理', 'admin@hotel.com');
  insertUser('manager01', password, 'manager', '张经理', '13800000002', '前台部', '部门经理', 'manager01@hotel.com');
  insertUser('manager02', password, 'manager', '李经理', '13800000003', '客房部', '部门经理', 'manager02@hotel.com');
  insertUser('employee01', password, 'employee', '王小明', '13900000001', '前台部', '前台接待', 'emp01@hotel.com');
  insertUser('employee02', password, 'employee', '刘晓红', '13900000002', '前台部', '前台接待', 'emp02@hotel.com');
  insertUser('employee03', password, 'employee', '陈大伟', '13900000003', '客房部', '客房服务员', 'emp03@hotel.com');
  insertUser('employee04', password, 'employee', '赵丽丽', '13900000004', '客房部', '客房服务员', 'emp04@hotel.com');
  insertUser('employee05', password, 'employee', '孙强', '13900000005', '餐饮部', '餐厅服务员', 'emp05@hotel.com');

  function toDateStr(d) {
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  const today = new Date();
  const employeeIds = [4, 5, 6, 7, 8, 2, 3];
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = toDateStr(d);
    for (const uid of employeeIds) {
      const morning = Math.random() > 0.1 ? '08:' + String(Math.floor(Math.random() * 30)).padStart(2, '0') : null;
      const noon = Math.random() > 0.1 ? '12:' + String(Math.floor(Math.random() * 30)).padStart(2, '0') : null;
      const evening = Math.random() > 0.1 ? '18:' + String(Math.floor(Math.random() * 30)).padStart(2, '0') : null;
      const status = (morning && noon && evening) ? 'normal' : 'absent';
      run('INSERT OR IGNORE INTO attendance (user_id, date, morning_time, noon_time, evening_time, status) VALUES (?,?,?,?,?,?)',
        [uid, dateStr, morning, noon, evening, status]);
    }
  }

  const tasksData = [
    ['前台清洁与盘点', '完成大堂前台区域清洁并盘点物资', 4, 2, 'in_progress', 'high', '今日18:00', 60],
    ['VIP客户接待', '接待今日抵店的VIP客户', 5, 2, 'in_progress', 'high', '今日20:00', 30],
    ['客房整理-3楼', '完成3楼所有空房的标准整理', 6, 3, 'in_progress', 'normal', '今日15:00', 80],
    ['客房整理-4楼', '完成4楼所有空房的标准整理', 7, 3, 'pending', 'normal', '今日17:00', 0],
    ['餐厅备餐', '准备晚餐时段所需食材与餐具', 8, 2, 'completed', 'normal', '今日17:00', 100],
    ['月度报表统计', '汇总本月运营数据', 2, 1, 'in_progress', 'high', '本月底', 45],
    ['员工培训计划', '制定下月新员工培训方案', 3, 1, 'pending', 'normal', '下周', 0],
  ];
  for (const t of tasksData) {
    run('INSERT INTO tasks (title, description, assignee_id, creator_id, status, priority, due_date, progress) VALUES (?,?,?,?,?,?,?,?)', t);
  }

  run('INSERT INTO messages (sender_id, receiver_id, title, content, type) VALUES (?,?,?,?,?)',
    [4, 2, '前台设备故障反馈', '前台2号机扫描仪偶发故障，请协助处理。', 'feedback']);
  run('INSERT INTO messages (sender_id, receiver_id, title, content, type) VALUES (?,?,?,?,?)',
    [6, 3, '布草供应不足', '3楼布草数量短缺,请补充。', 'feedback']);
  run('INSERT INTO messages (sender_id, receiver_id, title, content, type) VALUES (?,?,?,?,?)',
    [2, 1, '前台部周报', '本周接待客户128批次,客房入住率87%。', 'feedback']);

  run('INSERT INTO leaves (employee_id, start_date, end_date, leave_type, reason, status) VALUES (?,?,?,?,?,?)',
    [5, '2026-04-28', '2026-04-29', 'personal', '家中有事需处理', 'pending']);
  run('INSERT INTO leaves (employee_id, start_date, end_date, leave_type, reason, status) VALUES (?,?,?,?,?,?)',
    [7, '2026-05-01', '2026-05-03', 'annual', '年假出游', 'pending']);

  run('INSERT INTO complaints (employee_id, title, content, status) VALUES (?,?,?,?)',
    [6, '休息时间不足', '近期排班高峰,希望调整轮休安排。', 'pending']);

  run(`INSERT OR IGNORE INTO attendance_settings (target_role, morning_start, morning_end, noon_start, noon_end, evening_start, evening_end)
    VALUES ('employee', '06:00', '10:00', '11:00', '14:00', '17:00', '21:00')`);
  run(`INSERT OR IGNORE INTO attendance_settings (target_role, morning_start, morning_end, noon_start, noon_end, evening_start, evening_end)
    VALUES ('manager', '06:00', '10:00', '11:00', '14:00', '17:00', '21:00')`);

  console.log('✅ 数据库初始化与种子数据播种完成');
}

async function init() {
  SQL = await initSqlJs();
  if (fs.existsSync(dbPath)) {
    const filebuffer = fs.readFileSync(dbPath);
    db = new SQL.Database(filebuffer);
  } else {
    db = new SQL.Database();
  }
  await initTables();
  await seedData();
}

module.exports = { db: () => db, run, get, all, init };

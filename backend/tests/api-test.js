/**
 * 酒店管理系统全功能 API 测试
 * 覆盖：认证、用户、考勤、任务、消息、请假、投诉、好友、公告、仪表盘
 */
const http = require('http');

const BASE = 'http://localhost:3000';

let pass = 0, fail = 0;
const failures = [];

function request(method, path, body, token) {
  return new Promise((resolve) => {
    const url = new URL(BASE + path);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const req = http.request({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method,
      headers,
    }, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data) }); }
        catch (e) { resolve({ status: res.statusCode, body: data }); }
      });
    });
    req.on('error', (e) => resolve({ status: 0, body: { error: e.message } }));
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

function assert(name, cond, info = '') {
  if (cond) { pass++; console.log('  ✅', name); }
  else { fail++; failures.push({ name, info }); console.log('  ❌', name, info); }
}

async function login(username, password) {
  const r = await request('POST', '/api/auth/login', { username, password });
  return r.body && r.body.data ? r.body.data.token : null;
}

(async () => {
  console.log('\n========== 1. 认证模块 ==========');
  const adminToken = await login('admin', '123456');
  assert('admin 登录', !!adminToken);
  const mgr01Token = await login('manager01', '123456');
  assert('manager01 登录', !!mgr01Token);
  const mgr02Token = await login('manager02', '123456');
  assert('manager02 登录', !!mgr02Token);
  const empToken = await login('employee01', '123456');
  assert('employee01 登录', !!empToken);
  const emp02Token = await login('employee02', '123456');
  assert('employee02 登录', !!emp02Token);

  let r;

  r = await request('POST', '/api/auth/login', { username: 'admin', password: 'wrong' });
  assert('错误密码拒绝', r.status === 401);

  r = await request('POST', '/api/auth/login', { username: 'nouser', password: '123456' });
  assert('不存在用户拒绝', r.status === 401);

  r = await request('POST', '/api/auth/login', {});
  assert('缺参拒绝', r.status === 400);

  r = await request('GET', '/api/auth/me', null, empToken);
  assert('获取当前用户', r.status === 200 && r.body.data.username === 'employee01');

  r = await request('GET', '/api/auth/me');
  assert('未登录拒绝', r.status === 401);

  r = await request('GET', '/api/auth/me', null, 'fake-token');
  assert('伪造 token 拒绝', r.status === 401);

  r = await request('PUT', '/api/auth/profile', { phone: '13900000099', bg_color: '#e8f4ff' }, empToken);
  assert('更新个人资料', r.status === 200);

  r = await request('POST', '/api/auth/forgot-password', { username: 'employee01', phone: '13900000099' });
  assert('重置密码（手机号匹配）', r.status === 200);

  r = await request('POST', '/api/auth/forgot-password', { username: 'employee01', phone: 'wrong' });
  assert('重置密码（手机号不匹配）拒绝', r.status === 400);

  // 重新登录拿新 token（已重置密码）
  const empToken2 = await login('employee01', '123456');
  assert('重置后重新登录', !!empToken2);

  r = await request('POST', '/api/auth/change-password', { oldPassword: '123456', newPassword: 'newpass123' }, empToken2);
  assert('修改密码成功', r.status === 200);

  r = await request('POST', '/api/auth/login', { username: 'employee01', password: 'newpass123' });
  assert('新密码可登录', r.status === 200);

  // 改回原密码以免影响后续
  const empToken3 = await login('employee01', 'newpass123');
  r = await request('POST', '/api/auth/change-password', { oldPassword: 'newpass123', newPassword: '123456' }, empToken3);
  assert('恢复原密码', r.status === 200);

  r = await request('POST', '/api/auth/change-password', { oldPassword: 'wrong', newPassword: 'whatever' }, empToken);
  assert('旧密码错误拒绝', r.status === 400);

  r = await request('POST', '/api/auth/change-password', { oldPassword: '123456', newPassword: 'a' }, empToken);
  assert('新密码过短拒绝', r.status === 400);

  console.log('\n========== 2. 用户模块 ==========');
  r = await request('GET', '/api/users', null, adminToken);
  assert('admin 获取用户列表', r.status === 200 && Array.isArray(r.body.data));
  const initialUserCount = r.body.data.length;

  r = await request('GET', '/api/users?role=employee', null, adminToken);
  assert('按角色筛选用户', r.status === 200 && r.body.data.every(u => u.role === 'employee'));

  r = await request('GET', '/api/users', null, mgr01Token);
  assert('manager 只能看到员工', r.status === 200 && r.body.data.every(u => u.role === 'employee'));

  r = await request('GET', '/api/users', null, empToken);
  assert('employee 也能调用 list（无报错）', r.status === 200);

  r = await request('GET', '/api/users/4', null, adminToken);
  assert('admin 查看用户详情', r.status === 200 && r.body.data.id === 4);

  r = await request('GET', '/api/users/9999', null, adminToken);
  assert('查不存在用户 → 404', r.status === 404);

  r = await request('POST', '/api/users', {
    username: 'testuser_' + Date.now(),
    real_name: '测试员',
    role: 'employee',
    department: '测试部',
    position: '测试岗',
    email: 't@h.com',
    phone: '13800000999'
  }, adminToken);
  assert('admin 创建用户', r.status === 200);
  const newUserId = r.body.data.id;

  r = await request('POST', '/api/users', { username: 'admin', real_name: 'x', role: 'employee' }, adminToken);
  assert('重复用户名拒绝', r.status === 400);

  r = await request('POST', '/api/users', { username: 'no_role', real_name: 'x' }, adminToken);
  assert('缺角色拒绝', r.status === 400);

  r = await request('POST', '/api/users', { username: 'x', real_name: 'x', role: 'employee' }, mgr01Token);
  assert('manager 无权创建用户', r.status === 403);

  r = await request('PUT', `/api/users/${newUserId}`, { real_name: '已改名', department: '后端部' }, adminToken);
  assert('admin 修改用户', r.status === 200);

  r = await request('PUT', `/api/users/${newUserId}/reset-password`, {}, adminToken);
  assert('admin 重置用户密码', r.status === 200);

  r = await request('DELETE', `/api/users/${newUserId}`, null, adminToken);
  assert('admin 删除用户', r.status === 200);

  console.log('\n========== 3. 考勤模块 ==========');
  r = await request('GET', '/api/attendance/today', null, empToken);
  assert('查看今日考勤', r.status === 200);

  r = await request('GET', '/api/attendance/my-history', null, empToken);
  assert('查看个人考勤历史', r.status === 200 && Array.isArray(r.body.data));

  r = await request('GET', '/api/attendance/statistics', null, adminToken);
  assert('考勤统计', r.status === 200 && typeof r.body.data.rate === 'number');

  r = await request('POST', '/api/attendance/checkin', { period: 'invalid' }, empToken);
  assert('错误时段拒绝', r.status === 400);

  r = await request('POST', '/api/attendance/checkin', { period: 'morning' }, empToken);
  assert('打卡返回（成功 / 已结束 / 已打卡 都接受）',
    r.status === 200 || (r.status === 400 && /打卡|已/.test(r.body.message)));

  r = await request('GET', '/api/attendance/all', null, adminToken);
  assert('admin 查看全员考勤', r.status === 200 && Array.isArray(r.body.data));

  r = await request('GET', '/api/attendance/all?role=employee', null, mgr01Token);
  assert('manager 查看员工考勤', r.status === 200);

  r = await request('GET', '/api/attendance/all', null, empToken);
  assert('employee 无权查看全员考勤', r.status === 403);

  r = await request('GET', '/api/attendance/settings', null, adminToken);
  assert('查看打卡设置', r.status === 200);

  r = await request('PUT', '/api/attendance/settings', {
    role: 'employee',
    morning_start: '06:00', morning_end: '10:30',
    noon_start: '11:00', noon_end: '14:00',
    evening_start: '17:00', evening_end: '21:00'
  }, adminToken);
  assert('admin 更新打卡设置', r.status === 200);

  r = await request('PUT', '/api/attendance/settings', { role: 'manager' }, mgr01Token);
  assert('manager 不能改 manager 设置', r.status === 403);

  r = await request('PUT', '/api/attendance/settings', { role: 'employee', morning_end: '10:00' }, mgr01Token);
  assert('manager 改 employee 打卡设置', r.status === 200);

  r = await request('PUT', '/api/attendance/settings', { role: 'employee' }, empToken);
  assert('employee 无权修改打卡设置', r.status === 403);

  console.log('\n========== 4. 任务模块 ==========');
  r = await request('GET', '/api/tasks/my', null, empToken);
  assert('查看我的任务', r.status === 200 && Array.isArray(r.body.data));

  r = await request('GET', '/api/tasks/all', null, adminToken);
  assert('admin 查看所有任务', r.status === 200);

  r = await request('GET', '/api/tasks/all', null, mgr01Token);
  assert('manager 查看任务', r.status === 200);

  r = await request('GET', '/api/tasks/all', null, empToken);
  assert('employee 无权 all', r.status === 403);

  r = await request('POST', '/api/tasks', {
    title: '测试任务_' + Date.now(),
    description: '由测试脚本创建',
    assignee_id: 4,
    priority: 'normal',
    due_date: '今日18:00'
  }, mgr01Token);
  assert('manager 创建任务', r.status === 200);
  const newTaskId = r.body.data.id;

  r = await request('POST', '/api/tasks', { title: 'X' }, mgr01Token);
  assert('缺受派人拒绝', r.status === 400);

  r = await request('POST', '/api/tasks', { title: 'X', assignee_id: 4 }, empToken);
  assert('employee 无权创建任务', r.status === 403);

  r = await request('PUT', `/api/tasks/${newTaskId}/progress`, { progress: 50 }, empToken);
  assert('员工更新进度', r.status === 200);

  r = await request('PUT', `/api/tasks/${newTaskId}/progress`, { progress: 'abc' }, empToken);
  assert('非法进度拒绝', r.status === 400);

  r = await request('PUT', `/api/tasks/${newTaskId}/progress`, { status: 'completed' }, empToken);
  assert('未上传素材直接 completed → 400', r.status === 400);

  r = await request('PUT', `/api/tasks/${newTaskId}/progress`, { status: 'completed', media: ['/img/a.png'] }, empToken);
  assert('上传素材后完成', r.status === 200);

  r = await request('PUT', `/api/tasks/${newTaskId}/review`, { review_status: 'approved', manager_review: '不错' }, mgr01Token);
  assert('manager 审核通过', r.status === 200);

  r = await request('PUT', `/api/tasks/${newTaskId}/review`, { review_status: 'rejected' }, empToken);
  assert('employee 不能审核', r.status === 403);

  r = await request('PUT', `/api/tasks/${newTaskId}/review`, { review_status: 'invalid' }, mgr01Token);
  assert('非法 review 状态拒绝', r.status === 400);

  r = await request('GET', '/api/tasks/stats', null, adminToken);
  assert('admin 任务统计', r.status === 200 && typeof r.body.data.total === 'number');

  r = await request('GET', '/api/tasks/stats', null, mgr01Token);
  assert('manager 任务统计', r.status === 200);

  r = await request('DELETE', `/api/tasks/${newTaskId}`, null, mgr01Token);
  assert('manager 删除自己创建的任务', r.status === 200);

  r = await request('DELETE', '/api/tasks/99999', null, adminToken);
  assert('删除不存在任务 → 404', r.status === 404);

  console.log('\n========== 5. 消息模块 ==========');
  r = await request('GET', '/api/messages/inbox', null, empToken);
  assert('查看收件箱', r.status === 200);

  r = await request('GET', '/api/messages/outbox', null, empToken);
  assert('查看发件箱', r.status === 200);

  r = await request('GET', '/api/messages/unread-count', null, empToken);
  assert('未读数量', r.status === 200 && typeof r.body.data.count === 'number');

  r = await request('POST', '/api/messages', {
    receiver_id: 2,
    title: '测试消息',
    content: '由脚本生成',
    type: 'feedback'
  }, empToken);
  assert('发送消息', r.status === 200);
  const msgId = r.body.data.id;

  r = await request('POST', '/api/messages', { title: 'X' }, empToken);
  assert('缺接收人拒绝', r.status === 400);

  r = await request('GET', '/api/messages/conversation?with_id=2', null, empToken);
  assert('对话历史', r.status === 200 && Array.isArray(r.body.data));

  r = await request('PUT', `/api/messages/${msgId}/read`, {}, mgr01Token);
  assert('标记已读', r.status === 200);

  console.log('\n========== 6. 请假模块 ==========');
  r = await request('POST', '/api/leaves', {
    start_date: '2026-05-10',
    end_date: '2026-05-12',
    leave_type: 'personal',
    reason: '回家办事'
  }, empToken);
  assert('员工提交请假', r.status === 200);
  const leaveId = r.body.data.id;

  r = await request('POST', '/api/leaves', { start_date: '2026-05-10' }, empToken);
  assert('缺字段拒绝', r.status === 400);

  r = await request('POST', '/api/leaves', { start_date: '2026-05-15', end_date: '2026-05-10', reason: 'x' }, empToken);
  assert('开始晚于结束拒绝', r.status === 400);

  r = await request('GET', '/api/leaves/my', null, empToken);
  assert('我的请假', r.status === 200);

  r = await request('GET', '/api/leaves/pending', null, mgr01Token);
  assert('manager 待审请假列表', r.status === 200);

  r = await request('GET', '/api/leaves/all', null, adminToken);
  assert('admin 所有请假', r.status === 200);

  r = await request('GET', '/api/leaves/all', null, empToken);
  assert('employee 无权全部请假', r.status === 403);

  r = await request('GET', '/api/leaves/stats', null, adminToken);
  assert('请假统计', r.status === 200);

  r = await request('PUT', `/api/leaves/${leaveId}/approve`, { status: 'approved', reply: '同意' }, mgr01Token);
  assert('manager01 审批1（前台部）', r.status === 200);

  r = await request('PUT', `/api/leaves/${leaveId}/approve`, { status: 'approved', reply: '同意' }, mgr01Token);
  assert('同一 manager 重复审批拒绝', r.status === 400);

  r = await request('PUT', '/api/leaves/99999/approve', { status: 'approved' }, mgr01Token);
  assert('审批不存在的请假 → 404', r.status === 404);

  console.log('\n========== 7. 投诉模块 ==========');
  r = await request('POST', '/api/complaints', { title: '测试投诉', content: '测试内容' }, empToken);
  assert('员工提交投诉', r.status === 200);
  const complaintId = r.body.data.id;

  r = await request('POST', '/api/complaints', { title: 'x' }, empToken);
  assert('缺内容拒绝', r.status === 400);

  r = await request('GET', '/api/complaints/my', null, empToken);
  assert('我的投诉', r.status === 200);

  r = await request('GET', '/api/complaints/all', null, adminToken);
  assert('admin 所有投诉', r.status === 200);

  r = await request('GET', '/api/complaints/pending', null, adminToken);
  assert('admin 待处理投诉', r.status === 200);

  r = await request('GET', '/api/complaints/all', null, mgr01Token);
  assert('manager 无权全部投诉', r.status === 403);

  r = await request('PUT', `/api/complaints/${complaintId}/reply`, { reply: '已处理' }, adminToken);
  assert('admin 回复投诉', r.status === 200);

  r = await request('PUT', `/api/complaints/${complaintId}/reply`, { reply: 'x' }, mgr01Token);
  assert('manager 不能回复', r.status === 403);

  console.log('\n========== 8. 仪表盘 ==========');
  r = await request('GET', '/api/dashboard/stats', null, adminToken);
  assert('admin 仪表盘', r.status === 200 && typeof r.body.data.empCount === 'number');

  r = await request('GET', '/api/dashboard/stats', null, mgr01Token);
  assert('manager 仪表盘', r.status === 200);

  r = await request('GET', '/api/dashboard/stats', null, empToken);
  assert('employee 仪表盘', r.status === 200);

  r = await request('GET', '/api/dashboard/attendance-trend', null, adminToken);
  assert('打卡趋势', r.status === 200 && Array.isArray(r.body.data));

  r = await request('GET', '/api/dashboard/task-completion', null, adminToken);
  assert('任务完成度', r.status === 200);

  console.log('\n========== 9. 公告模块 ==========');
  r = await request('GET', '/api/announcements', null, empToken);
  assert('公告列表', r.status === 200);

  r = await request('POST', '/api/announcements', { title: '测试公告', content: '内容', is_important: 1 }, adminToken);
  assert('admin 发布公告', r.status === 200);
  const annId = r.body.data.id;

  r = await request('POST', '/api/announcements', { title: 'X' }, adminToken);
  assert('公告缺内容拒绝', r.status === 400);

  r = await request('POST', '/api/announcements', { title: 'X', content: 'X' }, empToken);
  assert('employee 无权发布公告', r.status === 403);

  r = await request('GET', `/api/announcements/${annId}`, null, empToken);
  assert('查看公告详情', r.status === 200);

  r = await request('GET', '/api/announcements/99999', null, empToken);
  assert('不存在公告 → 404', r.status === 404);

  console.log('\n========== 10. 好友模块 ==========');
  r = await request('GET', '/api/friends/search?employee_no=Em1002', null, empToken);
  assert('按员工号搜索', r.status === 200 && r.body.data.employee_no === 'Em1002');

  r = await request('GET', '/api/friends/search?employee_no=NONE', null, empToken);
  assert('搜索不存在 → 404', r.status === 404);

  r = await request('GET', '/api/friends/search?employee_no=Em1001', null, empToken);
  assert('搜索自己 → 400', r.status === 400);

  r = await request('GET', '/api/friends/search', null, empToken);
  assert('未传员工号 → 400', r.status === 400);

  r = await request('POST', '/api/friends/request', { to_id: 5, message: '加个好友' }, empToken);
  assert('发起好友申请', r.status === 200 || r.status === 400);

  r = await request('GET', '/api/friends/requests', null, emp02Token);
  assert('查看待处理申请', r.status === 200);
  const reqList = r.body.data;

  if (reqList.length > 0) {
    r = await request('PUT', `/api/friends/requests/${reqList[0].id}`, { status: 'approved' }, emp02Token);
    assert('同意好友申请', r.status === 200);

    r = await request('GET', '/api/friends/my', null, empToken);
    assert('我的好友列表', r.status === 200);

    r = await request('POST', '/api/friends/chat', { receiver_id: 5, content: 'hi' }, empToken);
    assert('发送好友消息', r.status === 200);

    r = await request('GET', '/api/friends/chat?friend_id=5', null, empToken);
    assert('好友聊天历史', r.status === 200 && Array.isArray(r.body.data));
  }

  r = await request('PUT', '/api/friends/requests/99999', { status: 'approved' }, empToken);
  assert('处理不存在申请 → 404', r.status === 404);

  r = await request('PUT', '/api/friends/requests/1', { status: 'invalid' }, empToken);
  assert('非法状态 → 400', r.status === 400);

  console.log('\n=========================================');
  console.log(`✅ 通过：${pass}`);
  console.log(`❌ 失败：${fail}`);
  if (failures.length) {
    console.log('\n失败详情：');
    failures.forEach(f => console.log('  -', f.name, ':', f.info));
  }
  process.exit(fail > 0 ? 1 : 0);
})();

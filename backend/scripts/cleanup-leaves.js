const { init, run, all } = require('../config/database');

async function cleanup() {
  await init();

  // 查找重复记录：相同员工、相同日期范围的请假，只保留最新的一条
  const duplicates = all(`
    SELECT employee_id, start_date, end_date, COUNT(*) as cnt, MAX(id) as max_id
    FROM leaves
    GROUP BY employee_id, start_date, end_date
    HAVING cnt > 1
  `);

  for (const d of duplicates) {
    const res = run(
      'DELETE FROM leaves WHERE employee_id = ? AND start_date = ? AND end_date = ? AND id != ?',
      [d.employee_id, d.start_date, d.end_date, d.max_id]
    );
    console.log(`清理重复请假: 员工=${d.employee_id}, 日期=${d.start_date}~${d.end_date}, 删除=${res.changes}条, 保留id=${d.max_id}`);
  }

  // 修复历史不一致数据：若 manager1_status 为 approved/rejected 但 manager1_id 为空，则重置 manager1_status
  run(`UPDATE leaves SET manager1_status = 'pending' WHERE manager1_id IS NULL AND manager1_status != 'pending'`);

  // 修复历史不一致数据：若 status 为 approved/rejected 但 manager1_id 为空，则重置为 pending
  run(`UPDATE leaves SET status = 'pending' WHERE manager1_id IS NULL AND status != 'pending'`);

  // 对于 manager1_status=approved 且 status=approved 但 manager2 未审批的旧数据，保持现状即可（旧逻辑产物）

  const remaining = all('SELECT id, employee_id, start_date, end_date, status, manager1_id, manager1_status, manager2_id, manager2_status FROM leaves');
  console.log('清理后剩余请假记录:', remaining.length);
  for (const r of remaining) {
    console.log(`  id=${r.id} emp=${r.employee_id} ${r.start_date}~${r.end_date} status=${r.status} m1=${r.manager1_id}/${r.manager1_status} m2=${r.manager2_id}/${r.manager2_status}`);
  }

  process.exit(0);
}

cleanup().catch(e => {
  console.error(e);
  process.exit(1);
});

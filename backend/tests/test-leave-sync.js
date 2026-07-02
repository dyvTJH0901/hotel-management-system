const axios = require('axios');

const API = 'http://localhost:3000';

async function login(username, password) {
  const res = await axios.post(`${API}/api/auth/login`, { username, password });
  return res.data.data.token;
}

async function getLeaves(token) {
  const res = await axios.get(`${API}/api/leaves/all`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data.data;
}

async function approveLeave(token, id, status) {
  const res = await axios.put(`${API}/api/leaves/${id}/approve`, { status, reply: status }, {
    headers: { Authorization: `Bearer ${token}` }
  });
  return res.data;
}

async function test() {
  try {
    console.log('=== 测试两个经理请假审批同步 ===\n');

    // 1. 张经理登录
    const zhangToken = await login('manager01', '123456');
    console.log('张经理登录成功');

    // 2. 李经理登录
    const liToken = await login('manager02', '123456');
    console.log('李经理登录成功\n');

    // 3. 张经理查看 allLeaves
    const zhangLeaves = await getLeaves(zhangToken);
    console.log('张经理看到的请假记录:');
    for (const l of zhangLeaves) {
      console.log(`  [${l.id}] ${l.employee_name} (${l.department}) ${l.start_date}~${l.end_date} | 一级:${l.manager1_name||'-'}/${l.manager1_status} 二级:${l.manager2_name||'-'}/${l.manager2_status} | 总状态:${l.status}`);
    }

    // 4. 李经理查看 allLeaves
    const liLeaves = await getLeaves(liToken);
    console.log('\n李经理看到的请假记录:');
    for (const l of liLeaves) {
      console.log(`  [${l.id}] ${l.employee_name} (${l.department}) ${l.start_date}~${l.end_date} | 一级:${l.manager1_name||'-'}/${l.manager1_status} 二级:${l.manager2_name||'-'}/${l.manager2_status} | 总状态:${l.status}`);
    }

    // 5. 验证同步：两个经理都应该看到 id=1 和 id=2
    const zhangIds = zhangLeaves.map(l => l.id);
    const liIds = liLeaves.map(l => l.id);
    console.log('\n同步验证:');
    console.log(`  张经理能看到记录: ${zhangIds.join(',')}`);
    console.log(`  李经理能看到记录: ${liIds.join(',')}`);

    const hasId1ForZhang = zhangIds.includes(1);
    const hasId2ForZhang = zhangIds.includes(2);
    const hasId1ForLi = liIds.includes(1);
    const hasId2ForLi = liIds.includes(2);

    if (hasId1ForZhang && hasId2ForZhang && hasId1ForLi && hasId2ForLi) {
      console.log('  ✅ 两个经理都能看到对方的待审批记录，同步正常');
    } else {
      console.log('  ❌ 同步异常');
    }

    // 6. 测试二级审批：李经理作为 manager2 审批 id=1（刘晓红，前台部，已由张经理一级审批）
    console.log('\n=== 测试二级审批 ===');
    console.log('李经理尝试审批 id=1（刘晓红，已由张经理一级同意）...');
    const approveRes = await approveLeave(liToken, 1, 'approved');
    console.log(`  结果: ${approveRes.message}`);

    // 7. 验证审批后状态
    const zhangLeavesAfter = await getLeaves(zhangToken);
    const record1After = zhangLeavesAfter.find(l => l.id === 1);
    console.log(`  审批后状态: 一级=${record1After.manager1_name}/${record1After.manager1_status} 二级=${record1After.manager2_name}/${record1After.manager2_status} 总状态=${record1After.status}`);

    if (record1After.status === 'approved' && record1After.manager2_name) {
      console.log('  ✅ 二级审批成功，请假已通过');
    } else {
      console.log('  ❌ 二级审批异常');
    }

    // 8. 测试张经理作为 manager2 审批 id=2（赵丽丽，客房部，已由李经理一级审批）
    console.log('\n张经理尝试审批 id=2（赵丽丽，已由李经理一级同意）...');
    const approveRes2 = await approveLeave(zhangToken, 2, 'approved');
    console.log(`  结果: ${approveRes2.message}`);

    const liLeavesAfter = await getLeaves(liToken);
    const record2After = liLeavesAfter.find(l => l.id === 2);
    console.log(`  审批后状态: 一级=${record2After.manager1_name}/${record2After.manager1_status} 二级=${record2After.manager2_name}/${record2After.manager2_status} 总状态=${record2After.status}`);

    if (record2After.status === 'approved' && record2After.manager2_name) {
      console.log('  ✅ 二级审批成功，请假已通过');
    } else {
      console.log('  ❌ 二级审批异常');
    }

    console.log('\n=== 测试完成 ===');
    process.exit(0);
  } catch (err) {
    console.error('测试失败:', err.response?.data || err.message);
    process.exit(1);
  }
}

test();

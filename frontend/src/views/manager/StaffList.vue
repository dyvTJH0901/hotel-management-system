<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><user /></el-icon>
      部门员工信息
    </div>
    <el-card>
      <template #header>
        <span>员工列表</span>
      </template>
      <el-table :data="users">
        <el-table-column prop="employee_no" label="员工号" />
        <el-table-column prop="real_name" label="姓名" />
        <el-table-column prop="role" label="角色">
          <template #default="{ row }">
            <el-tag :type="row.role === 'manager' ? 'warning' : 'primary'">{{ row.role === 'manager' ? '经理' : '员工' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="department" label="部门" />
        <el-table-column prop="position" label="职位" />
        <el-table-column prop="phone" label="手机号" />
        <el-table-column prop="email" label="邮箱" />
        <el-table-column prop="status" label="账户状态">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">{{ row.status === 1 ? '正常' : '异常' }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getUsers } from '@/api/user'

const users = ref([])

async function load() {
  const res = await getUsers()
  users.value = res.data
}

onMounted(load)
</script>

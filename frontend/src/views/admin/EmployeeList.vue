<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><user /></el-icon>
      员工总数管理
    </div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>员工列表</span>
          <el-tag type="primary">共 {{ users.length }} 人</el-tag>
        </div>
      </template>
      <el-table :data="users">
        <el-table-column prop="employee_no" label="员工号" />
        <el-table-column prop="username" label="用户名" />
        <el-table-column prop="real_name" label="姓名" />
        <el-table-column prop="department" label="部门" />
        <el-table-column prop="position" label="职位" />
        <el-table-column prop="phone" label="手机号" />
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'danger'">{{ row.status === 1 ? '正常' : '异常' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status_reason" label="异常原因" show-overflow-tooltip />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getUsers } from '@/api/user'

const users = ref([])

async function load() {
  try {
    const res = await getUsers({ role: 'employee' })
    users.value = res.data
  } catch (e) {
    console.error('加载失败', e)
  }
}

onMounted(load)
</script>

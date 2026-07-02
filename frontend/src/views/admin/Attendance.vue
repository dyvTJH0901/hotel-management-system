<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><histogram /></el-icon>
      全员考勤
    </div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px">
          <span>考勤记录</span>
          <div style="display:flex;gap:12px;align-items:center">
            <el-radio-group v-model="roleFilter" @change="load">
              <el-radio-button label="">全部</el-radio-button>
              <el-radio-button label="employee">员工</el-radio-button>
              <el-radio-button label="manager">经理</el-radio-button>
            </el-radio-group>
            <el-date-picker v-model="selectedDate" type="date" placeholder="选择日期" value-format="YYYY-MM-DD" @change="load" />
          </div>
        </div>
      </template>
      <el-table :data="list">
        <el-table-column prop="real_name" label="姓名" />
        <el-table-column prop="role" label="角色">
          <template #default="{ row }">
            <el-tag :type="row.role === 'admin' ? 'danger' : row.role === 'manager' ? 'warning' : 'primary'">{{ row.role === 'admin' ? '管理员' : row.role === 'manager' ? '经理' : '员工' }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="department" label="部门" />
        <el-table-column prop="date" label="日期" />
        <el-table-column prop="morning_time" label="早班">
          <template #default="{ row }">
            <el-tag :type="tagType(row.morning_status)">{{ periodText(row, 'morning') }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="noon_time" label="中班">
          <template #default="{ row }">
            <el-tag :type="tagType(row.noon_status)">{{ periodText(row, 'noon') }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="evening_time" label="晚班">
          <template #default="{ row }">
            <el-tag :type="tagType(row.evening_status)">{{ periodText(row, 'evening') }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态">
          <template #default="{ row }">
            <el-tag :type="row.status === 'normal' ? 'success' : row.status === 'late' ? 'warning' : row.status === 'not_started' ? 'info' : row.status === 'on_leave' ? '' : 'danger'">{{ statusLabel(row.status) }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getAllAttendance } from '@/api/attendance'

const list = ref([])
const d = new Date()
const selectedDate = ref(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`)
const roleFilter = ref('')

const statusMap = {
  normal: '已打卡',
  late: '迟到',
  absent: '缺勤',
  not_started: '未开始打卡',
  on_leave: '请假'
}

const tagTypeMap = {
  normal: 'success',
  late: 'warning',
  absent: 'info',
  not_started: 'info',
  on_leave: 'success'
}

function statusLabel(status) {
  return statusMap[status] || status
}

function tagType(status) {
  return tagTypeMap[status] || 'info'
}

function periodText(row, period) {
  const time = row[`${period}_time`]
  const status = row[`${period}_status`]
  if (!time) return statusLabel(status)
  if (status === 'late') return `${time} (迟到)`
  return time
}

async function load() {
  const params = { date: selectedDate.value }
  if (roleFilter.value) params.role = roleFilter.value
  const res = await getAllAttendance(params)
  list.value = res.data
}

onMounted(load)
</script>

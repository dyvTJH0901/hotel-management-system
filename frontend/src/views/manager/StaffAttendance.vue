<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><histogram /></el-icon>
      员工考勤
    </div>
    <el-card>
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>考勤记录</span>
          <el-date-picker v-model="selectedDate" type="date" placeholder="选择日期" value-format="YYYY-MM-DD" @change="load" />
        </div>
      </template>
      <el-table :data="list">
        <el-table-column prop="real_name" label="姓名" />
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
const today = new Date()
const selectedDate = ref(`${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`)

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
  const res = await getAllAttendance({ date: selectedDate.value })
  list.value = res.data
}

onMounted(load)
</script>

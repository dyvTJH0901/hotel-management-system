<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><odometer /></el-icon>
      工作台
    </div>
    <div class="stats-row">
      <el-row :gutter="16">
        <el-col :span="6">
          <div class="stat-card" @click="go('/attendance')">
            <div class="stat-icon blue"><el-icon size="28"><alarm-clock /></el-icon></div>
            <div class="stat-info">
              <h3>{{ checkedInCount }}/3</h3>
              <p>今日打卡</p>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card" @click="go('/tasks')">
            <div class="stat-icon orange"><el-icon size="28"><list /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.completed || 0 }}/{{ stats.total || 0 }}</h3>
              <p>任务完成</p>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card" @click="go('/message-center')">
            <div class="stat-icon red"><el-icon size="28"><bell /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.unread || 0 }}</h3>
              <p>未读消息</p>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card" @click="go('/leave')">
            <div class="stat-icon green"><el-icon size="28"><calendar /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.approvedLeaves || 0 }}</h3>
              <p>已批假期</p>
            </div>
          </div>
        </el-col>
      </el-row>
    </div>

    <!-- 公告栏 -->
    <el-card v-if="announcements.length" style="margin-top:16px">
      <template #header>
        <span>公司公告</span>
      </template>
      <el-timeline>
        <el-timeline-item
          v-for="item in announcements.slice(0, 3)"
          :key="item.id"
          :type="item.is_important ? 'danger' : 'primary'"
          :timestamp="item.created_at"
        >
          <el-link type="primary" @click="openAnnouncement(item)">{{ item.title }}</el-link>
        </el-timeline-item>
      </el-timeline>
    </el-card>

    <el-row :gutter="16" style="margin-top:16px">
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>今日打卡状态</span>
          </template>
          <div class="checkin-list">
            <div class="checkin-item">
              <div class="ci-label">早班打卡</div>
              <div class="ci-time">{{ today.morning_time || '--:--' }}</div>
              <el-tag :type="today.morning_status === 'normal' ? 'success' : today.morning_status === 'late' ? 'warning' : today.morning_status === 'on_leave' ? '' : 'info'">{{ today.morning_status === 'normal' ? '已打卡' : today.morning_status === 'late' ? '迟到' : today.morning_status === 'on_leave' ? '请假' : today.morning_status === 'not_started' ? '未开始' : '缺勤' }}</el-tag>
            </div>
            <div class="checkin-item">
              <div class="ci-label">中班打卡</div>
              <div class="ci-time">{{ today.noon_time || '--:--' }}</div>
              <el-tag :type="today.noon_status === 'normal' ? 'success' : today.noon_status === 'late' ? 'warning' : today.noon_status === 'on_leave' ? '' : 'info'">{{ today.noon_status === 'normal' ? '已打卡' : today.noon_status === 'late' ? '迟到' : today.noon_status === 'on_leave' ? '请假' : today.noon_status === 'not_started' ? '未开始' : '缺勤' }}</el-tag>
            </div>
            <div class="checkin-item">
              <div class="ci-label">晚班打卡</div>
              <div class="ci-time">{{ today.evening_time || '--:--' }}</div>
              <el-tag :type="today.evening_status === 'normal' ? 'success' : today.evening_status === 'late' ? 'warning' : today.evening_status === 'on_leave' ? '' : 'info'">{{ today.evening_status === 'normal' ? '已打卡' : today.evening_status === 'late' ? '迟到' : today.evening_status === 'on_leave' ? '请假' : today.evening_status === 'not_started' ? '未开始' : '缺勤' }}</el-tag>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>待办任务</span>
          </template>
          <el-table :data="tasks" size="small">
            <el-table-column prop="title" label="任务名称" />
            <el-table-column prop="priority" label="优先级" width="80">
              <template #default="{ row }">
                <el-tag :type="row.priority === 'high' ? 'danger' : 'info'" size="small">{{ row.priority === 'high' ? '高' : '普通' }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="progress" label="进度" width="120">
              <template #default="{ row }">
                <el-progress :percentage="row.progress" :stroke-width="8" />
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { getDashboardStats } from '@/api/dashboard'
import { getMyTasks } from '@/api/task'
import { getToday } from '@/api/attendance'
import { getAnnouncements } from '@/api/announcement'

const stats = ref({})
const tasks = ref([])
const today = ref({})
const announcements = ref([])
const router = useRouter()

const checkedInCount = computed(() => {
  let c = 0
  if (today.value.morning_time) c++
  if (today.value.noon_time) c++
  if (today.value.evening_time) c++
  return c
})

function go(path) {
  router.push(path)
}

function openAnnouncement(item) {
  ElMessageBox.alert(item.content, item.title, { confirmButtonText: '知道了' })
}

async function init() {
  try {
    const [s, t, a, n] = await Promise.all([getDashboardStats(), getMyTasks(), getToday(), getAnnouncements()])
    stats.value = s.data
    tasks.value = t.data.slice(0, 5)
    today.value = a.data
    announcements.value = n.data
  } catch (e) {
    console.error('Dashboard load error:', e)
  }
}

onMounted(init)
</script>

<style scoped lang="scss">
.stat-card {
  cursor: pointer;
  transition: all 0.2s;
}
.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(64, 158, 255, 0.15);
}
.checkin-list { display: flex; flex-direction: column; gap: 16px; }
.checkin-item {
  display: flex; align-items: center; justify-content: space-between;
  padding: 14px 16px; border-radius: 10px; background: #f5faff;
}
.ci-label { font-weight: 600; color: #303133; }
.ci-time { color: #606266; font-size: 14px; }
</style>

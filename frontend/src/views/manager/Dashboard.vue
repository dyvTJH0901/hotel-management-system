<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><odometer /></el-icon>
      经理工作台
    </div>
    <div class="stats-row">
      <el-row :gutter="16">
        <el-col :span="6">
          <div class="stat-card" @click="go('/staff-attendance')">
            <div class="stat-icon blue"><el-icon size="28"><user /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.empCount || 0 }}</h3>
              <p>部门员工数</p>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card" @click="go('/leave-approval')">
            <div class="stat-icon orange"><el-icon size="28"><calendar /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.pendingLeaves || 0 }}</h3>
              <p>待审批请假</p>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card" @click="go('/manager-tasks')">
            <div class="stat-icon green"><el-icon size="28"><checked /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.completed || 0 }}/{{ stats.total || 0 }}</h3>
              <p>任务完成</p>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card" @click="go('/manager-message-center')">
            <div class="stat-icon red"><el-icon size="28"><bell /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.unread || 0 }}</h3>
              <p>未读消息</p>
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
            <span>部门任务完成度</span>
          </template>
          <div ref="chartRef" style="width:100%;height:260px"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <span>员工打卡统计</span>
          </template>
          <el-table :data="attendanceList" size="small">
            <el-table-column prop="real_name" label="姓名" />
            <el-table-column prop="date" label="日期" />
            <el-table-column prop="morning_time" label="早班" />
            <el-table-column prop="noon_time" label="中班" />
            <el-table-column prop="evening_time" label="晚班" />
            <el-table-column prop="status" label="状态">
              <template #default="{ row }">
                <el-tag :type="row.status === 'normal' ? 'success' : row.status === 'late' ? 'warning' : row.status === 'on_leave' ? '' : 'danger'">{{ row.status === 'normal' ? '正常' : row.status === 'late' ? '迟到' : row.status === 'absent' ? '缺勤' : row.status === 'on_leave' ? '请假' : '未打卡' }}</el-tag>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import * as echarts from 'echarts'
import { getDashboardStats } from '@/api/dashboard'
import { getAllAttendance } from '@/api/attendance'
import { getTaskStats } from '@/api/task'
import { getAnnouncements } from '@/api/announcement'

const stats = ref({})
const attendanceList = ref([])
const chartRef = ref()
const announcements = ref([])
const router = useRouter()

function go(path) {
  router.push(path)
}

function openAnnouncement(item) {
  ElMessageBox.alert(item.content, item.title, { confirmButtonText: '知道了' })
}

async function init() {
  try {
    const d = new Date()
    const [s, a, t, n] = await Promise.all([
      getDashboardStats(),
      getAllAttendance({ date: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` }),
      getTaskStats(),
      getAnnouncements(),
    ])
    stats.value = s.data
    attendanceList.value = a.data.slice(0, 6)
    announcements.value = n.data

    await nextTick()
    if (!chartRef.value) return
    const chart = echarts.init(chartRef.value)
    const byDept = t.data.byDept || []
    chart.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
      xAxis: { type: 'category', data: byDept.map(d => d.department || '未分配'), axisLabel: { color: '#606266' } },
      yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%', color: '#606266' } },
      series: [{
        data: byDept.map(d => Math.round(d.avg_progress || 0)),
        type: 'bar',
        itemStyle: { color: '#79bbff', borderRadius: [6, 6, 0, 0] },
        barWidth: '40%',
      }]
    })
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
</style>

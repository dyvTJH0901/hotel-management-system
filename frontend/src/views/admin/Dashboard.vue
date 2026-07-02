<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><odometer /></el-icon>
      管理员工作台
    </div>
    <div class="stats-row">
      <el-row :gutter="16">
        <el-col :span="6">
          <div class="stat-card" @click="go('/users')">
            <div class="stat-icon blue"><el-icon size="28"><user /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.totalUsers || 0 }}</h3>
              <p>总用户数</p>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card" @click="go('/employee-list')">
            <div class="stat-icon green"><el-icon size="28"><checked /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.empCount || 0 }}</h3>
              <p>员工数</p>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card" @click="go('/manager-list')">
            <div class="stat-icon purple"><el-icon size="28"><user-filled /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.mgrCount || 0 }}</h3>
              <p>经理数</p>
            </div>
          </div>
        </el-col>
        <el-col :span="6">
          <div class="stat-card" @click="go('/complaints')">
            <div class="stat-icon red"><el-icon size="28"><warning /></el-icon></div>
            <div class="stat-info">
              <h3>{{ stats.pendingComplaints || 0 }}</h3>
              <p>待处理投诉</p>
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
          <template #header><span>近7天打卡率趋势</span></template>
          <div ref="trendChartRef" style="width:100%;height:260px"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header><span>各部门任务完成度</span></template>
          <div ref="taskChartRef" style="width:100%;height:260px"></div>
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
import { getAttendanceTrend, getTaskCompletion } from '@/api/dashboard'
import { getAnnouncements } from '@/api/announcement'

const stats = ref({})
const trendChartRef = ref()
const taskChartRef = ref()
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
    const [s, t, tc, n] = await Promise.all([
      getDashboardStats(),
      getAttendanceTrend(),
      getTaskCompletion(),
      getAnnouncements(),
    ])
    stats.value = s.data
    announcements.value = n.data

    await nextTick()
    if (trendChartRef.value) {
      const chart = echarts.init(trendChartRef.value)
      chart.setOption({
        tooltip: { trigger: 'axis' },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: { type: 'category', data: t.data.map(d => d.date.slice(5)), axisLabel: { color: '#606266' } },
        yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%', color: '#606266' } },
        series: [{
          data: t.data.map(d => d.rate),
          type: 'line',
          smooth: true,
          areaStyle: { color: 'rgba(64,158,255,0.15)' },
          itemStyle: { color: '#409eff' },
          lineStyle: { width: 3 },
        }]
      })
    }

    if (taskChartRef.value) {
      const chart = echarts.init(taskChartRef.value)
      chart.setOption({
        tooltip: { trigger: 'item' },
        legend: { bottom: 0, textStyle: { color: '#606266' } },
        series: [{
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 2 },
          label: { show: true, formatter: '{b}\n{d}%' },
          data: tc.data.map(d => ({ name: d.department || '未分配', value: Math.round(d.avg_progress || 0) })),
          color: ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#a78bfa', '#38bdf8'],
        }]
      })
    }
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

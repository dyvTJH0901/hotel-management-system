<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><alarm-clock /></el-icon>
      每日打卡
    </div>

    <el-row :gutter="16">
      <el-col :span="8">
        <el-card class="checkin-card" :class="today.morning_status">
          <div class="period-icon"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24'%3E%3Cpath fill='%23f59e0b' d='M6.76 4.84l-1.8-1.79-1.41 1.41 1.79 1.79zM1 10.5h3v2H1zM11 .5h2v3h-2zM18.24 4.84l1.79-1.79 1.41 1.41-1.79 1.79zM17 10.5c0 3.87-3.13 7-7 7s-7-3.13-7-7 3.13-7 7-7 7 3.13 7 7zm-2 0c0-2.76-2.24-5-5-5s-5 2.24-5 5 2.24 5 5 5 5-2.24 5-5zM20 10.5h3v2h-3z'/%3E%3C/svg%3E" width="48" /></div>
          <h3>早班打卡</h3>
          <p class="time">{{ today.morning_time || '--:--' }}</p>
          <p class="desc">打卡时段 {{ today.settings?.morning_start || '06:00' }} - {{ today.settings?.morning_end || '10:00' }}</p>
          <el-tag :type="tagType(today.morning_status)" size="large" style="margin-bottom:12px">
            {{ statusLabel(today.morning_status) }}
          </el-tag>
          <el-button type="primary" size="large" :disabled="btnDisabled('morning')" @click="doCheckin('morning')">
            {{ btnText('morning') }}
          </el-button>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="checkin-card" :class="today.noon_status">
          <div class="period-icon"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24'%3E%3Cpath fill='%23e6a23c' d='M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zm0 9c-2.21 0-4-1.79-4-4s1.79-4 4-4 4 1.79 4 4-1.79 4-4 4zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58l-1.41 1.41c-.39.39-.39 1.02 0 1.41.39.39 1.02.39 1.41 0l1.41-1.41c.39-.39.39-1.02 0-1.41-.39-.39-1.02-.39-1.41 0zm12.37 12.37l-1.41 1.41c-.39.39-.39 1.02 0 1.41.39.39 1.02.39 1.41 0l1.41-1.41c.39-.39.39-1.02 0-1.41-.39-.39-1.02-.39-1.41 0z'/%3E%3C/svg%3E" width="48" /></div>
          <h3>中班打卡</h3>
          <p class="time">{{ today.noon_time || '--:--' }}</p>
          <p class="desc">打卡时段 {{ today.settings?.noon_start || '11:00' }} - {{ today.settings?.noon_end || '14:00' }}</p>
          <el-tag :type="tagType(today.noon_status)" size="large" style="margin-bottom:12px">
            {{ statusLabel(today.noon_status) }}
          </el-tag>
          <el-button type="primary" size="large" :disabled="btnDisabled('noon')" @click="doCheckin('noon')">
            {{ btnText('noon') }}
          </el-button>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="checkin-card" :class="today.evening_status">
          <div class="period-icon"><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24'%3E%3Cpath fill='%23409eff' d='M9 2c-1.05 0-2.05.16-3 .46 1.69 1.24 2.86 3.14 3.09 5.34.13 1.26-.18 2.45-.78 3.47.74.47 1.58.78 2.49.88-.53-.37-.99-.83-1.35-1.37-1.01-1.53-1.09-3.49-.11-5.13C10.23 3.92 11.53 2.82 13 2.23c-.88-.14-1.79-.23-2.71-.23-.1 0-.19 0-.29.01zm5.95 4.83c-.78-.78-1.74-1.28-2.77-1.51-.65 1.28-.62 2.84.26 4.09.55.78 1.35 1.33 2.25 1.57-.13-.31-.21-.64-.25-.98-.08-.72.04-1.44.34-2.1.06-.14.11-.28.17-.42-.25-.22-.53-.42-.83-.58l.83-.07zm-3.35 7.64c.78.78 1.74 1.28 2.77 1.51.65-1.28.62-2.84-.26-4.09-.55-.78-1.35-1.33-2.25-1.57.13.31.21.64.25.98.08.72-.04 1.44-.34 2.1-.06.14-.11.28-.17.42.25.22.53.42.83.58l-.83.07z'/%3E%3C/svg%3E" width="48" /></div>
          <h3>晚班打卡</h3>
          <p class="time">{{ today.evening_time || '--:--' }}</p>
          <p class="desc">打卡时段 {{ today.settings?.evening_start || '17:00' }} - {{ today.settings?.evening_end || '21:00' }}</p>
          <el-tag :type="tagType(today.evening_status)" size="large" style="margin-bottom:12px">
            {{ statusLabel(today.evening_status) }}
          </el-tag>
          <el-button type="primary" size="large" :disabled="btnDisabled('evening')" @click="doCheckin('evening')">
            {{ btnText('evening') }}
          </el-button>
        </el-card>
      </el-col>
    </el-row>

    <!-- 定位打卡提示 -->
    <el-dialog v-model="locVisible" title="定位打卡" width="400px">
      <p>正在获取您的地理位置...</p>
      <div v-if="locError" style="color:#f56c6c;margin-top:8px">{{ locError }}</div>
      <template #footer>
        <el-button @click="locVisible = false">取消</el-button>
        <el-button type="primary" :disabled="!location" @click="submitLocationCheckin">确认打卡</el-button>
      </template>
    </el-dialog>

    <!-- 手势打卡 -->
    <el-dialog v-model="gestureVisible" title="手势打卡" width="420px">
      <p style="margin-bottom:8px">请在下方画板上任意画一个图案后确认打卡</p>
      <canvas
        ref="gestureCanvas"
        width="360"
        height="200"
        style="border:1px solid #dcdfe6;border-radius:6px;background:#fafafa;cursor:crosshair"
        @mousedown="startDraw"
        @mousemove="onDraw"
        @mouseup="endDraw"
        @mouseleave="endDraw"
        @touchstart.prevent="startDrawTouch"
        @touchmove.prevent="onDrawTouch"
        @touchend.prevent="endDraw"
      />
      <template #footer>
        <el-button @click="gestureVisible = false">取消</el-button>
        <el-button @click="clearCanvas">清除</el-button>
        <el-button type="primary" :disabled="!hasDrawn" @click="submitGestureCheckin">确认打卡</el-button>
      </template>
    </el-dialog>

    <!-- 密码打卡 -->
    <el-dialog v-model="pwdVisible" title="密码打卡" width="400px">
      <el-form label-width="80px">
        <el-form-item label="打卡密码">
          <el-input v-model="checkinPwd" type="password" placeholder="请输入打卡密码" maxlength="6" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="pwdVisible = false">取消</el-button>
        <el-button type="primary" @click="submitPwdCheckin">确认打卡</el-button>
      </template>
    </el-dialog>

    <el-card style="margin-top:16px">
      <template #header>
        <span>近7天打卡记录</span>
      </template>
      <el-table :data="history" size="small">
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
import { ref, onMounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { checkin, getToday, getMyHistory } from '@/api/attendance'

const today = ref({})
const history = ref([])
const locVisible = ref(false)
const gestureVisible = ref(false)
const pwdVisible = ref(false)
const locError = ref('')
const location = ref(null)
const hasDrawn = ref(false)
const checkinPwd = ref('')
const gestureCanvas = ref(null)
let drawing = false
let currentPeriod = ''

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

function btnDisabled(period) {
  if (today.value[`${period}_time`]) return true
  const windowState = today.value[`${period}_window`]
  return windowState !== 'open'
}

function btnText(period) {
  if (today.value[`${period}_time`]) return '已打卡'
  const windowState = today.value[`${period}_window`]
  if (windowState === 'not_started') return '未开始'
  if (windowState === 'closed') return '已结束'
  return '立即打卡'
}

async function load() {
  const [t, h] = await Promise.all([getToday(), getMyHistory()])
  today.value = t.data
  history.value = h.data
}

async function doCheckin(period) {
  currentPeriod = period
  const method = today.value.settings?.checkin_method || 'normal'
  if (method === 'location') {
    locVisible.value = true
    locError.value = ''
    location.value = null
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        location.value = `${pos.coords.latitude},${pos.coords.longitude}`
      },
      (err) => {
        locError.value = '定位失败：' + err.message
      }
    )
    return
  }
  if (method === 'gesture') {
    gestureVisible.value = true
    hasDrawn.value = false
    await nextTick()
    clearCanvas()
    return
  }
  if (method === 'password') {
    pwdVisible.value = true
    checkinPwd.value = ''
    return
  }
  await submitCheckin({ period })
}

async function submitCheckin(payload) {
  await checkin(payload)
  ElMessage.success('打卡成功')
  load()
}

async function submitLocationCheckin() {
  await submitCheckin({ period: currentPeriod, location: location.value })
  locVisible.value = false
}

async function submitGestureCheckin() {
  await submitCheckin({ period: currentPeriod })
  gestureVisible.value = false
}

async function submitPwdCheckin() {
  if (!checkinPwd.value) {
    ElMessage.error('请输入打卡密码')
    return
  }
  await submitCheckin({ period: currentPeriod, password: checkinPwd.value })
  pwdVisible.value = false
}

function getCanvasCtx() {
  const canvas = gestureCanvas.value
  if (!canvas) return null
  return canvas.getContext('2d')
}

function clearCanvas() {
  const ctx = getCanvasCtx()
  if (!ctx) return
  ctx.clearRect(0, 0, 360, 200)
  hasDrawn.value = false
}

function startDraw(e) {
  drawing = true
  const ctx = getCanvasCtx()
  if (!ctx) return
  const rect = gestureCanvas.value.getBoundingClientRect()
  ctx.beginPath()
  ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top)
  ctx.strokeStyle = '#409eff'
  ctx.lineWidth = 3
}

function onDraw(e) {
  if (!drawing) return
  const ctx = getCanvasCtx()
  if (!ctx) return
  const rect = gestureCanvas.value.getBoundingClientRect()
  ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top)
  ctx.stroke()
  hasDrawn.value = true
}

function endDraw() {
  drawing = false
}

function startDrawTouch(e) {
  drawing = true
  const ctx = getCanvasCtx()
  if (!ctx) return
  const rect = gestureCanvas.value.getBoundingClientRect()
  const touch = e.touches[0]
  ctx.beginPath()
  ctx.moveTo(touch.clientX - rect.left, touch.clientY - rect.top)
  ctx.strokeStyle = '#409eff'
  ctx.lineWidth = 3
}

function onDrawTouch(e) {
  if (!drawing) return
  const ctx = getCanvasCtx()
  if (!ctx) return
  const rect = gestureCanvas.value.getBoundingClientRect()
  const touch = e.touches[0]
  ctx.lineTo(touch.clientX - rect.left, touch.clientY - rect.top)
  ctx.stroke()
  hasDrawn.value = true
}

onMounted(load)
</script>

<style scoped lang="scss">
.checkin-card {
  text-align: center;
  padding: 20px 0;
  transition: transform 0.2s;
}
.checkin-card:hover {
  transform: translateY(-4px);
}
.checkin-card h3 {
  margin: 12px 0 4px;
  font-size: 18px;
  color: #303133;
}
.checkin-card .time {
  font-size: 24px;
  font-weight: 700;
  color: #409eff;
  margin: 8px 0;
}
.checkin-card .desc {
  font-size: 13px;
  color: #909399;
  margin-bottom: 16px;
}
.checkin-card.normal .time {
  color: #67c23a;
}
.checkin-card.late .time {
  color: #e6a23c;
}
.checkin-card.on_leave .time {
  color: #a78bfa;
}
</style>

<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><clock /></el-icon>
      考勤时间设置
    </div>
    <el-card style="max-width:800px">
      <template #header>
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span>{{ settingTitle }}</span>
          <el-tag type="primary">打卡开始前1小时自动开放</el-tag>
        </div>
      </template>
      <el-form :model="form" label-width="140px">
        <el-divider>早班打卡</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="打卡开始时间">
              <el-time-picker v-model="form.morning_start" format="HH:mm" value-format="HH:mm" placeholder="选择时间" style="width:100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="打卡结束时间">
              <el-time-picker v-model="form.morning_end" format="HH:mm" value-format="HH:mm" placeholder="选择时间" style="width:100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider>中班打卡</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="打卡开始时间">
              <el-time-picker v-model="form.noon_start" format="HH:mm" value-format="HH:mm" placeholder="选择时间" style="width:100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="打卡结束时间">
              <el-time-picker v-model="form.noon_end" format="HH:mm" value-format="HH:mm" placeholder="选择时间" style="width:100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider>晚班打卡</el-divider>
        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="打卡开始时间">
              <el-time-picker v-model="form.evening_start" format="HH:mm" value-format="HH:mm" placeholder="选择时间" style="width:100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="打卡结束时间">
              <el-time-picker v-model="form.evening_end" format="HH:mm" value-format="HH:mm" placeholder="选择时间" style="width:100%" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-divider>打卡方式</el-divider>
        <el-form-item label="打卡方式">
          <el-select v-model="form.checkin_method" style="width:100%">
            <el-option label="普通打卡" value="normal" />
            <el-option label="定位打卡" value="location" />
            <el-option label="手势打卡" value="gesture" />
            <el-option label="密码打卡" value="password" />
          </el-select>
          <div style="color:#909399;font-size:12px;margin-top:4px">普通打卡直接点击按钮；定位打卡需获取地理位置；手势打卡需在画板上画图案；密码打卡需输入正确密码。</div>
        </el-form-item>
        <el-form-item v-if="form.checkin_method === 'password'" label="打卡密码">
          <el-input v-model="form.checkin_password" placeholder="请输入打卡密码" maxlength="6" show-password style="max-width:240px" />
          <div style="color:#909399;font-size:12px;margin-top:4px">员工/经理在打卡时需输入此密码。</div>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="save">保存设置</el-button>
          <el-button @click="load">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { getAttendanceSettings, updateAttendanceSettings } from '@/api/attendance'

const auth = useAuthStore()

const targetRole = computed(() => {
  if (auth.user?.role === 'admin') return 'manager'
  return 'employee'
})

const settingTitle = computed(() => {
  return targetRole.value === 'manager' ? '经理打卡时间设置' : '员工打卡时间设置'
})

const form = ref({
  morning_start: '06:00',
  morning_end: '10:00',
  noon_start: '11:00',
  noon_end: '14:00',
  evening_start: '17:00',
  evening_end: '21:00',
  checkin_method: 'normal',
  checkin_password: '1234',
})

async function load() {
  try {
    const res = await getAttendanceSettings(targetRole.value)
    const data = res.data
    form.value = {
      morning_start: data.morning_start || '06:00',
      morning_end: data.morning_end || '10:00',
      noon_start: data.noon_start || '11:00',
      noon_end: data.noon_end || '14:00',
      evening_start: data.evening_start || '17:00',
      evening_end: data.evening_end || '21:00',
      checkin_method: data.checkin_method || 'normal',
      checkin_password: data.checkin_password || '1234',
    }
  } catch (e) {
    console.error('加载设置失败', e)
  }
}

async function save() {
  await updateAttendanceSettings({
    role: targetRole.value,
    ...form.value,
  })
  ElMessage.success('打卡时间设置已保存')
}

onMounted(load)
</script>

<template>
  <div class="page-container">
    <div class="page-title">
      <el-icon size="24" color="#409eff"><user /></el-icon>
      我的页面
    </div>
    <el-row :gutter="16" justify="center">
      <el-col :span="8">
        <el-card style="text-align:center">
          <el-avatar :size="100" :src="form.avatar">{{ form.real_name?.charAt(0) }}</el-avatar>
          <div style="margin-top:12px;font-size:18px;font-weight:600">{{ form.real_name }}</div>
          <div style="color:#909399">{{ roleText }} · {{ form.employee_no }}</div>
          <div style="margin-top:12px">
            <el-upload
              :show-file-list="false"
              :before-upload="beforeAvatarUpload"
              action="#"
              :auto-upload="false"
            >
              <el-button size="small">更换头像</el-button>
            </el-upload>
          </div>
        </el-card>

        <ThemeSettingsCard v-model="form.bg_color" @save="saveTheme" />
      </el-col>

      <el-col :span="16">
        <el-card>
          <template #header><span>个人信息</span></template>
          <el-form :model="form" label-width="100px">
            <el-form-item label="用户名">
              <el-input v-model="form.username" disabled />
            </el-form-item>
            <el-form-item label="真实姓名">
              <el-input v-model="form.real_name" />
            </el-form-item>
            <el-form-item label="角色">
              <el-input :model-value="roleText" disabled />
            </el-form-item>
            <el-form-item label="员工号">
              <el-input v-model="form.employee_no" disabled />
            </el-form-item>
            <el-form-item label="部门">
              <el-input v-model="form.department" />
            </el-form-item>
            <el-form-item label="职位">
              <el-input v-model="form.position" />
            </el-form-item>
            <el-form-item label="手机号">
              <el-input v-model="form.phone" />
            </el-form-item>
            <el-form-item label="邮箱">
              <el-input v-model="form.email" />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" @click="save">保存修改</el-button>
            </el-form-item>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '@/stores/auth'
import { getMe, updateProfile } from '@/api/auth'
import ThemeSettingsCard from '@/components/ThemeSettingsCard.vue'

const auth = useAuthStore()

function makeForm(user) {
  const u = user || {}
  return {
    id: u.id,
    username: u.username || '',
    real_name: u.real_name || '',
    role: u.role || '',
    phone: u.phone || '',
    email: u.email || '',
    avatar: u.avatar || '',
    department: u.department || '',
    position: u.position || '',
    employee_no: u.employee_no || '',
    bg_color: u.bg_color || '#f0f5ff',
  }
}

const form = ref(makeForm(auth.user))

const roleText = computed(() => {
  const r = form.value.role || auth.user?.role
  return r === 'admin' ? '管理员' : r === 'manager' ? '经理' : '员工'
})

async function load() {
  try {
    const res = await getMe()
    form.value = makeForm(res.data)
  } catch (e) {
    form.value = makeForm(auth.user)
  }
}

function beforeAvatarUpload(file) {
  const reader = new FileReader()
  reader.readAsDataURL(file)
  reader.onload = async () => {
    form.value.avatar = reader.result
    await updateProfile({ avatar: reader.result })
    ElMessage.success('头像更新成功')
    auth.fetchUser()
  }
  return false
}

async function save() {
  await updateProfile({
    real_name: form.value.real_name,
    phone: form.value.phone,
    email: form.value.email,
    department: form.value.department,
    position: form.value.position,
  })
  ElMessage.success('保存成功')
  auth.fetchUser()
}

async function saveTheme() {
  await updateProfile({ bg_color: form.value.bg_color })
  ElMessage.success('主题保存成功')
  auth.fetchUser()
}

onMounted(load)
</script>

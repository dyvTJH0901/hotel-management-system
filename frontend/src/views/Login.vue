<template>
  <div class="login-page">
    <div class="login-left">
      <div class="glass-login-card">
        <div class="login-header">
          <h1>欢迎回来</h1>
          <p>酒店管理系统 · 智慧运营每一天</p>
        </div>
        <el-form :model="form" :rules="rules" ref="formRef" @keyup.enter="handleLogin">
          <el-form-item prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" size="large" :prefix-icon="User" />
          </el-form-item>
          <el-form-item prop="password">
            <el-input v-model="form.password" type="password" placeholder="请输入密码" size="large" :prefix-icon="Lock" show-password />
          </el-form-item>
          <el-form-item>
            <div class="login-options">
              <el-checkbox v-model="form.remember">记住密码</el-checkbox>
              <el-link type="primary" :underline="false" @click="forgotVisible = true">忘记密码？</el-link>
            </div>
          </el-form-item>
          <el-form-item>
            <el-button type="primary" size="large" style="width:100%" :loading="loading" @click="handleLogin">
              登录
            </el-button>
          </el-form-item>
          <div class="login-tips">
            <p>默认账户:</p>
            <p>管理员 admin / 经理 manager01 / 员工 employee01</p>
            <p>默认密码均为 123456</p>
          </div>
        </el-form>
      </div>
    </div>
    <div class="login-right">
      <div class="image-overlay" />
    </div>
  </div>

  <el-dialog v-model="forgotVisible" title="忘记密码" width="400px" :close-on-click-modal="false">
    <el-form :model="forgotForm" :rules="forgotRules" ref="forgotRef" label-width="80px">
      <el-form-item label="用户名" prop="username">
        <el-input v-model="forgotForm.username" placeholder="请输入用户名" />
      </el-form-item>
      <el-form-item label="手机号" prop="phone">
        <el-input v-model="forgotForm.phone" placeholder="请输入注册手机号" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="forgotVisible = false">取消</el-button>
      <el-button type="primary" :loading="forgotLoading" @click="handleForgot">重置密码</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { forgotPassword } from '@/api/auth'
import { User, Lock } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const router = useRouter()
const auth = useAuthStore()
const formRef = ref()
const loading = ref(false)

const form = reactive({ username: '', password: '', remember: false })
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

onMounted(() => {
  const saved = localStorage.getItem('remembered_user')
  if (saved) {
    try {
      const data = JSON.parse(saved)
      form.username = data.username || ''
      form.password = data.password || ''
      form.remember = true
    } catch (e) {}
  }
})

async function handleLogin() {
  await formRef.value.validate()
  loading.value = true
  try {
    const user = await auth.login(form.username, form.password)
    if (form.remember) {
      localStorage.setItem('remembered_user', JSON.stringify({ username: form.username, password: form.password }))
    } else {
      localStorage.removeItem('remembered_user')
    }
    ElMessage.success(`欢迎回来，${user.real_name}`)
    const map = { employee: '/dashboard', manager: '/manager-dashboard', admin: '/admin-dashboard' }
    await router.push(map[user.role])
  } catch (e) {
    ElMessage.error(e?.message || '登录失败')
  } finally {
    loading.value = false
  }
}

const forgotVisible = ref(false)
const forgotLoading = ref(false)
const forgotRef = ref()
const forgotForm = reactive({ username: '', phone: '' })
const forgotRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
}

async function handleForgot() {
  await forgotRef.value.validate()
  forgotLoading.value = true
  try {
    const res = await forgotPassword(forgotForm)
    ElMessage.success(res.message)
    forgotVisible.value = false
    forgotForm.username = ''
    forgotForm.phone = ''
  } catch (e) {
    ElMessage.error(e?.message || '重置失败')
  } finally {
    forgotLoading.value = false
  }
}
</script>

<style scoped lang="scss">
.login-page {
  display: flex;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
}

.login-left {
  width: 45%;
  min-width: 420px;
  background: linear-gradient(135deg, #e6f2ff 0%, #cce5ff 50%, #b3d9ff 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.glass-login-card {
  width: 380px;
  padding: 40px 36px;
  background: rgba(255, 255, 255, 0.72);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.8);
  box-shadow: 0 12px 40px rgba(31, 117, 203, 0.18);
}

.login-header {
  text-align: center;
  margin-bottom: 32px;
}
.login-header h1 {
  margin: 0 0 8px;
  font-size: 28px;
  color: #1a1a1a;
  font-weight: 700;
}
.login-header p {
  margin: 0;
  font-size: 14px;
  color: #606266;
}

.login-options {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
}

.login-tips {
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid rgba(0,0,0,0.06);
  font-size: 12px;
  color: #909399;
  text-align: center;
  line-height: 1.8;
}
.login-tips p {
  margin: 0;
}

.login-right {
  flex: 1;
  position: relative;
  background-image: url('https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1600&q=80');
  background-size: cover;
  background-position: center;
}

.image-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(to right, rgba(230, 242, 255, 0.3), rgba(0, 0, 0, 0.1));
}

@media (max-width: 900px) {
  .login-page { flex-direction: column; }
  .login-left { width: 100%; min-width: auto; }
  .login-right { display: none; }
}
</style>

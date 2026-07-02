<template>
  <el-container class="main-layout" :style="layoutStyle">
    <el-aside width="220px" class="sidebar">
      <div class="logo">
        <el-icon size="28" color="#409eff"><office-building /></el-icon>
        <span class="logo-text">酒店管理系统</span>
      </div>
      <el-scrollbar>
        <el-menu
          :default-active="activeMenu"
          router
          class="sidebar-menu"
          background-color="#ffffff"
          text-color="#606266"
          active-text-color="#409eff"
        >
          <template v-for="item in menuItems" :key="item.path">
            <el-menu-item :index="item.path">
              <el-icon><component :is="item.icon" /></el-icon>
              <template #title>{{ item.title }}</template>
            </el-menu-item>
          </template>
        </el-menu>
      </el-scrollbar>
    </el-aside>

    <el-container>
      <el-header class="top-header">
        <div class="header-left">
          <el-breadcrumb>
            <el-breadcrumb-item :to="{ path: '/' }">首页</el-breadcrumb-item>
            <el-breadcrumb-item>{{ pageTitle }}</el-breadcrumb-item>
          </el-breadcrumb>
        </div>
        <div class="header-right">
          <el-badge :value="unreadCount" :hidden="!unreadCount" class="message-badge">
            <el-icon size="22" style="cursor:pointer" @click="goMessages"><bell /></el-icon>
          </el-badge>
          <el-dropdown @command="handleCommand">
            <span class="user-info">
              <el-avatar :size="32" :src="userAvatar" :style="userAvatar ? '' : { backgroundColor: avatarColor, color: '#fff', fontSize: '14px' }" style="margin-right:8px">
                {{ avatarText }}
              </el-avatar>
              <span>{{ auth.user?.real_name }}（{{ auth.roleName }}）</span>
              <el-icon class="el-icon--right"><arrow-down /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">我的资料</el-dropdown-item>
                <el-dropdown-item command="password">修改密码</el-dropdown-item>
                <el-dropdown-item divided command="logout">退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main-content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>

  <el-dialog v-model="pwdDialogVisible" title="修改密码" width="400px">
    <el-form :model="pwdForm" label-width="80px">
      <el-form-item label="旧密码">
        <el-input v-model="pwdForm.oldPassword" type="password" show-password />
      </el-form-item>
      <el-form-item label="新密码">
        <el-input v-model="pwdForm.newPassword" type="password" show-password />
      </el-form-item>
      <el-form-item label="确认密码">
        <el-input v-model="pwdForm.confirmPassword" type="password" show-password />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="pwdDialogVisible = false">取消</el-button>
      <el-button type="primary" @click="submitPassword">确定</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getUnreadCount } from '@/api/message'
import { changePassword } from '@/api/auth'
import { ElMessage, ElMessageBox } from 'element-plus'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const unreadCount = ref(0)
const pwdDialogVisible = ref(false)
const pwdForm = ref({ oldPassword: '', newPassword: '', confirmPassword: '' })

const colors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#a78bfa', '#38bdf8', '#f472b6', '#14b8a6']
const userAvatar = computed(() => auth.user?.avatar || '')
const avatarText = computed(() => auth.user?.real_name?.charAt(0) || '?')
const avatarColor = computed(() => colors[(auth.user?.id || 0) % colors.length])
const activeMenu = computed(() => route.path)
const pageTitle = computed(() => {
  const m = menuMap[auth.user?.role]?.find(i => i.path === route.path)
  return m?.title || '首页'
})

const layoutStyle = computed(() => {
  const bg = auth.user?.bg_color || '#f0f5ff'
  return { '--page-bg': bg }
})

function goMessages() {
  const items = menuMap[auth.user?.role] || []
  const target = items.find(i => i.title === '消息中心') || items.find(i => i.title.includes('消息') || i.title.includes('沟通'))
  router.push(target?.path || '/dashboard')
}

const menuMap = {
  employee: [
    { path: '/dashboard', title: '工作台', icon: 'odometer' },
    { path: '/attendance', title: '每日打卡', icon: 'alarm-clock' },
    { path: '/tasks', title: '我的任务', icon: 'list' },
    { path: '/messages', title: '联系经理', icon: 'chat-dot-round' },
    { path: '/message-center', title: '消息中心', icon: 'bell' },
    { path: '/friends', title: '好友消息', icon: 'user' },
    { path: '/announcements', title: '公司公告', icon: 'bell' },
    { path: '/leave', title: '请假申请', icon: 'calendar' },
    { path: '/complaint', title: '投诉反馈', icon: 'warning' },
    { path: '/profile', title: '我的页面', icon: 'user' },
  ],
  manager: [
    { path: '/manager-dashboard', title: '工作台', icon: 'odometer' },
    { path: '/manager-attendance', title: '每日打卡', icon: 'alarm-clock' },
    { path: '/manager-tasks', title: '任务管理', icon: 'list' },
    { path: '/manager-messages', title: '发送消息', icon: 'chat-dot-round' },
    { path: '/manager-message-center', title: '消息中心', icon: 'bell' },
    { path: '/manager-friends', title: '好友消息', icon: 'user' },
    { path: '/leave', title: '请假申请', icon: 'calendar' },
    { path: '/staff-attendance', title: '员工考勤', icon: 'histogram' },
    { path: '/staff-list', title: '员工信息', icon: 'user-filled' },
    { path: '/leave-approval', title: '请假审批', icon: 'checked' },
    { path: '/manager-announcements', title: '公告管理', icon: 'bell' },
    { path: '/manager-attendance-settings', title: '考勤设置', icon: 'setting' },
    { path: '/manager-profile', title: '我的页面', icon: 'user' },
  ],
  admin: [
    { path: '/admin-dashboard', title: '工作台', icon: 'odometer' },
    { path: '/admin-attendance', title: '全员考勤', icon: 'histogram' },
    { path: '/admin-tasks', title: '任务统计', icon: 'data-line' },
    { path: '/admin-messages', title: '发送消息', icon: 'chat-dot-round' },
    { path: '/admin-message-center', title: '消息中心', icon: 'bell' },
    { path: '/admin-friends', title: '好友消息', icon: 'user' },
    { path: '/complaints', title: '投诉处理', icon: 'warning' },
    { path: '/users', title: '账户管理', icon: 'user-filled' },
    { path: '/employee-list', title: '员工总数', icon: 'user' },
    { path: '/manager-list', title: '经理总数', icon: 'user' },
    { path: '/leave-approval', title: '请假审批', icon: 'checked' },
    { path: '/admin-announcements', title: '公告管理', icon: 'bell' },
    { path: '/admin-attendance-settings', title: '考勤设置', icon: 'setting' },
    { path: '/admin-profile', title: '我的页面', icon: 'user' },
  ],
}

const menuItems = computed(() => menuMap[auth.user?.role] || [])

function handleCommand(cmd) {
  if (cmd === 'logout') {
    ElMessageBox.confirm('确定退出登录？', '提示', { type: 'warning', confirmButtonText: '确定', cancelButtonText: '取消' }).then(() => {
      auth.logout()
      router.push('/login')
    })
  } else if (cmd === 'profile') {
    const pathMap = { employee: '/profile', manager: '/manager-profile', admin: '/admin-profile' }
    router.push(pathMap[auth.user?.role])
  } else if (cmd === 'password') {
    pwdDialogVisible.value = true
  }
}

async function submitPassword() {
  if (pwdForm.value.newPassword !== pwdForm.value.confirmPassword) {
    return ElMessage.error('两次输入的密码不一致')
  }
  await changePassword({ oldPassword: pwdForm.value.oldPassword, newPassword: pwdForm.value.newPassword })
  ElMessage.success('密码修改成功')
  pwdDialogVisible.value = false
  pwdForm.value = { oldPassword: '', newPassword: '', confirmPassword: '' }
}

let unreadTimer = null

async function loadUnread() {
  try {
    const res = await getUnreadCount()
    unreadCount.value = res.data.count
  } catch (e) {}
}

onMounted(() => {
  loadUnread()
  unreadTimer = setInterval(loadUnread, 30000)
})

onUnmounted(() => {
  if (unreadTimer) clearInterval(unreadTimer)
})

watch(() => route.path, () => {
  loadUnread()
})
</script>

<style scoped lang="scss">
.main-layout {
  height: 100vh;
  background: var(--page-bg);
}
.sidebar {
  background: #fff;
  box-shadow: 2px 0 8px rgba(0, 0, 0, 0.04);
  display: flex;
  flex-direction: column;
}
.logo {
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  border-bottom: 1px solid #f0f0f0;
}
.logo-text {
  font-size: 18px;
  font-weight: 700;
  color: #409eff;
  letter-spacing: 1px;
}
.sidebar-menu {
  border-right: none;
}
.top-header {
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.04);
  z-index: 10;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}
.user-info {
  display: flex;
  align-items: center;
  cursor: pointer;
  font-size: 14px;
  color: #606266;
}
.message-badge :deep(.el-badge__content) {
  top: 6px;
  right: 6px;
}
.main-content {
  padding: 0;
  overflow-y: auto;
}
</style>

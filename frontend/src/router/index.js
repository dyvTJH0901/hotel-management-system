import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  { path: '/login', name: 'Login', component: () => import('@/views/Login.vue') },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      // Employee
      { path: 'dashboard', component: () => import('@/views/employee/Dashboard.vue') },
      { path: 'attendance', component: () => import('@/views/employee/Attendance.vue') },
      { path: 'tasks', component: () => import('@/views/employee/Tasks.vue') },
      { path: 'messages', component: () => import('@/views/employee/Messages.vue') },
      { path: 'message-center', component: () => import('@/views/shared/MessageCenter.vue') },
      { path: 'leave', component: () => import('@/views/employee/Leave.vue') },
      { path: 'complaint', component: () => import('@/views/employee/Complaint.vue') },
      { path: 'profile', component: () => import('@/views/employee/Profile.vue') },
      { path: 'friends', component: () => import('@/views/shared/FriendChat.vue') },
      { path: 'announcements', component: () => import('@/views/shared/Announcements.vue') },
      // Manager overrides (same path but different component for manager)
      { path: 'manager-dashboard', component: () => import('@/views/manager/Dashboard.vue') },
      { path: 'manager-attendance', component: () => import('@/views/manager/Attendance.vue') },
      { path: 'manager-tasks', component: () => import('@/views/manager/Tasks.vue') },
      { path: 'manager-messages', component: () => import('@/views/manager/Messages.vue') },
      { path: 'manager-message-center', component: () => import('@/views/shared/MessageCenter.vue') },
      { path: 'staff-attendance', component: () => import('@/views/manager/StaffAttendance.vue') },
      { path: 'leave-approval', component: () => import('@/views/manager/LeaveApproval.vue') },
      { path: 'manager-profile', component: () => import('@/views/manager/Profile.vue') },
      { path: 'staff-list', component: () => import('@/views/manager/StaffList.vue') },
      { path: 'manager-friends', component: () => import('@/views/shared/FriendChat.vue') },
      { path: 'manager-announcements', component: () => import('@/views/shared/Announcements.vue') },
      // Admin overrides
      { path: 'admin-dashboard', component: () => import('@/views/admin/Dashboard.vue') },
      { path: 'admin-attendance', component: () => import('@/views/admin/Attendance.vue') },
      { path: 'admin-tasks', component: () => import('@/views/admin/Tasks.vue') },
      { path: 'admin-messages', component: () => import('@/views/admin/Messages.vue') },
      { path: 'admin-message-center', component: () => import('@/views/shared/MessageCenter.vue') },
      { path: 'complaints', component: () => import('@/views/admin/Complaints.vue') },
      { path: 'users', component: () => import('@/views/admin/Users.vue') },
      { path: 'admin-profile', component: () => import('@/views/admin/Profile.vue') },
      { path: 'employee-list', component: () => import('@/views/admin/EmployeeList.vue') },
      { path: 'manager-list', component: () => import('@/views/admin/ManagerList.vue') },
      { path: 'admin-friends', component: () => import('@/views/shared/FriendChat.vue') },
      { path: 'admin-announcements', component: () => import('@/views/shared/Announcements.vue') },
      { path: 'attendance-settings', component: () => import('@/views/shared/AttendanceSettings.vue') },
      { path: 'manager-attendance-settings', component: () => import('@/views/shared/AttendanceSettings.vue') },
      { path: 'admin-attendance-settings', component: () => import('@/views/shared/AttendanceSettings.vue') },
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to, from, next) => {
  const auth = useAuthStore()
  if (!auth.isLoggedIn && to.path !== '/login') {
    return next('/login')
  }
  if (auth.isLoggedIn && !auth.user) {
    await auth.fetchUser().catch(() => {})
  }
  if (!auth.isLoggedIn && to.path !== '/login') {
    return next('/login')
  }
  if (auth.isLoggedIn && !auth.user) {
    return next('/login')
  }
  if (auth.isLoggedIn && to.path === '/login') {
    return next('/')
  }
  if (to.path === '/' && auth.isLoggedIn) {
    const map = { employee: '/dashboard', manager: '/manager-dashboard', admin: '/admin-dashboard' }
    return next(map[auth.user?.role] || '/dashboard')
  }
  const adminOnly = ['/complaints', '/users', '/employee-list', '/manager-list']
  const managerOnly = ['/manager-dashboard', '/manager-attendance', '/manager-tasks', '/manager-messages', '/staff-attendance', '/staff-list']
  const sharedManagerAdmin = ['/leave-approval']
  if (adminOnly.some(p => to.path === p || to.path.startsWith(p + '/'))) {
    if (auth.user?.role !== 'admin') return next('/')
  }
  if (managerOnly.some(p => to.path === p || to.path.startsWith(p + '/'))) {
    if (auth.user?.role !== 'manager') return next('/')
  }
  if (sharedManagerAdmin.some(p => to.path === p || to.path.startsWith(p + '/'))) {
    if (auth.user?.role !== 'manager' && auth.user?.role !== 'admin') return next('/')
  }
  if (to.path.startsWith('/admin-') && auth.user?.role !== 'admin') {
    return next('/')
  }
  if (to.path.startsWith('/manager-') && auth.user?.role === 'employee') {
    return next('/')
  }
  next()
})

export default router

import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi, getMe } from '@/api/auth'

export const useAuthStore = defineStore('auth', () => {
  const token = ref(localStorage.getItem('token') || '')
  const user = ref(null)

  const isLoggedIn = computed(() => !!token.value)
  const isAdmin = computed(() => user.value?.role === 'admin')
  const isManager = computed(() => user.value?.role === 'manager')
  const isEmployee = computed(() => user.value?.role === 'employee')
  const roleName = computed(() => {
    if (user.value?.role === 'admin') return '管理员'
    if (user.value?.role === 'manager') return '经理'
    return '员工'
  })

  async function login(username, password) {
    const res = await loginApi({ username, password })
    token.value = res.data.token
    user.value = res.data.user
    localStorage.setItem('token', token.value)
    return res.data.user
  }

  async function fetchUser() {
    if (!token.value) return null
    try {
      const res = await getMe()
      user.value = res.data
      return user.value
    } catch (e) {
      logout()
      return null
    }
  }

  function logout() {
    token.value = ''
    user.value = null
    localStorage.removeItem('token')
  }

  return { token, user, isLoggedIn, isAdmin, isManager, isEmployee, roleName, login, fetchUser, logout }
})

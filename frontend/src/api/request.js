import axios from 'axios'
import { ElMessage } from 'element-plus'

const baseURL = import.meta.env.DEV ? 'http://localhost:3000/api' : '/api'
const request = axios.create({
  baseURL,
  timeout: 8000,
})

request.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

request.interceptors.response.use(
  (response) => {
    const res = response.data
    if (res.code !== 200) {
      const err = new Error(res.message || '请求失败')
      err.code = res.code
      return Promise.reject(err)
    }
    return res
  },
  (error) => {
    const msg = error.response?.data?.message || '网络错误'
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      if (!window.location.pathname.includes('/login')) {
        window.location.replace('/login')
      }
    }
    error.message = msg
    return Promise.reject(error)
  }
)

export default request

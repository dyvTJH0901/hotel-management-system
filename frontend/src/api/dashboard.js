import request from './request'

export function getDashboardStats() {
  return request.get('/dashboard/stats')
}
export function getAttendanceTrend() {
  return request.get('/dashboard/attendance-trend')
}
export function getTaskCompletion() {
  return request.get('/dashboard/task-completion')
}

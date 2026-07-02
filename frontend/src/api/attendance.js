import request from './request'

export function checkin(data) {
  return request.post('/attendance/checkin', data)
}
export function getToday() {
  return request.get('/attendance/today')
}
export function getMyHistory() {
  return request.get('/attendance/my-history')
}
export function getAllAttendance(params) {
  return request.get('/attendance/all', { params })
}
export function getAttendanceStats() {
  return request.get('/attendance/statistics')
}
export function getAttendanceSettings(role) {
  return request.get('/attendance/settings', { params: { role } })
}
export function updateAttendanceSettings(data) {
  return request.put('/attendance/settings', data)
}

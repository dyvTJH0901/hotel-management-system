import request from './request'

export function getMyTasks() {
  return request.get('/tasks/my')
}
export function getAllTasks() {
  return request.get('/tasks/all')
}
export function createTask(data) {
  return request.post('/tasks', data)
}
export function updateProgress(id, data) {
  return request.put(`/tasks/${id}/progress`, data)
}
export function deleteTask(id) {
  return request.delete(`/tasks/${id}`)
}
export function reviewTask(id, data) {
  return request.put(`/tasks/${id}/review`, data)
}
export function getTaskStats() {
  return request.get('/tasks/stats')
}

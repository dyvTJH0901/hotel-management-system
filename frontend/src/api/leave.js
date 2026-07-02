import request from './request'

export function createLeave(data) {
  return request.post('/leaves', data)
}
export function getMyLeaves() {
  return request.get('/leaves/my')
}
export function getPendingLeaves() {
  return request.get('/leaves/pending')
}
export function getAllLeaves() {
  return request.get('/leaves/all')
}
export function approveLeave(id, data) {
  return request.put(`/leaves/${id}/approve`, data)
}
export function getLeaveStats() {
  return request.get('/leaves/stats')
}

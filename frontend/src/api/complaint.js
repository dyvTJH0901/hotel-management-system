import request from './request'

export function createComplaint(data) {
  return request.post('/complaints', data)
}
export function getMyComplaints() {
  return request.get('/complaints/my')
}
export function getAllComplaints() {
  return request.get('/complaints/all')
}
export function getPendingComplaints() {
  return request.get('/complaints/pending')
}
export function replyComplaint(id, data) {
  return request.put(`/complaints/${id}/reply`, data)
}

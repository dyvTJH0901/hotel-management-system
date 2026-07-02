import request from './request'

export function getInbox() {
  return request.get('/messages/inbox')
}
export function getOutbox() {
  return request.get('/messages/outbox')
}
export function sendMessage(data) {
  return request.post('/messages', data)
}
export function readMessage(id) {
  return request.put(`/messages/${id}/read`)
}
export function getUnreadCount() {
  return request.get('/messages/unread-count')
}
export function getConversation(params) {
  return request.get('/messages/conversation', { params })
}
export function deleteMessage(id) {
  return request.delete(`/messages/${id}`)
}
export function clearInbox() {
  return request.delete('/messages/inbox/all')
}

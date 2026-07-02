import request from './request'

export function searchUser(employee_no) {
  return request.get('/friends/search', { params: { employee_no } })
}
export function sendFriendRequest(data) {
  return request.post('/friends/request', data)
}
export function getFriendRequests() {
  return request.get('/friends/requests')
}
export function handleFriendRequest(id, data) {
  return request.put(`/friends/requests/${id}`, data)
}
export function getMyFriends() {
  return request.get('/friends/my')
}
export function getChatHistory(friend_id) {
  return request.get('/friends/chat', { params: { friend_id } })
}
export function sendChatMessage(data) {
  return request.post('/friends/chat', data)
}
export function recallChatMessage(id) {
  return request.delete(`/friends/chat/${id}`)
}

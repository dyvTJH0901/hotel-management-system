import request from './request'

export function login(data) {
  return request.post('/auth/login', data)
}

export function getMe() {
  return request.get('/auth/me')
}

export function forgotPassword(data) {
  return request.post('/auth/forgot-password', data)
}

export function changePassword(data) {
  return request.post('/auth/change-password', data)
}

export function updateProfile(data) {
  return request.put('/auth/profile', data)
}

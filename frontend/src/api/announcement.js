import request from './request'

export function getAnnouncements() {
  return request.get('/announcements')
}

export function getAnnouncementDetail(id) {
  return request.get(`/announcements/${id}`)
}

export function createAnnouncement(data) {
  return request.post('/announcements', data)
}

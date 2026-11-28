export const ROUTES = {
  dashboard: '/',
  login: '/login',
  register: '/register',
  lectures: '/lectures',
  upload: '/lectures/new',
  lecture: (id) => `/lectures/${id}`,
  quiz: (id) => `/lectures/${id}/quiz`,
  revision: '/revision',
  settings: '/settings',
}

export const PROCESSING_STATUS = {
  uploaded: 'uploaded',
  processing: 'processing',
  completed: 'completed',
  failed: 'failed',
}

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024
export const MAX_UPLOAD_MB = MAX_UPLOAD_BYTES / (1024 * 1024)

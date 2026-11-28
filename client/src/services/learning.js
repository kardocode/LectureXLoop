import { api, responseData } from './api.js'

export const getDashboardStats = async () => responseData(await api.get('/dashboard/stats'))
export const getLectures = async () => responseData(await api.get('/lectures'))
export const getLecture = async (id) => responseData(await api.get(`/lectures/${id}`))
export const getLectureMaterial = async (id) => responseData(await api.get(`/lectures/${id}/material`))
export const deleteLecture = async (id) => responseData(await api.delete(`/lectures/${id}`))
export const uploadLecture = (formData, onUploadProgress) =>
  api.post('/lectures/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: (event) => {
      if (event.total) onUploadProgress?.(Math.round((event.loaded * 100) / event.total))
    },
  }).then(responseData)
export const getQuiz = async (id, reviewId) => responseData(await api.get(`/lectures/${id}/quiz`, { params: reviewId ? { reviewId } : undefined }))
export const submitQuiz = async (id, answers, reviewId) => responseData(await api.post(`/lectures/${id}/quiz/submit`, { answers, ...(reviewId ? { reviewId } : {}) }))
export const getQuizAttempts = async () => responseData(await api.get('/quiz/attempts'))
export const getDueReviews = async () => responseData(await api.get('/revision/due'))
export const getUpcomingReviews = async () => responseData(await api.get('/revision/upcoming'))
export const completeReview = async (id, quality) => responseData(await api.post(`/revision/${id}/complete`, { quality }))
export const updateProfile = async (payload) => responseData(await api.patch('/settings/profile', payload))
export const updateTelegram = async (telegramChatId) => responseData(await api.patch('/settings/telegram', { telegramChatId }))

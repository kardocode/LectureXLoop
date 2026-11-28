import { api, responseData } from './api.js'

export const register = async (payload) => responseData(await api.post('/auth/register', payload))
export const login = async (payload) => responseData(await api.post('/auth/login', payload))
export const getCurrentUser = async () => responseData(await api.get('/auth/me'))

import { apiClient } from '../../services/apiClient'

const data = async (request) => (await request).data.data
export const list = async (path, params, signal) => (await apiClient.get('/catalog/' + path, { params, signal })).data
export const read = (path) => data(apiClient.get('/catalog/' + path))
export const update = (path, values) => data(apiClient.put('/catalog/' + path, values))
export const create = (path, values) => data(apiClient.post('/catalog/' + path, values))
export const change = (path, values) => data(apiClient.patch('/catalog/' + path, values))
export const remove = (path) => data(apiClient.delete('/catalog/' + path))
export const image = (method, path, file) => data(apiClient.request({
  method, url: '/catalog/' + path, data: file, timeout: 30000, headers: { 'Content-Type': file.type },
}))
export const inr = (paise) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100)
export const ist = (value) => new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
}).format(new Date(value))

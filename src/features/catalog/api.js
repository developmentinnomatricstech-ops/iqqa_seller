import { apiClient } from '../../services/apiClient'

const data = async (request) => (await request).data.data
export const getSellerCommission = () => data(apiClient.get('/seller/commission'))
export const list = async (path, params, signal) => (await apiClient.get('/catalog/' + path, { params, signal })).data
export const read = (path) => data(apiClient.get('/catalog/' + path))
export const update = (path, values) => data(apiClient.put('/catalog/' + path, values))
export const create = (path, values) => data(apiClient.post('/catalog/' + path, values))
export const change = (path, values) => data(apiClient.patch('/catalog/' + path, values))
export const remove = (path) => data(apiClient.delete('/catalog/' + path))
export function saveProductEditor(id, product, photos) {
  const form = new FormData()
  form.set('product', JSON.stringify(product))
  for (const { key, file } of photos) {
    if (file) form.set(key, file)
  }
  return data(apiClient.request({
    method: id ? 'PUT' : 'POST',
    url: id ? '/catalog/products/' + id + '/editor' : '/catalog/products/editor',
    data: form,
    timeout: 90000,
  }))
}
export const inr = (paise) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(paise / 100)
export const ist = (value) => new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
}).format(new Date(value))

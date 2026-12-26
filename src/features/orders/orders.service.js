import { apiClient } from '../../services/apiClient'
const path = '/seller/sub-orders'
export async function listOrders(storeId) {
  return (await apiClient.get(path, { params: { storeId } })).data.data
}
export async function prepareOrder(id, status) {
  return (await apiClient.patch(path + '/' + id + '/status', { status })).data.data
}
export async function pickupCode(id) {
  return (await apiClient.post(path + '/' + id + '/pickup-code')).data.data
}

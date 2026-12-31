import { apiClient } from '../../services/apiClient'

export const getSeller = async () => (await apiClient.get('/sellers/me')).data.data
export const submitApplication = async (values) => (await apiClient.post('/sellers/me/application', values)).data.data
export const saveStore = async (values) => (await apiClient.put('/sellers/me/store', values)).data.data
export const previewFile = async (purpose) => (await apiClient.get('/sellers/me/files/' + purpose + '/preview')).data.data
export const deleteFile = async (purpose) => (await apiClient.delete('/sellers/me/files/' + purpose)).data?.data

export async function uploadFile(purpose, file) {
  const response = await apiClient.put('/sellers/me/files/' + purpose, file, {
    timeout: 30000,
    headers: {
      'Content-Type': file.type,
      ...(!['LOGO', 'STORE_PHOTO'].includes(purpose) && { 'x-iqqa-dummy-document': 'true' }),
    },
  })
  return response.data.data
}

import { emptyData } from '../data/mock'

const storagePrefix = 'iqqa-seller-data-v1'
let storageKey = storagePrefix

export function setDemoWorkspace(accountId) {
  const next = accountId ? `${storagePrefix}:${accountId}` : storagePrefix
  if (storageKey === next) return
  storageKey = next
  window.dispatchEvent(new Event('iqqa-seller-data-changed'))
}

export function readData() {
  return structuredClone(emptyData)
}

export function changeData(update) {
  const data = readData()
  update(data)
  try {
    localStorage.setItem(storageKey, JSON.stringify(data))
  } catch {
    throw new Error('Local storage is full or unavailable. Try smaller images or free up browser storage.')
  }
  window.dispatchEvent(new Event('iqqa-seller-data-changed'))
}

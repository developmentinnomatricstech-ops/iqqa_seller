import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { SessionStatus } from '../auth/AuthContext'
import { useRealtimeRefresh } from '../../services/realtime'
import { list } from '../catalog/api'
import { getSeller } from './sellers.service'

export default function SellerAccess() {
  const [seller, setSeller] = useState(null)
  const [stores, setStores] = useState(null)
  const [selectedId, selectStore] = useState('')
  const [error, setError] = useState('')
  const [attempt, retry] = useState(0)
  const active = seller?.approvalStatus === 'APPROVED' && seller.operationalStatus === 'ACTIVE'

  const refreshStores = useCallback(async (signal) => {
    const first = await list('stores', { page: 1 }, signal)
    const values = [...first.data]
    const count = Math.ceil(first.meta.total / first.meta.pageSize)
    for (let page = 2; page <= count; page++) values.push(...(await list('stores', { page }, signal)).data)
    if (!signal?.aborted) setStores(values)
  }, [])

  useEffect(() => {
    let mounted = true
    let refreshing = false
    async function refresh() {
      if (refreshing) return
      refreshing = true
      try {
        const record = await getSeller()
        if (mounted) setSeller(record)
      } catch (failure) {
        if (mounted) setError(failure.message)
      } finally { refreshing = false }
    }
    refresh()
    window.addEventListener('focus', refresh)
    const timer = setInterval(refresh, 30000)
    return () => {
      mounted = false
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [attempt])

  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    refreshStores(controller.signal).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message)
    })
    return () => controller.abort()
  }, [active, attempt, refreshStores])

  useRealtimeRefresh(['seller'], () => {
    getSeller().then((record) => setSeller(record)).catch(() => {})
  }, { intervalMs: 0 })

  useRealtimeRefresh(['stores'], () => {
    if (active) refreshStores().catch(() => {})
  }, { intervalMs: 0, enabled: active })

  if (error || !seller || (active && !stores)) return <SessionStatus loading={!error} error={error} retry={() => {
    setError(''); setSeller(null); setStores(null); retry((value) => value + 1)
  }} />
  if (!active) return <Navigate to="/onboarding" replace />
  const selectedStore = stores.find((store) => store.id === selectedId) ?? stores.find((store) => store.primary) ?? stores[0]
  return <Outlet context={{ seller, selectedStore, stores, selectStore, refreshStores }} />
}

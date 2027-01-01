import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { io } from 'socket.io-client'
import toast from 'react-hot-toast'
import { getAccessToken, refreshSession, role } from './apiClient'

const EVENT_CHANNEL_MAP = {
  'order:created': ['orders'],
  'order:updated': ['orders'],
  'order:status': ['orders'],
  'orders:updated': ['orders'],
  'sub-order:created': ['orders'],
  'sub-order:updated': ['orders'],
  'pickup:created': ['orders'],
  'pickup:updated': ['orders'],
  'pickups:updated': ['orders'],
  'product:created': ['products'],
  'product:updated': ['products'],
  'product:deleted': ['products'],
  'products:updated': ['products'],
  'inventory:updated': ['products'],
  'seller:updated': ['seller'],
  'seller:status': ['seller'],
  'onboarding:updated': ['seller'],
  'store:created': ['stores'],
  'store:updated': ['stores'],
  'stores:updated': ['stores'],
  'bank:updated': ['bank', 'activity'],
  'activity:created': ['activity'],
  'activity:updated': ['activity'],
}

const listeners = new Map()
let currentStatus = 'polling'
let currentUpdatedAt = Date.now()
const statusListeners = new Set()
const updatedAtListeners = new Set()

function touchSync(timestamp = Date.now()) {
  currentUpdatedAt = timestamp
  for (const listener of updatedAtListeners) listener(timestamp)
}

function notifyStatus(next) {
  if (currentStatus === next) return
  currentStatus = next
  for (const listener of statusListeners) listener(next)
}

export function emitRealtime(channels, payload = null) {
  touchSync()
  const list = Array.isArray(channels) ? channels : [channels]
  const called = new Set()
  for (const channel of list) {
    for (const callback of listeners.get(channel) ?? []) {
      if (!called.has(callback)) {
        called.add(callback)
        callback({ channel, payload, source: 'realtime' })
      }
    }
  }
  for (const callback of listeners.get('*') ?? []) {
    if (!called.has(callback)) {
      called.add(callback)
      callback({ channel: list[0], payload, source: 'realtime' })
    }
  }
}

function channelsFromEvent(eventName, payload) {
  if (EVENT_CHANNEL_MAP[eventName]) return EVENT_CHANNEL_MAP[eventName]
  if (eventName === 'realtime:update' || eventName === 'seller:event' || eventName === 'sync') {
    return payload?.channels || payload?.channel || payload?.topic || payload?.resource || '*'
  }
  const normalized = String(eventName || '').toLowerCase()
  const inferred = []
  if (normalized.includes('order') || normalized.includes('pickup')) inferred.push('orders')
  if (normalized.includes('product') || normalized.includes('inventory') || normalized.includes('stock')) inferred.push('products')
  if (normalized.includes('store')) inferred.push('stores')
  if (normalized.includes('seller') || normalized.includes('onboarding')) inferred.push('seller')
  if (normalized.includes('bank')) inferred.push('bank', 'activity')
  else if (normalized.includes('activity')) inferred.push('activity')
  return inferred.length ? inferred : null
}

export function RealtimeProvider({ children }) {
  const [status, setStatus] = useState(() => (typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : currentStatus))
  const socketRef = useRef(null)
  const lastOrderToast = useRef(0)

  useEffect(() => {
    statusListeners.add(setStatus)
    return () => statusListeners.delete(setStatus)
  }, [])

  useEffect(() => {
    let disposed = false
    let failCount = 0
    let retryTimer = null
    let needsReconnectRefresh = false
    let refreshingAuth = false

    function clearRetry() {
      if (retryTimer) {
        clearTimeout(retryTimer)
        retryTimer = null
      }
    }

    function disconnectSocket() {
      clearRetry()
      if (socketRef.current) {
        socketRef.current.removeAllListeners()
        socketRef.current.disconnect()
        socketRef.current = null
      }
    }

    function scheduleRetry() {
      if (disposed || retryTimer) return
      retryTimer = setTimeout(() => {
        retryTimer = null
        if (!disposed && !socketRef.current?.connected) connectSocket()
      }, 20000)
    }

    function connectSocket() {
      if (disposed) return
      clearRetry()
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        disconnectSocket()
        notifyStatus('offline')
        return
      }
      const token = getAccessToken()
      if (!token || import.meta.env.VITE_SOCKET_ENABLED === 'false') {
        disconnectSocket()
        notifyStatus('polling')
        return
      }
      if (socketRef.current?.connected) return

      disconnectSocket()
      failCount = 0
      const url = import.meta.env.VITE_SOCKET_URL || 'https://iqqabackend-production.up.railway.app'
      const path = import.meta.env.VITE_SOCKET_PATH || '/socket.io'

      const socket = io(url, {
        path,
        auth: (callback) => callback({ token: getAccessToken(), role }),
        withCredentials: true,
        transports: ['websocket', 'polling'],
        tryAllTransports: true,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1500,
        reconnectionDelayMax: 15000,
        timeout: 10000,
      })
      socketRef.current = socket

      socket.on('connect', () => {
        if (disposed) return
        failCount = 0
        touchSync()
        notifyStatus('connected')
        if (needsReconnectRefresh) {
          needsReconnectRefresh = false
          emitRealtime(['orders', 'products', 'stores', 'seller', 'bank', 'activity'], { source: 'reconnect' })
        }
      })

      socket.on('disconnect', () => {
        if (disposed) return
        needsReconnectRefresh = true
        notifyStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'polling')
      })

      socket.on('connect_error', (err) => {
        if (disposed) return
        const msg = String(err?.message || '')
        if (/unauthoriz|jwt|token|auth/i.test(msg) && !refreshingAuth) {
          refreshingAuth = true
          refreshSession()
            .then(() => {
              if (!disposed) connectSocket()
            })
            .catch(() => {})
            .finally(() => { refreshingAuth = false })
          return
        }
        failCount += 1
        needsReconnectRefresh = true
        if (failCount >= 5) {
          disconnectSocket()
          notifyStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'polling')
          scheduleRetry()
        }
      })

      socket.onAny((eventName, payload) => {
        const channels = channelsFromEvent(eventName, payload)
        if (!channels) return
        emitRealtime(channels, payload)
        const lower = String(eventName || '').toLowerCase()
        if ((lower.includes('order') && lower.includes('created')) || eventName === 'sub-order:created') {
          const now = Date.now()
          if (now - lastOrderToast.current > 4000) {
            lastOrderToast.current = now
            toast.success('New order received')
          }
        }
      })
    }

    connectSocket()

    const onAuthChanged = () => connectSocket()
    const onTokenRefreshed = () => {
      if (!socketRef.current?.connected) connectSocket()
    }
    const onOnline = () => {
      needsReconnectRefresh = true
      notifyStatus('polling')
      connectSocket()
    }
    const onOffline = () => {
      needsReconnectRefresh = true
      disconnectSocket()
      notifyStatus('offline')
    }

    window.addEventListener('iqqa-auth-changed', onAuthChanged)
    window.addEventListener('iqqa-token-refreshed', onTokenRefreshed)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)

    return () => {
      disposed = true
      window.removeEventListener('iqqa-auth-changed', onAuthChanged)
      window.removeEventListener('iqqa-token-refreshed', onTokenRefreshed)
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      disconnectSocket()
    }
  }, [])

  return <RealtimeContext.Provider value={{ status }}>{children}</RealtimeContext.Provider>
}

const RealtimeContext = createContext({ status: 'polling' })
export const useRealtimeStatus = () => useContext(RealtimeContext).status

export function useRealtimeRefresh(channels, onRefresh, { intervalMs = 15000, enabled = true } = {}) {
  const refreshRef = useRef(onRefresh)
  const lastRunRef = useRef(0)
  refreshRef.current = onRefresh
  const channelKey = Array.isArray(channels) ? channels.join('|') : String(channels)

  useEffect(() => {
    if (!enabled) return
    const list = channelKey ? channelKey.split('|') : []
    const trigger = (meta) => {
      const now = Date.now()
      if (meta?.source !== 'realtime' && now - lastRunRef.current < 2000) return
      lastRunRef.current = now
      touchSync(now)
      refreshRef.current(meta)
    }

    for (const channel of list) {
      if (!listeners.has(channel)) listeners.set(channel, new Set())
      listeners.get(channel).add(trigger)
    }

    const onVisible = () => {
      if (document.visibilityState === 'visible' && navigator.onLine) {
        trigger({ source: 'visibility' })
      }
    }
    const onOnline = () => trigger({ source: 'online' })

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', onOnline)

    const timer = intervalMs > 0 ? setInterval(() => {
      if (currentStatus !== 'connected' && document.visibilityState === 'visible' && navigator.onLine) {
        trigger({ source: 'interval' })
      }
    }, intervalMs) : null

    return () => {
      for (const channel of list) {
        const set = listeners.get(channel)
        if (set) {
          set.delete(trigger)
          if (!set.size) listeners.delete(channel)
        }
      }
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', onOnline)
      if (timer) clearInterval(timer)
    }
  }, [channelKey, intervalMs, enabled])
}

function formatSyncTime(timestamp) {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'Asia/Kolkata',
  }).format(new Date(timestamp))
}

export function RealtimeBadge({ className = '' }) {
  const status = useRealtimeStatus()
  const [updatedAt, setUpdatedAt] = useState(currentUpdatedAt)
  const [spinning, setSpinning] = useState(false)

  useEffect(() => {
    updatedAtListeners.add(setUpdatedAt)
    return () => updatedAtListeners.delete(setUpdatedAt)
  }, [])

  const isSocket = status === 'connected'
  const isOffline = status === 'offline'
  const dotClass = isOffline
    ? 'bg-red-500'
    : isSocket
      ? 'bg-emerald-500'
      : 'bg-accent'
  const label = isOffline ? 'Offline' : isSocket ? 'Live Socket.IO' : 'Live sync'

  const displayClass = /\bhidden\b/.test(className) ? '' : 'inline-flex'

  function handleManualSync() {
    setSpinning(true)
    emitRealtime(['orders', 'products', 'stores', 'seller', 'bank', 'activity'], { source: 'realtime' })
    setTimeout(() => setSpinning(false), 600)
  }

  return <span
    title={isSocket ? 'Connected to real-time Socket.IO updates' : isOffline ? 'No internet connection' : 'Auto-syncing live updates'}
    className={`${displayClass} items-center gap-2 whitespace-nowrap rounded-full border border-line bg-canvas/80 px-3 py-1 text-xs shadow-2xs ${className}`}>
    <span className="relative flex size-2 shrink-0" aria-hidden="true">
      {!isOffline && <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 ${dotClass} [animation-duration:2.2s]`} />}
      <span className={`relative inline-flex size-2 rounded-full ${dotClass}`} />
    </span>
    <span className="font-semibold text-ink">{label}</span>
    <span className="text-muted tabular-nums">· {formatSyncTime(updatedAt)}</span>
    <button
      type="button"
      onClick={handleManualSync}
      aria-label="Sync live updates"
      title="Sync live updates"
      className="btn-animated inline-flex size-5 items-center justify-center rounded-full text-muted hover:bg-surface hover:text-ink hover:[&>svg:not(.animate-spin)]:rotate-45 focus-visible:outline-2 focus-visible:outline-accent">
      <RefreshCw size={12.5} className={spinning ? 'animate-spin' : ''} aria-hidden="true" />
    </button>
  </span>
}

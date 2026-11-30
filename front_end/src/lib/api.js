// الاتصال بخادم الحجوزات (Express).
const BASE = import.meta.env.VITE_API_URL || '/api'
const CLIENT_KEY = 'ebal-client-id'
const BOOKINGS_CHANNEL = 'ebal-bookings'

export class ApiError extends Error {
  constructor(message, status = 0, code = '') {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

async function request(path, options = {}) {
  let response

  try {
    response = await fetch(`${BASE}${path}`, {
      ...options,
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
    })
  } catch {
    throw new ApiError('تعذّر الاتصال بخادم الحجوزات. تأكد من تشغيله ثم أعد المحاولة.', 0, 'network')
  }

  const data = await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(
      data?.message || 'حدث خطأ غير متوقع. الرجاء المحاولة مرة أخرى.',
      response.status,
      data?.error || '',
    )
  }

  return data
}

/** معرّف مجهول لهذا الجهاز، حتى يعرف الخادم أي الحجوزات تخصّك. */
export function getClientId() {
  try {
    const existing = window.localStorage.getItem(CLIENT_KEY)
    if (existing) return existing
    const created =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `client_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
    window.localStorage.setItem(CLIENT_KEY, created)
    return created
  } catch {
    return ''
  }
}

export const api = {
  listBookings() {
    const clientId = getClientId()
    const query = clientId ? `?clientId=${encodeURIComponent(clientId)}` : ''
    return request(`/bookings${query}`)
  },

  createBooking(payload) {
    return request('/bookings', {
      method: 'POST',
      body: JSON.stringify({ ...payload, clientId: getClientId() }),
    })
  },

  cancelBooking(id, phone) {
    return request(`/bookings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      body: JSON.stringify({ phone }),
    })
  },

  adminLogin(username, password) {
    return request('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    })
  },

  adminBookings(token) {
    return request('/admin/bookings', {
      headers: { Authorization: `Bearer ${token}` },
    })
  },

  adminCancelBooking(token, id) {
    return request(`/admin/bookings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    })
  },
}

/** يبلغ التبويبات الأخرى في المتصفح نفسه عند تغيّر الحجوزات. */
export function notifyBookingTabs() {
  if (typeof BroadcastChannel === 'undefined') return
  try {
    const channel = new BroadcastChannel(BOOKINGS_CHANNEL)
    channel.postMessage({ type: 'changed' })
    channel.close()
  } catch {
    // ignore channel errors
  }
}

/** يشترك في التحديثات الفورية للحجوزات عبر الخادم والتبويبات الأخرى. */
export function subscribeToBookingUpdates(onUpdate) {
  let active = true
  let sseConnected = false
  let hasOpened = false
  let source = null
  let channel = null

  const trigger = () => {
    if (active) onUpdate()
  }

  if (typeof EventSource !== 'undefined') {
    source = new EventSource(`${BASE}/bookings/events`)
    source.onopen = () => {
      const reconnected = hasOpened
      hasOpened = true
      sseConnected = true
      if (reconnected) trigger()
    }
    source.addEventListener('bookings-changed', trigger)
    source.onerror = () => {
      sseConnected = false
    }
  }

  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(BOOKINGS_CHANNEL)
      channel.onmessage = trigger
    } catch {
      channel = null
    }
  }

  // احتياط عند تعذّر الاتصال الفوري (SSE): تحديث صامت دوري عندما تكون الصفحة مرئية.
  const fallbackTimer = window.setInterval(() => {
    if (!sseConnected && document.visibilityState === 'visible') {
      trigger()
    }
  }, 15000)

  return () => {
    active = false
    window.clearInterval(fallbackTimer)
    source?.close()
    channel?.close()
  }
}

// منطق الحجز لملعب عيبال.
// كل شيء هنا يعمل على المتصفح فقط (localStorage) حتى تجهز خدمة الـ back-end.

export const LOCALE = 'ar-EG'

/** يحوّل الأرقام اللاتينية إلى أرقام عربية-هندية (٠١٢٣...) للعرض فقط. */
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']

export function arNum(value) {
  return String(value).replace(/[0-9]/g, (digit) => AR_DIGITS[Number(digit)])
}

export const STADIUMS = [
  {
    id: 'stadium-1',
    name: 'الملعب الأول',
    subtitle: 'الملعب الرئيسي',
    surface: 'عشب طبيعي',
    capacity: '١١ ضد ١١',
    teams: '11 ضد 11',
    phone: '0590000001',
    phoneDisplay: '059 000 0001',
    blurb:
      'الملعب الرئيسي مع إضاءة كاملة، غرف تبديل ملابس ومدرجات مغطاة للمشاهدين.',
  },
  {
    id: 'stadium-2',
    name: 'الملعب الثاني',
    subtitle: 'ملعب التدريب',
    surface: 'عشب صناعي',
    capacity: '٧ ضد ٧',
    teams: '7 ضد 7',
    phone: '0590000002',
    phoneDisplay: '059 000 0002',
    blurb:
      'ملعب صناعي سريع، مثالي لمباريات سبعة ضد سبعة وحصص التدريب المسائية.',
  },
]

export const OPEN_HOUR = 16 // 4 مساءً
export const CLOSE_HOUR = 23 // 11 مساءً
export const BOOKING_WINDOW_DAYS = 14
export const CANCEL_LOCK_HOURS = 48
export const PHONE_DIGITS = 10

// من 4 مساءً حتى 11 مساءً: أربع حصص كاملة (90 دقيقة) ثم الساعة الأخيرة.
export const SLOTS = [
  { id: '16:00', start: 16 * 60, end: 17 * 60 + 30 },
  { id: '17:30', start: 17 * 60 + 30, end: 19 * 60 },
  { id: '19:00', start: 19 * 60, end: 20 * 60 + 30 },
  { id: '20:30', start: 20 * 60 + 30, end: 22 * 60 },
  { id: '22:00', start: 22 * 60, end: 23 * 60 },
].map((slot) => ({
  ...slot,
  minutes: slot.end - slot.start,
  label: `${formatTime(slot.start)} – ${formatTime(slot.end)}`,
}))

export function formatTime(minutesFromMidnight) {
  const hours24 = Math.floor(minutesFromMidnight / 60)
  const minutes = minutesFromMidnight % 60
  const suffix = hours24 >= 12 ? 'م' : 'ص'
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12
  return `${arNum(hours12)}:${arNum(String(minutes).padStart(2, '0'))} ${suffix}`
}

export function slotById(id) {
  return SLOTS.find((slot) => slot.id === id)
}

/* ------------------------------------------------------------------ dates */

export function pad(value) {
  return String(value).padStart(2, '0')
}

/** Local-time YYYY-MM-DD key (never uses UTC, so no timezone drift). */
export function dateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function parseDateKey(key) {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day)
}

export function addDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount)
}

export function startOfToday(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

/** نافذة الحجز المتجددة: اليوم + 13 يوماً (14 يوماً إجمالاً). */
export function bookingWindow(now = new Date()) {
  const today = startOfToday(now)
  return Array.from({ length: BOOKING_WINDOW_DAYS }, (_, index) => {
    const date = addDays(today, index)
    return {
      key: dateKey(date),
      date,
      weekday: date.toLocaleDateString(LOCALE, { weekday: 'short' }),
      day: arNum(date.getDate()),
      month: date.toLocaleDateString(LOCALE, { month: 'short' }),
      isToday: index === 0,
      isTomorrow: index === 1,
    }
  })
}

/* ----------------------------------------------------------------- phones */

export function parsePhone(value) {
  return String(value || '').replace(/\D/g, '')
}

/** أرقام فقط، بحد أقصى 10 خانات. */
export function sanitizePhone(value) {
  return parsePhone(value).slice(0, PHONE_DIGITS)
}

/** رقم الهاتف يجب أن يكون 10 أرقام بالضبط. */
export function isValidPhone(value) {
  return parsePhone(value).length === PHONE_DIGITS
}

/** صياغة للعرض: 059 000 0001 */
export function formatPhone(value) {
  const digits = parsePhone(value)
  if (digits.length !== PHONE_DIGITS) return digits
  return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`
}

/* ------------------------------------------------------------------ slots */

/** When a given date + slot actually starts. */
export function slotStart(dateOrKey, slotId) {
  const date = typeof dateOrKey === 'string' ? parseDateKey(dateOrKey) : dateOrKey
  const slot = slotById(slotId)
  if (!slot) return null
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, slot.start)
}

export function slotEnd(dateOrKey, slotId) {
  const date = typeof dateOrKey === 'string' ? parseDateKey(dateOrKey) : dateOrKey
  const slot = slotById(slotId)
  if (!slot) return null
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, slot.end)
}

export function formatLongDate(dateOrKey) {
  const date = typeof dateOrKey === 'string' ? parseDateKey(dateOrKey) : dateOrKey
  return date.toLocaleDateString(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatShortDate(dateOrKey) {
  const date = typeof dateOrKey === 'string' ? parseDateKey(dateOrKey) : dateOrKey
  return date.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' })
}

/* --------------------------------------------------------------- bookings */

const STORAGE_KEY = 'ebal-stadium-bookings-v1'

export function loadBookings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveBookings(bookings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings))
  } catch {
    // Storage full / disabled: the UI still works for this session.
  }
  return bookings
}

export function createBooking({ stadiumId, date, slotId, name, phone }) {
  return {
    id:
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `bk_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    stadiumId,
    date,
    slotId,
    name: name.trim(),
    phone: parsePhone(phone),
    phoneKey: parsePhone(phone),
    createdAt: new Date().toISOString(),
  }
}

export function findBookingBySlot(bookings, stadiumId, dateKeyValue, slotId) {
  return bookings.find(
    (booking) =>
      booking.stadiumId === stadiumId &&
      booking.date === dateKeyValue &&
      booking.slotId === slotId,
  )
}

export function isSlotBooked(bookings, stadiumId, dateKeyValue, slotId) {
  return !!findBookingBySlot(bookings, stadiumId, dateKeyValue, slotId)
}

/** Slots whose start time has already passed can no longer be booked. */
export function isSlotPassed(dateKeyValue, slotId, now = new Date()) {
  const start = slotStart(dateKeyValue, slotId)
  return !!start && start.getTime() <= now.getTime()
}

/**
 * A booking can be cancelled by its owner at any time — except during the
 * final 48 hours before the reservation starts. In that window the customer
 * has to call the stadium to cancel.
 */
export function getCancellationState(booking, now = new Date()) {
  const start = slotStart(booking.date, booking.slotId)
  if (!start) return { allowed: false, reason: 'invalid' }

  const hoursUntil = (start.getTime() - now.getTime()) / 36e5

  if (hoursUntil <= 0) {
    return { allowed: false, reason: 'past', hoursUntil }
  }
  if (hoursUntil < CANCEL_LOCK_HOURS) {
    return {
      allowed: false,
      reason: 'locked',
      hoursUntil,
      stadium: STADIUMS.find((s) => s.id === booking.stadiumId),
    }
  }
  return { allowed: true, reason: 'ok', hoursUntil }
}

export function stadiumById(id) {
  return STADIUMS.find((stadium) => stadium.id === id) || STADIUMS[0]
}

export function bookedCountForDay(bookings, stadiumId, dayKey) {
  return bookings.filter(
    (booking) => booking.stadiumId === stadiumId && booking.date === dayKey,
  ).length
}

/** كم حصة ما زالت متاحة في يوم معيّن (الملعبان معاً). */
export function freeSlotCount(bookings, dayKey, now = new Date()) {
  return STADIUMS.reduce(
    (total, stadium) =>
      total +
      SLOTS.filter(
        (slot) =>
          !isSlotBooked(bookings, stadium.id, dayKey, slot.id) &&
          !isSlotPassed(dayKey, slot.id, now),
      ).length,
    0,
  )
}

export function upcomingBookings(bookings) {
  return [...bookings].sort((a, b) => {
    const aStart = slotStart(a.date, a.slotId)?.getTime() ?? 0
    const bStart = slotStart(b.date, b.slotId)?.getTime() ?? 0
    return aStart - bStart
  })
}

export function isUpcoming(booking, now = new Date()) {
  const start = slotStart(booking.date, booking.slotId)
  return !!start && start.getTime() > now.getTime()
}

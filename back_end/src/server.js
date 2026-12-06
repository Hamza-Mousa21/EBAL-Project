// ملعب عيبال — خادم الحجوزات (Express + MySQL).
// الحجوزات تُخزَّن في حاوية MySQL، وتفرّد الموعد مضمون بقيد UNIQUE في قاعدة البيانات.
require('dotenv').config()

const crypto = require('crypto')
const cors = require('cors')
const express = require('express')
const mysql = require('mysql2/promise')

const app = express()
const PORT = Number(process.env.PORT) || 5000

/* ------------------------------------------------------------ rules */

const OPEN_MINUTES = 16 * 60 // 4:00 مساءً
const CLOSE_MINUTES = 23 * 60 + 30 // 11:30 مساءً
const SLOT_MINUTES = 90
const BOOKING_WINDOW_DAYS = 14
const CANCEL_LOCK_HOURS = 48
const PHONE_DIGITS = 10

const STADIUMS = {
  'stadium-1': { name: 'الملعب الأول', phone: '0590000001' },
  'stadium-2': { name: 'الملعب الثاني', phone: '0590000002' },
}

const pad = (value) => String(value).padStart(2, '0')

// نفس تنسيق الواجهة: أرقام عربية-هندية في الرسائل الموجّهة للمستخدم.
const AR_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩']
const arNum = (value) => String(value).replace(/[0-9]/g, (digit) => AR_DIGITS[Number(digit)])

const slotId = (minutes) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`

const SLOTS = Array.from(
  { length: (CLOSE_MINUTES - OPEN_MINUTES) / SLOT_MINUTES },
  (_, index) => {
    const start = OPEN_MINUTES + index * SLOT_MINUTES
    return { id: slotId(start), start, end: start + SLOT_MINUTES }
  },
)

const SLOT_BY_ID = new Map(SLOTS.map((slot) => [slot.id, slot]))

/* ---------------------------------------------------------- database */

const sslOptions = process.env.DB_SSL === 'true'
  ? process.env.DB_SSL_CA
    ? { rejectUnauthorized: true, ca: process.env.DB_SSL_CA }
    : { rejectUnauthorized: true }
  : undefined

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'ebal',
  password: process.env.DB_PASSWORD || 'ebalpass',
  database: process.env.DB_NAME || 'ebal',
  ssl: sslOptions,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,
  charset: 'utf8mb4',
})

async function initDb() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS bookings (
      id CHAR(36) NOT NULL,
      stadium_id VARCHAR(32) NOT NULL,
      booking_date DATE NOT NULL,
      slot_id VARCHAR(5) NOT NULL,
      name VARCHAR(80) NOT NULL,
      phone CHAR(10) NOT NULL,
      client_id VARCHAR(100) NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uniq_slot (stadium_id, booking_date, slot_id),
      KEY idx_client (client_id),
      KEY idx_date (booking_date)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `)
}

/** يعيد المحاولة حتى تصبح حاوية MySQL جاهزة. */
async function connectWithRetry(attempts = 20, delayMs = 2000) {
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    try {
      await initDb()
      return
    } catch (error) {
      if (attempt === attempts) throw error
      console.log(`Waiting for MySQL (${attempt}/${attempts}): ${error.code || error.message}`)
      await new Promise((resolve) => setTimeout(resolve, delayMs))
    }
  }
}

const toBooking = (row) => ({
  id: row.id,
  stadiumId: row.stadium_id,
  date: row.booking_date,
  slotId: row.slot_id,
  name: row.name,
  phone: row.phone,
})

/**
 * يحذف حجوزات الأيام التي مضت حتى تبقى القاعدة صغيرة:
 * أي حجز تاريخه قبل اليوم يُمسح تلقائياً.
 */
async function deletePastBookings() {
  const [result] = await pool.query('DELETE FROM bookings WHERE booking_date < CURDATE()')
  if (result.affectedRows > 0) {
    console.log(`Deleted ${result.affectedRows} past booking(s)`)
    notifyBookingsChanged('purged')
  }
}

/* ----------------------------------------------------- live updates */

const bookingEventClients = new Set()

function notifyBookingsChanged(reason = 'updated') {
  const payload = `event: bookings-changed\ndata: ${JSON.stringify({ reason })}\n\n`
  for (const client of bookingEventClients) {
    try {
      client.write(payload)
    } catch {
      bookingEventClients.delete(client)
    }
  }
}

/* ------------------------------------------------------------- dates */

function parseDateKey(key) {
  if (typeof key !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(key)) return null
  const [year, month, day] = key.split('-').map(Number)
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }
  return date
}

function startOfToday(now = new Date()) {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function slotStart(dateOrKey, id) {
  const date = typeof dateOrKey === 'string' ? parseDateKey(dateOrKey) : dateOrKey
  const slot = SLOT_BY_ID.get(id)
  if (!date || !slot) return null
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, slot.start)
}

function inBookingWindow(date) {
  const today = startOfToday()
  const last = new Date(today.getFullYear(), today.getMonth(), today.getDate() + BOOKING_WINDOW_DAYS - 1)
  return date >= today && date <= last
}

/* --------------------------------------------------------- validation */

const phoneDigits = (value) => String(value || '').replace(/\D/g, '')

/** رقم الهاتف: 10 أرقام ويبدأ بـ 05. */
const PHONE_PATTERN = /^05\d{8}$/
const isValidPhone = (value) => PHONE_PATTERN.test(phoneDigits(value))
const PHONE_MESSAGE = `رقم الهاتف يجب أن يبدأ بـ 05 ويتكوّن من ${arNum(PHONE_DIGITS)} أرقام.`

function bookingError(res, status, code, message) {
  return res.status(status).json({ error: code, message })
}

/* -------------------------------------------------------------- admin */

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || 'admin'
const SESSION_HOURS = 12
const MIN_SECRET_LENGTH = 32

/**
 * لا قيم افتراضية للأسرار: إما أسرار حقيقية من البيئة، أو يتوقف الخادم فوراً.
 * كما نرفض قيم .env.example حتى لا تعمل الحاوية بنسخة منسوخة بلا تعديل.
 */
function readRequiredSecret(name) {
  const value = (process.env[name] || '').trim()

  if (!value) {
    return { name, problem: 'not set' }
  }
  if (/^change-me/i.test(value)) {
    return { name, problem: 'still the .env.example placeholder' }
  }
  if (name === 'SESSION_SECRET' && value.length < MIN_SECRET_LENGTH) {
    return { name, problem: `shorter than ${MIN_SECRET_LENGTH} characters` }
  }

  return { name, value }
}

const REQUIRED_SECRETS = ['ADMIN_PASSWORD', 'SESSION_SECRET'].map(readRequiredSecret)
const invalidSecrets = REQUIRED_SECRETS.filter((secret) => secret.problem)

if (invalidSecrets.length > 0) {
  console.error('Refusing to start: required secrets are not configured.')
  for (const secret of invalidSecrets) {
    console.error(`  - ${secret.name}: ${secret.problem}`)
  }
  console.error('Copy back_end/.env.example to back_end/.env and fill in real values.')
  process.exit(1)
}

const ADMIN_PASSWORD = REQUIRED_SECRETS[0].value
const SESSION_SECRET = REQUIRED_SECRETS[1].value

const b64url = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')

function sign(payload) {
  return crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url')
}

function issueToken() {
  const payload = b64url({ sub: ADMIN_USERNAME, exp: Date.now() + SESSION_HOURS * 3600 * 1000 })
  return `${payload}.${sign(payload)}`
}

function verifyToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null
  const [payload, signature] = token.split('.')
  const expected = sign(payload)
  const given = Buffer.from(signature)
  const wanted = Buffer.from(expected)
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) return null
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!data.exp || data.exp < Date.now()) return null
    return data
  } catch {
    return null
  }
}

function requireAdmin(req, res, next) {
  const header = req.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!verifyToken(token)) {
    return bookingError(res, 401, 'unauthorized', 'انتهت جلسة الدخول. الرجاء تسجيل الدخول من جديد.')
  }
  next()
}

const safeEqual = (a, b) => {
  const left = Buffer.from(String(a))
  const right = Buffer.from(String(b))
  if (left.length !== right.length) return false
  return crypto.timingSafeEqual(left, right)
}

/** يغلّف المعالجات غير المتزامنة حتى تصل أخطاؤها إلى معالج الأخطاء. */
const route = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next)
}

/* ----------------------------------------------------------- middleware */

app.use(cors())
app.use(express.json({ limit: '64kb' }))

app.get('/api/health', route(async (_req, res) => {
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM bookings')
  res.json({ ok: true, bookings: total, slotsPerDay: SLOTS.length })
}))

/* ------------------------------------------------------------ bookings */

// بثّ فوري لتغييرات الحجوزات (إنشاء أو إلغاء) حتى تتحدّث صفحة الحجوزات دون إعادة تحميل.
app.get('/api/bookings/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream')
  res.setHeader('Cache-Control', 'no-cache')
  res.setHeader('Connection', 'keep-alive')
  res.setHeader('X-Accel-Buffering', 'no')
  res.flushHeaders?.()

  res.write(': connected\n\n')
  bookingEventClients.add(res)

  const heartbeat = setInterval(() => {
    try {
      res.write(': ping\n\n')
    } catch {
      clearInterval(heartbeat)
      bookingEventClients.delete(res)
    }
  }, 25000)

  req.on('close', () => {
    clearInterval(heartbeat)
    bookingEventClients.delete(res)
  })
})

// الحجوزات العامة: أوقات الانشغال فقط، بلا أسماء أو أرقام هاتف.
// مع clientId يُعاد أيضاً حجوزات هذا الجهاز كاملة لتظهر في «حجوزاتك».
app.get('/api/bookings', route(async (req, res) => {
  const clientId = typeof req.query.clientId === 'string' ? req.query.clientId : ''

  const [slots] = await pool.query(
    'SELECT stadium_id, booking_date, slot_id FROM bookings',
  )

  let mine = []
  if (clientId) {
    const [rows] = await pool.query(
      'SELECT * FROM bookings WHERE client_id = ? ORDER BY booking_date, slot_id',
      [clientId],
    )
    mine = rows.map(toBooking)
  }

  res.json({
    slots: slots.map((row) => ({
      stadiumId: row.stadium_id,
      date: row.booking_date,
      slotId: row.slot_id,
    })),
    mine,
  })
}))

app.post('/api/bookings', route(async (req, res) => {
  const { stadiumId, date, slotId: requestedSlot, name, phone, clientId } = req.body || {}

  if (!STADIUMS[stadiumId]) {
    return bookingError(res, 400, 'invalid_stadium', 'الرجاء اختيار ملعب صحيح.')
  }

  const parsedDate = parseDateKey(date)
  if (!parsedDate) {
    return bookingError(res, 400, 'invalid_date', 'التاريخ غير صحيح.')
  }
  if (!inBookingWindow(parsedDate)) {
    return bookingError(
      res,
      400,
      'out_of_window',
      `الحجز متاح لمدة ${arNum(BOOKING_WINDOW_DAYS)} يوماً فقط.`,
    )
  }

  if (!SLOT_BY_ID.has(requestedSlot)) {
    return bookingError(res, 400, 'invalid_slot', 'الوقت المطلوب غير موجود في الجدول.')
  }

  const start = slotStart(parsedDate, requestedSlot)
  if (start.getTime() <= Date.now()) {
    return bookingError(res, 409, 'slot_passed', 'هذا الموعد بدأ بالفعل، اختر وقتاً لاحقاً.')
  }

  const cleanName = String(name || '').trim()
  if (cleanName.length < 2) {
    return bookingError(res, 400, 'invalid_name', 'الرجاء إدخال الاسم الذي سيُسجَّل عليه الحجز.')
  }

  if (!isValidPhone(phone)) {
    return bookingError(res, 400, 'invalid_phone', PHONE_MESSAGE)
  }

  const booking = {
    id: crypto.randomUUID(),
    stadiumId,
    date,
    slotId: requestedSlot,
    name: cleanName,
    phone: phoneDigits(phone),
  }
  const ownerClientId = typeof clientId === 'string' && clientId.length <= 100 ? clientId : null

  try {
    // قيد UNIQUE(stadium_id, booking_date, slot_id) هو الحكم النهائي:
    // لو وصل طلبان لنفس الموعد في نفس اللحظة، ينجح واحد فقط والآخر يُرفض هنا.
    await pool.execute(
      `INSERT INTO bookings (id, stadium_id, booking_date, slot_id, name, phone, client_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        booking.id,
        booking.stadiumId,
        booking.date,
        booking.slotId,
        booking.name,
        booking.phone,
        ownerClientId,
      ],
    )
  } catch (insertError) {
    if (insertError.code === 'ER_DUP_ENTRY') {
      return bookingError(res, 409, 'slot_taken', 'تم حجز هذا الموعد للتو. اختر موعداً آخر.')
    }
    throw insertError
  }

  notifyBookingsChanged('created')
  res.status(201).json({ booking })
}))

// إلغاء اللاعب: يتحقق من رقم الهاتف ويطبّق قاعدة الـ 48 ساعة.
app.delete('/api/bookings/:id', route(async (req, res) => {
  const [rows] = await pool.query('SELECT * FROM bookings WHERE id = ? LIMIT 1', [req.params.id])
  const booking = rows[0]

  if (!booking) {
    return bookingError(res, 404, 'not_found', 'لم يتم العثور على هذا الحجز.')
  }

  const digits = phoneDigits((req.body || {}).phone)
  if (!isValidPhone(digits) || digits !== booking.phone) {
    return bookingError(res, 403, 'phone_mismatch', 'رقم الهاتف غير مطابق لهذا الحجز.')
  }

  const start = slotStart(booking.booking_date, booking.slot_id)
  if (!start || start.getTime() <= Date.now()) {
    return bookingError(res, 409, 'past', 'بدأ هذا الحجز بالفعل ولا يمكن إلغاؤه.')
  }

  const hoursUntil = (start.getTime() - Date.now()) / 36e5
  if (hoursUntil < CANCEL_LOCK_HOURS) {
    return res.status(409).json({
      error: 'locked',
      message: `الإلغاء الإلكتروني متاح حتى ${arNum(CANCEL_LOCK_HOURS)} ساعة قبل الموعد. الرجاء الاتصال بالملعب.`,
      hoursUntil,
      stadiumPhone: STADIUMS[booking.stadium_id]?.phone || '',
    })
  }

  const [result] = await pool.execute('DELETE FROM bookings WHERE id = ?', [booking.id])
  if (result.affectedRows === 0) {
    return bookingError(res, 404, 'not_found', 'لم يتم العثور على هذا الحجز.')
  }

  notifyBookingsChanged('cancelled')
  res.json({ ok: true })
}))

/* --------------------------------------------------------------- admin */

app.post('/api/admin/login', route(async (req, res) => {
  const { username, password } = req.body || {}

  const usernameOk = safeEqual(String(username || '').trim().toLowerCase(), ADMIN_USERNAME.toLowerCase())
  const passwordOk = safeEqual(String(password || ''), ADMIN_PASSWORD)

  if (!usernameOk || !passwordOk) {
    return bookingError(res, 401, 'bad_credentials', 'اسم المستخدم أو كلمة المرور غير صحيحة.')
  }

  res.json({ token: issueToken(), username: ADMIN_USERNAME, expiresInHours: SESSION_HOURS })
}))

app.get('/api/admin/bookings', requireAdmin, route(async (_req, res) => {
  const [rows] = await pool.query(
    'SELECT * FROM bookings ORDER BY booking_date, slot_id',
  )

  res.json({ bookings: rows.map(toBooking) })
}))

app.delete('/api/admin/bookings/:id', requireAdmin, route(async (req, res) => {
  const [result] = await pool.execute('DELETE FROM bookings WHERE id = ?', [req.params.id])

  if (result.affectedRows === 0) {
    return bookingError(res, 404, 'not_found', 'لم يتم العثور على هذا الحجز.')
  }

  notifyBookingsChanged('admin_cancelled')
  res.json({ ok: true })
}))

/* ------------------------------------------------------------- errors */

app.use((_req, res) => {
  bookingError(res, 404, 'not_found', 'المسار المطلوب غير موجود.')
})

app.use((err, _req, res, _next) => {
  if (err && err.type === 'entity.parse.failed') {
    return bookingError(res, 400, 'bad_json', 'صيغة الطلب غير صحيحة.')
  }
  console.error(err)
  bookingError(res, 500, 'server_error', 'حدث خطأ في الخادم. الرجاء المحاولة لاحقاً.')
})

/* -------------------------------------------------------------- start */

async function start() {
  await connectWithRetry()
  await deletePastBookings()

  // تنظيف دوري حتى لو لم يفتح أحد الموقع بعد منتصف الليل.
  setInterval(() => {
    deletePastBookings().catch((error) => console.error('Purge failed:', error.message))
  }, 60 * 60 * 1000)

  app.listen(PORT, () => {
    console.log(`Ebal booking API running on http://127.0.0.1:${PORT} (MySQL)`)
  })
}

start().catch((error) => {
  console.error('Could not start the booking API:', error.message)
  process.exit(1)
})

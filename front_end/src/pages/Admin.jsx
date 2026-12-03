import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Modal from '../components/Modal.jsx'
import { api, subscribeToBookingUpdates } from '../lib/api.js'
import { getAdminToken } from '../lib/auth.js'
import {
  SLOTS,
  STADIUMS,
  arNum,
  dateKey,
  formatLongDate,
  formatPhone,
  isUpcoming,
  slotById,
  slotStart,
  stadiumById,
} from '../lib/booking.js'

const FILTERS = [{ id: 'all', name: 'كل الملاعب' }, ...STADIUMS]

function Admin({ isAdmin, navigate, onLogout, onBookingsChange }) {
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [target, setTarget] = useState(null)
  const [bookings, setBookings] = useState([])
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [now] = useState(() => new Date())
  const hasLoadedRef = useRef(false)
  // يمنع أن تتجاوز استجابة قديمة استجابة أحدث وصلت قبلها.
  const requestSeq = useRef(0)

  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!isAdmin) return

      const seq = (requestSeq.current += 1)
      if (!silent || !hasLoadedRef.current) {
        setStatus((current) => (current === 'ready' ? 'refreshing' : 'loading'))
      }

      try {
        const data = await api.adminBookings(getAdminToken())
        if (seq !== requestSeq.current) return
        hasLoadedRef.current = true
        setBookings(Array.isArray(data.bookings) ? data.bookings : [])
        setError('')
        setStatus('ready')
      } catch (loadFailure) {
        if (seq !== requestSeq.current) return
        if (loadFailure.status === 401) {
          hasLoadedRef.current = false
          onLogout()
          navigate('admin-login', { replace: true })
          return
        }
        if (!silent || !hasLoadedRef.current) {
          setError(loadFailure.message)
          setStatus('error')
        }
      }
    },
    [isAdmin, navigate, onLogout],
  )

  useEffect(() => {
    if (!isAdmin) {
      hasLoadedRef.current = false
      return
    }
    load()

    const syncSilently = () => load({ silent: true })
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncSilently()
      }
    }

    window.addEventListener('focus', syncSilently)
    document.addEventListener('visibilitychange', onVisibilityChange)
    const unsubscribe = subscribeToBookingUpdates(syncSilently)

    return () => {
      window.removeEventListener('focus', syncSilently)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      unsubscribe()
    }
  }, [isAdmin, load])

  const today = dateKey(now)
  const upcomingCount = bookings.filter((booking) => isUpcoming(booking, now)).length
  const todayCount = bookings.filter((booking) => booking.date === today).length

  const rows = useMemo(() => {
    const term = query.trim().toLowerCase()
    return [...bookings]
      .filter((booking) => filter === 'all' || booking.stadiumId === filter)
      .filter((booking) => {
        if (!term) return true
        return (
          booking.name.toLowerCase().includes(term) ||
          booking.phone.toLowerCase().includes(term) ||
          booking.date.includes(term)
        )
      })
      .sort((a, b) => {
        const aTime = slotStart(a.date, a.slotId)?.getTime() ?? 0
        const bTime = slotStart(b.date, b.slotId)?.getTime() ?? 0
        return aTime - bTime
      })
  }, [bookings, filter, query])

  const confirmDelete = async () => {
    if (!target || deleting) return
    setDeleting(true)

    try {
      await api.adminCancelBooking(getAdminToken(), target.id)
      setTarget(null)
      onBookingsChange?.()
      await load()
    } catch (deleteError) {
      if (deleteError.status === 401) {
        onLogout()
        navigate('admin-login', { replace: true })
        return
      }
      setError(deleteError.message)
      setTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  if (!isAdmin) {
    return (
      <section className="container py-5 text-center">
        <span className="icon-tile mx-auto mb-3">
          <i className="bi bi-shield-lock" aria-hidden="true" />
        </span>
        <h1 className="h3 fw-bold">هذه الصفحة للموظفين فقط</h1>
        <p className="text-muted-ebal mb-4">يجب تسجيل الدخول قبل فتح لوحة الإدارة.</p>
        <button type="button" className="btn btn-ebal" onClick={() => navigate('admin-login')}>
          الانتقال إلى دخول الإدارة
        </button>
      </section>
    )
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
            <div>
              <p className="eyebrow mb-2">لوحة الموظفين</p>
              <h1 className="display-title page-title mb-0">الحجوزات</h1>
            </div>
            <div className="d-flex gap-2">
              <button type="button" className="btn btn-ebal-ghost" onClick={() => load()}>
                <i className="bi bi-arrow-repeat me-2" aria-hidden="true" />
                تحديث
              </button>
              <button
                type="button"
                className="btn btn-ebal-ghost"
                onClick={() => {
                  onLogout()
                  navigate('home')
                }}
              >
                <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
                تسجيل الخروج
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="container py-4 py-lg-5">
        <div className="row g-3 mb-4">
          {[
            { label: 'إجمالي الحجوزات', value: arNum(bookings.length), icon: 'bi-journal-check' },
            { label: 'قادمة', value: arNum(upcomingCount), icon: 'bi-hourglass-split' },
            { label: 'اليوم', value: arNum(todayCount), icon: 'bi-calendar-day' },
            {
              label: 'مواعيد لكل ملعب / يوم',
              value: arNum(SLOTS.length),
              icon: 'bi-grid-3x3-gap',
            },
          ].map((stat) => (
            <div className="col-6 col-lg-3" key={stat.label}>
              <div className="surface-card h-auto py-3">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="small text-muted-ebal">{stat.label}</span>
                  <i className={`bi ${stat.icon} text-green`} aria-hidden="true" />
                </div>
                <strong className="fs-3 fw-bold">{stat.value}</strong>
              </div>
            </div>
          ))}
        </div>

        <div className="surface-card h-auto mb-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div>
              <span className="small text-muted-ebal d-block mb-1">للمشكلات التقنية</span>
              <strong><b> Hamza Mousa</b></strong>
            </div>
            <a className="h5 fw-bold text-green text-decoration-none mb-0" href="tel:0594382144" dir="ltr">
              0594382144
            </a>
          </div>
        </div>

        <div className="surface-card h-auto">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
            <div className="d-flex flex-wrap gap-2">
              {FILTERS.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`btn btn-sm ${filter === item.id ? 'btn-ebal' : 'btn-ebal-ghost'} px-3`}
                  onClick={() => setFilter(item.id)}
                >
                  {item.name}
                </button>
              ))}
            </div>
            <div className="input-group" style={{ maxWidth: '18rem' }}>
              <span className="input-group-text bg-transparent text-muted-ebal">
                <i className="bi bi-search" aria-hidden="true" />
              </span>
              <input
                className="form-control"
                placeholder="الاسم أو الهاتف أو التاريخ"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="بحث في الحجوزات"
              />
            </div>
          </div>

          {error && (
            <div className="alert-ebal-danger p-3 small mb-4" role="alert">
              <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
              {error}
            </div>
          )}

          {status === 'loading' ? (
            <div className="text-center py-5 text-muted-ebal">
              <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
              جارٍ تحميل الحجوزات من الخادم…
            </div>
          ) : rows.length === 0 ? (
            <div className="text-center py-5">
              <span className="icon-tile mx-auto mb-3">
                <i className="bi bi-inbox" aria-hidden="true" />
              </span>
              <h2 className="h6 fw-bold mb-1">لا توجد حجوزات لعرضها</h2>
              <p className="small text-muted-ebal mb-0">
                ستظهر حجوزات اللاعبين الجديدة هنا تلقائياً.
              </p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table align-middle mb-0 admin-table">
                <thead>
                  <tr className="small text-muted-ebal">
                    <th scope="col">اللاعب</th>
                    <th scope="col">الهاتف</th>
                    <th scope="col">الملعب</th>
                    <th scope="col">التاريخ</th>
                    <th scope="col">الوقت</th>
                    <th scope="col" className="text-end">إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((booking) => {
                    const past = !isUpcoming(booking)
                    return (
                      <tr key={booking.id} className={past ? 'opacity-50' : ''}>
                        <td className="fw-semibold">{booking.name}</td>
                        <td className="text-muted-ebal" dir="ltr">
                          {formatPhone(booking.phone)}
                        </td>
                        <td>{stadiumById(booking.stadiumId).name}</td>
                        <td>{formatLongDate(booking.date)}</td>
                        <td>{slotById(booking.slotId)?.label}</td>
                        <td className="text-end">
                          <button
                            type="button"
                            className="btn btn-ebal-ghost btn-sm px-3"
                            onClick={() => setTarget(booking)}
                          >
                            إلغاء
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <Modal
        open={!!target}
        onClose={() => setTarget(null)}
        icon="bi-x-circle"
        title="إلغاء هذا الحجز؟"
        subtitle={
          target
            ? `${target.name} · ${stadiumById(target.stadiumId).name} · ${slotById(target.slotId)?.label} · ${formatLongDate(target.date)}`
            : ''
        }
        footer={
          <>
            <button type="button" className="btn btn-ebal-ghost" onClick={() => setTarget(null)}>
              الاحتفاظ به
            </button>
            <button
              type="button"
              className="btn btn-ebal"
              onClick={confirmDelete}
              disabled={deleting}
            >
              {deleting ? 'جارٍ الإلغاء…' : 'إلغاء الحجز'}
            </button>
          </>
        }
      >
        <p className="small text-muted-ebal mb-0">
          إلغاء الموظف لا يطلب رقم الهاتف ويحرّر الموعد فوراً. يُفضّل إبلاغ اللاعب هاتفياً.
        </p>
      </Modal>
    </>
  )
}

export default Admin

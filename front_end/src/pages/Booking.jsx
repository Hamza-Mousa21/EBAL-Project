import { useMemo, useRef, useState } from 'react'
import Modal from '../components/Modal.jsx'
import {
  BOOKING_WINDOW_DAYS,
  CANCEL_LOCK_HOURS,
  PHONE_DIGITS,
  PHONE_RULE_MESSAGE,
  SLOTS,
  STADIUMS,
  arNum,
  bookingWindow,
  findBookingBySlot,
  formatLongDate,
  formatPhone,
  freeSlotCount,
  getCancellationState,
  isSlotPassed,
  isValidPhone,
  isUpcoming,
  sanitizePhone,
  slotById,
  stadiumById,
} from '../lib/booking.js'

const LEGEND = [
  { className: 'legend-dot is-free', label: 'متاح' },
  { className: 'legend-dot is-selected', label: 'اختيارك' },
  { className: 'legend-dot is-booked', label: 'محجوز' },
  { className: 'legend-dot is-passed', label: 'انتهى' },
]

function Booking({ occupancy, myBookings, status, loadError, onRefresh, onCreate, onCancel }) {
  const days = useMemo(() => bookingWindow(), [])
  const [dayKey, setDayKey] = useState(days[0].key)
  const [stadiumId, setStadiumId] = useState(STADIUMS[0].id)
  const [slotId, setSlotId] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const formRef = useRef(null)

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelPhone, setCancelPhone] = useState('')
  const [cancelError, setCancelError] = useState('')
  const [cancelling, setCancelling] = useState(false)

  const activeStadium = stadiumById(stadiumId)
  const selectedSlot = slotId ? slotById(slotId) : null
  const cancelState = cancelTarget ? getCancellationState(cancelTarget) : null

  const loading = status === 'loading'
  const refreshing = status === 'refreshing'
  const upcomingCount = myBookings.filter((booking) => isUpcoming(booking)).length

  const slotsForStadium = SLOTS.map((slot) => ({
    slot,
    taken: !!findBookingBySlot(occupancy, stadiumId, dayKey, slot.id),
    passed: isSlotPassed(dayKey, slot.id),
    selected: slotId === slot.id,
  }))

  const freeForStadium = slotsForStadium.filter((item) => !item.taken && !item.passed).length

  const chooseDay = (key) => {
    setDayKey(key)
    setError('')
  }

  const chooseStadium = (nextStadiumId) => {
    setStadiumId(nextStadiumId)
    setSlotId('')
    setError('')
  }

  const chooseSlot = (nextSlotId) => {
    setSlotId(nextSlotId)
    setError('')
    if (typeof window !== 'undefined' && window.innerWidth < 992) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const submit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setNotice(null)

    if (!slotId) {
      setError('اختر وقتاً متاحاً من جدول الملعب أولاً.')
      return
    }
    if (isSlotPassed(dayKey, slotId)) {
      setError('هذا الموعد بدأ بالفعل، اختر وقتاً لاحقاً.')
      return
    }
    if (findBookingBySlot(occupancy, stadiumId, dayKey, slotId)) {
      setError('تم حجز هذا الموعد للتو. اختر موعداً آخر.')
      onRefresh?.()
      return
    }
    if (name.trim().length < 2) {
      setError('الرجاء إدخال الاسم الذي سيُسجَّل عليه الحجز.')
      return
    }
    if (!isValidPhone(phone)) {
      setError(PHONE_RULE_MESSAGE)
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const booking = await onCreate({
        stadiumId,
        date: dayKey,
        slotId,
        name,
        phone,
      })

      setNotice({
        title: 'تم تأكيد الحجز',
        lines: [
          `${stadiumById(stadiumId).name} · ${slotById(slotId)?.label}`,
          formatLongDate(dayKey),
          `احتفظ بالرقم ${formatPhone(booking?.phone || phone)} — ستحتاجه للإلغاء.`,
        ],
      })
      setSlotId('')
      setName('')
      setPhone('')
    } catch (submitError) {
      setError(submitError.message)
      if (submitError.code === 'slot_taken' || submitError.status === 409) {
        onRefresh?.()
      }
    } finally {
      setSubmitting(false)
    }
  }

  const openCancel = (booking) => {
    setCancelTarget(booking)
    setCancelPhone('')
    setCancelError('')
  }

  const closeCancel = () => {
    setCancelTarget(null)
    setCancelPhone('')
    setCancelError('')
  }

  const confirmCancel = async (event) => {
    event.preventDefault()
    if (cancelling || !cancelTarget) return

    if (!isValidPhone(cancelPhone)) {
      setCancelError(PHONE_RULE_MESSAGE)
      return
    }

    setCancelling(true)
    setCancelError('')

    try {
      await onCancel(cancelTarget, cancelPhone)
      setNotice({
        title: 'تم إلغاء الحجز',
        lines: [
          `${stadiumById(cancelTarget.stadiumId).name} · ${slotById(cancelTarget.slotId)?.label}`,
          formatLongDate(cancelTarget.date),
          'أصبح الموعد متاحاً للاعبين الآخرين.',
        ],
      })
      closeCancel()
    } catch (cancelErrorValue) {
      if (cancelErrorValue.status === 403) {
        setCancelError('رقم الهاتف غير مطابق لهذا الحجز.')
      } else {
        setCancelError(cancelErrorValue.message)
      }
      onRefresh?.()
    } finally {
      setCancelling(false)
    }
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow mb-2">الحجوزات</p>
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
            <div>
              <h1 className="display-title page-title mb-2">
                احجز في <span className="text-green">الملعب الذي تريده</span>
              </h1>
              <p className="text-muted-ebal mb-0">
                كل ملعب له جدوله المستقل. اختر اليوم ثم الملعب، ثم اضغط على الوقت المتاح.
                الحجز متاح حتى {arNum(BOOKING_WINDOW_DAYS)} يوماً للأمام.
              </p>
            </div>
            <span className="badge-soft is-free">
              <i className="bi bi-clock-history" aria-hidden="true" />
              {arNum(upcomingCount)} حجز قادم على هذا الجهاز
            </span>
          </div>
        </div>
      </section>

      <section className="container py-4 py-lg-5">
        <div className="row g-4">
          <div className="col-lg-8">
            {/* -------------------------------------------------- day picker */}
            <div className="surface-card h-auto mb-4">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <h2 className="h6 fw-bold mb-0">
                  <span className="text-green me-2">01</span>
                  اختر اليوم
                </h2>
                <span className="small text-muted-ebal">
                  {arNum(freeSlotCount(occupancy, dayKey))} من{' '}
                  {arNum(SLOTS.length * STADIUMS.length)} موعد متاح
                </span>
              </div>

              <div className="day-strip" role="group" aria-label="الأيام المتاحة للحجز">
                {days.map((day) => (
                  <button
                    type="button"
                    key={day.key}
                    className={`date-chip ${dayKey === day.key ? 'is-selected' : ''}`}
                    onClick={() => chooseDay(day.key)}
                    aria-pressed={dayKey === day.key}
                    aria-label={`${day.weekday} ${day.day} ${day.month}`}
                  >
                    <span className="dc-weekday">
                      {day.isToday ? 'اليوم' : day.isTomorrow ? 'غداً' : day.weekday}
                    </span>
                    <span className="dc-day">{day.day}</span>
                    <span className="dc-month">{day.month}</span>
                    <span className="dc-free">{arNum(freeSlotCount(occupancy, day.key))} متاح</span>
                  </button>
                ))}
              </div>
            </div>

            {/* ---------------------------------------------------- stadiums */}
            <div className="surface-card h-auto">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                <h2 className="h6 fw-bold mb-0">
                  <span className="text-green me-2">02</span>
                  اختر الملعب
                </h2>
                <div className="d-flex flex-wrap gap-3 small text-muted-ebal">
                  {LEGEND.map((item) => (
                    <span className="d-inline-flex align-items-center gap-2" key={item.label}>
                      <span className={item.className} aria-hidden="true" />
                      {item.label}
                    </span>
                  ))}
                </div>
              </div>

              <div className="stadium-tabs" role="tablist" aria-label="الملاعب">
                {STADIUMS.map((stadium) => {
                  const free = SLOTS.filter(
                    (slot) =>
                      !findBookingBySlot(occupancy, stadium.id, dayKey, slot.id) &&
                      !isSlotPassed(dayKey, slot.id),
                  ).length
                  const selected = stadiumId === stadium.id

                  return (
                    <button
                      type="button"
                      key={stadium.id}
                      role="tab"
                      aria-selected={selected}
                      className={`stadium-tab ${selected ? 'is-active' : ''}`}
                      onClick={() => chooseStadium(stadium.id)}
                    >
                      <span className="stadium-card-image">
                        <img src={stadium.image} alt={stadium.name} />
                      </span>
                      <span className="stadium-card-content">
                        <span className="stadium-tab-body">
                          <span className="stadium-tab-name">{stadium.name}</span>
                          <span className="stadium-tab-meta">
                            {stadium.surface} · {stadium.capacity}
                          </span>
                        </span>
                        <span className="stadium-card-description">{stadium.blurb}</span>
                        <span className={`stadium-card-availability ${free > 0 ? 'is-free' : ''}`}>
                          <i className="bi bi-calendar-check" aria-hidden="true" />
                          {arNum(free)} من {arNum(SLOTS.length)} موعد متاح للحجز
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>

              <p className="small text-muted-ebal mb-3 mt-3">
                {formatLongDate(dayKey)} · جدول {activeStadium.name} ·{' '}
                {arNum(freeForStadium)} موعد متاح
                {refreshing && (
                  <span className="ms-2">
                    <i className="bi bi-arrow-repeat" aria-hidden="true" /> تحديث…
                  </span>
                )}
              </p>

              {loading ? (
                <div className="text-center py-5 text-muted-ebal">
                  <i className="bi bi-hourglass-split fs-3 d-block mb-2" aria-hidden="true" />
                  جارٍ تحميل المواعيد من الخادم…
                </div>
              ) : loadError ? (
                <div className="alert-ebal-danger p-3 small" role="alert">
                  <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
                  {loadError}
                  <button
                    type="button"
                    className="btn btn-ebal-ghost btn-sm ms-2 px-2 py-0"
                    onClick={onRefresh}
                  >
                    إعادة المحاولة
                  </button>
                </div>
              ) : (
                <div className="slot-list" aria-label={`مواعيد ${activeStadium.name}`}>
                  {slotsForStadium.map(({ slot, taken, passed, selected }) => {
                    const statusLabel = taken ? 'محجوز' : passed ? 'انتهى' : selected ? 'اختيارك' : 'متاح'

                    if (taken || passed) {
                      return (
                        <div
                          key={slot.id}
                          className={`slot-row ${taken ? 'is-booked' : 'is-passed'}`}
                          aria-label={`${slot.label} ${statusLabel}`}
                        >
                          <span className="slot-row-time">
                            {slot.label}
                            <small>{arNum(slot.minutes)} دقيقة</small>
                          </span>
                          <span className="slot-row-status">
                            <i
                              className={`bi ${taken ? 'bi-lock-fill' : 'bi-clock-history'} me-1`}
                              aria-hidden="true"
                            />
                            {statusLabel}
                          </span>
                        </div>
                      )
                    }

                    return (
                      <button
                        type="button"
                        key={slot.id}
                        className={`slot-row is-free ${selected ? 'is-selected' : ''}`}
                        onClick={() => chooseSlot(slot.id)}
                        aria-pressed={selected}
                        aria-label={`احجز ${slot.label} في ${activeStadium.name}`}
                      >
                        <span className="slot-row-time">
                          {slot.label}
                          <small>{arNum(slot.minutes)} دقيقة</small>
                        </span>
                        <span className="slot-row-status">
                          {selected ? (
                            <>
                              <i className="bi bi-check2 me-1" aria-hidden="true" />
                              اختيارك
                            </>
                          ) : (
                            <>
                              متاح
                              <i className="bi bi-arrow-left ms-2" aria-hidden="true" />
                            </>
                          )}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}

              <p className="small text-muted-ebal mb-0 mt-3">
                <i className="bi bi-info-circle me-1" aria-hidden="true" />
                المواعيد المحجوزة تظهر بالأحمر، والمواعيد التي مرّ وقتها لا يمكن حجزها.
              </p>
            </div>
          </div>

          {/* ---------------------------------------------------------- form */}
          <div className="col-lg-4">
            <form
              className="surface-card position-lg-sticky"
              onSubmit={submit}
              noValidate
              ref={formRef}
            >
              <h2 className="h5 fw-bold mb-1">بيانات الحجز</h2>
              <p className="small text-muted-ebal mb-4">
                لا تحتاج حساباً. رقم هاتفك هو ما ستستخدمه لإلغاء الحجز لاحقاً.
              </p>

              <div className="booking-summary p-3 mb-4">
                <div className="d-flex justify-content-between gap-2 small mb-2">
                  <span className="text-muted-ebal">اليوم</span>
                  <span className="fw-semibold text-end">{formatLongDate(dayKey)}</span>
                </div>
                <div className="d-flex justify-content-between gap-2 small mb-2">
                  <span className="text-muted-ebal">الملعب</span>
                  <span className="fw-semibold text-end">{activeStadium.name}</span>
                </div>
                <div className="d-flex justify-content-between gap-2 small">
                  <span className="text-muted-ebal">الوقت</span>
                  <span className={`fw-semibold text-end ${selectedSlot ? 'text-green' : ''}`}>
                    {selectedSlot ? selectedSlot.label : 'لم يتم الاختيار'}
                  </span>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="booking-name">
                  الاسم الكامل
                </label>
                <input
                  id="booking-name"
                  className="form-control"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="مثال: علي محمد "
                  autoComplete="name"
                />
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="booking-phone">
                  رقم الهاتف
                </label>
                <input
                  id="booking-phone"
                  className="form-control"
                  type="tel"
                  value={phone}
                  onChange={(event) => setPhone(sanitizePhone(event.target.value))}
                  placeholder="059 000 0000"
                  autoComplete="tel"
                  inputMode="numeric"
                  maxLength={PHONE_DIGITS}
                  dir="ltr"
                />
                <div className="d-flex justify-content-between form-text text-muted-ebal">
                  <span>{arNum(PHONE_DIGITS)} أرقام تبدأ بـ 05</span>
                  <span>
                    {arNum(phone.length)}/{arNum(PHONE_DIGITS)}
                  </span>
                </div>
              </div>

              {error && (
                <div className="alert-ebal-danger p-3 small mb-3" role="alert">
                  <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
                  {error}
                </div>
              )}

              {notice && (
                <div className="alert-ebal p-3 small mb-3" role="status">
                  <strong className="d-block mb-1">
                    <i className="bi bi-check2-circle me-2" aria-hidden="true" />
                    {notice.title}
                  </strong>
                  {notice.lines.map((line) => (
                    <span className="d-block" key={line}>
                      {line}
                    </span>
                  ))}
                </div>
              )}

              <button type="submit" className="btn btn-ebal w-100" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    جارٍ الحجز…
                  </>
                ) : (
                  <>
                    <i className="bi bi-check2 me-2" aria-hidden="true" />
                    تأكيد الحجز
                  </>
                )}
              </button>
              <p className="small text-muted-ebal text-center mt-3 mb-0">
                إلغاء مجاني حتى {arNum(CANCEL_LOCK_HOURS)} ساعة قبل الموعد.
              </p>
            </form>
          </div>
        </div>

        {/* ---------------------------------------------------- reservations */}
        <div className="mt-5" id="my-bookings">
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
            <h2 className="display-title h3 mb-0">حجوزاتك</h2>
            <span className="small text-muted-ebal">
              محفوظة على الخادم · {arNum(myBookings.length)} حجز
            </span>
          </div>

          {myBookings.length === 0 ? (
            <div className="surface-card text-center py-5">
              <span className="icon-tile mx-auto mb-3">
                <i className="bi bi-calendar2-x" aria-hidden="true" />
              </span>
              <h3 className="h5 fw-bold">لا توجد حجوزات بعد</h3>
              <p className="text-muted-ebal mb-0">
                ستظهر حجوزاتك هنا مع خيار الإلغاء.
              </p>
            </div>
          ) : (
            <div className="d-grid gap-3">
              {[...myBookings]
                .sort((a, b) => (a.date + a.slotId).localeCompare(b.date + b.slotId))
                .map((booking) => {
                  const state = getCancellationState(booking)
                  const bookedStadium = stadiumById(booking.stadiumId)
                  const bookedSlot = slotById(booking.slotId)
                  const past = !isUpcoming(booking)

                  return (
                    <div className={`booking-row ${past ? 'is-past' : ''}`} key={booking.id}>
                      <span className="icon-tile flex-shrink-0">
                        <i className="bi bi-calendar2-check" aria-hidden="true" />
                      </span>

                      <div className="booking-when">
                        <p className="fw-bold mb-1">
                          {bookedStadium.name}
                          <span className="text-muted-ebal fw-normal"> · {bookedSlot?.label}</span>
                        </p>
                        <p className="small text-muted-ebal mb-0">
                          {formatLongDate(booking.date)}
                        </p>
                      </div>

                      <div className="small">
                        <span className="d-block">{booking.name}</span>
                        <span className="text-muted-ebal" dir="ltr">
                          {formatPhone(booking.phone)}
                        </span>
                      </div>

                      <div className="ms-auto d-flex align-items-center gap-2 flex-wrap">
                        {past ? (
                          <span className="badge-soft">انتهى</span>
                        ) : state.allowed ? (
                          <span className="badge-soft is-free">
                            <i className="bi bi-arrow-repeat" aria-hidden="true" />
                            قابل للإلغاء
                          </span>
                        ) : (
                          <span className="badge-soft">
                            <i className="bi bi-telephone" aria-hidden="true" />
                            الإلغاء بالهاتف
                          </span>
                        )}

                        <button
                          type="button"
                          className="btn btn-ebal-ghost btn-sm px-3"
                          onClick={() => openCancel(booking)}
                          disabled={past}
                        >
                          <i className="bi bi-x-circle me-2" aria-hidden="true" />
                          إلغاء
                        </button>
                      </div>
                    </div>
                  )
                })}
            </div>
          )}
        </div>
      </section>

      {/* ------------------------------------------------------- cancel modal */}
      <Modal
        open={!!cancelTarget}
        onClose={closeCancel}
        icon={cancelState?.allowed === false ? 'bi-telephone-outbound' : 'bi-shield-lock'}
        title={cancelState?.allowed === false ? 'اتصل بالملعب للإلغاء' : 'إلغاء هذا الحجز'}
        subtitle={
          cancelTarget
            ? `${stadiumById(cancelTarget.stadiumId).name} · ${slotById(cancelTarget.slotId)?.label} · ${formatLongDate(cancelTarget.date)}`
            : ''
        }
        footer={
          cancelState?.allowed === false ? (
            <>
              <button type="button" className="btn btn-ebal-ghost" onClick={closeCancel}>
                إغلاق
              </button>
              <a
                className="btn btn-ebal"
                href={`tel:${stadiumById(cancelTarget.stadiumId).phone}`}
              >
                <i className="bi bi-telephone-fill me-2" aria-hidden="true" />
                اتصل {stadiumById(cancelTarget.stadiumId).phoneDisplay}
              </a>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-ebal-ghost" onClick={closeCancel}>
                احتفظ بالحجز
              </button>
              <button
                type="submit"
                form="cancel-form"
                className="btn btn-ebal"
                disabled={cancelling}
              >
                {cancelling ? 'جارٍ الإلغاء…' : 'تأكيد الإلغاء'}
              </button>
            </>
          )
        }
      >
        {cancelState?.allowed === false ? (
          <div>
            <p className="text-muted-ebal mb-3">
              {cancelState.reason === 'locked' ? (
                <>
                  الإلغاء الإلكتروني متاح حتى {arNum(CANCEL_LOCK_HOURS)} ساعة قبل الموعد.
                  يبدأ حجزك بعد حوالي{' '}
                  <strong className="text-green">
                    {arNum(Math.max(1, Math.round(cancelState.hoursUntil)))} ساعة
                  </strong>
                  ، لذلك يرجى التواصل مع {stadiumById(cancelTarget.stadiumId).name} مباشرة
                  وسيقوم الموظفون بإلغاء الحجز.
                </>
              ) : (
                <>بدأ هذا الحجز بالفعل، لذلك لا يمكن إلغاؤه.</>
              )}
            </p>
            <div className="booking-summary p-3">
              <div className="d-flex align-items-center gap-3">
                <span className="icon-tile flex-shrink-0">
                  <i className="bi bi-telephone-fill" aria-hidden="true" />
                </span>
                <div>
                  <span className="d-block small text-muted-ebal">
                    استقبال {stadiumById(cancelTarget.stadiumId).name}
                  </span>
                  <strong dir="ltr" className="d-inline-block">
                    {stadiumById(cancelTarget.stadiumId).phoneDisplay}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form id="cancel-form" onSubmit={confirmCancel} noValidate>
            <p className="text-muted-ebal mb-3">
              أدخل رقم الهاتف المستخدم في الحجز. يتحقق منه الخادم قبل تحرير الموعد.
            </p>
            <label className="form-label" htmlFor="cancel-phone">
              رقم الهاتف
            </label>
            <input
              id="cancel-phone"
              className="form-control"
              type="tel"
              value={cancelPhone}
              onChange={(event) => {
                setCancelPhone(sanitizePhone(event.target.value))
                setCancelError('')
              }}
              placeholder="الرقم الذي حجزت به"
              inputMode="numeric"
              maxLength={PHONE_DIGITS}
              dir="ltr"
              autoFocus
            />
            <div className="form-text text-muted-ebal">
              {arNum(PHONE_DIGITS)} أرقام تبدأ بـ 05
            </div>
            {cancelError && (
              <div className="alert-ebal-danger p-3 small mt-3 mb-0" role="alert">
                <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
                {cancelError}
              </div>
            )}
            <p className="small text-muted-ebal mt-3 mb-0">
              <i className="bi bi-info-circle me-1" aria-hidden="true" />
              الإلغاء الإلكتروني متاح حتى {arNum(CANCEL_LOCK_HOURS)} ساعة قبل الموعد.
            </p>
          </form>
        )}
      </Modal>
    </>
  )
}

export default Booking

import { Fragment, useMemo, useRef, useState } from 'react'
import Modal from '../components/Modal.jsx'
import {
  BOOKING_WINDOW_DAYS,
  CANCEL_LOCK_HOURS,
  PHONE_DIGITS,
  SLOTS,
  STADIUMS,
  arNum,
  bookingWindow,
  createBooking,
  findBookingBySlot,
  formatLongDate,
  formatPhone,
  freeSlotCount,
  getCancellationState,
  isSlotPassed,
  isValidPhone,
  isUpcoming,
  parsePhone,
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

const TOTAL_SLOTS = SLOTS.length * STADIUMS.length

function Booking({ bookings, onCreate, onDelete }) {
  const days = useMemo(() => bookingWindow(), [])
  const [dayKey, setDayKey] = useState(days[0].key)
  const [stadiumId, setStadiumId] = useState('')
  const [slotId, setSlotId] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState(null)
  const formRef = useRef(null)

  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelPhone, setCancelPhone] = useState('')
  const [cancelError, setCancelError] = useState('')

  const selectedSlot = slotId ? slotById(slotId) : null
  const selectedStadium = stadiumId ? stadiumById(stadiumId) : null
  const cancelState = cancelTarget ? getCancellationState(cancelTarget) : null

  const myUpcoming = bookings.filter((booking) => isUpcoming(booking)).length

  const chooseDay = (key) => {
    setDayKey(key)
    setError('')
  }

  const chooseSlot = (nextStadiumId, nextSlotId) => {
    setStadiumId(nextStadiumId)
    setSlotId(nextSlotId)
    setError('')
    if (typeof window !== 'undefined' && window.innerWidth < 992) {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const submit = (event) => {
    event.preventDefault()
    setNotice(null)

    if (!slotId) {
      setError('اختر وقتاً متاحاً من الجدول أولاً.')
      return
    }
    if (isSlotPassed(dayKey, slotId)) {
      setError('هذا الموعد بدأ بالفعل، اختر وقتاً لاحقاً.')
      return
    }
    if (findBookingBySlot(bookings, stadiumId, dayKey, slotId)) {
      setError('تم حجز هذا الموعد للتو. اختر موعداً آخر.')
      return
    }
    if (name.trim().length < 2) {
      setError('الرجاء إدخال الاسم الذي سيُسجَّل عليه الحجز.')
      return
    }
    if (!isValidPhone(phone)) {
      setError(`رقم الهاتف يجب أن يكون ${arNum(PHONE_DIGITS)} أرقام بالضبط.`)
      return
    }

    const booking = createBooking({ stadiumId, date: dayKey, slotId, name, phone })
    onCreate(booking)
    setNotice({
      title: 'تم تأكيد الحجز',
      lines: [
        `${stadiumById(stadiumId).name} · ${selectedSlot.label}`,
        formatLongDate(dayKey),
        `احتفظ بالرقم ${formatPhone(phone)} — ستحتاجه للإلغاء.`,
      ],
    })
    setStadiumId('')
    setSlotId('')
    setName('')
    setPhone('')
    setError('')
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

  const confirmCancel = (event) => {
    event.preventDefault()
    if (!cancelTarget) return

    if (!isValidPhone(cancelPhone)) {
      setCancelError(`أدخل رقم الهاتف المكوّن من ${arNum(PHONE_DIGITS)} أرقام.`)
      return
    }
    if (parsePhone(cancelPhone) !== cancelTarget.phoneKey) {
      setCancelError('رقم الهاتف غير مطابق لهذا الحجز.')
      return
    }

    const state = getCancellationState(cancelTarget)
    if (!state.allowed) {
      setCancelError(
        state.reason === 'locked'
          ? `الإلغاء متاح حتى ${arNum(CANCEL_LOCK_HOURS)} ساعة قبل الموعد. الرجاء الاتصال بالملعب.`
          : 'بدأ هذا الحجز بالفعل ولا يمكن إلغاؤه.',
      )
      return
    }

    onDelete(cancelTarget.id)
    setNotice({
      title: 'تم إلغاء الحجز',
      lines: [
        `${stadiumById(cancelTarget.stadiumId).name} · ${slotById(cancelTarget.slotId)?.label}`,
        formatLongDate(cancelTarget.date),
        'أصبح الموعد متاحاً للاعبين الآخرين.',
      ],
    })
    closeCancel()
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow mb-2">الحجوزات</p>
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
            <div>
              <h1 className="display-title page-title mb-2">
                جدول المواعيد <span className="text-green">لكل الملعبين</span>
              </h1>
              <p className="text-muted-ebal mb-0">
                كل المواعيد أمامك: المتاح والمحجوز. اختر اليوم ثم اضغط على الموعد الذي
                تريده. الحجز متاح حتى {arNum(BOOKING_WINDOW_DAYS)} يوماً للأمام.
              </p>
            </div>
            <span className="badge-soft is-free">
              <i className="bi bi-clock-history" aria-hidden="true" />
              {arNum(myUpcoming)} حجز قادم على هذا الجهاز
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
                  {arNum(freeSlotCount(bookings, dayKey))} من {arNum(TOTAL_SLOTS)} موعد متاح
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
                    <span className="dc-free">{arNum(freeSlotCount(bookings, day.key))} متاح</span>
                  </button>
                ))}
              </div>
            </div>

            {/* ---------------------------------------------------- schedule */}
            <div className="surface-card h-auto">
              <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                <h2 className="h6 fw-bold mb-0">
                  <span className="text-green me-2">02</span>
                  اختر الموعد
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

              <p className="small text-muted-ebal mb-3">{formatLongDate(dayKey)}</p>

              <div className="schedule d-none d-md-grid" aria-label="مواعيد الملعبين">
                <div className="schedule-head">الوقت</div>
                {STADIUMS.map((stadium) => (
                  <div className="schedule-head" key={stadium.id}>
                    {stadium.name}
                    <small>{stadium.surface}</small>
                  </div>
                ))}

                {SLOTS.map((slot) => (
                  <Fragment key={slot.id}>
                    <div className="schedule-time">
                      {slot.label}
                      <span>{arNum(slot.minutes)} دقيقة</span>
                    </div>

                    {STADIUMS.map((stadium) => {
                      const taken = !!findBookingBySlot(bookings, stadium.id, dayKey, slot.id)
                      const passed = isSlotPassed(dayKey, slot.id)
                      const selected = stadiumId === stadium.id && slotId === slot.id

                      if (taken) {
                        return (
                          <div
                            className="slot-cell is-booked"
                            key={stadium.id}
                            aria-label={`${stadium.name} ${slot.label} محجوز`}
                          >
                            <span className="slot-status">
                              <i className="bi bi-lock-fill me-1" aria-hidden="true" />
                              محجوز
                            </span>
                            <small>غير متاح</small>
                          </div>
                        )
                      }

                      if (passed) {
                        return (
                          <div
                            className="slot-cell is-passed"
                            key={stadium.id}
                            aria-label={`${stadium.name} ${slot.label} انتهى`}
                          >
                            <span className="slot-status">انتهى</span>
                            <small>وقت سابق</small>
                          </div>
                        )
                      }

                      return (
                        <button
                          type="button"
                          key={stadium.id}
                          className={`slot-cell is-free ${selected ? 'is-selected' : ''}`}
                          onClick={() => chooseSlot(stadium.id, slot.id)}
                          aria-pressed={selected}
                          aria-label={`احجز ${stadium.name} ${slot.label}`}
                        >
                          <span className="slot-status">
                            {selected ? (
                              <>
                                <i className="bi bi-check2 me-1" aria-hidden="true" />
                                اختيارك
                              </>
                            ) : (
                              'متاح'
                            )}
                          </span>
                          <small>{stadium.subtitle}</small>
                        </button>
                      )
                    })}
                  </Fragment>
                ))}
              </div>

              {/* على الجوال: قائمة مرنة لكل ملعب بدل جدول مضغوط */}
              <div className="schedule-stack d-md-none" aria-label="مواعيد الملعبين">
                {STADIUMS.map((stadium) => (
                  <div className="schedule-stack-group" key={stadium.id}>
                    <div className="schedule-stack-head">
                      <span>{stadium.name}</span>
                      <span className="badge-soft is-free">
                        {arNum(
                          SLOTS.filter(
                            (slot) =>
                              !findBookingBySlot(bookings, stadium.id, dayKey, slot.id) &&
                              !isSlotPassed(dayKey, slot.id),
                          ).length,
                        )}{' '}
                        متاح
                      </span>
                    </div>

                    {SLOTS.map((slot) => {
                      const taken = !!findBookingBySlot(bookings, stadium.id, dayKey, slot.id)
                      const passed = isSlotPassed(dayKey, slot.id)
                      const selected = stadiumId === stadium.id && slotId === slot.id

                      return (
                        <div
                          className={`schedule-row ${taken ? 'is-booked' : ''} ${passed ? 'is-passed' : ''} ${selected ? 'is-selected' : ''}`}
                          key={slot.id}
                        >
                          <span className="schedule-row-time">
                            {slot.label}
                            <small>{arNum(slot.minutes)} دقيقة</small>
                          </span>

                          {taken ? (
                            <span className="schedule-row-status">
                              <i className="bi bi-lock-fill me-1" aria-hidden="true" />
                              محجوز
                            </span>
                          ) : passed ? (
                            <span className="schedule-row-status">انتهى</span>
                          ) : (
                            <button
                              type="button"
                              className={`btn btn-sm ${selected ? 'btn-ebal' : 'btn-ebal-ghost'} px-3`}
                              onClick={() => chooseSlot(stadium.id, slot.id)}
                              aria-pressed={selected}
                              aria-label={`احجز ${stadium.name} ${slot.label}`}
                            >
                              {selected ? 'اختيارك' : 'احجز'}
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ))}
              </div>

              <p className="small text-muted-ebal mb-0 mt-3">
                <i className="bi bi-info-circle me-1" aria-hidden="true" />
                المواعيد المحجوزة تظهر باللون الأحمر، والمواعيد التي مرّ وقتها لا يمكن
                حجزها.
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
                  <span className="fw-semibold text-end">
                    {selectedStadium ? selectedStadium.name : 'لم يتم الاختيار'}
                  </span>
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
                  placeholder="مثال: حمزة موسى"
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
                  <span>{arNum(PHONE_DIGITS)} أرقام فقط</span>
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

              <button type="submit" className="btn btn-ebal w-100">
                <i className="bi bi-check2 me-2" aria-hidden="true" />
                تأكيد الحجز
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
              محفوظة على هذا الجهاز · {arNum(bookings.length)} حجز
            </span>
          </div>

          {bookings.length === 0 ? (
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
              {[...bookings]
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
              <button type="submit" form="cancel-form" className="btn btn-ebal">
                تأكيد الإلغاء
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
              أدخل رقم الهاتف المستخدم في الحجز. نتحقق منه قبل تحرير الموعد.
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
              {arNum(PHONE_DIGITS)} أرقام بالضبط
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

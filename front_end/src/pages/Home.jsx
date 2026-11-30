import {
  BOOKING_WINDOW_DAYS,
  CLOSE_HOUR,
  OPEN_HOUR,
  STADIUMS,
  arNum,
  formatTime,
} from '../lib/booking.js'

// صورة الصفحة الرئيسية: src/assets/hero.jpg (استبدلها لتبديل الصورة)
function Home({ navigate }) {
  return (
    <section className="hero text-center">
      <div className="hero-media" aria-hidden="true" />

      <div className="container py-4">
        <div className="hero-card mx-auto">
          <span className="hero-badge mb-3">
            <i className="bi bi-lightning-charge-fill text-green" aria-hidden="true" />
            ملعبان مضاءان · مفتوح كل يوم
          </span>

          <h1 className="hero-title">
            احجز ملعبك في <span className="text-green">ملعب عيبال</span>
          </h1>

          <p className="hero-lead mb-4">
            اختر الوقت المناسب لك من {formatTime(OPEN_HOUR * 60)} حتى{' '}
            {formatTime(CLOSE_HOUR * 60)}، وحجزك جاهز في أقل من دقيقة.
          </p>

          <button
            type="button"
            className="btn btn-ebal btn-lg px-4"
            onClick={() => navigate('booking')}
          >
            <i className="bi bi-calendar2-plus me-2" aria-hidden="true" />
            اذهب إلى الحجز
          </button>

          <div className="hero-meta">
            <span>
              <i className="bi bi-clock me-1 text-green" aria-hidden="true" />
              من {formatTime(OPEN_HOUR * 60)} إلى {formatTime(CLOSE_HOUR * 60)}
            </span>
            <span>
              <i className="bi bi-stopwatch me-1 text-green" aria-hidden="true" />
              كل حصة ٩٠ دقيقة
            </span>
            <span>
              <i className="bi bi-grid-3x3-gap me-1 text-green" aria-hidden="true" />
              {arNum(STADIUMS.length)} ملعبان منفصلان
            </span>
            <span>
              <i className="bi bi-calendar3 me-1 text-green" aria-hidden="true" />
              حجز حتى {arNum(BOOKING_WINDOW_DAYS)} يوماً
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default Home

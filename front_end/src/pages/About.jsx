import { BOOKING_WINDOW_DAYS, CANCEL_LOCK_HOURS, STADIUMS, arNum } from '../lib/booking.js'

const FACILITIES = [
  {
    icon: 'bi-lightbulb-fill',
    title: 'إضاءة كاملة',
    text: 'إضاءة قوية ومتساوية حتى تبدو مباريات المساء كالنهار.',
  },
  {
    icon: 'bi-water',
    title: 'غرف تبديل',
    text: 'دشّات نظيفة وخزائن للفريقين.',
  },
  {
    icon: 'bi-car-front-fill',
    title: 'موقف مجاني',
    text: 'مساحة للاعبين والمشجعين بجانب البوابة مباشرة.',
  },
  {
    icon: 'bi-cup-hot-fill',
    title: 'كشك مفتوح',
    text: 'مشروبات ساخنة وماء وسناكس طوال المساء.',
  },
  {
    icon: 'bi-people-fill',
    title: 'مدرجات مغطاة',
    text: 'مقاعد للمشاهدين محمية من المطر والريح.',
  },
  {
    icon: 'bi-shield-check',
    title: 'طاقم في الملعب',
    text: 'موظف استقبال موجود من ٤ مساءً حتى آخر صافرة.',
  },
]

const RULES = [
  'احضر قبل موعدك بعشر دقائق حتى يكون الملعب جاهزاً في الوقت.',
  `الحجز متاح حتى ${arNum(BOOKING_WINDOW_DAYS)} يوماً للأمام، والتقويم يتقدّم يوماً كل صباح.`,
  `يمكنك الإلغاء أونلاين حتى ${arNum(CANCEL_LOCK_HOURS)} ساعة قبل الموعد باستخدام رقم هاتفك.`,
  'في آخر ٤٨ ساعة قبل الموعد، اتصل باستقبال الملعب وسيتولون الأمر.',
  'نرجو ترك الملعب وغرف التبديل كما وجدتها.',
]

function About({ navigate }) {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow mb-2">من نحن</p>
          <h1 className="display-title page-title mb-3">
            ملعب صُمّم من أجل <span className="text-green">مباريات الليل</span>
          </h1>
          <p className="text-muted-ebal mb-0" style={{ maxWidth: '42rem' }}>
            ملعب عيبال ملعب كرة قدم في الحي، فيه ملعبان منفصلان ومفتوح كل مساء من ٤
            مساءً حتى ١١:٣٠ مساءً. الحجز عندنا بسيط: اختر الوقت، اكتب اسمك ورقمك، واحضر
            جاهزاً للعب.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row g-4 align-items-stretch">
            {STADIUMS.map((stadium, index) => (
              <div className="col-md-6" key={stadium.id}>
                <div className="surface-card h-auto">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <span className="icon-tile">
                      <i
                        className={`bi ${index === 0 ? 'bi-flag-fill' : 'bi-grid-3x3-gap-fill'}`}
                        aria-hidden="true"
                      />
                    </span>
                    <div>
                      <h2 className="h5 fw-bold mb-0">{stadium.name}</h2>
                      <span className="small text-green fw-semibold">{stadium.subtitle}</span>
                    </div>
                  </div>
                  <p className="text-muted-ebal">{stadium.blurb}</p>
                  <ul className="list-unstyled d-grid gap-2 small mb-0">
                    <li>
                      <i className="bi bi-check2 text-green me-2" aria-hidden="true" />
                      {stadium.surface}
                    </li>
                    <li>
                      <i className="bi bi-check2 text-green me-2" aria-hidden="true" />
                      مناسب لـ {stadium.capacity}
                    </li>
                    <li>
                      <i className="bi bi-check2 text-green me-2" aria-hidden="true" />
                      الاستقبال:{' '}
                      <span dir="ltr" className="d-inline-block">
                        {stadium.phoneDisplay}
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container">
          <p className="eyebrow mb-2">المرافق</p>
          <h2 className="display-title h1 mb-4">كل ما تحتاجه لليلة مباراة</h2>

          <div className="row g-4">
            {FACILITIES.map((item) => (
              <div className="col-sm-6 col-lg-4" key={item.title}>
                <div className="surface-card h-auto">
                  <span className="icon-tile mb-3">
                    <i className={`bi ${item.icon}`} aria-hidden="true" />
                  </span>
                  <h3 className="h6 fw-bold mb-2">{item.title}</h3>
                  <p className="small text-muted-ebal mb-0">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section pt-0">
        <div className="container">
          <div className="row g-4">
            <div className="col-lg-6">
              <div className="surface-card h-auto">
                <p className="eyebrow mb-2">معلومات مهمة</p>
                <h2 className="h4 fw-bold mb-3">قواعد الملعب</h2>
                <ol className="d-grid gap-2 mb-0 ps-3 text-muted-ebal">
                  {RULES.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ol>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="surface-card h-auto d-flex flex-column justify-content-center">
                <p className="eyebrow mb-2">جاهزون عندما تكون جاهزاً</p>
                <h2 className="h4 fw-bold mb-3">المواعيد تمتلئ بسرعة بعد السابعة</h2>
                <p className="text-muted-ebal">
                  الأسبوعان القادمان متاحان دائماً للحجز. احجز مبكراً لمواعيد السابعة
                  والنصف والثمانية مساءً.
                </p>
                <div className="d-flex flex-wrap gap-2 mt-2">
                  <button
                    type="button"
                    className="btn btn-ebal"
                    onClick={() => navigate('booking')}
                  >
                    <i className="bi bi-calendar2-check me-2" aria-hidden="true" />
                    احجز ملعب
                  </button>
                  <button
                    type="button"
                    className="btn btn-ebal-ghost"
                    onClick={() => navigate('contact')}
                  >
                    اتصل بنا
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default About

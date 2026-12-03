import { useState } from 'react'
import {
  PHONE_DIGITS,
  PHONE_RULE_MESSAGE,
  STADIUMS,
  arNum,
  isValidPhone,
  sanitizePhone,
} from '../lib/booking.js'

function Contact() {
  const [form, setForm] = useState({ name: '', phone: '', message: '' })
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const update = (field) => (event) => {
    const value = field === 'phone' ? sanitizePhone(event.target.value) : event.target.value
    setForm((current) => ({ ...current, [field]: value }))
    setSent(false)
    setError('')
  }

  const submit = (event) => {
    event.preventDefault()
    if (form.name.trim().length < 2 || !form.message.trim()) {
      setError('الرجاء إدخال اسمك ورسالة قصيرة.')
      return
    }
    if (form.phone && !isValidPhone(form.phone)) {
      setError(PHONE_RULE_MESSAGE)
      return
    }
    // Front-end only for now; this will POST to the Express back-end later.
    setSent(true)
    setForm({ name: '', phone: '', message: '' })
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow mb-2">اتصل بنا</p>
          <h1 className="display-title page-title mb-3">تواصل مع طاقم الملعب</h1>
          <p className="text-muted-ebal mb-0" style={{ maxWidth: '40rem' }}>
            الاستقبال موجود من ٤ مساءً حتى ١١:٣٠ مساءً كل يوم. اتصل بالملعب مباشرةً للإلغاء في
            اللحظات الأخيرة أو للأغراض المفقودة أو لأي استفسار.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="row g-4">
            <div className="col-12">
              <div className="d-grid gap-3">
                <div className="contact-stadiums">
                  {STADIUMS.map((stadium) => (
                    <div className="surface-card h-auto" key={stadium.id}>
                      <div className="d-flex align-items-center gap-3 mb-3">
                        <span className="icon-tile">
                          <i className="bi bi-telephone-fill" aria-hidden="true" />
                        </span>
                        <div>
                          <h2 className="h6 fw-bold mb-0">{stadium.name}</h2>
                          <span className="small text-muted-ebal">
                            استقبال {stadium.subtitle}
                          </span>
                        </div>
                      </div>
                      <a
                        className="h5 fw-bold text-green text-decoration-none d-inline-block mb-3"
                        href={`tel:${stadium.phone}`}
                        dir="ltr"
                      >
                        {stadium.phoneDisplay}
                      </a>
                      <a className="btn btn-ebal-ghost btn-sm d-block" href={`tel:${stadium.phone}`}>
                        <i className="bi bi-telephone-outbound me-2" aria-hidden="true" />
                        اتصل الآن
                      </a>
                    </div>
                  ))}
                </div>

                <div className="surface-card h-auto">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <span className="icon-tile">
                      <i className="bi bi-geo-alt-fill" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 className="h6 fw-bold mb-0">موقعنا</h2>
                      <span className="small text-muted-ebal">عيبال، نابلس</span>
                    </div>
                  </div>
                  <p className="small text-muted-ebal mb-2">
                    ملعب عيبال، شارع عيبال، نابلس، فلسطين
                  </p>
                  <ul className="list-unstyled small d-grid gap-1 mb-0">
                    <li>
                      <i className="bi bi-clock me-2 text-green" aria-hidden="true" />
                      مفتوح كل يوم · ٤:٠٠ مساءً – ١١:٣٠ مساءً
                    </li>
                    <li>
                      <i className="bi bi-p-circle me-2 text-green" aria-hidden="true" />
                      موقف مجاني عند البوابة الشمالية
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* <div className="col-lg-7">
              <form className="surface-card h-auto" onSubmit={submit} noValidate>
                <h2 className="h5 fw-bold mb-1">أرسل رسالة</h2>
                <p className="small text-muted-ebal mb-4">
                  نرد خلال يوم عمل واحد. لتغييرات نفس اليوم، الرجاء الاتصال هاتفياً.
                </p>

                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="form-label" htmlFor="contact-name">
                      اسمك
                    </label>
                    <input
                      id="contact-name"
                      className="form-control"
                      type="text"
                      value={form.name}
                      onChange={update('name')}
                      placeholder="الاسم الكامل"
                      autoComplete="name"
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label" htmlFor="contact-phone">
                      رقم الهاتف (اختياري)
                    </label>
                    <input
                      id="contact-phone"
                      className="form-control"
                      type="tel"
                      value={form.phone}
                      onChange={update('phone')}
                      placeholder="059 000 0000"
                      autoComplete="tel"
                      inputMode="numeric"
                      maxLength={PHONE_DIGITS}
                      dir="ltr"
                    />
                    <div className="form-text text-muted-ebal">
                      {arNum(PHONE_DIGITS)} أرقام تبدأ بـ 05
                    </div>
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="contact-message">
                      الرسالة
                    </label>
                    <textarea
                      id="contact-message"
                      className="form-control"
                      rows="6"
                      value={form.message}
                      onChange={update('message')}
                      placeholder="كيف نقدر نساعدك؟"
                    />
                  </div>
                </div>

                {error && (
                  <div className="alert-ebal-danger p-3 small mt-3" role="alert">
                    <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
                    {error}
                  </div>
                )}
                {sent && (
                  <div className="alert-ebal p-3 small mt-3" role="status">
                    <i className="bi bi-check2-circle me-2" aria-hidden="true" />
                    شكراً لك — تم تسجيل رسالتك وسنعود إليك قريباً.
                  </div>
                )}

                <button type="submit" className="btn btn-ebal mt-4">
                  <i className="bi bi-send me-2" aria-hidden="true" />
                  إرسال الرسالة
                </button>
              </form>
            </div> */}
          </div>
        </div>
      </section>
    </>
  )
}

export default Contact

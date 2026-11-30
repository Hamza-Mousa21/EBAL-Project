import { STADIUMS } from '../lib/booking.js'

const YEAR = new Date().getFullYear()

const LINKS = [
  { route: 'home', label: 'الرئيسية' },
  { route: 'booking', label: 'احجز ملعب' },
  { route: 'about', label: 'من نحن' },
  { route: 'contact', label: 'اتصل بنا' },
  { route: 'admin-login', label: 'دخول الإدارة' },
]

function Footer({ navigate }) {
  return (
    <footer className="ebal-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span
                className="ebal-brand-mark"
                style={{ width: '2.2rem', height: '2.2rem', fontSize: '1.1rem' }}
              >
                <i className="bi bi-dribbble" aria-hidden="true" />
              </span>
              <span className="ebal-brand-name mb-0">ملعب عيبال</span>
            </div>
            <p className="mb-3">
              ملعبان منفصلان بإضاءة كاملة، مفتوحان كل يوم من ٤ مساءً حتى ١١:٣٠ مساءً. احجز
              أونلاين في أقل من دقيقة والعب تحت الأضواء.
            </p>
            <div className="d-flex gap-2">
              <a className="btn btn-ebal-ghost btn-sm" href="#/booking">
                <i className="bi bi-calendar2-check me-2" aria-hidden="true" />
                احجز الآن
              </a>
            </div>
          </div>

          <div className="col-6 col-lg-3">
            <p className="footer-heading mb-3">تنقّل</p>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              {LINKS.map((link) => (
                <li key={link.route}>
                  <a
                    href={`#/${link.route}`}
                    onClick={(event) => {
                      event.preventDefault()
                      navigate(link.route)
                    }}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="col-6 col-lg-2">
            <p className="footer-heading mb-3">أوقات العمل</p>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              <li>كل يوم</li>
              <li className="fw-semibold">٤:٠٠ مساءً – ١١:٣٠ مساءً</li>
              <li>حصة ٩٠ دقيقة</li>
              <li>حجز حتى ١٤ يوماً</li>
            </ul>
          </div>

          <div className="col-lg-3">
            <p className="footer-heading mb-3">اتصل بالملعب</p>
            <ul className="list-unstyled d-grid gap-2 mb-0">
              {STADIUMS.map((stadium) => (
                <li key={stadium.id}>
                  <span className="d-block small fw-semibold">{stadium.name}</span>
                  <a href={`tel:${stadium.phone}`} dir="ltr" className="d-inline-block">
                    {stadium.phoneDisplay}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <hr className="my-4" />
        <div className="d-flex flex-column flex-md-row justify-content-between gap-2 small">
          <span>© {YEAR} ملعب عيبال. جميع الحقوق محفوظة.</span>
          <span>نابلس، فلسطين</span>
        </div>
      </div>
    </footer>
  )
}

export default Footer

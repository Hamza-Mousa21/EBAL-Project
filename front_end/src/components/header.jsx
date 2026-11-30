import { useState } from 'react'
import { STADIUMS } from '../lib/booking.js'

const NAV = [
  { route: 'home', label: 'الرئيسية', icon: 'bi-house-door' },
  { route: 'booking', label: 'احجز ملعب', icon: 'bi-calendar2-check' },
  { route: 'about', label: 'من نحن', icon: 'bi-info-circle' },
  { route: 'contact', label: 'اتصل بنا', icon: 'bi-telephone' },
]

function Header({ route, navigate, isAdmin, onLogout }) {
  const [open, setOpen] = useState(false)

  const go = (target) => {
    setOpen(false)
    navigate(target)
  }

  return (
    <header className="ebal-header">
      <nav className="navbar navbar-expand-lg container py-2">
        <a
          className="ebal-brand"
          href="#/home"
          onClick={(event) => {
            event.preventDefault()
            go('home')
          }}
        >
          <span className="ebal-brand-mark">
            <i className="bi bi-dribbble" aria-hidden="true" />
          </span>
          <span>
            <span className="ebal-brand-name">ملعب عيبال</span>
            <span className="ebal-brand-sub">احجز ملعبك الليلة</span>
          </span>
        </a>

        <button
          className="navbar-toggler border-0 shadow-none ms-auto"
          type="button"
          aria-expanded={open}
          aria-controls="ebal-nav"
          aria-label="القائمة"
          onClick={() => setOpen((value) => !value)}
        >
          <i className={`bi ${open ? 'bi-x-lg' : 'bi-list'} fs-2`} aria-hidden="true" />
        </button>

        <div id="ebal-nav" className={`collapse navbar-collapse ${open ? 'show' : ''}`}>
          <ul className="navbar-nav mx-lg-auto mb-3 mb-lg-0 gap-lg-4 align-items-lg-center">
            {NAV.map((item) => (
              <li className="nav-item" key={item.route}>
                <a
                  className={`ebal-nav-link ${route === item.route ? 'is-active' : ''}`}
                  href={`#/${item.route}`}
                  aria-current={route === item.route ? 'page' : undefined}
                  onClick={(event) => {
                    event.preventDefault()
                    go(item.route)
                  }}
                >
                  <i className={`bi ${item.icon} d-lg-none`} aria-hidden="true" />
                  {item.label}
                </a>
              </li>
            ))}
          </ul>

          <div className="d-flex flex-column flex-lg-row align-items-lg-center gap-2 pb-3 pb-lg-0">
            <a
              className="d-none d-xl-inline-flex align-items-center gap-2 text-muted-ebal small text-decoration-none"
              href={`tel:${STADIUMS[0].phone}`}
              dir="ltr"
            >
              <i className="bi bi-telephone-fill text-green" aria-hidden="true" />
              {STADIUMS[0].phoneDisplay}
            </a>

            {isAdmin ? (
              <>
                <button
                  type="button"
                  className="btn btn-ebal btn-sm px-3"
                  onClick={() => go('admin')}
                >
                  <i className="bi bi-speedometer2 me-2" aria-hidden="true" />
                  لوحة الإدارة
                </button>
                <button
                  type="button"
                  className="btn btn-ebal-ghost btn-sm px-3"
                  onClick={() => {
                    setOpen(false)
                    onLogout()
                    navigate('home')
                  }}
                >
                  <i className="bi bi-box-arrow-right me-2" aria-hidden="true" />
                  خروج
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn-ebal-gold btn-sm px-3"
                onClick={() => go('admin-login')}
              >
                <i className="bi bi-shield-lock me-2" aria-hidden="true" />
                دخول الإدارة
              </button>
            )}
          </div>
        </div>
      </nav>
    </header>
  )
}

export default Header

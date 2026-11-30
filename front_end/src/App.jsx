import { useCallback, useEffect, useState } from 'react'
import Header from './components/header.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Booking from './pages/Booking.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import Admin from './pages/Admin.jsx'
import { isAdminLoggedIn, logoutAdmin } from './lib/auth.js'
import { loadBookings, saveBookings } from './lib/booking.js'

const ROUTES = ['home', 'booking', 'about', 'contact', 'admin-login', 'admin']

const TITLES = {
  home: 'ملعب عيبال — احجز ملعبك تحت الأضواء',
  booking: 'جدول المواعيد — ملعب عيبال',
  about: 'من نحن — ملعب عيبال',
  contact: 'اتصل بنا — ملعب عيبال',
  'admin-login': 'دخول الإدارة — ملعب عيبال',
  admin: 'لوحة الإدارة — ملعب عيبال',
}

function readRoute() {
  const hash = window.location.hash.replace(/^#\/?/, '').split('?')[0]
  return ROUTES.includes(hash) ? hash : 'home'
}

function App() {
  const [route, setRoute] = useState(readRoute)
  const [isAdmin, setIsAdmin] = useState(isAdminLoggedIn)
  const [bookings, setBookings] = useState(loadBookings)

  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/home')
    }

    const onHashChange = () => {
      setRoute(readRoute())
      window.scrollTo({ top: 0, behavior: 'auto' })
    }

    const onStorage = (event) => {
      if (!event.key) setBookings(loadBookings())
    }

    window.addEventListener('hashchange', onHashChange)
    window.addEventListener('storage', onStorage)

    return () => {
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  useEffect(() => {
    document.title = TITLES[route] || TITLES.home
  }, [route])

  const navigate = useCallback((target, options = {}) => {
    const next = ROUTES.includes(target) ? target : 'home'
    const hash = `#/${next}`

    if (options.replace) {
      window.history.replaceState(null, '', hash)
    } else if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash)
    }

    setRoute(next)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [])

  const addBooking = (booking) => {
    setBookings((current) => saveBookings([...current, booking]))
  }

  const removeBooking = (id) => {
    setBookings((current) => saveBookings(current.filter((booking) => booking.id !== id)))
  }

  const handleLogout = () => {
    logoutAdmin()
    setIsAdmin(false)
  }

  let page = <Home navigate={navigate} />

  if (route === 'booking') {
    page = <Booking bookings={bookings} onCreate={addBooking} onDelete={removeBooking} />
  } else if (route === 'about') {
    page = <About navigate={navigate} />
  } else if (route === 'contact') {
    page = <Contact />
  } else if (route === 'admin-login') {
    page = (
      <AdminLogin
        navigate={navigate}
        isAdmin={isAdmin}
        onLogin={() => setIsAdmin(true)}
      />
    )
  } else if (route === 'admin') {
    page = (
      <Admin
        bookings={bookings}
        onDelete={removeBooking}
        isAdmin={isAdmin}
        navigate={navigate}
        onLogout={handleLogout}
      />
    )
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        تخطَّ إلى المحتوى
      </a>

      <Header
        route={route}
        navigate={navigate}
        isAdmin={isAdmin}
        onLogout={handleLogout}
      />

      <main className="app-main" id="main-content">
        {page}
      </main>

      <Footer navigate={navigate} />
    </div>
  )
}

export default App

import { useCallback, useEffect, useRef, useState } from 'react'
import Header from './components/header.jsx'
import Footer from './components/Footer.jsx'
import Home from './pages/Home.jsx'
import Booking from './pages/Booking.jsx'
import About from './pages/About.jsx'
import Contact from './pages/Contact.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import Admin from './pages/Admin.jsx'
import { isAdminLoggedIn, logoutAdmin } from './lib/auth.js'
import { api, notifyBookingTabs, subscribeToBookingUpdates } from './lib/api.js'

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

  // أوقات الانشغال من الخادم (بلا أسماء أو أرقام)، وحجوزات هذا الجهاز كاملة.
  const [occupancy, setOccupancy] = useState([])
  const [myBookings, setMyBookings] = useState([])
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState('')
  const hasLoadedRef = useRef(false)
  // يمنع أن تتجاوز استجابة قديمة استجابة أحدث وصلت قبلها.
  const requestSeq = useRef(0)

  const refreshBookings = useCallback(async ({ silent = false } = {}) => {
    const seq = (requestSeq.current += 1)
    if (!silent || !hasLoadedRef.current) {
      setStatus((current) => (current === 'ready' ? 'refreshing' : 'loading'))
    }

    try {
      const data = await api.listBookings()
      if (seq !== requestSeq.current) return
      hasLoadedRef.current = true
      setOccupancy(Array.isArray(data.slots) ? data.slots : [])
      setMyBookings(Array.isArray(data.mine) ? data.mine : [])
      setLoadError('')
      setStatus('ready')
    } catch (error) {
      if (seq !== requestSeq.current) return
      if (!silent || !hasLoadedRef.current) {
        setLoadError(error.message)
        setStatus('error')
      }
    }
  }, [])

  useEffect(() => {
    refreshBookings()
  }, [refreshBookings])

  const prevRouteRef = useRef(route)
  useEffect(() => {
    if (prevRouteRef.current !== route) {
      prevRouteRef.current = route
      if (route === 'booking') {
        refreshBookings({ silent: true })
      }
    }
  }, [route, refreshBookings])

  useEffect(() => {
    if (route !== 'booking') return

    const syncSilently = () => refreshBookings({ silent: true })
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
  }, [route, refreshBookings])

  useEffect(() => {
    if (!window.location.hash) {
      window.history.replaceState(null, '', '#/home')
    }

    const onHashChange = () => {
      setRoute(readRoute())
      window.scrollTo({ top: 0, behavior: 'auto' })
    }

    window.addEventListener('hashchange', onHashChange)

    return () => {
      window.removeEventListener('hashchange', onHashChange)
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

  const addBooking = async (payload) => {
    const result = await api.createBooking(payload)
    await refreshBookings()
    notifyBookingTabs()
    return result.booking
  }

  const removeBooking = async (booking, phone) => {
    await api.cancelBooking(booking.id, phone)
    await refreshBookings()
    notifyBookingTabs()
  }

  const handleAdminBookingsChange = useCallback(() => {
    refreshBookings({ silent: true })
    notifyBookingTabs()
  }, [refreshBookings])

  const handleLogout = () => {
    logoutAdmin()
    setIsAdmin(false)
  }

  let page = <Home navigate={navigate} />

  if (route === 'booking') {
    page = (
      <Booking
        occupancy={occupancy}
        myBookings={myBookings}
        status={status}
        loadError={loadError}
        onRefresh={() => refreshBookings()}
        onCreate={addBooking}
        onCancel={removeBooking}
      />
    )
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
        isAdmin={isAdmin}
        navigate={navigate}
        onLogout={handleLogout}
        onBookingsChange={handleAdminBookingsChange}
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

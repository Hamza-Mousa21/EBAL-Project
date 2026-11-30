// Placeholder admin session. Real authentication will live in the Express
// back-end; this only keeps the admin screens reachable while the UI is built.
export const DEMO_ADMIN = { username: 'admin', password: 'ebal2026' }

const SESSION_KEY = 'ebal-admin-session'

export function isAdminLoggedIn() {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    return false
  }
}

export function loginAdmin(username, password) {
  const ok =
    username.trim().toLowerCase() === DEMO_ADMIN.username && password === DEMO_ADMIN.password

  if (ok) {
    try {
      window.sessionStorage.setItem(SESSION_KEY, '1')
    } catch {
      // ignore storage failures
    }
  }

  return ok
}

export function logoutAdmin() {
  try {
    window.sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // ignore storage failures
  }
}

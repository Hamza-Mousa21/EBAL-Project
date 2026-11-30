// جلسة الإدارة: الخادم يتحقق من بيانات الدخول ويصدر رمزاً (token).
import { api } from './api.js'

const TOKEN_KEY = 'ebal-admin-token'

// بيانات الدخول الافتراضية على الخادم (تُغيّر عبر متغيرات البيئة).
export const DEFAULT_ADMIN = { username: 'admin', password: 'ebal2026' }

export function getAdminToken() {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY) || ''
  } catch {
    return ''
  }
}

export function isAdminLoggedIn() {
  return !!getAdminToken()
}

/** يرمي ApiError إذا رفض الخادم بيانات الدخول. */
export async function loginAdmin(username, password) {
  const { token } = await api.adminLogin(username, password)

  try {
    window.sessionStorage.setItem(TOKEN_KEY, token)
  } catch {
    // ignore storage failures
  }

  return token
}

export function logoutAdmin() {
  try {
    window.sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // ignore storage failures
  }
}

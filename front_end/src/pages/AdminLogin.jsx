import { useEffect, useState } from 'react'
import { DEFAULT_ADMIN, loginAdmin } from '../lib/auth.js'

function AdminLogin({ navigate, isAdmin, onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [show, setShow] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (isAdmin) navigate('admin', { replace: true })
  }, [isAdmin, navigate])

  const submit = async (event) => {
    event.preventDefault()
    setSubmitting(true)
    setError('')

    try {
      await loginAdmin(username, password)
      onLogin()
      navigate('admin', { replace: true })
    } catch (loginError) {
      setError(loginError.message || 'اسم المستخدم أو كلمة المرور غير صحيحة.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-8 col-lg-5">
          <div className="surface-card h-auto">
            <div className="d-flex align-items-center gap-3 mb-4">
              <span className="icon-tile">
                <i className="bi bi-shield-lock-fill" aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow mb-1">للموظفين فقط</p>
                <h1 className="h4 fw-bold mb-0">دخول الإدارة</h1>
              </div>
            </div>

            <p className="small text-muted-ebal mb-4">
              هذه المنطقة مخصّصة لطاقم الملعب لمراجعة الحجوزات وإدارتها. اللاعبون لا
              يحتاجون إلى حساب للحجز.
            </p>

            <form onSubmit={submit} noValidate>
              <div className="mb-3">
                <label className="form-label" htmlFor="admin-username">
                  اسم المستخدم
                </label>
                <input
                  id="admin-username"
                  className="form-control"
                  type="text"
                  value={username}
                  onChange={(event) => {
                    setUsername(event.target.value)
                    setError('')
                  }}
                  autoComplete="username"
                  placeholder="admin"
                  dir="ltr"
                />
              </div>

              <div className="mb-3">
                <label className="form-label" htmlFor="admin-password">
                  كلمة المرور
                </label>
                <div className="position-relative">
                  <input
                    id="admin-password"
                    className="form-control pe-5"
                    type={show ? 'text' : 'password'}
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value)
                      setError('')
                    }}
                    autoComplete="current-password"
                    placeholder="••••••••"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    className="btn btn-sm position-absolute top-50 end-0 translate-middle-y me-1 px-2 text-muted-ebal border-0"
                    onClick={() => setShow((value) => !value)}
                    aria-label={show ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  >
                    <i
                      className={`bi ${show ? 'bi-eye-slash' : 'bi-eye'}`}
                      aria-hidden="true"
                    />
                  </button>
                </div>
              </div>

              {error && (
                <div className="alert-ebal-danger p-3 small mb-3" role="alert">
                  <i className="bi bi-exclamation-triangle me-2" aria-hidden="true" />
                  {error}
                </div>
              )}

              <button type="submit" className="btn btn-ebal w-100" disabled={submitting}>
                {submitting ? (
                  <>
                    <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                    جارٍ التحقق…
                  </>
                ) : (
                  <>
                    <i className="bi bi-box-arrow-in-right me-2" aria-hidden="true" />
                    تسجيل الدخول
                  </>
                )}
              </button>
            </form>

            <div className="booking-summary p-3 mt-4 small">
              <strong className="d-block mb-1">
                <i className="bi bi-key me-2" aria-hidden="true" />
                بيانات الدخول الافتراضية
              </strong>
              <span className="text-muted-ebal">
                اسم المستخدم <code className="text-green">{DEFAULT_ADMIN.username}</code> · كلمة
                المرور <code className="text-green">{DEFAULT_ADMIN.password}</code>
              </span>
              <span className="d-block text-muted-ebal mt-1">
                يتحقق منها خادم الحجوزات، ويمكن تغييرها عبر ADMIN_USERNAME و ADMIN_PASSWORD.
              </span>
            </div>

            <button
              type="button"
              className="btn btn-link btn-sm text-muted-ebal px-0 mt-3"
              onClick={() => navigate('home')}
            >
              <i className="bi bi-arrow-right me-1" aria-hidden="true" />
              العودة إلى الموقع
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default AdminLogin

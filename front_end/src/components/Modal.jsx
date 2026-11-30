import { useEffect } from 'react'
import { createPortal } from 'react-dom'

function Modal({ open, title, subtitle, onClose, children, footer, icon = 'bi-exclamation-circle' }) {
  useEffect(() => {
    if (!open) return undefined

    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <>
      <div className="ebal-modal-backdrop" onClick={onClose} aria-hidden="true" />
      <div className="ebal-modal" role="presentation">
        <div
          className="ebal-modal-card p-4 p-sm-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ebal-modal-title"
        >
          <div className="d-flex align-items-start gap-3 mb-3">
            <span className="icon-tile flex-shrink-0">
              <i className={`bi ${icon}`} aria-hidden="true" />
            </span>
            <div className="flex-grow-1">
              <h2 className="h5 fw-bold mb-1" id="ebal-modal-title">
                {title}
              </h2>
              {subtitle && <p className="small text-muted-ebal mb-0">{subtitle}</p>}
            </div>
            <button
              type="button"
              className="btn btn-sm btn-ebal-ghost px-2 py-1"
              onClick={onClose}
              aria-label="إغلاق"
            >
              <i className="bi bi-x-lg" aria-hidden="true" />
            </button>
          </div>

          <div>{children}</div>

          {footer && <div className="d-flex flex-wrap justify-content-end gap-2 mt-4">{footer}</div>}
        </div>
      </div>
    </>,
    document.body,
  )
}

export default Modal

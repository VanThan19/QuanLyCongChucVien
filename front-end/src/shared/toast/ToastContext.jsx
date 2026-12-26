import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'

const ToastContext = createContext(null)

const TOAST_ICONS = {
  success: CheckCircle2,
  error: AlertCircle,
  info: Info,
  warning: AlertTriangle,
}

const TOAST_STYLES = {
  success: {
    container: 'border-emerald-200 bg-white text-emerald-950 shadow-emerald-500/10',
    icon: 'text-emerald-600 bg-emerald-50',
  },
  error: {
    container: 'border-rose-200 bg-white text-rose-950 shadow-rose-500/10',
    icon: 'text-rose-600 bg-rose-50',
  },
  info: {
    container: 'border-blue-200 bg-white text-blue-950 shadow-blue-500/10',
    icon: 'text-blue-600 bg-blue-50',
  },
  warning: {
    container: 'border-amber-200 bg-white text-amber-950 shadow-amber-500/10',
    icon: 'text-amber-600 bg-amber-50',
  },
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])

  const removeToast = useCallback((id) => {
    setToasts((current) => current.filter((t) => t.id !== id))
  }, [])

  const addToast = useCallback(
    ({ type = 'info', title, message, duration = 4000 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      const newToast = { id, type, title, message, duration }

      setToasts((current) => [...current, newToast])

      if (duration > 0) {
        setTimeout(() => {
          removeToast(id)
        }, duration)
      }

      return id
    },
    [removeToast],
  )

  // Giữ nguyên một đối tượng, nếu không mỗi thông báo sẽ làm các trang dùng toast tải lại dữ liệu
  const toast = useMemo(
    () => ({
      success: (message, options = {}) =>
        addToast({ type: 'success', message, title: options.title || 'Thành công', ...options }),
      error: (message, options = {}) =>
        addToast({ type: 'error', message, title: options.title || 'Lỗi', ...options }),
      info: (message, options = {}) =>
        addToast({ type: 'info', message, title: options.title || 'Thông tin', ...options }),
      warning: (message, options = {}) =>
        addToast({ type: 'warning', message, title: options.title || 'Lưu ý', ...options }),
      dismiss: removeToast,
    }),
    [addToast, removeToast],
  )

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-4 right-4 z-50 flex max-w-sm w-full flex-col gap-2.5 sm:top-5 sm:right-6"
      >
        {toasts.map((item) => {
          const Icon = TOAST_ICONS[item.type] || Info
          const style = TOAST_STYLES[item.type] || TOAST_STYLES.info

          return (
            <div
              key={item.id}
              role="alert"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-xl transition-all duration-300 animate-in slide-in-from-top-3 fade-in ${style.container}`}
            >
              <div className={`rounded-lg p-1.5 shrink-0 ${style.icon}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="flex-1 pt-0.5 min-w-0">
                {item.title ? (
                  <h4 className="text-sm font-semibold tracking-tight">{item.title}</h4>
                ) : null}
                <p className="text-xs font-normal text-slate-600 mt-0.5 break-words">
                  {item.message}
                </p>
              </div>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="rounded-lg p-1 text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition shrink-0"
                aria-label="Đóng thông báo"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider')
  }
  return context
}

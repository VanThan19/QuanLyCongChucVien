import { useState } from 'react'
import { KeyRound, Loader2, X } from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { changePasswordApi } from '@/shared/auth/authApi'

/** required: bắt buộc đổi trước khi dùng hệ thống, chỉ có thể đổi hoặc đăng xuất. */
export default function ChangePasswordModal({ isOpen, onClose, required = false }) {
  const { token, logout, markPasswordChanged } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  if (!isOpen) return null

  function resetForm() {
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setError('')
    setSuccess('')
  }

  function handleClose() {
    if (loading || required) return
    resetForm()
    onClose()
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!currentPassword) {
      setError('Vui lòng nhập mật khẩu hiện tại.')
      return
    }
    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có tối thiểu 6 ký tự.')
      return
    }
    if (newPassword === currentPassword) {
      setError('Mật khẩu mới phải khác mật khẩu hiện tại.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Mật khẩu xác nhận không khớp.')
      return
    }

    setLoading(true)
    try {
      markPasswordChanged(await changePasswordApi({ currentPassword, newPassword, confirmPassword }, token))
      if (required) return
      setSuccess('Đổi mật khẩu thành công!')
      setTimeout(() => {
        handleClose()
      }, 1500)
    } catch (err) {
      setError(err?.message || 'Không thể đổi mật khẩu. Vui lòng thử lại.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) handleClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-2xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-brand">
              <KeyRound className="h-5 w-5" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              {required ? 'Đổi mật khẩu trước khi sử dụng' : 'Đổi mật khẩu cá nhân'}
            </h2>
          </div>
          {!required ? (
            <button
              type="button"
              disabled={loading}
              onClick={handleClose}
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </header>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {required ? (
            <p className="text-xs text-slate-600">
              Mật khẩu hiện tại do quản trị viên cấp. Vui lòng đặt mật khẩu của riêng bạn để tiếp tục.
            </p>
          ) : null}
          {error ? (
            <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
              {error}
            </div>
          ) : null}
          {success ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
              {success}
            </div>
          ) : null}

          <div>
            <label className="block text-xs font-medium text-slate-700">Mật khẩu hiện tại</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Nhập mật khẩu đang dùng"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Mật khẩu mới</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">Xác nhận mật khẩu mới</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15"
              disabled={loading}
            />
          </div>

          <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              disabled={loading}
              onClick={required ? logout : handleClose}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              {required ? 'Đăng xuất' : 'Hủy'}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1e3a8a] disabled:opacity-50"
            >
              {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {loading ? 'Đang đổi...' : 'Xác nhận đổi'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
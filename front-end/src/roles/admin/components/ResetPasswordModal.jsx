import { useState } from 'react'
import { X, KeyRound, AlertTriangle } from 'lucide-react'
import { resetPassword } from '../api/adminApi'

export default function ResetPasswordModal({ isOpen, onClose, user, token, onSuccess }) {
  const [newPassword, setNewPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  if (!isOpen || !user) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!newPassword.trim()) {
      setError('Mật khẩu mới không được để trống')
      return
    }
    if (newPassword.trim().length < 6) {
      setError('Mật khẩu phải có tối thiểu 6 ký tự')
      return
    }

    try {
      setSubmitting(true)
      setError(null)
      await resetPassword(user.userId, newPassword.trim(), token)
      onSuccess?.(`Đã reset mật khẩu cho tài khoản "${user.username}" thành công!`)
      setNewPassword('')
      onClose()
    } catch (err) {
      setError(err?.message || 'Có lỗi xảy ra khi reset mật khẩu')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-amber-600 text-white">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-amber-100" />
            <h3 className="text-base font-bold">Cấp lại mật khẩu tài khoản</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs font-medium">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-800 space-y-1">
            <div>
              Tài khoản: <span className="font-bold text-slate-800 font-mono">{user.username}</span>
            </div>
            <div>
              Họ tên: <span className="font-semibold text-slate-800">{user.fullName}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nhập mật khẩu mới cho tài khoản:
            </label>
            <input
              type="text"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới..."
              className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 outline-none"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              * Tối thiểu 6 ký tự, tránh dãy dễ đoán. Báo riêng cho cán bộ, người dùng phải đổi khi đăng nhập.
            </p>
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-xl transition"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition disabled:opacity-50"
            >
              {submitting ? 'Đang xử lý...' : 'Xác Nhận Cấp Lại'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}


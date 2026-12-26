import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { fetchSeparatedEmployees, separateEmployee } from '@/shared/api/hrManagerApi'

const LEAVE_TYPES = { RETIRED: 'Nghỉ hưu', RESIGNED: 'Thôi việc', MOVED_OUT: 'Chuyển ra ngoài cơ quan' }
const inputClass = 'mt-1 w-full rounded-md border border-gray-300 px-2 py-1.5 text-xs'

function Dialog({ title, onClose, width, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <section role="dialog" aria-modal="true" aria-label={title} className={`flex max-h-[85vh] w-full ${width} flex-col overflow-hidden rounded-md bg-white shadow-xl`}>
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 px-4 py-3">
          <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-md p-1 text-gray-500 hover:bg-gray-100">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-3 text-xs">{children}</div>
      </section>
    </div>
  )
}

/** Ghi nhận quyết định nghỉ hưu, thôi việc hoặc chuyển đi của một cán bộ. */
export function SeparateEmployeeModal({ employee, onClose, onDone }) {
  const { token } = useAuth()
  const [form, setForm] = useState({ leaveType: 'RETIRED', leaveDate: '', decisionNumber: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const set = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }))

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      const data = await separateEmployee({ employeeId: employee.employeeId, ...form }, token)
      onDone(data?.message)
    } catch (err) {
      setError(err?.message || 'Không thể ghi nhận quyết định.')
      setSaving(false)
    }
  }

  return (
    <Dialog title={`Cho nghỉ: ${employee.birthName} (${employee.employeeCode})`} onClose={onClose} width="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="rounded-md border border-amber-300 bg-amber-50 p-2 text-amber-900">
          Hồ sơ sẽ rời khỏi danh bạ và các bảng đánh giá, tài khoản đăng nhập bị khóa.
        </p>
        <label className="block">
          Hình thức
          <select value={form.leaveType} onChange={set('leaveType')} className={inputClass}>
            {Object.entries(LEAVE_TYPES).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label className="block">
          Ngày nghỉ theo quyết định
          <input type="date" required value={form.leaveDate} onChange={set('leaveDate')} className={inputClass} />
        </label>
        <label className="block">
          Số quyết định
          <input type="text" required maxLength={100} value={form.decisionNumber} onChange={set('decisionNumber')} className={inputClass} />
        </label>
        {error && <p className="text-rose-700">{error}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-md border border-gray-300 px-3 py-1.5">Hủy</button>
          <button type="submit" disabled={saving} className="rounded-md bg-rose-700 px-3 py-1.5 font-medium text-white disabled:opacity-50">
            Xác nhận cho nghỉ
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function SeparatedListModal({ onClose }) {
  const { token } = useAuth()
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    fetchSeparatedEmployees(token, controller.signal)
      .then(setRows)
      .catch((err) => {
        if (err?.name !== 'AbortError') setError(err?.message || 'Không tải được danh sách.')
      })
    return () => controller.abort()
  }, [token])

  return (
    <Dialog title="Cán bộ đã nghỉ" onClose={onClose} width="max-w-3xl">
      {error ? (
        <p className="text-rose-700">{error}</p>
      ) : rows === null ? (
        <p className="py-6 text-center text-gray-500">Đang tải...</p>
      ) : rows.length === 0 ? (
        <p className="py-6 text-center text-gray-500">Chưa có ai.</p>
      ) : (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-gray-300 text-gray-600">
              {['Mã', 'Họ tên', 'Đơn vị', 'Hình thức', 'Ngày nghỉ', 'Số quyết định'].map((heading) => (
                <th key={heading} className="py-1.5 pr-2">{heading}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.employeeId} className="border-b border-gray-100">
                <td className="py-1.5 pr-2 font-mono">{row.employeeCode}</td>
                <td className="py-1.5 pr-2 font-medium">{row.fullName}</td>
                <td className="py-1.5 pr-2">{row.unitName}</td>
                <td className="py-1.5 pr-2">{LEAVE_TYPES[row.leaveType] || row.leaveType}</td>
                <td className="py-1.5 pr-2 tabular-nums">{row.leaveDate?.split('-').reverse().join('/')}</td>
                <td className="py-1.5">{row.decisionNumber}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Dialog>
  )
}

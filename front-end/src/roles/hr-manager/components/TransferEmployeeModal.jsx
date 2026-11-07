import { useState, useEffect } from 'react'
import { ArrowRightLeft, X, AlertTriangle, Building2, User, Calendar, FileText, CheckCircle2 } from 'lucide-react'
import { transferEmployee } from '../api/hrManagerApi'

export default function TransferEmployeeModal({
  isOpen,
  onClose,
  employee,
  units = [],
  token,
  onSuccess,
}) {
  const [targetUnitId, setTargetUnitId] = useState('')
  const [newPosition, setNewPosition] = useState('')
  const [effectiveDate, setEffectiveDate] = useState('')
  const [decisionNumber, setDecisionNumber] = useState('')
  const [transferReason, setTransferReason] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (employee) {
      setNewPosition(employee.currentPosition || 'Cán bộ')
      setEffectiveDate(new Date().toISOString().split('T')[0])
      setDecisionNumber(`QĐ-TCCB/${new Date().getFullYear()}/${Math.floor(100 + Math.random() * 900)}`)
      setTransferReason('Điều động, phân công công tác theo nhu cầu đơn vị')
      setTargetUnitId('')
      setError(null)
    }
  }, [employee, isOpen])

  if (!isOpen || !employee) return null

  // Lọc danh sách đơn vị đích khác đơn vị hiện tại
  const availableUnits = units.filter(u => u.unitId !== employee.unitId)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!targetUnitId) {
      setError('Vui lòng chọn đơn vị tiếp nhận mới')
      return
    }

    try {
      setSubmitting(true)
      setError(null)
      await transferEmployee(
        {
          employeeId: employee.employeeId,
          targetUnitId: Number(targetUnitId),
          newPosition: newPosition.trim(),
          effectiveDate,
          decisionNumber: decisionNumber.trim(),
          transferReason: transferReason.trim(),
        },
        token
      )
      onSuccess?.('Điều chuyển cán bộ thành công và đã cập nhật hồ sơ công tác.')
      onClose()
    } catch (err) {
      setError(err?.message || 'Có lỗi xảy ra khi thực hiện điều chuyển')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-xl w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-700 to-indigo-800 text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-xl backdrop-blur-md">
              <ArrowRightLeft className="w-5 h-5 text-blue-100" />
            </div>
            <div>
              <h3 className="text-base font-semibold">Quyết định điều chuyển cán bộ</h3>
              <p className="text-xs text-blue-100">Cấp thẩm quyền: Phòng Tổ chức Cán bộ</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto max-h-[80vh]">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-sm">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Thông tin cán bộ hiện tại */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-semibold flex items-center justify-center text-sm shrink-0">
                {employee.birthName ? employee.birthName.slice(-2).toUpperCase() : 'CB'}
              </div>
              <div>
                <div className="font-semibold text-slate-800 text-sm flex items-center gap-2">
                  {employee.birthName}
                  <span className="text-xs px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 font-normal">
                    {employee.employeeCode}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Đơn vị hiện tại: <span className="font-medium text-slate-700">{employee.unitName || 'Chưa xác định'}</span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                {employee.currentPosition || 'Cán bộ'}
              </span>
            </div>
          </div>

          {/* Đơn vị tiếp nhận mới */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Đơn vị tiếp nhận mới <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
              <select
                value={targetUnitId}
                onChange={(e) => setTargetUnitId(e.target.value)}
                required
                className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
              >
                <option value="">-- Chọn đơn vị điều chuyển đến --</option>
                {availableUnits.map((u) => (
                  <option key={u.unitId} value={u.unitId}>
                    {u.unitName} ({u.unitCode})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Chức vụ mới */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Chức vụ / Vị trí công tác mới
              </label>
              <input
                type="text"
                value={newPosition}
                onChange={(e) => setNewPosition(e.target.value)}
                placeholder="VD: Giảng viên, Chuyên viên..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
              />
            </div>

            {/* Ngày hiệu lực */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ngày bắt đầu hiệu lực
              </label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
              />
            </div>
          </div>

          {/* Số quyết định */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Số quyết định điều động
            </label>
            <input
              type="text"
              value={decisionNumber}
              onChange={(e) => setDecisionNumber(e.target.value)}
              placeholder="VD: 125/QĐ-ĐHCT"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
            />
          </div>

          {/* Lý do / Căn cứ điều chuyển */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Lý do / Căn cứ điều chuyển
            </label>
            <textarea
              rows={3}
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="Ghi rõ lý do điều chuyển công tác, căn cứ tờ trình hoặc kết luận ban giám hiệu..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 outline-none transition-all"
            />
          </div>

          {/* Footer nút bấm */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {submitting ? (
                <>Đang xử lý...</>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Ký duyệt & Điều chuyển
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}


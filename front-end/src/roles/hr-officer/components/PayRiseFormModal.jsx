import { Award, X } from 'lucide-react'
import {
  PAY_RISE_TYPE_NOTES,
} from '@/roles/hr-officer/utils/officerHelpers'

export default function PayRiseFormModal({
  editingSalaryId,
  setShowNewPayRiseModal,
  setEditingSalaryId,
  handleSubmitNewPayRise,
  newPayRiseForm,
  setNewPayRiseForm,
  submittingPayRise,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-lg rounded-md bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-md bg-blue-50 text-blue-700">
              <Award className="w-5 h-5" />
            </span>
            <h3 className="font-bold text-slate-900 text-base">
              {editingSalaryId ? 'Chỉnh sửa mốc lương đã lưu' : 'Ban hành quyết định nâng bậc lương'}
            </h3>
          </div>
          <button
            onClick={() => {
              setShowNewPayRiseModal(false)
              setEditingSalaryId(null)
            }}
            className="text-slate-400 hover:text-slate-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmitNewPayRise} className="mt-4 space-y-3.5 text-xs">
          <div className="p-3 rounded-md bg-slate-50 border border-slate-200">
            <span className="text-slate-500">Cán bộ được xét:</span>{' '}
            <strong className="text-slate-900 text-sm">{newPayRiseForm.employeeName}</strong>
          </div>

          {!editingSalaryId && (
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hình thức xét lương</label>
              <select
                value={newPayRiseForm.payRiseType}
                onChange={(e) => {
                  const nextType = e.target.value
                  setNewPayRiseForm({
                    ...newPayRiseForm,
                    payRiseType: nextType,
                    notes: PAY_RISE_TYPE_NOTES[nextType] || newPayRiseForm.notes,
                  })
                }}
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 bg-white focus:outline-none focus:border-blue-500"
              >
                <option value="REGULAR">Nâng bậc lương thường xuyên đúng hạn (NĐ 204/2004)</option>
                <option value="EARLY_MERIT">Nâng bậc lương trước thời hạn (thành tích xuất sắc)</option>
                <option value="EARLY_RETIREMENT">Nâng bậc lương trước thời hạn (chờ nghỉ hưu)</option>
                <option value="SENIORITY_OVER_GRADE">Xét phụ cấp thâm niên vượt khung (kịch khung bậc)</option>
                <option value="SYNC_CURRENT">Cập nhật / bổ sung mốc lương hiện hưởng</option>
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Mã ngạch *</label>
              <input
                type="text"
                required
                value={newPayRiseForm.rankCode}
                onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, rankCode: e.target.value })}
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Bậc lương mới *</label>
              <input
                type="text"
                required
                value={newPayRiseForm.grade}
                onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, grade: e.target.value })}
                placeholder="ví dụ: Bậc 4"
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-semibold"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Hệ số lương mới *</label>
              <input
                type="number"
                step="0.01"
                required
                value={newPayRiseForm.coefficient}
                onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, coefficient: e.target.value })}
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs focus:outline-none focus:border-blue-500 font-bold text-blue-700"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Phụ cấp chức vụ / vượt khung</label>
              <input
                type="number"
                step="0.01"
                value={newPayRiseForm.allowanceCoefficient}
                onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, allowanceCoefficient: e.target.value })}
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Số quyết định nâng lương *</label>
              <input
                type="text"
                required
                value={newPayRiseForm.decisionNumber}
                onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, decisionNumber: e.target.value })}
                placeholder="VD: 125/QĐ-BNV"
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Ngày ban hành quyết định *</label>
              <input
                type="date"
                required
                value={newPayRiseForm.decisionDate}
                onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, decisionDate: e.target.value })}
                className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Ngày bắt đầu hưởng bậc mới *</label>
            <input
              type="date"
              required
              value={newPayRiseForm.monthYear}
              onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, monthYear: e.target.value })}
              className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Căn cứ / Ghi chú</label>
            <input
              type="text"
              value={newPayRiseForm.notes}
              onChange={(e) => setNewPayRiseForm({ ...newPayRiseForm, notes: e.target.value })}
              className="w-full rounded-md border border-slate-200 p-2.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="mt-5 flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setShowNewPayRiseModal(false)
                setEditingSalaryId(null)
              }}
              className="px-4 py-2 rounded-md border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={submittingPayRise}
              className="px-4 py-2 rounded-md bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700 active:scale-95 transition"
            >
              {submittingPayRise ? 'Đang lưu...' : (editingSalaryId ? 'Cập nhật mốc lương' : 'Lưu quyết định nâng bậc')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

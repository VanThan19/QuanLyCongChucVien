import {
  RefreshCw,
  X,
  Plus,
  Edit3,
  Trash2,
} from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import { formatDay } from '@/shared/utils/date'
import {
  OWN_RECORD_NOTE,
} from '@/roles/hr-officer/utils/officerHelpers'

export default function SalaryHistoryModal({
  selectedEmpForSalary,
  isOwnRecord,
  handleOpenAddCurrentSalaryModal,
  setShowSalaryHistoryModal,
  loadingHistories,
  historiesError,
  salaryHistoriesList,
  handleOpenEditSalaryModal,
  deletingSalaryId,
  handleDeleteSalaryHistory,
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="w-full max-w-3xl rounded-md bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 gap-3">
          <div>
            <h3 className="font-bold text-slate-900 text-base">
              Lịch sử diễn biến ngạch bậc lương
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Cán bộ: <strong className="text-slate-800">{selectedEmpForSalary?.fullName}</strong> ({selectedEmpForSalary?.employeeCode})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isOwnRecord(selectedEmpForSalary?.employeeId)}
              title={isOwnRecord(selectedEmpForSalary?.employeeId) ? OWN_RECORD_NOTE : undefined}
              onClick={handleOpenAddCurrentSalaryModal}
              className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm mốc lương</span>
            </button>
            <button onClick={() => setShowSalaryHistoryModal(false)} className="text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="mt-4">
          {loadingHistories ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto text-blue-600 mb-2" />
              Đang tải quá trình lương...
            </div>
          ) : historiesError ? (
            <LoadError what="quá trình lương" message={historiesError} />
          ) : salaryHistoriesList.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              Chưa có bản ghi lịch sử lương nào cho cán bộ này. Bạn có thể bấm <strong>Thêm mốc lương</strong> để cập nhật mốc lương hiện hưởng.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-md border border-slate-200">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-xs font-bold uppercase text-slate-500 border-b border-slate-200">
                    <th className="py-2.5 px-3">Bậc lương</th>
                    <th className="py-2.5 px-3">Hệ số</th>
                    <th className="py-2.5 px-3">Phụ cấp</th>
                    <th className="py-2.5 px-3">Ngày hưởng</th>
                    <th className="py-2.5 px-3">Số quyết định</th>
                    <th className="py-2.5 px-3">Trạng thái</th>
                    <th className="py-2.5 px-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {salaryHistoriesList.map((sal, sIdx) => (
                    <tr key={sal.salaryHistoryId || sIdx} className="hover:bg-slate-50/70">
                      <td className="py-2.5 px-3 font-bold text-blue-700">{sal.grade}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-800">{sal.coefficient}</td>
                      <td className="py-2.5 px-3 text-slate-600">{sal.allowanceCoefficient ?? '—'}</td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {sal.monthYear ? formatDay(sal.monthYear) : '—'}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">{sal.decisionNumber || '—'}</td>
                      <td className="py-2.5 px-3">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          sIdx === 0 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500'
                        }`}>
                          {sIdx === 0 ? 'Hiện tại' : 'Lịch sử cũ'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isOwnRecord(selectedEmpForSalary?.employeeId)}
                            onClick={() => handleOpenEditSalaryModal(sal)}
                            title="Chỉnh sửa mốc lương"
                            className="rounded-md p-1 text-slate-500 hover:bg-slate-100 hover:text-blue-700 disabled:opacity-40 transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={deletingSalaryId === sal.salaryHistoryId || isOwnRecord(selectedEmpForSalary?.employeeId)}
                            onClick={() => handleDeleteSalaryHistory(sal)}
                            title="Xóa mốc lương"
                            className="rounded-md p-1 text-slate-500 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-40 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => setShowSalaryHistoryModal(false)}
            className="px-4 py-2 rounded-md border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  )
}

import RowMenu from '@/shared/components/RowMenu'
import {
  Building2,
  ArrowRightLeft,
  Search,
  Eye,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Paperclip,
  LogOut,
} from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import { staffCategoryLabel } from '@/shared/data/staffCategory'
import { formatDate } from '@/roles/employee/data/positionHistory'
import { profileStatus } from '@/shared/data/profileStatus'
import {
  getInitials,
} from '@/roles/hr-manager/utils/managerHelpers'

export default function EmployeesTab({
  selectedUnitFilter,
  setSelectedUnitFilter,
  setPage,
  units,
  setKeyword,
  searchInput,
  setSearchInput,
  totalElements,
  board,
  setShowSeparated,
  loadingEmployees,
  employeesError,
  employees,
  setViewRecordStaff,
  setTransferringEmployee,
  setFilesStaff,
  setLeavingEmployee,
  totalPages,
  page,
}) {
  return (
    <div className="space-y-3">
      {/* Thanh tìm kiếm và lọc */}
      <div className="border border-gray-200 bg-white px-3 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-gray-400" />
            <select
              value={selectedUnitFilter}
              onChange={(e) => {
                setSelectedUnitFilter(e.target.value)
                setPage(0)
              }}
              className="px-2.5 py-1.5 text-xs font-medium bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
            >
              <option value="">-- Toàn cơ quan (Tất cả 10 đơn vị) --</option>
              {units.map((u) => (
                <option key={u.unitId} value={u.unitId}>
                  {u.unitName}
                </option>
              ))}
            </select>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              setKeyword(searchInput)
              setPage(0)
            }}
            className="flex items-center gap-1.5"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-2 pointer-events-none" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm tên, mã CB, CCCD..."
                className="w-52 pl-8 pr-2.5 py-1.5 text-xs bg-white border border-gray-300 rounded-md focus:ring-1 focus:ring-blue-700 focus:border-blue-700 outline-none"
              />
            </div>
            <button
              type="submit"
              className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition"
            >
              Tìm kiếm
            </button>
          </form>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="text-xs text-gray-500 font-medium tabular-nums">
            Tổng cộng: <span className="font-semibold text-gray-900">{totalElements}</span> cán bộ
          </div>
          {!board && (
          <button
            type="button"
            onClick={() => setShowSeparated(true)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 rounded-md text-xs font-medium transition"
          >
            Đã nghỉ
          </button>
          )}
        </div>
      </div>

      {/* Bảng danh bạ */}
      <div className="bg-white border border-gray-200 overflow-hidden">
        {loadingEmployees ? (
          <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
            <p className="text-xs">Đang tải danh sách cán bộ...</p>
          </div>
        ) : employeesError ? (
          <LoadError what="danh sách cán bộ" message={employeesError} />
        ) : employees.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Không tìm thấy cán bộ nào phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-gray-100 text-gray-700 text-xs font-medium uppercase tracking-wide border-b border-gray-300">
                  <th className="px-3 py-2 border-r border-gray-200">Cán bộ</th>
                  <th className="px-3 py-2 border-r border-gray-200">Mã CB / CCCD</th>
                  <th className="px-3 py-2 border-r border-gray-200">Đơn vị công tác</th>
                  <th className="px-3 py-2 border-r border-gray-200">Chức vụ / Ngạch</th>
                  <th className="px-3 py-2 border-r border-gray-200">Trình độ</th>
                  <th className="px-3 py-2 text-center border-r border-gray-200">Trạng thái</th>
                  <th className="px-3 py-2 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {employees.map((emp) => (
                  <tr key={emp.employeeId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-2 border-r border-gray-200">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-gray-100 border border-gray-300 text-gray-700 font-semibold flex items-center justify-center text-xs shrink-0">
                          {emp.birthName ? getInitials(emp.birthName) : 'CB'}
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 leading-tight">{emp.birthName}</div>
                          <div className="text-xs text-gray-500">
                            {emp.gender || 'Nam'} • {formatDate(emp.dateOfBirth) || '—'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs tabular-nums border-r border-gray-200">
                      <div className="font-medium text-gray-800">{emp.employeeCode}</div>
                      <div className="text-xs text-gray-500">{emp.identityNumber || '—'}</div>
                    </td>
                    <td className="px-3 py-2 text-xs text-gray-800 border-r border-gray-200">
                      {units.find((unit) => unit.unitId === emp.unitId)?.unitName || 'Chưa gán đơn vị'}
                    </td>
                    <td className="px-3 py-2 text-xs border-r border-gray-200">
                      <div className="font-medium text-gray-800">{emp.currentPosition || 'Cán bộ'}</div>
                      <div className="text-xs text-gray-500">{emp.civilServiceRank || '—'}</div>
                      <div className={`text-xs ${emp.staffCategory ? 'text-gray-500' : 'font-medium text-amber-700'}`}>
                        {staffCategoryLabel(emp.staffCategory)}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-xs text-gray-700 border-r border-gray-200">
                      {emp.highestQualification || 'Đại học'}
                    </td>
                    <td className="px-3 py-2 text-center border-r border-gray-200">
                      <span
                        className={`inline-block px-1.5 py-0 rounded-md text-xs font-medium border leading-5 ${profileStatus(emp.profileStatus).cls}`}
                      >
                        {profileStatus(emp.profileStatus).label}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setViewRecordStaff(emp)}
                          title="Xem Lý lịch 2C-BNV"
                          className="p-1 text-gray-600 hover:text-blue-700 hover:bg-gray-100 rounded-md border border-gray-300 transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {!board && (
                        <button
                          onClick={() => setTransferringEmployee(emp)}
                          title="Điều chuyển cán bộ"
                          className="px-2.5 py-1 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition flex items-center gap-1"
                        >
                          <ArrowRightLeft className="w-3 h-3" />
                          Điều chuyển
                        </button>
                        )}
                        <RowMenu
                          label={`Thao tác khác với ${emp.birthName}`}
                          items={[
                            { label: 'Hồ sơ số hóa', icon: Paperclip, onClick: () => setFilesStaff(emp) },
                            !board && { label: 'Cho nghỉ, chuyển đi', icon: LogOut, danger: true, onClick: () => setLeavingEmployee(emp) },
                          ]}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Phân trang */}
        {totalPages > 1 && (
          <div className="px-3 py-2 border-t border-gray-200 bg-gray-50 flex items-center justify-between text-xs text-gray-600 tabular-nums">
            <div>
              Trang <strong>{page + 1}</strong> / {totalPages} (Tổng số <strong>{totalElements}</strong> cán bộ)
            </div>
            <div className="flex items-center gap-1">
              <button
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

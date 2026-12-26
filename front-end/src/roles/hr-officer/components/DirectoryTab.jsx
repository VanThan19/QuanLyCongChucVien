import {
  Search,
  RefreshCw,
  Calendar,
  ChevronLeft,
  ChevronRight,
  X,
  Plus,
  Edit3,
  Trash2,
  Eye,
  Check,
  Send,
  Paperclip,
} from 'lucide-react'
import RowMenu from '@/shared/components/RowMenu'
import LoadError from '@/shared/components/LoadError'
import { staffCategoryLabel } from '@/shared/data/staffCategory'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import { formatDay } from '@/shared/utils/date'
import { profileStatus } from '@/shared/data/profileStatus'
import {
  getInitials,
  OWN_RECORD_NOTE,
} from '@/roles/hr-officer/utils/officerHelpers'

export default function DirectoryTab({
  handleSearchSubmit,
  searchInput,
  setSearchInput,
  selectedUnitFilter,
  setSelectedUnitFilter,
  setPage,
  units,
  selectedProfileStatus,
  setSelectedProfileStatus,
  size,
  setSize,
  handleOpenCreateStaffModal,
  setQuickFilter,
  quickFilter,
  loadingEmployees,
  employeesError,
  filteredEmployees,
  page,
  processingProfileActionId,
  isOwnRecord,
  setSelectedStaffFor2C,
  handleOpenEditStaffModal,
  handleApproveProfile2C,
  setRejectTargetStaff,
  setRejectReason,
  setFilesStaff,
  handleOpenHistoryModal,
  handleSubmitProfile2C,
  setDeleteTargetStaff,
  employees,
  totalElements,
  totalPages,
}) {
  return (
    <div className="space-y-2.5">
      {/* Toolbar tìm kiếm & Lọc theo đơn vị */}
      <div className="border border-gray-200 bg-white px-3 py-2.5 space-y-2">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm theo họ tên cán bộ, mã CB, CCCD..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full rounded-md border border-gray-300 bg-white pl-8 pr-3 py-1 text-xs text-gray-800 transition focus:border-blue-700 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-md bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800 transition"
            >
              Tìm kiếm
            </button>
          </form>

          {/* Dropdown lọc theo Đơn vị, Trạng thái hồ sơ & Thêm cán bộ */}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedUnitFilter}
              onChange={(e) => {
                setSelectedUnitFilter(e.target.value)
                setPage(0)
              }}
              className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 focus:outline-none focus:border-blue-700"
            >
              <option value="">-- Tất cả 10 đơn vị --</option>
              {units.map((u) => (
                <option key={u.unitId} value={u.unitId}>
                  {u.unitCode} - {u.unitName}
                </option>
              ))}
            </select>

            <select
              value={selectedProfileStatus}
              onChange={(e) => {
                setSelectedProfileStatus(e.target.value)
                setPage(0)
              }}
              className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 focus:outline-none focus:border-blue-700"
            >
              <option value="">Tất cả trạng thái hồ sơ</option>
              <option value="PENDING">Chờ thẩm tra</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="APPROVED">Đã chuẩn hóa</option>
              <option value="REJECTED">Yêu cầu sửa</option>
            </select>

            <select
              value={size}
              onChange={(e) => {
                const newSize = Number(e.target.value)
                setSize(newSize)
                setPage(0)
              }}
              className="rounded-md border border-gray-300 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 focus:outline-none focus:border-blue-700"
            >
              <option value={10}>10 dòng/trang</option>
              <option value={20}>20 dòng/trang</option>
              <option value={50}>50 dòng/trang</option>
            </select>

            <button
              type="button"
              onClick={handleOpenCreateStaffModal}
              className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800 transition shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Thêm cán bộ</span>
            </button>
          </div>
        </div>

        {/* Quick filter chips */}
        <div className="flex items-center gap-1 overflow-x-auto pt-2 border-t border-gray-200 scrollbar-none text-xs">
          <span className="text-gray-400 shrink-0 mr-1 font-medium">Lọc nhanh:</span>
          {[
            { key: 'ALL', label: 'Tất cả' },
            { key: 'CONG_CHUC', label: 'Công chức' },
            { key: 'VIEN_CHUC', label: 'Viên chức' },
            { key: 'CHUA_PHAN_LOAI', label: 'Chưa phân loại' },
            { key: 'GIANG_VIEN', label: 'Giảng viên' },
            { key: 'CHUYEN_VIEN', label: 'Chuyên viên' },
            { key: 'NU', label: 'Cán bộ nữ' },
            { key: 'NAM', label: 'Cán bộ nam' },
            { key: 'DANG_VIEN', label: 'Đảng viên' },
          ].map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setQuickFilter(chip.key)}
              className={`rounded-md px-2 py-0.5 text-xs font-medium transition ${
                quickFilter === chip.key
                  ? 'bg-blue-700 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bảng danh sách cán bộ */}
      <div className={TABLE_CLASSES.wrapper}>
        {loadingEmployees ? (
          <div className="py-12 text-center text-gray-500 text-xs">
            <RefreshCw className="mx-auto h-5 w-5 animate-spin text-blue-700 mb-2" />
            <p>Đang tải danh bạ cán bộ toàn cơ quan...</p>
          </div>
        ) : employeesError ? (
          <LoadError what="danh bạ cán bộ" message={employeesError} />
        ) : filteredEmployees.length === 0 ? (
          <div className="py-12 text-center text-gray-400 text-xs">
            Không tìm thấy cán bộ nào phù hợp với điều kiện tìm kiếm.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className="px-2.5 py-2 w-11 text-center border-r border-gray-200">STT</th>
                  <th className={TABLE_CLASSES.th}>Cán bộ / nhân sự</th>
                  <th className={TABLE_CLASSES.th}>Đơn vị công tác</th>
                  <th className={TABLE_CLASSES.th}>Chức vụ &amp; ngạch</th>
                  <th className={TABLE_CLASSES.th}>Học vị &amp; chuyên ngành</th>
                  <th className={TABLE_CLASSES.th}>CCCD định danh</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Trạng thái</th>
                  <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {filteredEmployees.map((staff, idx) => {
                  const stt = page * size + idx + 1
                  const initials = getInitials(staff.birthName)
                  const badgeInfo = profileStatus(staff.profileStatus)
                  const isPending2C = staff.profileStatus === 'PENDING'
                  const isBusy2C = processingProfileActionId === staff.employeeId
                  const own = isOwnRecord(staff.employeeId)
                  // Hồ sơ của mình chỉ sửa được khi chưa duyệt hoặc đang được mở cổng, như mọi cán bộ
                  const ownEditLocked =
                    own && !['DRAFT', 'REJECTED'].includes(staff.profileStatus) && !staff.isEditWindowActive

                  return (
                    <tr key={staff.employeeId || idx} className={TABLE_CLASSES.tr}>
                      <td className="px-2.5 py-2 text-center text-xs text-gray-400 font-mono tabular-nums border-r border-gray-200">
                        {stt}
                      </td>

                      <td className={TABLE_CLASSES.td}>
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 shrink-0 rounded-md flex items-center justify-center font-semibold text-xs bg-gray-100 border border-gray-300 text-gray-700">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-medium text-gray-900 truncate">
                                {staff.birthName}
                              </span>
                              {staff.partyJoinDate && (
                                <span className="rounded-md bg-gray-100 px-1 py-0 text-xs font-medium text-gray-700 border border-gray-300" title="Đảng viên">
                                  ĐV
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-gray-500">
                              <span className="font-mono">{staff.employeeCode}</span>
                              <span>•</span>
                              <span>{staff.gender}</span>
                              {staff.dateOfBirth && (
                                <>
                                  <span>•</span>
                                  <span>{formatDay(staff.dateOfBirth)}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>
                        {units.find((unit) => unit.unitId === staff.unitId)?.unitName || 'Chưa gán đơn vị'}
                      </td>

                      <td className={`${TABLE_CLASSES.td} text-xs`}>
                        <div className="font-medium text-gray-800">
                          {staff.currentPosition || 'Cán bộ'}
                        </div>
                        <div className="text-xs text-gray-500">
                          {staff.civilServiceRank || 'Chưa xếp ngạch'}
                        </div>
                        <div className={`text-xs ${staff.staffCategory ? 'text-gray-500' : 'font-medium text-amber-700'}`}>
                          {staffCategoryLabel(staff.staffCategory)}
                        </div>
                      </td>

                      <td className={`${TABLE_CLASSES.td} text-xs`}>
                        <div className="font-medium text-gray-800">
                          {staff.highestQualification || 'Chưa cập nhật'}
                        </div>
                        <div className="text-xs text-gray-400 truncate max-w-[200px]">
                          {staff.mainDuty || 'Thực hiện nhiệm vụ được giao'}
                        </div>
                      </td>

                      <td className={`${TABLE_CLASSES.td} font-mono text-xs text-gray-600 tabular-nums`}>
                        {staff.identityNumber || '—'}
                      </td>

                      <td className={`${TABLE_CLASSES.td} text-center`}>
                        <span className={`inline-block px-1.5 py-0 rounded-md text-xs font-medium border leading-5 ${badgeInfo.cls}`}>
                          {badgeInfo.label}
                        </span>
                      </td>

                      <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                        <div className="flex items-center justify-center gap-1 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedStaffFor2C(staff)}
                            title="Xem Lý lịch chuẩn 2C-BNV"
                            className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50 hover:text-blue-700 transition"
                          >
                            <Eye className="h-3 w-3" />
                            <span>2C</span>
                          </button>
                          <button
                            type="button"
                            disabled={ownEditLocked}
                            onClick={() => handleOpenEditStaffModal(staff)}
                            title={ownEditLocked ? OWN_RECORD_NOTE : 'Chỉnh sửa thông tin hồ sơ'}
                            className="inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40 transition"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Sửa</span>
                          </button>
                          {isPending2C && !own && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy2C}
                                onClick={() => handleApproveProfile2C(staff)}
                                title="Phê duyệt chuẩn hóa hồ sơ 2C"
                                className="rounded-md bg-emerald-600 p-1 text-white hover:bg-emerald-700 disabled:opacity-40 transition"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={isBusy2C}
                                onClick={() => {
                                  setRejectTargetStaff(staff)
                                  setRejectReason('')
                                }}
                                title="Từ chối / Trả lại hồ sơ 2C"
                                className="rounded-md border border-rose-300 bg-white p-1 text-rose-600 hover:bg-rose-50 disabled:opacity-40 transition"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                          <RowMenu
                            label={`Thao tác khác với ${staff.birthName}`}
                            items={[
                              { label: 'Hồ sơ số hóa', icon: Paperclip, onClick: () => setFilesStaff(staff) },
                              // Người chưa có mốc lương nào không nằm trong danh sách nâng bậc, ghi từ đây
                              { label: 'Quá trình lương', icon: Calendar, onClick: () => handleOpenHistoryModal({ ...staff, fullName: staff.birthName }) },
                              (staff.profileStatus === 'DRAFT' || staff.profileStatus === 'REJECTED') && {
                                label: 'Nộp thẩm tra', icon: Send, disabled: isBusy2C, onClick: () => handleSubmitProfile2C(staff),
                              },
                              {
                                label: 'Xóa hồ sơ', icon: Trash2, danger: true, disabled: own,
                                title: own ? OWN_RECORD_NOTE : 'Xóa mềm hồ sơ cán bộ', onClick: () => setDeleteTargetStaff(staff),
                              },
                            ]}
                          />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Phân trang */}
        <div className="flex items-center justify-between border-t border-gray-200 px-3 py-2 text-xs text-gray-600 bg-gray-50 tabular-nums">
          <div>
            Hiển thị <strong className="text-gray-800">{employees.length > 0 ? page * size + 1 : 0}</strong>–<strong className="text-gray-800">{Math.min((page + 1) * size, totalElements)}</strong> / <strong className="text-gray-800">{totalElements}</strong> cán bộ
          </div>
          <div className="flex items-center gap-1">
            <button
              disabled={page <= 0}
              onClick={() => setPage(p => Math.max(0, p - 1))}
              className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-2 font-medium text-gray-700">
              {page + 1} / {totalPages}
            </span>
            <button
              disabled={page >= totalPages - 1}
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

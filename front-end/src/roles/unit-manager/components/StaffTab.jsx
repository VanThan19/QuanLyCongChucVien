import {
  Search,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Unlock,
  Lock,
  CheckSquare,
} from 'lucide-react'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import { formatDateTime, formatDay } from '@/shared/utils/date'
import { profileStatus } from '@/shared/data/profileStatus'
import {
  getInitials,
} from '@/roles/unit-manager/utils/unitHelpers'

export default function StaffTab({
  handleSearchSubmit,
  searchInput,
  setSearchInput,
  size,
  setSize,
  setPage,
  loadData,
  keyword,
  statusFilter,
  setQuickFilter,
  quickFilter,
  positionFilter,
  setPositionFilter,
  availablePositions,
  rankFilter,
  setRankFilter,
  availableRanks,
  selectedStaffIds,
  setSelectedStaffIds,
  handleOpenBulkUnlockSelected,
  handleBulkLockSelected,
  loading,
  error,
  filteredEmployees,
  isAllSelected,
  handleToggleSelectAll,
  page,
  handleToggleSelectStaff,
  handleViewDetail,
  handleOpenUnlockModal,
  employees,
  totalElements,
  totalPages,
}) {
  return (
    <div className="space-y-2.5">
      {/* Toolbar Tìm kiếm & Lọc nhanh */}
      <div className="border border-gray-200 bg-white px-3 py-2.5 space-y-2">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-1.5 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
              <input
                type="text"
                placeholder="Tìm kiếm theo họ tên, mã CB, CCCD..."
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

          {/* Chọn số dòng hiển thị */}
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <span>Hiển thị:</span>
            <select
              value={size}
              onChange={(e) => {
                const newSize = Number(e.target.value);
                setSize(newSize);
                setPage(0);
                loadData(0, newSize, keyword, statusFilter);
              }}
              className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 focus:outline-none focus:border-blue-700"
            >
              <option value={10}>10 cán bộ/trang</option>
              <option value={25}>25 cán bộ/trang</option>
              <option value={50}>50 cán bộ/trang</option>
              <option value={100}>100 cán bộ/trang</option>
            </select>
          </div>
        </div>

        {/* Lọc nhanh theo chức vụ, ngạch & nhóm đối tượng */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 pt-2 border-t border-gray-200">
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            <span className="text-xs font-medium text-gray-400 flex items-center gap-1 shrink-0 mr-1">
              <Filter className="h-3 w-3" /> Lọc nhanh:
            </span>
            {[
              { id: 'ALL', label: 'Tất cả' },
              { id: 'LANH_DAO', label: 'Lãnh đạo' },
              { id: 'GIANG_VIEN', label: 'Giảng viên' },
              { id: 'CHUYEN_VIEN', label: 'Chuyên viên' },
              { id: 'HANG_II', label: 'Ngạch Hạng II' },
              { id: 'HANG_III', label: 'Ngạch Hạng III' },
              { id: 'DANG_VIEN', label: 'Đảng viên' },
              { id: 'NU', label: 'Nữ' },
              { id: 'DANG_MO_SUA', label: 'Đang mở sửa' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setQuickFilter(tab.id)}
                className={`px-2 py-0.5 rounded-md text-xs font-medium transition shrink-0 ${
                  quickFilter === tab.id
                    ? 'bg-blue-700 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 border border-gray-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Bộ lọc chuyên sâu theo Chức vụ & Ngạch */}
          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            <select
              value={positionFilter}
              onChange={(e) => setPositionFilter(e.target.value)}
              aria-label="Lọc theo chức vụ"
              className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 focus:border-blue-700 focus:outline-none"
            >
              <option value="ALL">Chức vụ: Tất cả</option>
              {availablePositions.map((pos) => (
                <option key={pos} value={pos}>{pos}</option>
              ))}
            </select>

            <select
              value={rankFilter}
              onChange={(e) => setRankFilter(e.target.value)}
              aria-label="Lọc theo ngạch"
              className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs font-medium text-gray-700 focus:border-blue-700 focus:outline-none"
            >
              <option value="ALL">Ngạch: Tất cả</option>
              {availableRanks.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>

            {(quickFilter !== 'ALL' || positionFilter !== 'ALL' || rankFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setQuickFilter('ALL');
                  setPositionFilter('ALL');
                  setRankFilter('ALL');
                }}
                className="text-xs font-medium text-rose-700 hover:underline px-1.5"
              >
                Xóa lọc
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Thanh thao tác hàng loạt khi có cán bộ được chọn */}
      {selectedStaffIds.length > 0 && (
        <div className="flex items-center justify-between gap-3 border border-gray-300 bg-gray-50 px-3.5 py-2 text-xs">
          <div className="flex items-center gap-2 text-gray-900 font-medium">
            <CheckSquare className="h-4 w-4 text-blue-700" />
            <span>Đã chọn <strong className="text-blue-700">{selectedStaffIds.length}</strong> cán bộ</span>
            <button
              type="button"
              onClick={() => setSelectedStaffIds([])}
              className="ml-2 text-xs text-blue-700 hover:underline"
            >
              Bỏ chọn
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleOpenBulkUnlockSelected}
              className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-blue-800 transition"
            >
              <Unlock className="h-3 w-3" />
              <span>Mở cổng ({selectedStaffIds.length})</span>
            </button>
            <button
              type="button"
              onClick={handleBulkLockSelected}
              className="inline-flex items-center gap-1 rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 transition"
            >
              <Lock className="h-3 w-3" />
              <span>Khóa cổng ({selectedStaffIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Bảng Cán Bộ */}
      <div className="bg-white border border-gray-200">
        {loading ? (
          <div className="py-12 text-center">
            <RefreshCw className="mx-auto h-5 w-5 animate-spin text-blue-700 mb-2" />
            <p className="text-xs text-gray-500">Đang tải danh sách cán bộ...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center">
            <AlertCircle className="mx-auto h-8 w-8 text-rose-600 mb-2" />
            <p className="text-xs font-semibold text-gray-800">{error}</p>
            <button
              onClick={() => loadData(0, size)}
              className="mt-3 rounded-md bg-blue-700 px-3 py-1 text-xs font-medium text-white hover:bg-blue-800"
            >
              Thử lại
            </button>
          </div>
        ) : filteredEmployees.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Không tìm thấy cán bộ phù hợp.
          </div>
        ) : (
          <div className="overflow-x-auto lg:overflow-visible">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className="px-2.5 py-2 w-9 text-center border-r border-gray-200">
                    <input
                      type="checkbox"
                      checked={isAllSelected}
                      onChange={handleToggleSelectAll}
                      className="h-3.5 w-3.5 rounded-md border-gray-300 text-blue-700 focus:ring-blue-700 cursor-pointer"
                      title="Chọn tất cả cán bộ trên trang này"
                    />
                  </th>
                  <th className="px-2.5 py-2 w-11 text-center border-r border-gray-200">STT</th>
                  <th className={TABLE_CLASSES.th}>Cán bộ / nhân sự</th>
                  <th className={TABLE_CLASSES.th}>Chức vụ &amp; ngạch</th>
                  <th className={TABLE_CLASSES.th}>Trình độ &amp; chuyên môn</th>
                  <th className={TABLE_CLASSES.th}>CCCD định danh</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Trạng thái</th>
                  <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {filteredEmployees.map((staff, idx) => {
                  const stt = page * size + idx + 1;
                  const initials = getInitials(staff.fullName);

                  return (
                    <tr
                      key={staff.id || staff.staffCode || idx}
                      className={`transition-colors ${selectedStaffIds.includes(staff.employeeId) ? 'bg-gray-100/80' : 'hover:bg-gray-50'}`}
                    >
                      <td className="px-2.5 py-2 text-center border-r border-gray-200">
                        <input
                          type="checkbox"
                          checked={selectedStaffIds.includes(staff.employeeId)}
                          disabled={staff.isSelf}
                          onChange={() => handleToggleSelectStaff(staff.employeeId)}
                          className="h-3.5 w-3.5 rounded-md border-gray-300 text-blue-700 focus:ring-blue-700 cursor-pointer"
                        />
                      </td>
                      <td className="px-2.5 py-2 text-center text-xs text-gray-500 font-mono tabular-nums border-r border-gray-200">
                        {stt}
                      </td>

                      <td className={TABLE_CLASSES.td}>
                        <div className="flex items-center gap-2">
                          <div className="h-6 w-6 shrink-0 rounded-md flex items-center justify-center font-semibold text-xs bg-gray-100 border border-gray-300 text-gray-700">
                            {initials}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleViewDetail(staff)}
                                className="font-medium text-gray-900 hover:text-blue-700 hover:underline truncate text-left"
                              >
                                {staff.fullName}
                              </button>
                              {staff.isPartyMember && (
                                <span className="rounded-md bg-gray-100 px-1 py-0 text-xs font-medium text-gray-700 border border-gray-300" title="Đảng viên">
                                  ĐV
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-gray-500">
                              <span className="font-mono">{staff.staffCode}</span>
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

                      <td className={`${TABLE_CLASSES.td} text-xs`}>
                        <p className="font-medium text-gray-800">{staff.position}</p>
                        <span className="text-xs text-gray-500">{staff.rank}</span>
                      </td>

                      <td className={`${TABLE_CLASSES.td} text-xs`}>
                        <span className="font-medium text-gray-800">{staff.education}</span>
                        <p className="text-xs text-gray-500 truncate max-w-[200px]" title={staff.specialization}>
                          {staff.specialization}
                        </p>
                      </td>

                      <td className={`${TABLE_CLASSES.td} font-mono text-xs text-gray-700 tabular-nums`}>
                        {staff.idCard}
                      </td>

                      <td className={`${TABLE_CLASSES.td} text-center`}>
                        {staff.isEditWindowActive ? (
                          <button
                            type="button"
                            onClick={() => handleOpenUnlockModal(staff)}
                            className="inline-block px-1.5 py-0 rounded-md bg-amber-50 text-xs font-medium text-amber-800 border border-amber-300 leading-5 hover:bg-amber-100"
                            title={`Thời hạn mở: ${staff.editWindowUntil ? formatDateTime(staff.editWindowUntil) : ''}\nLý do: ${staff.editUnlockReason || '---'}`}
                          >
                            Mở sửa ({staff.remainingDays > 0 ? `${staff.remainingDays}d` : `${staff.remainingHours || 0}h`})
                          </button>
                        ) : (
                          <span className={`inline-block px-1.5 py-0 rounded-md text-xs font-medium border leading-5 ${profileStatus(staff.status).cls}`}>
                            {profileStatus(staff.status).label}
                          </span>
                        )}
                      </td>

                      <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                        <div className="flex items-center justify-center gap-1.5 relative text-xs whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleViewDetail(staff)}
                            className="text-blue-700 hover:underline"
                          >
                            Xem
                          </button>
                          <span className="text-gray-300">/</span>
                          {staff.isSelf ? (
                            <span className="text-gray-500" title="Phòng TCCB mở cổng sửa hồ sơ cho trưởng đơn vị">
                              TCCB mở
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenUnlockModal(staff)}
                              className="text-blue-700 hover:underline"
                            >
                              {staff.isEditWindowActive ? 'Khóa' : 'Mở khóa'}
                            </button>
                          )}

                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Phân trang */}
        <div className="flex flex-col sm:flex-row items-center justify-between border-t border-gray-200 bg-gray-50 px-3 py-2 gap-2 text-xs text-gray-600 tabular-nums">
          <div>
            Hiển thị <strong className="text-gray-800">{employees.length > 0 ? page * size + 1 : 0}</strong>–<strong className="text-gray-800">{Math.min((page + 1) * size, totalElements)}</strong> / <strong className="text-gray-800">{totalElements}</strong> cán bộ
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage(p => Math.max(0, p - 1))}
              disabled={page === 0}
              className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 font-medium text-gray-700">
              {page + 1} / {totalPages || 1}
            </span>
            <button
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
              disabled={page >= totalPages - 1}
              className="p-1 rounded-md border border-gray-300 bg-white hover:bg-gray-100 disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

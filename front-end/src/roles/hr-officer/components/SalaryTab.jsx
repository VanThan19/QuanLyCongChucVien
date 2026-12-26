import {
  Search,
  RefreshCw,
  Download,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import { staffCategoryLabel } from '@/shared/data/staffCategory'
import StatsBar from '@/shared/components/StatsBar'
import { TABLE_CLASSES } from '@/shared/components/DataTable'
import { formatDay } from '@/shared/utils/date'
import {
  PAY_RISE_WARNING_CLASS,
  OWN_RECORD_NOTE,
} from '@/roles/hr-officer/utils/officerHelpers'

export default function SalaryTab({
  handleExportPayRises,
  loadingPayRises,
  filteredPayRises,
  payRisesError,
  payRiseWarnings,
  salaryKeyword,
  setSalaryKeyword,
  setSalaryPage,
  salaryUnitFilter,
  setSalaryUnitFilter,
  units,
  salaryStatusFilter,
  setSalaryStatusFilter,
  paginatedPayRises,
  salaryPage,
  salarySize,
  isOwnRecord,
  handleOpenNewPayRiseModal,
  handleOpenHistoryModal,
  setSalarySize,
  salaryTotalPages,
}) {
  return (
    <div className="space-y-2.5">
      <div className="border border-gray-200 bg-white px-3.5 py-2.5 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <h3 className="text-[13px] font-semibold text-gray-900">
            Kế hoạch &amp; cảnh báo nâng bậc lương định kỳ (NĐ 204/2004/NĐ-CP)
          </h3>
          <p className="text-xs text-gray-500">
            Theo dõi chu kỳ 36 tháng (ngạch A1–A3) / 24 tháng (ngạch B–C), kiểm tra kịch khung bậc và tạm hoãn do kỷ luật (TT 08/2013/TT-BNV)
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={handleExportPayRises}
            disabled={loadingPayRises || filteredPayRises.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-gray-300 bg-white text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition"
          >
            <Download className="w-3.5 h-3.5 text-gray-600" />
            <span>Xuất DS nâng bậc</span>
          </button>
        </div>
      </div>

      <StatsBar
        unknown={Boolean(payRisesError)}
        items={[
          {
            label: 'Đã đến hạn nâng bậc',
            value: payRiseWarnings.filter(w => w.daysRemaining <= 0).length,
            suffix: 'cán bộ',
            boldValue: true,
            valueClass: payRiseWarnings.some(w => w.daysRemaining <= 0) ? 'text-rose-700' : 'text-gray-900',
          },
          {
            label: 'Sắp đến hạn (≤30 ngày)',
            value: payRiseWarnings.filter(w => w.daysRemaining > 0 && w.daysRemaining <= 30).length,
            suffix: 'cán bộ',
          },
          {
            label: 'Đến hạn quý tới (≤90 ngày)',
            value: payRiseWarnings.filter(w => w.daysRemaining > 30 && w.daysRemaining <= 90).length,
            suffix: 'cán bộ',
          },
          {
            label: 'Hoãn do kỷ luật',
            value: payRiseWarnings.filter(w => w.hasActiveDiscipline).length,
            suffix: 'cán bộ',
            valueClass: payRiseWarnings.some(w => w.hasActiveDiscipline) ? 'text-amber-700' : 'text-gray-900',
          },
        ]}
        rightSlot={
          <span className="text-xs text-gray-500 tabular-nums">
            Hiển thị: <strong className="text-gray-900">{filteredPayRises.length}</strong> / {payRiseWarnings.length} người
          </span>
        }
      />

      {/* Thanh tìm kiếm & lọc Tab Lương */}
      <div className="border border-gray-200 bg-white px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center gap-2.5">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={salaryKeyword}
            onChange={(e) => {
              setSalaryKeyword(e.target.value)
              setSalaryPage(0)
            }}
            placeholder="Tìm theo họ tên, mã cán bộ, mã ngạch..."
            className="w-full rounded-md border border-gray-300 pl-8 pr-3 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
          />
        </div>
        <select
          value={salaryUnitFilter}
          onChange={(e) => {
            setSalaryUnitFilter(e.target.value)
            setSalaryPage(0)
          }}
          className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs bg-white focus:border-blue-600 focus:outline-none"
        >
          <option value="">Tất cả đơn vị ({units.length})</option>
          {units.map((u) => (
            <option key={u.unitId} value={u.unitId}>{u.unitName}</option>
          ))}
        </select>
        <select
          value={salaryStatusFilter}
          onChange={(e) => {
            setSalaryStatusFilter(e.target.value)
            setSalaryPage(0)
          }}
          className="rounded-md border border-gray-300 px-2.5 py-1.5 text-xs bg-white focus:border-blue-600 focus:outline-none"
        >
          <option value="ALL">Tất cả trạng thái</option>
          <option value="DUE_NOW">Đã đến hạn nâng bậc</option>
          <option value="UPCOMING_30">Sắp đến hạn (≤ 30 ngày)</option>
          <option value="UPCOMING_90">Đến hạn quý tới (≤ 90 ngày)</option>
          <option value="DISCIPLINED">Đang hoãn nâng bậc (Kỷ luật)</option>
          <option value="AT_MAX_GRADE">Kịch khung (Xét vượt khung)</option>
        </select>
        {(salaryKeyword || salaryUnitFilter || salaryStatusFilter !== 'ALL') && (
          <button
            type="button"
            onClick={() => {
              setSalaryKeyword('')
              setSalaryUnitFilter('')
              setSalaryStatusFilter('ALL')
              setSalaryPage(0)
            }}
            className="px-2.5 py-1.5 rounded-md border border-gray-300 text-xs text-gray-600 hover:bg-gray-50 shrink-0"
          >
            Xóa lọc
          </button>
        )}
      </div>

      <div className={TABLE_CLASSES.wrapper}>
        {loadingPayRises ? (
          <div className="p-10 text-center text-gray-400">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto text-blue-700 mb-2" />
            <p className="text-xs">Đang quét dữ liệu niên hạn ngạch bậc lương toàn cơ quan...</p>
          </div>
        ) : payRisesError ? (
          <LoadError what="danh sách nâng bậc lương" message={payRisesError} />
        ) : filteredPayRises.length === 0 ? (
          <div className="p-10 text-center text-gray-500 text-xs">
            Không có cán bộ nào phù hợp điều kiện lọc nâng bậc lương.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className={TABLE_CLASSES.table}>
                <thead>
                  <tr className={TABLE_CLASSES.theadRow}>
                    <th className="px-2.5 py-2 w-11 text-center border-r border-gray-200">STT</th>
                    <th className={TABLE_CLASSES.th}>Cán bộ / nhân sự</th>
                    <th className={TABLE_CLASSES.th}>Đơn vị công tác</th>
                    <th className={TABLE_CLASSES.th}>Ngạch &amp; bậc hiện tại</th>
                    <th className={`${TABLE_CLASSES.th} text-center`}>Ngày hưởng</th>
                    <th className={`${TABLE_CLASSES.th} text-center`}>Đến hạn dự kiến</th>
                    <th className={`${TABLE_CLASSES.th} text-center`}>Trạng thái</th>
                    <th className={`${TABLE_CLASSES.th} text-center`}>Dự kiến nâng</th>
                    <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao tác</th>
                  </tr>
                </thead>
                <tbody className={TABLE_CLASSES.tbody}>
                  {paginatedPayRises.map((item, idx) => (
                    <tr key={item.employeeId || idx} className={TABLE_CLASSES.tr}>
                      <td className="px-2.5 py-2 text-center text-xs text-gray-400 font-mono tabular-nums border-r border-gray-200">
                        {salaryPage * salarySize + idx + 1}
                      </td>
                      <td className={TABLE_CLASSES.td}>
                        <div className="font-medium text-gray-900">{item.fullName}</div>
                        <div className="text-xs font-mono text-gray-500">{item.employeeCode}</div>
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-xs text-gray-700`}>
                        {item.unitName}
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-xs`}>
                        <div className="font-medium text-gray-800">
                          {item.currentGrade} (HS: {item.currentCoefficient})
                          {item.atMaxGrade && (
                            <span className="ml-1.5 inline-block rounded-md bg-blue-50 border border-blue-200 px-1 text-xs text-blue-700">
                              Kịch khung
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-gray-500">
                          <span className="font-mono">{item.rankCode || '—'}</span>
                          {item.rankName ? ` • ${item.rankName}` : ''}
                        </div>
                        <div className={`text-xs ${item.staffCategory ? 'text-gray-500' : 'font-medium text-amber-700'}`}>
                          {staffCategoryLabel(item.staffCategory)}
                        </div>
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-center text-xs text-gray-600 tabular-nums`}>
                        {item.currentEffectiveDate ? formatDay(item.currentEffectiveDate) : '—'}
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-center text-xs tabular-nums`}>
                        <div className="font-medium text-gray-800">
                          {item.nextPayRiseDate ? formatDay(item.nextPayRiseDate) : '—'}
                        </div>
                        <div className="text-xs text-gray-500">
                          Chu kỳ {item.cycleYears || 3} năm
                        </div>
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-center`}>
                        <div className="flex flex-col items-center gap-1">
                          <span className={`inline-block px-1.5 py-0 rounded-md text-xs border leading-5 ${PAY_RISE_WARNING_CLASS[item.warningStatus] ?? PAY_RISE_WARNING_CLASS.NORMAL}`}>
                            {item.warningLabel}
                          </span>
                          {item.hasActiveDiscipline && (
                            <span
                              title={item.disciplineNote}
                              className="inline-flex items-center gap-1 px-1.5 py-0 rounded-md text-xs border border-amber-300 bg-amber-50 text-amber-800 leading-4"
                            >
                              <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                              Hoãn {item.postponedMonths} tháng (Kỷ luật)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className={`${TABLE_CLASSES.td} text-center text-xs font-semibold text-gray-900 tabular-nums`}>
                        {item.suggestedNextGrade} ({item.suggestedNextCoeff})
                      </td>
                      <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                        <div className="flex items-center justify-center gap-2 whitespace-nowrap">
                          <button
                            disabled={isOwnRecord(item.employeeId)}
                            title={isOwnRecord(item.employeeId) ? OWN_RECORD_NOTE : undefined}
                            onClick={() => handleOpenNewPayRiseModal(item)}
                            className="px-2.5 py-1 rounded-md bg-blue-700 text-white text-xs font-medium hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-40 transition"
                          >
                            {item.atMaxGrade ? 'Xét vượt khung' : 'Nâng bậc'}
                          </button>
                          <button
                            onClick={() => handleOpenHistoryModal(item)}
                            className="text-xs text-blue-700 hover:underline"
                          >
                            Lịch sử
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phân trang Tab Lương */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-gray-200 bg-gray-50/70 px-3.5 py-2 text-xs text-gray-600">
              <div>
                Hiển thị{' '}
                <strong className="text-gray-900">{salaryPage * salarySize + 1}</strong>–
                <strong className="text-gray-900">{Math.min((salaryPage + 1) * salarySize, filteredPayRises.length)}</strong> /{' '}
                <strong className="text-gray-900">{filteredPayRises.length}</strong> cán bộ
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={salarySize}
                  onChange={(e) => {
                    setSalarySize(Number(e.target.value))
                    setSalaryPage(0)
                  }}
                  className="rounded-md border border-gray-300 bg-white px-2 py-1 text-xs"
                >
                  <option value={10}>10 / trang</option>
                  <option value={15}>15 / trang</option>
                  <option value={30}>30 / trang</option>
                  <option value={50}>50 / trang</option>
                </select>
                <button
                  type="button"
                  disabled={salaryPage === 0}
                  onClick={() => setSalaryPage((p) => Math.max(0, p - 1))}
                  className="inline-flex items-center rounded-md border border-gray-300 bg-white p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="tabular-nums font-medium text-gray-800">
                  Trang {Math.min(salaryPage + 1, salaryTotalPages)} / {salaryTotalPages}
                </span>
                <button
                  type="button"
                  disabled={salaryPage + 1 >= salaryTotalPages}
                  onClick={() => setSalaryPage((p) => Math.min(salaryTotalPages - 1, p + 1))}
                  className="inline-flex items-center rounded-md border border-gray-300 bg-white p-1 text-gray-600 hover:bg-gray-100 disabled:opacity-40"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

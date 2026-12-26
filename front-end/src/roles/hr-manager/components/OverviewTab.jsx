import { Building2, RefreshCw } from 'lucide-react'
import LoadError from '@/shared/components/LoadError'

export default function OverviewTab({
  board,
  setRetiringModalOpen,
  loadDashboardStats,
  loadingStats,
  statsError,
  dashboardStats,
  handleFilterByUnit,
}) {
  return (
    <div className="bg-white border border-gray-200 overflow-hidden">
      <div className="px-4 py-2 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-gray-500" />
          <h3 className="font-semibold text-gray-900 text-[13px]">
            Bảng cơ cấu nhân sự &amp; trình độ 10 đơn vị trực thuộc
          </h3>
        </div>
        <div className="flex items-center gap-2">
          {!board && (
          <button
            onClick={() => setRetiringModalOpen(true)}
            className="text-xs font-medium text-blue-700 hover:underline px-2 py-1"
          >
            Xem DS cận nghỉ hưu
          </button>
          )}
          <button
            onClick={loadDashboardStats}
            className="inline-flex items-center gap-1 text-xs text-gray-700 font-medium px-2.5 py-1 rounded-md border border-gray-300 bg-white hover:bg-gray-50 transition"
          >
            <RefreshCw className={`w-3 h-3 ${loadingStats ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>
      </div>

      {loadingStats ? (
        <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
          <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
          <p className="text-xs">Đang tải dữ liệu 10 đơn vị...</p>
        </div>
      ) : statsError ? (
        <LoadError what="dữ liệu các đơn vị" message={statsError} />
      ) : !dashboardStats?.unitOverviews || dashboardStats.unitOverviews.length === 0 ? (
        <div className="py-10 text-center text-xs text-gray-400">
          Chưa có dữ liệu đơn vị trực thuộc.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-gray-100 text-gray-700 text-xs font-medium uppercase tracking-wide border-b border-gray-300">
                <th className="px-3 py-2 w-16 text-center border-r border-gray-200">Mã ĐV</th>
                <th className="px-3 py-2 border-r border-gray-200">Tên đơn vị trực thuộc</th>
                <th className="px-3 py-2 border-r border-gray-200">Trưởng đơn vị</th>
                <th className="px-3 py-2 text-right border-r border-gray-200">Quân số</th>
                <th className="px-3 py-2 text-right border-r border-gray-200">Tiến sĩ</th>
                <th className="px-3 py-2 text-right border-r border-gray-200">Thạc sĩ</th>
                <th className="px-3 py-2 text-right border-r border-gray-200">Đảng viên</th>
                <th className="px-3 py-2 text-right border-r border-gray-200">Nghỉ hưu (≤3 năm)</th>
                <th className="px-3 py-2 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {dashboardStats.unitOverviews.map((u) => {
                const pct = dashboardStats.totalEmployees > 0
                  ? Math.round((u.totalStaff / dashboardStats.totalEmployees) * 100)
                  : 0
                return (
                  <tr key={u.unitId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-3 py-2 text-center font-mono font-semibold text-xs text-gray-700 border-r border-gray-200">
                      {u.unitCode}
                    </td>
                    <td className="px-3 py-2 font-medium text-gray-900 border-r border-gray-200">
                      {u.unitName}
                    </td>
                    <td className="px-3 py-2 text-xs text-gray-700 border-r border-gray-200">
                      {u.leaderName}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                      <span className="font-semibold text-gray-900">{u.totalStaff}</span>
                      <span className="text-xs text-gray-400 ml-1">({pct}%)</span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                      <span className="font-medium text-gray-800">{u.doctorCount}</span>
                      <span className="text-xs text-gray-500 ml-1">({u.doctorPercentage}%)</span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                      <span className="font-medium text-gray-800">{u.masterCount}</span>
                      <span className="text-xs text-gray-500 ml-1">({u.masterPercentage}%)</span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                      <span className="font-medium text-gray-800">{u.partyMemberCount}</span>
                      <span className="text-xs text-gray-500 ml-1">({u.partyMemberPercentage}%)</span>
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums border-r border-gray-200">
                      {u.retiringSoonCount > 0 ? (
                        <button
                          onClick={() => !board && setRetiringModalOpen(true)}
                          title="Bấm để xem danh sách cán bộ cận nghỉ hưu"
                          className="text-rose-700 hover:underline font-semibold text-xs"
                        >
                          {u.retiringSoonCount} CB
                        </button>
                      ) : (
                        <span className="text-gray-400 text-xs">0</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-center">
                      <button
                        onClick={() => handleFilterByUnit(u.unitId)}
                        className="text-xs text-blue-700 hover:underline"
                      >
                        Xem cán bộ
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

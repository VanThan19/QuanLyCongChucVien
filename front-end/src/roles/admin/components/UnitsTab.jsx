import { Edit3, Plus, RefreshCw } from 'lucide-react'
import LoadError from '@/shared/components/LoadError'
import { TABLE_CLASSES } from '@/shared/components/DataTable'

export default function UnitsTab({
  setSelectedUnit,
  setUnitModalOpen,
  loadingUnits,
  unitsError,
  units,
}) {
  return (
    <div className="space-y-2.5">
      <div className="border border-gray-200 bg-white px-3.5 py-2.5 flex items-center justify-between gap-2">
        <div>
          <h3 className="font-semibold text-gray-900 text-[13px]">
            Danh mục cơ cấu tổ chức đơn vị trực thuộc
          </h3>
        </div>

        <button
          onClick={() => {
            setSelectedUnit(null)
            setUnitModalOpen(true)
          }}
          className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-md text-xs font-medium transition"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tạo mới</span>
        </button>
      </div>

      <div className={TABLE_CLASSES.wrapper}>
        {loadingUnits ? (
          <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-700" />
            <p className="text-xs">Đang tải danh sách đơn vị...</p>
          </div>
        ) : unitsError ? (
          <LoadError what="danh sách đơn vị" message={unitsError} />
        ) : units.length === 0 ? (
          <div className="py-12 text-center text-xs text-gray-400">
            Chưa có đơn vị phòng ban nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className={TABLE_CLASSES.table}>
              <thead>
                <tr className={TABLE_CLASSES.theadRow}>
                  <th className={`${TABLE_CLASSES.th} w-14 text-center`}>ID</th>
                  <th className={TABLE_CLASSES.th}>Mã đơn vị</th>
                  <th className={TABLE_CLASSES.th}>Tên đơn vị / bộ phận</th>
                  <th className={TABLE_CLASSES.th}>Mô tả chức năng</th>
                  <th className={`${TABLE_CLASSES.th} text-center`}>Trạng thái</th>
                  <th className={`${TABLE_CLASSES.thLast} text-center`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className={TABLE_CLASSES.tbody}>
                {units.map((u) => (
                  <tr key={u.unitId} className={TABLE_CLASSES.tr}>
                    <td className={`${TABLE_CLASSES.td} text-center font-mono text-xs text-gray-400 tabular-nums`}>
                      #{u.unitId}
                    </td>
                    <td className={`${TABLE_CLASSES.td} font-mono font-semibold text-xs text-gray-800`}>
                      {u.unitCode}
                    </td>
                    <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>
                      {u.unitName}
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-xs text-gray-600 max-w-md truncate`}>
                      {u.description || 'Chưa có mô tả'}
                    </td>
                    <td className={`${TABLE_CLASSES.td} text-center`}>
                      <span
                        className={`inline-block px-1.5 py-0 rounded-md text-xs font-medium border leading-5 ${
                          u.isActive
                            ? 'bg-gray-100 text-gray-800 border-gray-300'
                            : 'bg-gray-50 text-gray-500 border-gray-200'
                        }`}
                      >
                        {u.isActive ? 'Đang hoạt động' : 'Tạm ẩn'}
                      </span>
                    </td>
                    <td className={`${TABLE_CLASSES.tdLast} text-center`}>
                      <button
                        onClick={() => {
                          setSelectedUnit(u)
                          setUnitModalOpen(true)
                        }}
                        className="inline-flex items-center gap-1 text-xs text-blue-700 hover:underline"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Sửa</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

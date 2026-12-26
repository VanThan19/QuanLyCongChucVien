import { Loader2 } from 'lucide-react'
import { formatMonthYear } from '@/shared/data/workHistory'
import { TABLE_CLASSES } from '@/shared/components/DataTable'

export default function WorkHistoryTable({
  readOnly = false,
  records = [],
  loading = false,
  pendingDeleteId,
  onEdit,
  onAskDelete,
  onConfirmDelete,
  onCancelDelete,
}) {
  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-gray-500">
        <Loader2 className="h-6 w-6 animate-spin text-blue-700" />
        <p className="mt-2.5 text-[13px]">Đang tải danh sách quá trình công tác...</p>
      </div>
    )
  }

  if (records.length === 0) {
    return <p className="px-4 py-8 text-center text-[13px] text-gray-500">Chưa có quá trình công tác nào.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className={`${TABLE_CLASSES.table} min-w-[920px]`}>
        <thead>
          <tr className={TABLE_CLASSES.theadRow}>
            <th className={`${TABLE_CLASSES.th} w-32`}>Từ tháng/năm</th>
            <th className={`${TABLE_CLASSES.th} w-32`}>Đến tháng/năm</th>
            <th className={TABLE_CLASSES.th}>Chức danh, chức vụ</th>
            <th className={TABLE_CLASSES.th}>Đơn vị công tác</th>
            <th className={TABLE_CLASSES.th}>Mô tả công việc</th>
            <th className={TABLE_CLASSES.th}>Ghi chú</th>
            <th className={`${TABLE_CLASSES.thLast} w-32 text-right`}>Thao tác</th>
          </tr>
        </thead>
        <tbody className={TABLE_CLASSES.tbody}>
          {records.map((record) => {
            const confirming = pendingDeleteId === record.id
            return (
              <tr key={record.id} className={TABLE_CLASSES.tr}>
                <td className={`${TABLE_CLASSES.td} whitespace-nowrap text-gray-700`}>
                  {formatMonthYear(record.startMonth) || '—'}
                </td>
                <td className={`${TABLE_CLASSES.td} whitespace-nowrap text-gray-700`}>
                  {formatMonthYear(record.endMonth) || 'Đến nay'}
                </td>
                <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>{record.position}</td>
                <td className={`${TABLE_CLASSES.td} text-gray-700`}>{record.organization}</td>
                <td className={`${TABLE_CLASSES.td} text-gray-600`}>
                  {record.jobDescription ? (
                    <span className="line-clamp-2" title={record.jobDescription}>
                      {record.jobDescription}
                    </span>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
                <td className={`${TABLE_CLASSES.td} text-gray-600`}>
                  {record.notes ? (
                    <span className="line-clamp-2" title={record.notes}>
                      {record.notes}
                    </span>
                  ) : (
                    <span className="text-gray-400">—</span>
                  )}
                </td>
                <td className={`${TABLE_CLASSES.tdLast} text-right`}>
                  {readOnly ? (
                    <span className="text-xs text-gray-400 italic">Chỉ xem</span>
                  ) : confirming ? (
                    <div className="flex items-center justify-end gap-2 text-xs">
                      <span className="text-gray-500">Xóa?</span>
                      <button
                        type="button"
                        onClick={onCancelDelete}
                        className="font-medium text-gray-600 hover:text-gray-900"
                      >
                        Hủy
                      </button>
                      <button
                        type="button"
                        onClick={() => onConfirmDelete(record.id)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Xác nhận
                      </button>
                    </div>
                  ) : (
                    <div className="flex justify-end gap-3 text-[13px]">
                      <button
                        type="button"
                        onClick={() => onEdit(record)}
                        className="font-medium text-blue-700 hover:underline"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => onAskDelete(record.id)}
                        className="font-medium text-red-600 hover:underline"
                      >
                        Xóa
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

import { formatMonthYear } from '@/shared/data/trainingHistory'
import { TABLE_CLASSES } from '@/shared/components/DataTable'

export default function TrainingRecordTable({
  readOnly = false,
  records,
  pendingDeleteId,
  onEdit,
  onAskDelete,
  onConfirmDelete,
  onCancelDelete,
}) {
  if (records.length === 0) {
    return <p className="px-4 py-8 text-center text-[13px] text-gray-500">Chưa có quá trình đào tạo.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className={`${TABLE_CLASSES.table} min-w-[860px]`}>
        <thead>
          <tr className={TABLE_CLASSES.theadRow}>
            <th className={TABLE_CLASSES.th}>Tên trường</th>
            <th className={TABLE_CLASSES.th}>Chuyên ngành đào tạo, bồi dưỡng</th>
            <th className={`${TABLE_CLASSES.th} w-44`}>Từ tháng/năm - Đến tháng/năm</th>
            <th className={`${TABLE_CLASSES.th} w-36`}>Hình thức đào tạo</th>
            <th className={TABLE_CLASSES.th}>Văn bằng, chứng chỉ, trình độ</th>
            <th className={`${TABLE_CLASSES.thLast} w-32 text-right`}>Thao tác</th>
          </tr>
        </thead>
        <tbody className={TABLE_CLASSES.tbody}>
          {records.map((record) => {
            const confirming = pendingDeleteId === record.id
            const period = [formatMonthYear(record.startMonth), formatMonthYear(record.endMonth) || '—'].join(' - ')
            return (
              <tr key={record.id} className={TABLE_CLASSES.tr}>
                <td className={`${TABLE_CLASSES.td} font-medium text-gray-900`}>{record.schoolName}</td>
                <td className={`${TABLE_CLASSES.td} text-gray-700`}>{record.major}</td>
                <td className={`${TABLE_CLASSES.td} whitespace-nowrap text-gray-700`}>{period}</td>
                <td className={`${TABLE_CLASSES.td} text-gray-700`}>{record.trainingForm}</td>
                <td className={`${TABLE_CLASSES.td} text-gray-700`}>{record.credential}</td>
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

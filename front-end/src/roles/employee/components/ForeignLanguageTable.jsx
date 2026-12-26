import { Loader2 } from 'lucide-react'
import { TABLE_CLASSES } from '@/shared/components/DataTable'

export default function ForeignLanguageTable({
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
        <p className="mt-2.5 text-[13px]">Đang tải danh sách thông tin ngoại ngữ...</p>
      </div>
    )
  }

  if (records.length === 0) {
    return <p className="px-4 py-8 text-center text-[13px] text-gray-500">Chưa có thông tin ngoại ngữ.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className={`${TABLE_CLASSES.table} min-w-[760px]`}>
        <thead>
          <tr className={TABLE_CLASSES.theadRow}>
            <th className={`${TABLE_CLASSES.th} whitespace-nowrap`}>Tên ngoại ngữ</th>
            <th className={`${TABLE_CLASSES.th} w-36 whitespace-nowrap`}>Trình độ</th>
            <th className={TABLE_CLASSES.th}>Nơi cấp chứng chỉ</th>
            <th className={`${TABLE_CLASSES.th} w-28 whitespace-nowrap`}>Năm cấp</th>
            <th className={`${TABLE_CLASSES.thLast} w-32 text-right`}>Thao tác</th>
          </tr>
        </thead>
        <tbody className={TABLE_CLASSES.tbody}>
          {records.map((record) => {
            const confirming = pendingDeleteId === record.id
            return (
              <tr key={record.id} className={TABLE_CLASSES.tr}>
                <td className={`${TABLE_CLASSES.td} font-medium whitespace-nowrap text-gray-900`}>{record.language}</td>
                <td className={`${TABLE_CLASSES.td} whitespace-nowrap text-gray-700`}>{record.level}</td>
                <td className={`${TABLE_CLASSES.td} text-gray-700`}>{record.issuer}</td>
                <td className={`${TABLE_CLASSES.td} whitespace-nowrap text-gray-700`}>{record.year}</td>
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
